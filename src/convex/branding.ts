import { v } from "convex/values";
import {
  mutation,
  query,
  action,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { getCurrentUser } from "./users";
import { Id } from "./_generated/dataModel";

// Campaign Management

export const createBrandingCampaign = mutation({
  args: {
    name: v.string(),
    advertiserName: v.string(),
    trainsetId: v.id("trainsets"),
    startDate: v.number(),
    endDate: v.number(),
    targetHoursPerMonth: v.number(),
    penaltyRatePerHour: v.number(),
    bonusRatePerHour: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Update trainset with campaign info
    await ctx.db.patch(args.trainsetId, {
      brandingCampaign: args.name,
      brandingTargetHours: args.targetHoursPerMonth,
      brandingHoursThisMonth: 0,
    });

    const campaignId = await ctx.db.insert("brandingCampaigns", {
      name: args.name,
      advertiserName: args.advertiserName,
      trainsetId: args.trainsetId,
      startDate: args.startDate,
      endDate: args.endDate,
      targetHoursPerMonth: args.targetHoursPerMonth,
      currentHours: 0,
      penaltyRatePerHour: args.penaltyRatePerHour,
      bonusRatePerHour: args.bonusRatePerHour,
      status: "active",
      createdBy: user._id,
    });

    return campaignId;
  },
});

export const updateBrandingCampaign = mutation({
  args: {
    campaignId: v.id("brandingCampaigns"),
    name: v.optional(v.string()),
    targetHoursPerMonth: v.optional(v.number()),
    penaltyRatePerHour: v.optional(v.number()),
    bonusRatePerHour: v.optional(v.number()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const { campaignId, ...updates } = args;
    await ctx.db.patch(campaignId, updates);

    return campaignId;
  },
});

export const listBrandingCampaigns = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let campaigns = await ctx.db.query("brandingCampaigns").collect();

    if (args.status) {
      campaigns = campaigns.filter((c) => c.status === args.status);
    }

    // Enrich with trainset data and calculate progress
    const enriched = await Promise.all(
      campaigns.map(async (campaign) => {
        const trainset = await ctx.db.get(campaign.trainsetId);
        const currentHours = trainset?.brandingHoursThisMonth || 0;
        const targetHours = campaign.targetHoursPerMonth;
        const progress = (currentHours / targetHours) * 100;

        // Calculate days remaining
        const now = Date.now();
        const daysRemaining = Math.ceil(
          (campaign.endDate - now) / (1000 * 60 * 60 * 24),
        );

        // Determine risk level
        const expectedProgress =
          ((now - campaign.startDate) /
            (campaign.endDate - campaign.startDate)) *
          100;
        const riskPercentage = Math.max(0, expectedProgress - progress);

        let riskLevel: "on_track" | "at_risk" | "critical" | "exceeded";
        if (progress >= 100) riskLevel = "exceeded";
        else if (riskPercentage > 20) riskLevel = "critical";
        else if (riskPercentage > 10) riskLevel = "at_risk";
        else riskLevel = "on_track";

        return {
          ...campaign,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
          currentHours,
          progress,
          daysRemaining,
          riskLevel,
          riskPercentage,
        };
      }),
    );

    return enriched;
  },
});

export const assignCampaignToTrainset = mutation({
  args: {
    campaignId: v.id("brandingCampaigns"),
    newTrainsetId: v.id("trainsets"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) throw new Error("Campaign not found");

    // Clear old trainset
    await ctx.db.patch(campaign.trainsetId, {
      brandingCampaign: undefined,
      brandingTargetHours: undefined,
      brandingHoursThisMonth: 0,
    });

    // Update new trainset
    await ctx.db.patch(args.newTrainsetId, {
      brandingCampaign: campaign.name,
      brandingTargetHours: campaign.targetHoursPerMonth,
      brandingHoursThisMonth: 0,
    });

    // Update campaign
    await ctx.db.patch(args.campaignId, {
      trainsetId: args.newTrainsetId,
      currentHours: 0,
    });

    return { success: true };
  },
});

export const deleteBrandingCampaign = mutation({
  args: { campaignId: v.id("brandingCampaigns") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) throw new Error("Campaign not found");

    // Clear trainset
    await ctx.db.patch(campaign.trainsetId, {
      brandingCampaign: undefined,
      brandingTargetHours: undefined,
      brandingHoursThisMonth: 0,
    });

    await ctx.db.delete(args.campaignId);
    return { success: true };
  },
});

// Alert Management

export const createBrandingAlert = mutation({
  args: {
    campaignId: v.id("brandingCampaigns"),
    type: v.string(),
    severity: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const alertId = await ctx.db.insert("brandingAlerts", {
      campaignId: args.campaignId,
      type: args.type,
      severity: args.severity,
      message: args.message,
      createdBy: user._id,
      escalatedToOCC: false,
    });

    return alertId;
  },
});

