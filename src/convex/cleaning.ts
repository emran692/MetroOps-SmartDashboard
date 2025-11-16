import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Crew Management

export const listCrew = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("cleaningCrew").collect();
  },
});

export const getAvailableCrew = query({
  args: { specialization: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let crews = await ctx.db
      .query("cleaningCrew")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();

    if (args.specialization) {
      crews = crews.filter((c) => c.specialization === args.specialization);
    }

    return crews;
  },
});

export const createCrew = mutation({
  args: {
    name: v.string(),
    teamLead: v.string(),
    memberCount: v.number(),
    specialization: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const id = await ctx.db.insert("cleaningCrew", {
      name: args.name,
      teamLead: args.teamLead,
      memberCount: args.memberCount,
      specialization: args.specialization,
      status: "available",
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "create_crew",
      entity: "cleaningCrew",
      entityId: id,
      payload: JSON.stringify(args),
    });

    return id;
  },
});

export const updateCrewStatus = mutation({
  args: {
    crewId: v.id("cleaningCrew"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.crewId, {
      status: args.status,
    });
    return { success: true };
  },
});

// Assignment Management

export const assignCrewToTask = mutation({
  args: {
    scheduleId: v.id("cleaningSchedule"),
    crewId: v.id("cleaningCrew"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const crew = await ctx.db.get(args.crewId);
    if (!crew || crew.status !== "available") {
      throw new Error("Crew is not available");
    }

    await ctx.db.patch(args.scheduleId, {
      assignedCrew: args.crewId,
      assignedBy: user._id,
    });

    await ctx.db.patch(args.crewId, {
      status: "busy",
      currentAssignment: args.scheduleId,
    });

    await ctx.db.insert("notifications", {
      type: "cleaning",
      message: `Crew ${crew.name} assigned to cleaning task`,
      link: "/roles/cleaning",
    });

    return { success: true };
  },
});

export const reassignTask = mutation({
  args: {
    scheduleId: v.id("cleaningSchedule"),
    newCrewId: v.id("cleaningCrew"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    // Free up old crew
    if (schedule.assignedCrew) {
      await ctx.db.patch(schedule.assignedCrew, {
        status: "available",
        currentAssignment: undefined,
      });
    }

    // Assign new crew
    const newCrew = await ctx.db.get(args.newCrewId);
    if (!newCrew || newCrew.status !== "available") {
      throw new Error("New crew is not available");
    }

    await ctx.db.patch(args.scheduleId, {
      assignedCrew: args.newCrewId,
      assignedBy: user._id,
    });

    await ctx.db.patch(args.newCrewId, {
      status: "busy",
      currentAssignment: args.scheduleId,
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "reassign_cleaning_task",
      entity: "cleaningSchedule",
      entityId: args.scheduleId,
      payload: JSON.stringify({
        oldCrew: schedule.assignedCrew,
        newCrew: args.newCrewId,
        reason: args.reason,
      }),
    });

    return { success: true };
  },
});

// Schedule Management

export const rescheduleTask = mutation({
  args: {
    scheduleId: v.id("cleaningSchedule"),
    newDate: v.number(),
    newBay: v.optional(v.string()),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    await ctx.db.patch(args.scheduleId, {
      scheduledDate: args.newDate,
      bayAssignment: args.newBay || schedule.bayAssignment,
      notes: `Rescheduled: ${args.reason}`,
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "reschedule_cleaning",
      entity: "cleaningSchedule",
      entityId: args.scheduleId,
      payload: JSON.stringify({
        oldDate: schedule.scheduledDate,
        newDate: args.newDate,
        reason: args.reason,
      }),
    });

    return { success: true };
  },
});

export const cancelTask = mutation({
  args: {
    scheduleId: v.id("cleaningSchedule"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    // Free up crew if assigned
    if (schedule.assignedCrew) {
      await ctx.db.patch(schedule.assignedCrew, {
        status: "available",
        currentAssignment: undefined,
      });
    }

    await ctx.db.patch(args.scheduleId, {
      status: "cancelled",
      cancelledReason: args.reason,
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "cancel_cleaning",
      entity: "cleaningSchedule",
      entityId: args.scheduleId,
      payload: JSON.stringify({ reason: args.reason }),
    });

    return { success: true };
  },
});

// Bay Management

export const listBays = query({
  args: { bayType: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (args.bayType) {
      return await ctx.db
        .query("bayAvailability")
        .withIndex("by_type", (q) => q.eq("bayType", args.bayType as string))
        .collect();
    }
    return await ctx.db.query("bayAvailability").collect();
  },
});

export const getAvailableBays = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const bays = await ctx.db
      .query("bayAvailability")
      .withIndex("by_type", (q) => q.eq("bayType", "cleaning"))
      .collect();

    const available = bays.filter((bay) => {
      if (bay.status !== "available") return false;
      if (bay.currentOccupancy >= bay.capacity) return false;
      if (bay.reservedUntil && bay.reservedUntil > args.date) return false;
      return true;
    });

    return available;
  },
});

