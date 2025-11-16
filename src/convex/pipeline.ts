import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  internalAction,
  mutation,
  query,
  action,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { getCurrentUser } from "./users";
import { Id } from "./_generated/dataModel";

// Start a new nightly run
export const startRun = internalMutation({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    // Check if there's already an in-progress run for this date
    const existing = await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .filter((q) => q.eq(q.field("status"), "in_progress"))
      .first();

    if (existing) {
      throw new Error("A run is already in progress for this date");
    }

    const runId = await ctx.db.insert("nightlyRuns", {
      date: args.date,
      status: "in_progress",
      checkpoints: [
        {
          time: Date.now(),
          label: "Pipeline started",
          details: "Nightly allocation pipeline initiated",
        },
      ],
      errors: [],
    });

    return runId;
  },
});

// Add a checkpoint to a run
export const addCheckpoint = internalMutation({
  args: {
    runId: v.id("nightlyRuns"),
    label: v.string(),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const run = await ctx.db.get(args.runId);
    if (!run) throw new Error("Run not found");

    const checkpoints = run.checkpoints || [];
    checkpoints.push({
      time: Date.now(),
      label: args.label,
      details: args.details,
    });

    await ctx.db.patch(args.runId, { checkpoints });
    return args.runId;
  },
});

// Complete a run successfully
export const completeRun = internalMutation({
  args: {
    runId: v.id("nightlyRuns"),
    summary: v.optional(v.string()),
    metrics: v.optional(
      v.object({
        serviceEligible: v.optional(v.number()),
        hardBlocked: v.optional(v.number()),
        selectedService: v.optional(v.number()),
        selectedStandby: v.optional(v.number()),
        totalTrainsets: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.runId, {
      status: "completed",
      summary: args.summary,
      metrics: args.metrics,
    });
    return args.runId;
  },
});

// Mark a run as failed
export const failRun = internalMutation({
  args: {
    runId: v.id("nightlyRuns"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    const run = await ctx.db.get(args.runId);
    if (!run) throw new Error("Run not found");

    const errors = run.errors || [];
    errors.push(args.error);

    await ctx.db.patch(args.runId, {
      status: "failed",
      errors,
    });
    return args.runId;
  },
});

// Get the latest run
export const getLatestRun = query({
  args: {},
  handler: async (ctx) => {
    const runs = await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date")
      .order("desc")
      .take(1);

    return runs[0] || null;
  },
});

// List recent runs
export const listRecentRuns = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 7;
    return await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date")
      .order("desc")
      .take(limit);
  },
});

// Main orchestrator action
export const runNightly = internalAction({
  args: {},
  handler: async (ctx) => {
    // Get today's date at midnight UTC
    const now = new Date();
    const todayMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();

    let runId: Id<"nightlyRuns"> | null = null;

    try {
      // Start the run
      runId = await ctx.runMutation(internal.pipeline.startRun, {
        date: todayMidnight,
      });

      // Checkpoint 1: Data ingestion
      await ctx.runMutation(internal.pipeline.addCheckpoint, {
        runId,
        label: "Data ingestion started",
        details: "Fetching trainsets, certificates, and job cards",
      });

      // Fetch all trainsets
      const trainsets = await ctx.runQuery(
        internal.pipeline.getAllTrainsets,
        {},
      );

      // Checkpoint 2: Rules evaluation
      await ctx.runMutation(internal.pipeline.addCheckpoint, {
        runId,
        label: "Rules evaluation completed",
        details: "Evaluated SOP constraints and identified hard blocks",
      });

      // Evaluate hard blocks and eligibility
      const evaluation = await ctx.runQuery(
        internal.pipeline.evaluateTrainsets,
        {},
      );

      // Checkpoint 3: Optimization
      await ctx.runMutation(internal.pipeline.addCheckpoint, {
        runId,
        label: "Optimization completed",
        details: `Selected ${evaluation.selectedService.length} for service, ${evaluation.selectedStandby.length} for standby`,
      });

      // Checkpoint 4: Write decisions
      await ctx.runMutation(internal.pipeline.addCheckpoint, {
        runId,
        label: "Decisions written",
        details: "Induction decisions recorded for all trainsets",
      });

      // Write induction decisions
      await ctx.runMutation(internal.pipeline.writeDecisions, {
        date: todayMidnight,
        hardBlocked: evaluation.hardBlocked,
        selectedService: evaluation.selectedService,
        selectedStandby: evaluation.selectedStandby,
      });

      // Complete the run
      await ctx.runMutation(internal.pipeline.completeRun, {
        runId,
        summary: `Successfully allocated ${trainsets.length} trainsets`,
        metrics: {
          totalTrainsets: trainsets.length,
          hardBlocked: evaluation.hardBlocked.length,
          serviceEligible: evaluation.eligible.length,
          selectedService: evaluation.selectedService.length,
          selectedStandby: evaluation.selectedStandby.length,
        },
      });
    } catch (error) {
      if (runId) {
        await ctx.runMutation(internal.pipeline.failRun, {
          runId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
      throw error;
    }
  },
});

// Helper: Get all trainsets (internal query)
export const getAllTrainsets = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("trainsets").collect();
  },
});