export const acknowledgeBrandingAlert = mutation({
  args: { alertId: v.id("brandingAlerts") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.alertId, {
      acknowledgedBy: user._id,
      acknowledgedAt: Date.now(),
    });

    return { success: true };
  },
});

export const listBrandingAlerts = query({
  args: { campaignId: v.optional(v.id("brandingCampaigns")) },
  handler: async (ctx, args) => {
    let alerts;

    if (args.campaignId) {
      alerts = await ctx.db
        .query("brandingAlerts")
        .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId!))
        .collect();
    } else {
      alerts = await ctx.db.query("brandingAlerts").collect();
    }

    // Filter unacknowledged alerts
    const activeAlerts = alerts.filter((a) => !a.acknowledgedAt);

    // Enrich with campaign data
    const enriched = await Promise.all(
      activeAlerts.map(async (alert) => {
        const campaign = await ctx.db.get(alert.campaignId);
        return {
          ...alert,
          campaignName: campaign?.name || "Unknown",
        };
      }),
    );

    return enriched;
  },
});

export const requestOCCPriority = mutation({
  args: {
    campaignId: v.id("brandingCampaigns"),
    urgency: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) throw new Error("Campaign not found");

    const trainset = await ctx.db.get(campaign.trainsetId);

    // Create notification for OCC
    await ctx.db.insert("notifications", {
      type: "occ",
      message: `BRANDING PRIORITY REQUEST: ${campaign.name} on ${trainset?.trainsetNumber} - ${args.urgency.toUpperCase()} - ${args.reason}`,
      link: `/roles/branding`,
    });

    // Update alert to mark as escalated
    const alerts = await ctx.db
      .query("brandingAlerts")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    for (const alert of alerts) {
      if (!alert.acknowledgedAt) {
        await ctx.db.patch(alert._id, { escalatedToOCC: true });
      }
    }

    // Log communication
    await ctx.db.insert("brandingCommunications", {
      campaignId: args.campaignId,
      type: "occ_request",
      recipient: "OCC Officer",
      subject: `Priority Request: ${campaign.name}`,
      body: `Urgency: ${args.urgency}\nReason: ${args.reason}`,
      sentAt: Date.now(),
      sentBy: user._id,
    });

    return { success: true };
  },
});

// Communication

export const sendAdvertiserEmail = action({
  args: {
    campaignId: v.id("brandingCampaigns"),
    subject: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const campaign = await ctx.runQuery(internal.branding.getCampaignInternal, {
      campaignId: args.campaignId,
    });

    if (!campaign) throw new Error("Campaign not found");

    // In production, integrate with email service (Resend, SendGrid, etc.)
    // For now, simulate email sending
    console.log(`Sending email to ${campaign.advertiserName}:`);
    console.log(`Subject: ${args.subject}`);
    console.log(`Body: ${args.body}`);

    // Log communication
    await ctx.runMutation(internal.branding.logCommunicationInternal, {
      campaignId: args.campaignId,
      type: "email",
      recipient: campaign.advertiserName,
      subject: args.subject,
      body: args.body,
    });

    return { success: true, message: "Email sent successfully" };
  },
});

export const getCampaignInternal = internalQuery({
  args: { campaignId: v.id("brandingCampaigns") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.campaignId);
  },
});

export const logCommunicationInternal = internalMutation({
  args: {
    campaignId: v.id("brandingCampaigns"),
    type: v.string(),
    recipient: v.string(),
    subject: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("brandingCommunications", {
      ...args,
      sentAt: Date.now(),
      sentBy: "system" as any,
    });
  },
});

export const listCommunications = query({
  args: { campaignId: v.id("brandingCampaigns") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("brandingCommunications")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .order("desc")
      .take(20);
  },
});

// Forecasting

export const forecastCampaignCompletion = query({
  args: { campaignId: v.id("brandingCampaigns") },
  handler: async (ctx, args) => {
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) return null;

    const trainset = await ctx.db.get(campaign.trainsetId);
    const currentHours = trainset?.brandingHoursThisMonth || 0;
    const targetHours = campaign.targetHoursPerMonth;
    const hoursNeeded = targetHours - currentHours;

    const now = Date.now();
    const daysRemaining = Math.ceil(
      (campaign.endDate - now) / (1000 * 60 * 60 * 24),
    );

    // Assume average 16 service hours per day
    const avgHoursPerServiceDay = 16;
    const serviceDaysNeeded = Math.ceil(hoursNeeded / avgHoursPerServiceDay);

    // Calculate probability based on historical service frequency
    const totalDays = Math.ceil(
      (campaign.endDate - campaign.startDate) / (1000 * 60 * 60 * 24),
    );
    const daysElapsed = totalDays - daysRemaining;
    const historicalServiceRate =
      daysElapsed > 0
        ? currentHours / (daysElapsed * avgHoursPerServiceDay)
        : 0.7;

    const expectedServiceDays = Math.floor(
      daysRemaining * historicalServiceRate,
    );
    const probability = Math.min(
      100,
      (expectedServiceDays / serviceDaysNeeded) * 100,
    );

    return {
      currentHours,
      targetHours,
      hoursNeeded,
      daysRemaining,
      serviceDaysNeeded,
      expectedServiceDays,
      probability: Math.round(probability),
      status:
        probability >= 90
          ? "likely"
          : probability >= 60
            ? "possible"
            : "unlikely",
    };
  },
});

