import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all certificates for a trainset
export const listByTrainset = query({
  args: { trainsetId: v.id("trainsets") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("fitnessCertificates")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", args.trainsetId))
      .collect();
  },
});

// Get expiring certificates (within 7 days)
export const getExpiring = query({
  args: {},
  handler: async (ctx) => {
    const sevenDaysFromNow = Date.now() + 7 * 24 * 60 * 60 * 1000;

    const certificates = await ctx.db
      .query("fitnessCertificates")
      .withIndex("by_expiry")
      .collect();

    const expiring = certificates.filter(
      (cert) =>
        cert.expiryDate <= sevenDaysFromNow && cert.expiryDate > Date.now(),
    );

    // Enrich with trainset data
    const enriched = await Promise.all(
      expiring.map(async (cert) => {
        const trainset = await ctx.db.get(cert.trainsetId);
        return {
          ...cert,
          trainsetNumber: trainset?.trainsetNumber,
        };
      }),
    );

    return enriched;
  },
});

// Upload certificate file
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

// Renew a certificate with file upload
export const renewWithFile = mutation({
  args: {
    id: v.id("fitnessCertificates"),
    newExpiryDate: v.number(),
    certificateNumber: v.string(),
    issuedBy: v.string(),
    fileId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Validate expiry date is in the future
    if (args.newExpiryDate <= Date.now()) {
      throw new Error("Expiry date must be in the future");
    }

    const oldCert = await ctx.db.get(args.id);
    if (!oldCert) throw new Error("Certificate not found");

    // Store previous version in history
    const previousVersions = oldCert.previousVersions || [];
    previousVersions.push({
      expiryDate: oldCert.expiryDate,
      certificateNumber: oldCert.certificateNumber,
      renewedAt: Date.now(),
      renewedBy: user._id,
    });

    // Update certificate
    await ctx.db.patch(args.id, {
      issueDate: Date.now(),
      expiryDate: args.newExpiryDate,
      certificateNumber: args.certificateNumber,
      issuedBy: args.issuedBy,
      isValid: true,
      fileId: args.fileId || oldCert.fileId,
      previousVersions,
    });

    // Resolve related certificate expiry alerts
    const alerts = await ctx.db
      .query("alerts")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", oldCert.trainsetId))
      .filter((q) =>
        q.and(
          q.eq(q.field("alertType"), "certificate_expiry"),
          q.eq(q.field("isResolved"), false),
        ),
      )
      .collect();

    for (const alert of alerts) {
      if (
        alert.message
          .toLowerCase()
          .includes(oldCert.certificateType.toLowerCase())
      ) {
        await ctx.db.patch(alert._id, {
          isResolved: true,
          resolvedDate: Date.now(),
          resolvedBy: user._id,
        });
      }
    }

    // Create notification for OCC and maintenance
    await ctx.db.insert("notifications", {
      type: "maintenance",
      message: `Certificate renewed: ${oldCert.certificateType} for trainset ${oldCert.trainsetId}`,
      link: `/dashboard`,
      seenBy: [],
    });

    // Log in audit trail
    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "certificate_renewed",
      entity: "fitnessCertificates",
      entityId: args.id,
      payload: JSON.stringify({
        certificateType: oldCert.certificateType,
        trainsetId: oldCert.trainsetId,
        newExpiryDate: args.newExpiryDate,
      }),
    });

    return args.id;
  },
});

// Get certificate file URL
export const getCertificateFileUrl = query({
  args: { fileId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.fileId);
  },
});

// Add a new certificate
export const create = mutation({
  args: {
    trainsetId: v.id("trainsets"),
    certificateType: v.string(),
    issuedBy: v.string(),
    issueDate: v.number(),
    expiryDate: v.number(),
    certificateNumber: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const isValid = args.expiryDate > Date.now();

    const certId = await ctx.db.insert("fitnessCertificates", {
      ...args,
      isValid,
    });

    // Create alert if certificate is expiring soon
    const daysUntilExpiry =
      (args.expiryDate - Date.now()) / (24 * 60 * 60 * 1000);
    if (daysUntilExpiry <= 7) {
      await ctx.db.insert("alerts", {
        trainsetId: args.trainsetId,
        alertType: "certificate_expiry",
        severity: daysUntilExpiry <= 3 ? "critical" : "warning",
        message: `${args.certificateType} certificate expiring in ${Math.ceil(daysUntilExpiry)} days`,
        isResolved: false,
      });
    }

    return certId;
  },
});

// Renew a certificate
export const renew = mutation({
  args: {
    id: v.id("fitnessCertificates"),
    newExpiryDate: v.number(),
    certificateNumber: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, {
      issueDate: Date.now(),
      expiryDate: args.newExpiryDate,
      certificateNumber: args.certificateNumber,
      isValid: true,
    });

    return args.id;
  },
});