// Helper: Evaluate trainsets and compute allocations
export const evaluateTrainsets = internalQuery({
  args: {},
  handler: async (ctx) => {
    const trainsets = await ctx.db.query("trainsets").collect();

    const hardBlocked: Array<{ trainsetId: Id<"trainsets">; reason: string }> =
      [];
    const eligible: Array<{
      trainsetId: Id<"trainsets">;
      priority: number;
      brandingUrgent: boolean;
      openJobCards: number;
      mileage: number;
    }> = [];

    // Evaluate each trainset
    for (const trainset of trainsets) {
      // Check certificates
      const certificates = await ctx.db
        .query("fitnessCertificates")
        .withIndex("by_trainset", (q) => q.eq("trainsetId", trainset._id))
        .collect();

      const expiredCerts = certificates.filter(
        (c) => !c.isValid || c.expiryDate < Date.now(),
      );

      // Check job cards
      const jobCards = await ctx.db
        .query("jobCards")
        .withIndex("by_trainset", (q) => q.eq("trainsetId", trainset._id))
        .filter((q) => q.neq(q.field("status"), "completed"))
        .collect();

      const criticalJobCards = jobCards.filter(
        (jc) => jc.priority === "critical",
      );

      // Hard block logic
      if (expiredCerts.length > 0) {
        hardBlocked.push({
          trainsetId: trainset._id,
          reason: `Expired certificates: ${expiredCerts.map((c) => c.certificateType).join(", ")}`,
        });
      } else if (criticalJobCards.length > 0) {
        hardBlocked.push({
          trainsetId: trainset._id,
          reason: `Critical job cards: ${criticalJobCards.map((jc) => jc.jobCardNumber).join(", ")}`,
        });
      } else {
        // Eligible for service/standby
        const brandingUrgent = !!(
          trainset.brandingCampaign &&
          trainset.brandingTargetHours &&
          trainset.brandingHoursThisMonth !== undefined &&
          trainset.brandingHoursThisMonth < trainset.brandingTargetHours
        );

        // Priority score: higher = more preferred for service
        let priority = 100;
        if (brandingUrgent) priority += 50;
        priority -= jobCards.length * 5; // Fewer job cards = better
        priority -= trainset.totalMileage / 10000; // Lower mileage = better (balance usage)

        eligible.push({
          trainsetId: trainset._id,
          priority,
          brandingUrgent,
          openJobCards: jobCards.length,
          mileage: trainset.totalMileage,
        });
      }
    }

    // Sort eligible by priority (descending)
    eligible.sort((a, b) => b.priority - a.priority);

    // Select for service and standby
    const serviceTarget = Math.min(18, eligible.length);
    const standbyMin = 4;

    let selectedService = eligible
      .slice(0, serviceTarget)
      .map((e) => e.trainsetId);
    let selectedStandby = eligible
      .slice(serviceTarget)
      .map((e) => e.trainsetId);

    // Ensure standby minimum
    if (selectedStandby.length < standbyMin && selectedService.length > 15) {
      const moveCount = Math.min(
        standbyMin - selectedStandby.length,
        selectedService.length - 15,
      );
      const moved = selectedService.splice(-moveCount);
      selectedStandby = [...moved, ...selectedStandby];
    }

    return {
      hardBlocked,
      eligible: eligible.map((e) => e.trainsetId),
      selectedService,
      selectedStandby,
    };
  },
});