export const runBrandingWhatIf = query({
  args: {
    campaignId: v.id("brandingCampaigns"),
    assumedServiceDays: v.number(),
    hoursPerDay: v.number(),
  },
  handler: async (ctx, args) => {
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) return null;

    const trainset = await ctx.db.get(campaign.trainsetId);
    const currentHours = trainset?.brandingHoursThisMonth || 0;
    const projectedHours =
      currentHours + args.assumedServiceDays * args.hoursPerDay;
    const targetHours = campaign.targetHoursPerMonth;

    const shortfall = Math.max(0, targetHours - projectedHours);
    const excess = Math.max(0, projectedHours - targetHours);

    const financialImpact =
      shortfall > 0
        ? -shortfall * campaign.penaltyRatePerHour
        : excess * campaign.bonusRatePerHour;

    return {
      currentHours,
      projectedHours,
      targetHours,
      shortfall,
      excess,
      financialImpact,
      meetsTarget: projectedHours >= targetHours,
    };
  },
});

export const suggestRecoveryPlan = query({
  args: { campaignId: v.id("brandingCampaigns") },
  handler: async (ctx, args) => {
    // Inline the forecast logic instead of calling handler
    const campaign = await ctx.db.get(args.campaignId);
    if (!campaign) {
      return { needsRecovery: false, suggestions: [] };
    }

    const trainset = await ctx.db.get(campaign.trainsetId);
    const currentHours = trainset?.brandingHoursThisMonth || 0;
    const targetHours = campaign.targetHoursPerMonth;
    const hoursNeeded = targetHours - currentHours;

    const now = Date.now();
    const daysRemaining = Math.ceil(
      (campaign.endDate - now) / (1000 * 60 * 60 * 24),
    );

    const avgHoursPerServiceDay = 16;
    const serviceDaysNeeded = Math.ceil(hoursNeeded / avgHoursPerServiceDay);

    const totalDays = Math.ceil(
      (campaign.endDate - campaign.startDate) / (1000 * 60 * 60 * 24),
    );
    const daysElapsed = totalDays - daysRemaining;
    const historicalServiceRate =
      daysElapsed > 0
        ? currentHours / (daysElapsed * avgHoursPerServiceDay)
        : 0.7;

    const expectedServiceDays = Math.floor(
      daysRemaining * historicalServiceRate,
    );
    const probability = Math.min(
      100,
      (expectedServiceDays / serviceDaysNeeded) * 100,
    );

    if (probability >= 90) {
      return { needsRecovery: false, suggestions: [] };
    }

    const suggestions = [];

    if (serviceDaysNeeded > expectedServiceDays) {
      suggestions.push({
        action: "Request OCC Priority",
        description: `Request priority allocation for ${serviceDaysNeeded - expectedServiceDays} additional service days`,
        impact: "High",
      });
    }

    if (hoursNeeded > 100) {
      suggestions.push({
        action: "Extend Contract",
        description: "Negotiate contract extension with advertiser",
        impact: "Medium",
      });
    }

    suggestions.push({
      action: "Increase Service Hours",
      description: "Request extended service hours (early start/late finish)",
      impact: "Medium",
    });

    return {
      needsRecovery: true,
      currentProbability: Math.round(probability),
      suggestions,
    };
  },
});

// Historical Analytics

export const getBrandingHistory = query({
  args: {
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    const campaigns = await ctx.db.query("brandingCampaigns").collect();

    const historicalCampaigns = campaigns.filter(
      (c) => c.startDate >= args.startDate && c.endDate <= args.endDate,
    );

    const enriched = await Promise.all(
      historicalCampaigns.map(async (campaign) => {
        const trainset = await ctx.db.get(campaign.trainsetId);
        const finalHours = campaign.currentHours;
        const targetMet = finalHours >= campaign.targetHoursPerMonth;
        const variance = finalHours - campaign.targetHoursPerMonth;
        const financialImpact =
          variance < 0
            ? variance * campaign.penaltyRatePerHour
            : variance * campaign.bonusRatePerHour;

        return {
          ...campaign,
          trainsetNumber: trainset?.trainsetNumber || "Unknown",
          finalHours,
          targetMet,
          variance,
          financialImpact,
        };
      }),
    );

    return enriched;
  },
});
