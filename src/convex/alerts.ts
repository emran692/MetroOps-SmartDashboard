import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all unresolved alerts
export const listUnresolved = query({
  args: {},
  handler: async (ctx) => {
    const alerts = await ctx.db
      .query("alerts")
      .filter((q) => q.eq(q.field("isResolved"), false))
      .collect();

    // Enrich with trainset data
    const enriched = await Promise.all(
      alerts.map(async (alert) => {
        if (alert.trainsetId) {
          const trainset = await ctx.db.get(alert.trainsetId);
          return {
            ...alert,
            trainsetNumber: trainset?.trainsetNumber,
          };
        }
        return alert;
      }),
    );

    return enriched.sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1, info: 2 };
      return (
        severityOrder[a.severity as keyof typeof severityOrder] -
        severityOrder[b.severity as keyof typeof severityOrder]
      );
    });
  },
});

// Assign alert to a user
export const assign = mutation({
  args: {
    id: v.id("alerts"),
    assignedTo: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const alert = await ctx.db.get(args.id);
    if (!alert) throw new Error("Alert not found");

    // Calculate due date based on severity (critical: 4 hours, warning: 24 hours, info: 72 hours)
    const dueDateOffset =
      alert.severity === "critical"
        ? 4 * 60 * 60 * 1000
        : alert.severity === "warning"
          ? 24 * 60 * 60 * 1000
          : 72 * 60 * 60 * 1000;

    await ctx.db.patch(args.id, {
      assignedTo: args.assignedTo,
      assignedAt: Date.now(),
      status: "assigned",
      dueDate: Date.now() + dueDateOffset,
    });

    // Create notification for assigned user
    await ctx.db.insert("notifications", {
      type: "maintenance",
      message: `You have been assigned alert: ${alert.message}`,
      link: `/dashboard`,
      seenBy: [],
    });

    return args.id;
  },
});

// Update alert status
export const updateStatus = mutation({
  args: {
    id: v.id("alerts"),
    status: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, {
      status: args.status,
    });

    return args.id;
  },
});

// Generate upload URL for resolution proof
export const generateProofUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

// Resolve alert with corrective action and proof
export const resolveWithProof = mutation({
  args: {
    id: v.id("alerts"),
    correctiveAction: v.string(),
    resolutionNotes: v.string(),
    proofFileIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const alert = await ctx.db.get(args.id);
    if (!alert) throw new Error("Alert not found");

    // Validate required fields
    if (!args.correctiveAction || args.correctiveAction.trim().length < 10) {
      throw new Error("Corrective action must be at least 10 characters");
    }
    if (!args.resolutionNotes || args.resolutionNotes.trim().length < 20) {
      throw new Error("Resolution notes must be at least 20 characters");
    }

    // For critical alerts, require proof
    if (
      alert.severity === "critical" &&
      (!args.proofFileIds || args.proofFileIds.length === 0)
    ) {
      throw new Error("Critical alerts require photo/document proof");
    }

    await ctx.db.patch(args.id, {
      status: "pending_verification",
      correctiveAction: args.correctiveAction,
      resolutionNotes: args.resolutionNotes,
      resolutionProof: args.proofFileIds,
      resolvedBy: user._id,
      resolvedDate: Date.now(),
    });

    // Create notification for verification
    await ctx.db.insert("notifications", {
      type: "occ",
      message: `Alert resolution pending verification: ${alert.message}`,
      link: `/dashboard`,
      seenBy: [],
    });

    // Log in audit trail
    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "alert_resolved",
      entity: "alerts",
      entityId: args.id,
      payload: JSON.stringify({
        alertType: alert.alertType,
        correctiveAction: args.correctiveAction,
      }),
    });

    return args.id;
  },
});

// Verify and close alert (admin/supervisor only)
export const verifyAndClose = mutation({
  args: {
    id: v.id("alerts"),
    approved: v.boolean(),
    verificationNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Check if user has permission (admin, occ, maintenance roles)
    if (!["admin", "superadmin", "occ"].includes(user.role || "")) {
      throw new Error("Insufficient permissions to verify alerts");
    }

    const alert = await ctx.db.get(args.id);
    if (!alert) throw new Error("Alert not found");

    if (args.approved) {
      await ctx.db.patch(args.id, {
        isResolved: true,
        status: "resolved",
        verifiedBy: user._id,
        verifiedAt: Date.now(),
      });
    } else {
      // Reject resolution, send back for rework
      await ctx.db.patch(args.id, {
        status: "in_progress",
        resolutionNotes:
          args.verificationNotes || "Resolution rejected - requires rework",
      });

      // Notify assigned user
      if (alert.assignedTo) {
        await ctx.db.insert("notifications", {
          type: "maintenance",
          message: `Alert resolution rejected: ${alert.message}. ${args.verificationNotes || ""}`,
          link: `/dashboard`,
          seenBy: [],
        });
      }
    }

    return args.id;
  },
});

// Escalate overdue alerts
export const escalateOverdue = mutation({
  args: {
    id: v.id("alerts"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const alert = await ctx.db.get(args.id);
    if (!alert) throw new Error("Alert not found");

    await ctx.db.patch(args.id, {
      escalated: true,
      escalatedAt: Date.now(),
      severity: "critical", // Escalate severity
    });

    // Notify OCC and management
    await ctx.db.insert("notifications", {
      type: "occ",
      message: `ESCALATED: Alert overdue - ${alert.message}`,
      link: `/dashboard`,
      seenBy: [],
    });

    return args.id;
  },
});

// Get proof file URL
export const getProofFileUrl = query({
  args: { fileId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.fileId);
  },
});

// Resolve an alert (legacy - kept for backward compatibility)
export const resolve = mutation({
  args: {
    id: v.id("alerts"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, {
      isResolved: true,
      resolvedDate: Date.now(),
      resolvedBy: user._id,
      status: "resolved",
    });

    return args.id;
  },
});

// Create a manual alert
export const create = mutation({
  args: {
    trainsetId: v.optional(v.id("trainsets")),
    alertType: v.string(),
    severity: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    return await ctx.db.insert("alerts", {
      ...args,
      isResolved: false,
    });
  },
});
