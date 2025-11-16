import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all trainsets with their current status
export const list = query({
  args: {},
  handler: async (ctx) => {
    const trainsets = await ctx.db.query("trainsets").collect();

    // Enrich with certificate and job card data
    const enrichedTrainsets = await Promise.all(
      trainsets.map(async (trainset) => {
        const certificates = await ctx.db
          .query("fitnessCertificates")
          .withIndex("by_trainset", (q) => q.eq("trainsetId", trainset._id))
          .collect();

        const jobCards = await ctx.db
          .query("jobCards")
          .withIndex("by_trainset", (q) => q.eq("trainsetId", trainset._id))
          .filter((q) => q.neq(q.field("status"), "completed"))
          .collect();

        const criticalJobCards = jobCards.filter(
          (jc) => jc.priority === "critical",
        );
        const expiredCerts = certificates.filter(
          (cert) => !cert.isValid || cert.expiryDate < Date.now(),
        );

        return {
          ...trainset,
          certificateCount: certificates.length,
          expiredCertificates: expiredCerts.length,
          openJobCards: jobCards.length,
          criticalJobCards: criticalJobCards.length,
          isOperational:
            expiredCerts.length === 0 && criticalJobCards.length === 0,
        };
      }),
    );

    return enrichedTrainsets;
  },
});

// Get single trainset details
export const get = query({
  args: { id: v.id("trainsets") },
  handler: async (ctx, args) => {
    const trainset = await ctx.db.get(args.id);
    if (!trainset) return null;

    const certificates = await ctx.db
      .query("fitnessCertificates")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", args.id))
      .collect();

    const jobCards = await ctx.db
      .query("jobCards")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", args.id))
      .collect();

    const mileageHistory = await ctx.db
      .query("mileageLog")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", args.id))
      .order("desc")
      .take(30);

    return {
      ...trainset,
      certificates,
      jobCards,
      mileageHistory,
    };
  },
});

// Create a new trainset
export const create = mutation({
  args: {
    trainsetNumber: v.string(),
    currentStatus: v.string(),
    totalMileage: v.number(),
    brandingCampaign: v.optional(v.string()),
    brandingTargetHours: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const trainsetId = await ctx.db.insert("trainsets", {
      trainsetNumber: args.trainsetNumber,
      currentStatus: args.currentStatus as any,
      totalMileage: args.totalMileage,
      brandingCampaign: args.brandingCampaign,
      brandingTargetHours: args.brandingTargetHours,
      brandingHoursThisMonth: 0,
      notes: "",
    });

    return trainsetId;
  },
});

// Update trainset status
export const updateStatus = mutation({
  args: {
    id: v.id("trainsets"),
    status: v.string(),
    bayPosition: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, {
      currentStatus: args.status as any,
      bayPosition: args.bayPosition,
      notes: args.notes,
    });

    return args.id;
  },
});

// Get fleet statistics
export const getFleetStats = query({
  args: {},
  handler: async (ctx) => {
    const trainsets = await ctx.db.query("trainsets").collect();

    const serviceCount = trainsets.filter(
      (t) => t.currentStatus === "service",
    ).length;
    const standbyCount = trainsets.filter(
      (t) => t.currentStatus === "standby",
    ).length;
    const iblCount = trainsets.filter((t) => t.currentStatus === "ibl").length;

    const totalMileage = trainsets.reduce((sum, t) => sum + t.totalMileage, 0);
    const avgMileage = totalMileage / trainsets.length;

    // Get alerts
    const alerts = await ctx.db
      .query("alerts")
      .filter((q) => q.eq(q.field("isResolved"), false))
      .collect();

    const criticalAlerts = alerts.filter(
      (a) => a.severity === "critical",
    ).length;

    return {
      totalTrainsets: trainsets.length,
      serviceCount,
      standbyCount,
      iblCount,
      avgMileage: Math.round(avgMileage),
      totalMileage: Math.round(totalMileage),
      criticalAlerts,
      totalAlerts: alerts.length,
    };
  },
});
