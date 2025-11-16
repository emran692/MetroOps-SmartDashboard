import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Generate upload URL for inspection photos
export const generatePhotoUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

// Get photo URL
export const getPhotoUrl = query({
  args: { fileId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.fileId);
  },
});

// Assign inspection to engineer
export const assignInspection = mutation({
  args: {
    inspectionId: v.id("maintenanceInspections"),
    engineerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.inspectionId, {
      assignedTo: args.engineerId,
      assignedAt: Date.now(),
    });

    await ctx.db.insert("notifications", {
      type: "maintenance",
      message: "New inspection assigned to you",
      link: "/roles/maintenance",
      seenBy: [],
    });

    return { success: true };
  },
});

// Reschedule inspection
export const rescheduleInspection = mutation({
  args: {
    inspectionId: v.id("maintenanceInspections"),
    newDate: v.number(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const inspection = await ctx.db.get(args.inspectionId);
    if (!inspection) throw new Error("Inspection not found");

    await ctx.db.patch(args.inspectionId, {
      scheduledDate: args.newDate,
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "reschedule_inspection",
      entity: "maintenanceInspections",
      entityId: args.inspectionId,
      payload: JSON.stringify({
        oldDate: inspection.scheduledDate,
        newDate: args.newDate,
        reason: args.reason,
      }),
    });

    return { success: true };
  },
});

// Get inspections by engineer
export const getMyInspections = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const inspections = await ctx.db
      .query("maintenanceInspections")
      .withIndex("by_assigned", (q) => q.eq("assignedTo", user._id))
      .collect();

    const enriched = await Promise.all(
      inspections.map(async (inspection) => {
        const trainset = await ctx.db.get(inspection.trainsetId);
        return {
          ...inspection,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
        };
      }),
    );

    return enriched;
  },
});

// Get scheduled inspections for a date
export const getScheduledInspections = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const inspections = await ctx.db
      .query("maintenanceInspections")
      .withIndex("by_scheduled_date", (q) => q.eq("scheduledDate", args.date))
      .collect();

    const enriched = await Promise.all(
      inspections.map(async (inspection) => {
        const trainset = await ctx.db.get(inspection.trainsetId);
        const assignedUser = inspection.assignedTo
          ? await ctx.db.get(inspection.assignedTo)
          : null;

        return {
          ...inspection,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
          assignedEngineerName:
            assignedUser?.name || assignedUser?.email || "Unassigned",
        };
      }),
    );

    return enriched;
  },
});