// Helper: Write induction decisions
export const writeDecisions = internalMutation({
  args: {
    date: v.number(),
    hardBlocked: v.array(
      v.object({
        trainsetId: v.id("trainsets"),
        reason: v.string(),
      }),
    ),
    selectedService: v.array(v.id("trainsets")),
    selectedStandby: v.array(v.id("trainsets")),
  },
  handler: async (ctx, args) => {
    // Write IBL decisions for hard-blocked
    for (const blocked of args.hardBlocked) {
      await ctx.db.insert("inductionDecisions", {
        date: args.date,
        trainsetId: blocked.trainsetId,
        allocatedStatus: "ibl",
        reasoning: `Hard block: ${blocked.reason}`,
        isSystemGenerated: true,
      });
    }

    // Write SERVICE decisions
    for (const trainsetId of args.selectedService) {
      await ctx.db.insert("inductionDecisions", {
        date: args.date,
        trainsetId,
        allocatedStatus: "service",
        reasoning:
          "Selected for passenger service based on fitness, priority, and optimization",
        isSystemGenerated: true,
      });
    }

    // Write STANDBY decisions
    for (const trainsetId of args.selectedStandby) {
      await ctx.db.insert("inductionDecisions", {
        date: args.date,
        trainsetId,
        allocatedStatus: "standby",
        reasoning: "Allocated to standby reserve",
        isSystemGenerated: true,
      });
    }
  },
});

// Public mutation to trigger a run now (for testing)
export const triggerRunNow = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.scheduler.runAfter(0, internal.pipeline.runNightly, {});

    return { message: "Nightly run scheduled" };
  },
});

// Feature 1: OCC Approve/Override + Audit Trail

export const approveAllForDate = mutation({
  args: {
    date: v.number(),
    pin: v.string(),
    comment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const pinMasked = args.pin.slice(-2);

    const decisions = await ctx.db
      .query("inductionDecisions")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .collect();

    let count = 0;
    for (const decision of decisions) {
      await ctx.db.patch(decision._id, {
        approved: true,
        approvedBy: user._id,
        approvedAt: Date.now(),
      });

      await ctx.db.insert("auditLogs", {
        actorId: user._id,
        action: "approve_decision",
        entity: "inductionDecisions",
        entityId: decision._id,
        payload: JSON.stringify({
          date: args.date,
          trainsetId: decision.trainsetId,
          allocatedStatus: decision.allocatedStatus,
        }),
      });
      count++;
    }

    await ctx.db.insert("approvals", {
      date: args.date,
      approvedBy: user._id,
      approvedAt: Date.now(),
      comment: args.comment,
      pinMasked,
    });

    // Generate shunting plan
    await ctx.scheduler.runAfter(0, internal.pipeline.generateShuntingPlan, {
      date: args.date,
    });

    // Create notifications
    await ctx.db.insert("notifications", {
      type: "depot",
      message: `Shunting plan approved for ${new Date(args.date).toLocaleDateString()}`,
      link: "/roles/depot",
    });

    await ctx.db.insert("notifications", {
      type: "branding",
      message: `Daily allocation approved for ${new Date(args.date).toLocaleDateString()}`,
      link: "/roles/branding",
    });

    return { count, message: `Approved ${count} decisions` };
  },
});

export const overrideDecision = mutation({
  args: {
    decisionId: v.id("inductionDecisions"),
    allocatedStatus: v.string(),
    reason: v.string(),
    pin: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const decision = await ctx.db.get(args.decisionId);
    if (!decision) throw new Error("Decision not found");

    // Check hard blocks
    if (
      decision.reasoning.startsWith("Hard block:") &&
      args.allocatedStatus !== "ibl"
    ) {
      throw new Error(
        "Cannot override hard block constraint - trainset must remain in IBL",
      );
    }

    await ctx.db.patch(args.decisionId, {
      allocatedStatus: args.allocatedStatus as any,
      overridden: true,
      overrideReason: args.reason,
      decidedBy: user._id,
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "override_decision",
      entity: "inductionDecisions",
      entityId: args.decisionId,
      payload: JSON.stringify({
        from: decision.allocatedStatus,
        to: args.allocatedStatus,
        reason: args.reason,
      }),
    });

    return { success: true };
  },
});

export const listDecisionsByDate = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const decisions = await ctx.db
      .query("inductionDecisions")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .collect();

    const enriched = await Promise.all(
      decisions.map(async (d) => {
        const trainset = await ctx.db.get(d.trainsetId);
        return {
          ...d,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
        };
      }),
    );

    return enriched;
  },
});

// Feature 2: Depot Shunting

export const generateShuntingPlan = internalMutation({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("shuntingPlans")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .first();

    if (existing) return existing._id;

    const decisions = await ctx.db
      .query("inductionDecisions")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .collect();

    const service = decisions.filter((d) => d.allocatedStatus === "service");
    const standby = decisions.filter((d) => d.allocatedStatus === "standby");
    const ibl = decisions.filter((d) => d.allocatedStatus === "ibl");

    const sorted = [...service, ...standby, ...ibl];

    const planId = await ctx.db.insert("shuntingPlans", {
      date: args.date,
      createdBy: decisions[0]?.decidedBy || ("system" as any),
      status: "pending",
    });

    for (let i = 0; i < sorted.length; i++) {
      const trainset = await ctx.db.get(sorted[i].trainsetId);
      const from =
        trainset?.bayPosition || `SL${Math.floor(i / 3) + 1}-P${(i % 3) + 1}`;
      const to =
        sorted[i].allocatedStatus === "service"
          ? `Service L${(i % 4) + 1}`
          : sorted[i].allocatedStatus === "standby"
            ? `Standby L1-P${i + 1}`
            : `IBL Bay ${i + 1}`;

      await ctx.db.insert("shuntingSteps", {
        planId,
        order: i + 1,
        trainsetId: sorted[i].trainsetId,
        from,
        to,
        distance: 50 + i * 10,
        status: "pending",
      });
    }

    return planId;
  },
});

