import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

// Get all job cards
export const list = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let jobCards;

    if (args.status) {
      const status = args.status;
      jobCards = await ctx.db
        .query("jobCards")
        .withIndex("by_status", (q) => q.eq("status", status))
        .collect();
    } else {
      jobCards = await ctx.db.query("jobCards").collect();
    }

    // Enrich with trainset data
    const enriched = await Promise.all(
      jobCards.map(async (jc) => {
        const trainset = await ctx.db.get(jc.trainsetId);
        return {
          ...jc,
          trainsetNumber: trainset?.trainsetNumber,
        };
      }),
    );

    return enriched;
  },
});

// Get job cards for a trainset
export const listByTrainset = query({
  args: { trainsetId: v.id("trainsets") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("jobCards")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", args.trainsetId))
      .collect();
  },
});

// Get a single job card
export const get = query({
  args: { id: v.id("jobCards") },
  handler: async (ctx, args) => {
    const jobCard = await ctx.db.get(args.id);
    if (!jobCard) return null;

    const trainset = await ctx.db.get(jobCard.trainsetId);
    return {
      ...jobCard,
      trainsetNumber: trainset?.trainsetNumber,
    };
  },
});

// Create a new job card
export const create = mutation({
  args: {
    trainsetId: v.id("trainsets"),
    jobCardNumber: v.string(),
    priority: v.string(),
    description: v.string(),
    estimatedCompletionDate: v.optional(v.number()),
    assignedTo: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const jobCardId = await ctx.db.insert("jobCards", {
      ...args,
      priority: args.priority as any,
      status: "open",
      createdDate: Date.now(),
    });

    // Create alert for critical job cards
    if (args.priority === "critical") {
      await ctx.db.insert("alerts", {
        trainsetId: args.trainsetId,
        alertType: "job_card_critical",
        severity: "critical",
        message: `Critical job card: ${args.description}`,
        isResolved: false,
      });
    }

    return jobCardId;
  },
});

// Update job card status
export const updateStatus = mutation({
  args: {
    id: v.id("jobCards"),
    status: v.string(),
    actualCompletionDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, {
      status: args.status,
      actualCompletionDate: args.actualCompletionDate,
    });

    return args.id;
  },
});

// Reassign job card
export const reassign = mutation({
  args: {
    id: v.id("jobCards"),
    assignedTo: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const jobCard = await ctx.db.get(args.id);
    if (!jobCard) throw new Error("Job card not found");

    await ctx.db.patch(args.id, {
      assignedTo: args.assignedTo,
    });

    // Create notification
    await ctx.db.insert("notifications", {
      type: "maintenance",
      message: `Job card ${jobCard.jobCardNumber} reassigned to ${args.assignedTo}`,
      link: `/dashboard`,
      seenBy: [],
    });

    return args.id;
  },
});

// Complete job card with notes
export const complete = mutation({
  args: {
    id: v.id("jobCards"),
    completionNotes: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const jobCard = await ctx.db.get(args.id);
    if (!jobCard) throw new Error("Job card not found");

    await ctx.db.patch(args.id, {
      status: "completed",
      actualCompletionDate: Date.now(),
      description: `${jobCard.description}\n\nCompletion Notes: ${args.completionNotes}`,
    });

    // Resolve related alerts
    const alerts = await ctx.db
      .query("alerts")
      .withIndex("by_trainset", (q) => q.eq("trainsetId", jobCard.trainsetId))
      .filter((q) =>
        q.and(
          q.eq(q.field("alertType"), "job_card_critical"),
          q.eq(q.field("isResolved"), false),
        ),
      )
      .collect();

    for (const alert of alerts) {
      if (alert.message.includes(jobCard.jobCardNumber)) {
        await ctx.db.patch(alert._id, {
          isResolved: true,
          resolvedDate: Date.now(),
          resolvedBy: user._id,
        });
      }
    }

    return args.id;
  },
});

// Delete job card
export const remove = mutation({
  args: {
    id: v.id("jobCards"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Check permissions
    if (!["admin", "superadmin"].includes(user.role || "")) {
      throw new Error("Insufficient permissions");
    }

    await ctx.db.delete(args.id);
    return args.id;
  },
});