export const reserveBay = mutation({
  args: {
    bayName: v.string(),
    trainsetId: v.id("trainsets"),
    until: v.number(),
  },
  handler: async (ctx, args) => {
    const bay = await ctx.db
      .query("bayAvailability")
      .filter((q) => q.eq(q.field("bayName"), args.bayName))
      .first();

    if (!bay) throw new Error("Bay not found");
    if (bay.currentOccupancy >= bay.capacity) {
      throw new Error("Bay is at full capacity");
    }

    const occupiedBy = bay.occupiedBy || [];
    occupiedBy.push(args.trainsetId);

    await ctx.db.patch(bay._id, {
      currentOccupancy: bay.currentOccupancy + 1,
      occupiedBy,
      reservedUntil: args.until,
      status:
        bay.currentOccupancy + 1 >= bay.capacity ? "occupied" : "available",
    });

    return { success: true };
  },
});

export const releaseBay = mutation({
  args: {
    bayName: v.string(),
    trainsetId: v.id("trainsets"),
  },
  handler: async (ctx, args) => {
    const bay = await ctx.db
      .query("bayAvailability")
      .filter((q) => q.eq(q.field("bayName"), args.bayName))
      .first();

    if (!bay) throw new Error("Bay not found");

    const occupiedBy = (bay.occupiedBy || []).filter(
      (id) => id !== args.trainsetId,
    );

    await ctx.db.patch(bay._id, {
      currentOccupancy: Math.max(0, bay.currentOccupancy - 1),
      occupiedBy,
      status: "available",
    });

    return { success: true };
  },
});

// Enhanced capacity tracking
export const getDetailedCapacity = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const schedules = await ctx.db
      .query("cleaningSchedule")
      .withIndex("by_date", (q) => q.eq("scheduledDate", args.date))
      .collect();

    const crews = await ctx.db.query("cleaningCrew").collect();
    const bays = await ctx.db
      .query("bayAvailability")
      .withIndex("by_type", (q) => q.eq("bayType", "cleaning"))
      .collect();

    const totalScheduled = schedules.length;
    const inProgress = schedules.filter(
      (s) => s.status === "in_progress",
    ).length;
    const completed = schedules.filter((s) => s.status === "completed").length;
    const pending = schedules.filter((s) => s.status === "scheduled").length;
    const cancelled = schedules.filter((s) => s.status === "cancelled").length;

    const availableCrews = crews.filter((c) => c.status === "available").length;
    const busyCrews = crews.filter((c) => c.status === "busy").length;

    const availableBays = bays.filter(
      (b) => b.status === "available" && b.currentOccupancy < b.capacity,
    ).length;
    const totalBayCapacity = bays.reduce((sum, b) => sum + b.capacity, 0);
    const usedBayCapacity = bays.reduce(
      (sum, b) => sum + b.currentOccupancy,
      0,
    );

    return {
      schedules: {
        totalScheduled,
        inProgress,
        completed,
        pending,
        cancelled,
      },
      crews: {
        total: crews.length,
        available: availableCrews,
        busy: busyCrews,
        offDuty: crews.filter((c) => c.status === "off_duty").length,
      },
      bays: {
        available: availableBays,
        totalCapacity: totalBayCapacity,
        usedCapacity: usedBayCapacity,
        utilizationPercent:
          totalBayCapacity > 0
            ? Math.round((usedBayCapacity / totalBayCapacity) * 100)
            : 0,
      },
    };
  },
});