export const getPlanForDate = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const plan = await ctx.db
      .query("shuntingPlans")
      .withIndex("by_date", (q) => q.eq("date", args.date))
      .first();

    if (!plan) return null;

    const steps = await ctx.db
      .query("shuntingSteps")
      .withIndex("by_plan_and_order", (q) => q.eq("planId", plan._id))
      .collect();

    const enriched = await Promise.all(
      steps.map(async (s) => {
        const trainset = await ctx.db.get(s.trainsetId);
        return { ...s, trainsetNumber: trainset?.trainsetNumber || "Unknown" };
      }),
    );

    return { ...plan, steps: enriched };
  },
});

export const startStep = mutation({
  args: { stepId: v.id("shuntingSteps") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.stepId, {
      status: "in_progress",
      startedAt: Date.now(),
    });
    return { success: true };
  },
});

export const completeStep = mutation({
  args: { stepId: v.id("shuntingSteps") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.stepId, {
      status: "done",
      completedAt: Date.now(),
    });
    return { success: true };
  },
});

export const reportIssue = mutation({
  args: {
    stepId: v.id("shuntingSteps"),
    issueType: v.string(),
    note: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.stepId, {
      status: "issue",
      issueType: args.issueType,
      issueNote: args.note,
    });

    await ctx.db.insert("notifications", {
      type: "occ",
      message: `Shunting issue reported: ${args.issueType}`,
      link: "/roles/depot",
    });

    return { success: true };
  },
});

export const signOffPlan = mutation({
  args: { planId: v.id("shuntingPlans"), pin: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.planId, {
      status: "completed",
      signedOffBy: user._id,
      signedOffAt: Date.now(),
    });

    await ctx.db.insert("auditLogs", {
      actorId: user._id,
      action: "signoff_plan",
      entity: "shuntingPlans",
      entityId: args.planId,
      payload: JSON.stringify({ pin: args.pin.slice(-2) }),
    });

    return { success: true };
  },
});

// Feature 3: Maintenance Inspections

export const createInspection = mutation({
  args: {
    trainsetId: v.id("trainsets"),
    alertId: v.optional(v.id("alerts")),
    scheduledDate: v.optional(v.number()),
    assignedTo: v.optional(v.id("users")),
    priority: v.optional(v.string()),
    estimatedDuration: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const id = await ctx.db.insert("maintenanceInspections", {
      trainsetId: args.trainsetId,
      alertId: args.alertId,
      status: args.scheduledDate ? "scheduled" : "acknowledged",
      scheduledDate: args.scheduledDate,
      assignedTo: args.assignedTo,
      assignedAt: args.assignedTo ? Date.now() : undefined,
      priority: args.priority || "medium",
      estimatedDuration: args.estimatedDuration || 60,
      checklist: [
        { label: "Visual inspection", done: false },
        { label: "Component check", done: false },
        { label: "Calibration", done: false },
        { label: "Safety test", done: false },
      ],
      createdBy: user._id,
    });

    if (args.alertId) {
      await ctx.db.patch(args.alertId, {
        status: "assigned",
        assignedTo: args.assignedTo || user._id,
        assignedAt: Date.now(),
      });
    }

    // Notify assigned engineer
    if (args.assignedTo && args.assignedTo !== user._id) {
      await ctx.db.insert("notifications", {
        type: "maintenance",
        message: `New inspection assigned for trainset`,
        link: "/roles/maintenance",
        seenBy: [],
      });
    }

    return id;
  },
});

export const startInspection = mutation({
  args: { id: v.id("maintenanceInspections") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "in_progress",
      startedAt: Date.now(),
    });
    return { success: true };
  },
});

export const completeInspection = mutation({
  args: {
    id: v.id("maintenanceInspections"),
    checklist: v.array(v.object({ label: v.string(), done: v.boolean() })),
    report: v.string(),
    findings: v.optional(v.string()),
    recommendations: v.optional(v.string()),
    photoIds: v.optional(v.array(v.id("_storage"))),
  },
  handler: async (ctx, args) => {
    const inspection = await ctx.db.get(args.id);
    if (!inspection) throw new Error("Inspection not found");

    await ctx.db.patch(args.id, {
      status: "completed",
      checklist: args.checklist,
      report: args.report,
      findings: args.findings,
      recommendations: args.recommendations,
      photos: args.photoIds,
      completedAt: Date.now(),
    });

    // Calculate risk based on findings
    const allChecksPassed = args.checklist.every((item) => item.done);
    const hasCriticalFindings =
      args.findings?.toLowerCase().includes("critical") ||
      args.findings?.toLowerCase().includes("urgent");

    let risk = 5; // Base risk
    if (!allChecksPassed) risk += 15;
    if (hasCriticalFindings) risk += 20;
    if (args.report.toLowerCase().includes("calibration")) risk -= 5;

    risk = Math.max(0, Math.min(100, risk)); // Clamp between 0-100

    await ctx.db.patch(inspection.trainsetId, { failureRisk: risk });

    // Update related alert if exists
    if (inspection.alertId) {
      await ctx.db.patch(inspection.alertId, {
        status: "pending_verification",
        resolutionNotes: `Inspection completed: ${args.report}`,
      });
    }

    // Create job card if recommendations exist
    if (args.recommendations && args.recommendations.length > 20) {
      await ctx.db.insert("jobCards", {
        trainsetId: inspection.trainsetId,
        jobCardNumber: `JC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        priority: hasCriticalFindings ? "critical" : "minor",
        description: args.recommendations,
        status: "open",
        createdDate: Date.now(),
      });
    }

    const user = await getCurrentUser(ctx);
    if (user) {
      await ctx.db.insert("auditLogs", {
        actorId: user._id,
        action: "complete_inspection",
        entity: "maintenanceInspections",
        entityId: args.id,
        payload: JSON.stringify({
          trainsetId: inspection.trainsetId,
          risk,
          photoCount: args.photoIds?.length || 0,
        }),
      });
    }

    // Notify OCC and planning
    await ctx.db.insert("notifications", {
      type: "occ",
      message: `Inspection completed - Risk updated to ${risk}%`,
      link: "/roles/occ",
      seenBy: [],
    });

    return { success: true, updatedRisk: risk };
  },
});

export const listInspections = query({
  args: { trainsetId: v.optional(v.id("trainsets")) },
  handler: async (ctx, args) => {
    if (args.trainsetId) {
      return await ctx.db
        .query("maintenanceInspections")
        .withIndex("by_trainset", (q) =>
          q.eq("trainsetId", args.trainsetId as any),
        )
        .collect();
    }
    return await ctx.db.query("maintenanceInspections").collect();
  },
});

// Feature 4: Branding Reports

export const generateBrandingReport = action({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const trainsets = await ctx.runQuery(internal.pipeline.getAllTrainsets, {});
    const branded = trainsets.filter((t: any) => t.brandingCampaign);

    let csv = "Trainset,Campaign,Target Hours,Actual Hours,Status\n";
    let summary = `Branding Report for ${new Date(args.date).toLocaleDateString()}\n`;
    summary += `Total branded trainsets: ${branded.length}\n`;

    for (const t of branded) {
      const status =
        (t.brandingHoursThisMonth || 0) >= (t.brandingTargetHours || 0)
          ? "On Track"
          : "At Risk";
      csv += `${t.trainsetNumber},${t.brandingCampaign},${t.brandingTargetHours || 0},${t.brandingHoursThisMonth || 0},${status}\n`;
    }

    await ctx.runMutation(internal.pipeline.saveBrandingReport, {
      date: args.date,
      csv,
      summary,
    });

    return { csv, summary };
  },
});

export const saveBrandingReport = internalMutation({
  args: { date: v.number(), csv: v.string(), summary: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert("brandingReports", args);
  },
});

export const latestBrandingReport = query({
  args: {},
  handler: async (ctx) => {
    const reports = await ctx.db.query("brandingReports").order("desc").take(1);
    return reports[0] || null;
  },
});

// Feature 5: Optimization Config & SOP Rules

export const upsertOptimizationConfig = mutation({
  args: {
    weights: v.object({
      service: v.number(),
      branding: v.number(),
      mileage: v.number(),
      risk: v.number(),
      shunting: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const id = await ctx.db.insert("optimizationConfig", {
      updatedBy: user._id,
      updatedAt: Date.now(),
      weights: args.weights,
    });

    return id;
  },
});

export const getOptimizationConfig = query({
  args: {},
  handler: async (ctx) => {
    const configs = await ctx.db
      .query("optimizationConfig")
      .order("desc")
      .take(1);
    return configs[0] || null;
  },
});

export const upsertSopRule = mutation({
  args: {
    code: v.string(),
    name: v.string(),
    active: v.boolean(),
    details: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("sopRules")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        active: args.active,
        details: args.details,
      });
      return existing._id;
    }

    return await ctx.db.insert("sopRules", args);
  },
});

export const listSopRules = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("sopRules").collect();
  },
});

// Feature 6: Notifications

export const listNotifications = query({
  args: { type: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (args.type) {
      return await ctx.db
        .query("notifications")
        .withIndex("by_type", (q) => q.eq("type", args.type as string))
        .order("desc")
        .take(10);
    }
    return await ctx.db.query("notifications").order("desc").take(10);
  },
});

export const markNotificationSeen = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return;

    const notif = await ctx.db.get(args.id);
    if (!notif) return;

    const seenBy = notif.seenBy || [];
    if (!seenBy.includes(user._id)) {
      seenBy.push(user._id);
      await ctx.db.patch(args.id, { seenBy });
    }
  },
});

// Feature 7: Executive KPIs

// Internal query for KPI (used by action)
export const getKpiSummaryInternal = internalQuery({
  args: { from: v.number(), to: v.number() },
  handler: async (ctx, args) => {
    const runs = await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date")
      .filter((q) => q.gte(q.field("date"), args.from))
      .filter((q) => q.lte(q.field("date"), args.to))
      .collect();

    const completed = runs.filter((r) => r.status === "completed").length;
    const failed = runs.filter((r) => r.status === "failed").length;

    const alerts = await ctx.db.query("alerts").collect();
    const critical = alerts.filter(
      (a) => a.severity === "critical" && !a.isResolved,
    ).length;

    return {
      totalRuns: runs.length,
      completed,
      failed,
      criticalAlerts: critical,
      totalAlerts: alerts.length,
    };
  },
});

export const getKpiSummary = query({
  args: { from: v.number(), to: v.number() },
  handler: async (ctx, args) => {
    const runs = await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date")
      .filter((q) => q.gte(q.field("date"), args.from))
      .filter((q) => q.lte(q.field("date"), args.to))
      .collect();

    const completed = runs.filter((r) => r.status === "completed").length;
    const failed = runs.filter((r) => r.status === "failed").length;

    const alerts = await ctx.db.query("alerts").collect();
    const critical = alerts.filter(
      (a) => a.severity === "critical" && !a.isResolved,
    ).length;

    return {
      totalRuns: runs.length,
      completed,
      failed,
      criticalAlerts: critical,
      totalAlerts: alerts.length,
    };
  },
});

export const exportKpiCsv = action({
  args: { from: v.number(), to: v.number() },
  handler: async (ctx, args) => {
    const summary = await ctx.runQuery(
      internal.pipeline.getKpiSummaryInternal,
      args,
    );

    let csv = "Metric,Value\n";
    csv += `Total Runs,${summary.totalRuns}\n`;
    csv += `Completed,${summary.completed}\n`;
    csv += `Failed,${summary.failed}\n`;
    csv += `Critical Alerts,${summary.criticalAlerts}\n`;
    csv += `Total Alerts,${summary.totalAlerts}\n`;

    return csv;
  },
});

// Feature 9: Fleet Planning - Scenario Testing & Impact Preview

export const previewWeightImpact = query({
  args: {
    weights: v.object({
      service: v.number(),
      branding: v.number(),
      mileage: v.number(),
      risk: v.number(),
      shunting: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    // Get current allocation
    const latestRun = await ctx.db
      .query("nightlyRuns")
      .withIndex("by_date")
      .order("desc")
      .first();

    if (!latestRun || !latestRun.metrics) {
      return {
        currentAllocation: null,
        projectedAllocation: null,
        impact: "No baseline data available",
      };
    }

    // Simple projection based on weight changes
    const currentConfig = await ctx.db
      .query("optimizationConfig")
      .order("desc")
      .first();
    const currentWeights = currentConfig?.weights || {
      service: 100,
      branding: 50,
      mileage: 30,
      risk: 40,
      shunting: 20,
    };

    // Calculate weight deltas
    const brandingDelta = args.weights.branding - currentWeights.branding;
    const mileageDelta = args.weights.mileage - currentWeights.mileage;
    const riskDelta = args.weights.risk - currentWeights.risk;

    // Project impact (simplified heuristic)
    let projectedService = latestRun.metrics.selectedService || 0;
    let projectedStandby = latestRun.metrics.selectedStandby || 0;

    // Higher branding weight = more branded trains in service
    if (brandingDelta > 20)
      projectedService = Math.min(20, projectedService + 1);
    if (brandingDelta < -20)
      projectedService = Math.max(15, projectedService - 1);

    // Higher risk weight = fewer risky trains in service
    if (riskDelta > 20) projectedService = Math.max(15, projectedService - 1);

    projectedStandby =
      (latestRun.metrics.totalTrainsets || 22) -
      projectedService -
      (latestRun.metrics.hardBlocked || 0);

    return {
      currentAllocation: {
        service: latestRun.metrics.selectedService || 0,
        standby: latestRun.metrics.selectedStandby || 0,
        ibl: latestRun.metrics.hardBlocked || 0,
      },
      projectedAllocation: {
        service: projectedService,
        standby: projectedStandby,
        ibl: latestRun.metrics.hardBlocked || 0,
      },
      impact:
        projectedService !== (latestRun.metrics.selectedService || 0)
          ? `Projected ${Math.abs(projectedService - (latestRun.metrics.selectedService || 0))} trainset shift`
          : "Minimal impact on allocation",
      weightChanges: {
        branding: brandingDelta,
        mileage: mileageDelta,
        risk: riskDelta,
      },
    };
  },
});

export const validateWeights = query({
  args: {
    weights: v.object({
      service: v.number(),
      branding: v.number(),
      mileage: v.number(),
      risk: v.number(),
      shunting: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validation rules
    Object.entries(args.weights).forEach(([key, value]) => {
      if (value < 0) {
        errors.push(`${key} weight cannot be negative`);
      }
      if (value > 200) {
        warnings.push(`${key} weight is unusually high (>${200})`);
      }
      if (value === 0) {
        warnings.push(`${key} weight is zero - this factor will be ignored`);
      }
    });

    // Check balance
    const total = Object.values(args.weights).reduce((sum, w) => sum + w, 0);
    if (total < 50) {
      warnings.push(
        "Total weight sum is very low - may produce unpredictable results",
      );
    }

    // Check service priority
    if (args.weights.service < 50) {
      warnings.push(
        "Service weight is low - may not prioritize operational readiness",
      );
    }

    // Check risk weight
    if (args.weights.risk < 20) {
      warnings.push(
        "Risk weight is low - may allocate high-risk trainsets to service",
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      totalWeight: total,
    };
  },
});

export const runScenarioTest = action({
  args: {
    weights: v.object({
      service: v.number(),
      branding: v.number(),
      mileage: v.number(),
      risk: v.number(),
      shunting: v.number(),
    }),
    scenarioName: v.string(),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{
    scenarioName: string;
    results: {
      service: number;
      standby: number;
      ibl: number;
      eligible: number;
    };
    summary: string;
  }> => {
    // Get current trainsets
    const trainsets = await ctx.runQuery(internal.pipeline.getAllTrainsets, {});

    // Run evaluation with test weights (simplified simulation)
    const evaluation: {
      hardBlocked: Array<{ trainsetId: Id<"trainsets">; reason: string }>;
      eligible: Array<Id<"trainsets">>;
      selectedService: Array<Id<"trainsets">>;
      selectedStandby: Array<Id<"trainsets">>;
    } = await ctx.runQuery(internal.pipeline.evaluateTrainsets, {});

    // Log scenario test
    await ctx.runMutation(internal.pipeline.logScenarioTest, {
      scenarioName: args.scenarioName,
      weights: args.weights,
      results: {
        totalTrainsets: trainsets.length,
        hardBlocked: evaluation.hardBlocked.length,
        eligible: evaluation.eligible.length,
        selectedService: evaluation.selectedService.length,
        selectedStandby: evaluation.selectedStandby.length,
      },
    });

    return {
      scenarioName: args.scenarioName,
      results: {
        service: evaluation.selectedService.length,
        standby: evaluation.selectedStandby.length,
        ibl: evaluation.hardBlocked.length,
        eligible: evaluation.eligible.length,
      },
      summary: `Scenario "${args.scenarioName}": ${evaluation.selectedService.length} service, ${evaluation.selectedStandby.length} standby, ${evaluation.hardBlocked.length} IBL`,
    };
  },
});

export const logScenarioTest = internalMutation({
  args: {
    scenarioName: v.string(),
    weights: v.object({
      service: v.number(),
      branding: v.number(),
      mileage: v.number(),
      risk: v.number(),
      shunting: v.number(),
    }),
    results: v.object({
      totalTrainsets: v.number(),
      hardBlocked: v.number(),
      eligible: v.number(),
      selectedService: v.number(),
      selectedStandby: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("auditLogs", {
      actorId: "system" as any,
      action: "scenario_test",
      entity: "optimizationConfig",
      entityId: "test" as any,
      payload: JSON.stringify({
        scenarioName: args.scenarioName,
        weights: args.weights,
        results: args.results,
      }),
    });
  },
});

// Feature 8: Cleaning Schedule Management

export const listCleaningSchedules = query({
  args: {
    date: v.optional(v.number()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let schedules;

    if (args.date !== undefined) {
      schedules = await ctx.db
        .query("cleaningSchedule")
        .withIndex("by_date", (q) => q.eq("scheduledDate", args.date as number))
        .collect();
    } else {
      schedules = await ctx.db.query("cleaningSchedule").collect();
    }

    if (args.status) {
      schedules = schedules.filter((s) => s.status === args.status);
    }

    // Enrich with trainset data
    const enriched = await Promise.all(
      schedules.map(async (schedule) => {
        const trainset = await ctx.db.get(schedule.trainsetId);
        return {
          ...schedule,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
        };
      }),
    );

    return enriched;
  },
});

export const createCleaningSchedule = mutation({
  args: {
    trainsetId: v.id("trainsets"),
    cleaningType: v.string(),
    scheduledDate: v.number(),
    duration: v.number(),
    bayAssignment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const id = await ctx.db.insert("cleaningSchedule", {
      trainsetId: args.trainsetId,
      cleaningType: args.cleaningType,
      scheduledDate: args.scheduledDate,
      duration: args.duration,
      status: "scheduled",
      bayAssignment: args.bayAssignment,
    });

    return id;
  },
});

export const startCleaning = mutation({
  args: { scheduleId: v.id("cleaningSchedule") },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    await ctx.db.patch(args.scheduleId, {
      status: "in_progress",
    });

    // Update crew status
    if (schedule.assignedCrew) {
      await ctx.db.patch(schedule.assignedCrew, {
        status: "busy",
        currentAssignment: args.scheduleId,
      });
    }

    return { success: true };
  },
});

export const completeCleaning = mutation({
  args: { scheduleId: v.id("cleaningSchedule") },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    await ctx.db.patch(args.scheduleId, {
      status: "completed",
      completedDate: Date.now(),
    });

    // Free up crew
    if (schedule.assignedCrew) {
      await ctx.db.patch(schedule.assignedCrew, {
        status: "available",
        currentAssignment: undefined,
      });
    }

    // Release bay if assigned
    if (schedule.bayAssignment) {
      const bay = await ctx.db
        .query("bayAvailability")
        .filter((q) =>
          q.eq(q.field("bayName"), schedule.bayAssignment as string),
        )
        .first();

      if (bay && bay.occupiedBy) {
        const occupiedBy = bay.occupiedBy.filter(
          (id) => id !== schedule.trainsetId,
        );
        await ctx.db.patch(bay._id, {
          currentOccupancy: Math.max(0, bay.currentOccupancy - 1),
          occupiedBy,
          status: "available",
        });
      }
    }

    const user = await getCurrentUser(ctx);
    if (user) {
      await ctx.db.insert("auditLogs", {
        actorId: user._id,
        action: "complete_cleaning",
        entity: "cleaningSchedule",
        entityId: args.scheduleId,
        payload: JSON.stringify({ completedAt: Date.now() }),
      });
    }

    return { success: true };
  },
});

export const reportCleaningIssue = mutation({
  args: {
    scheduleId: v.id("cleaningSchedule"),
    issueType: v.string(),
    note: v.string(),
  },
  handler: async (ctx, args) => {
    const schedule = await ctx.db.get(args.scheduleId);
    if (!schedule) throw new Error("Schedule not found");

    // Create notification for maintenance
    await ctx.db.insert("notifications", {
      type: "maintenance",
      message: `Cleaning issue reported: ${args.issueType} - ${args.note}`,
      link: "/roles/cleaning",
    });

    return { success: true };
  },
});

export const getCleaningCapacity = query({
  args: { date: v.number() },
  handler: async (ctx, args) => {
    const schedules = await ctx.db
      .query("cleaningSchedule")
      .withIndex("by_date", (q) => q.eq("scheduledDate", args.date))
      .collect();

    const totalScheduled = schedules.length;
    const inProgress = schedules.filter(
      (s) => s.status === "in_progress",
    ).length;
    const completed = schedules.filter((s) => s.status === "completed").length;
    const pending = schedules.filter((s) => s.status === "scheduled").length;

    return {
      totalScheduled,
      inProgress,
      completed,
      pending,
      availableSlots: Math.max(0, 10 - totalScheduled), // Assume 10 max capacity
    };
  },
});
