import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { Infer, v } from "convex/values";



// default user roles. can add / remove based on the project as needed
export const ROLES = {
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.SUPERADMIN),
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

// Trainset status types
export const TRAINSET_STATUS = {
  SERVICE: "service",
  STANDBY: "standby",
  IBL: "ibl",
} as const;

export const trainsetStatusValidator = v.union(
  v.literal(TRAINSET_STATUS.SERVICE),
  v.literal(TRAINSET_STATUS.STANDBY),
  v.literal(TRAINSET_STATUS.IBL),
);

// Job card priority levels
export const JOB_PRIORITY = {
  CRITICAL: "critical",
  MAJOR: "major",
  MINOR: "minor",
} as const;

export const jobPriorityValidator = v.union(
  v.literal(JOB_PRIORITY.CRITICAL),
  v.literal(JOB_PRIORITY.MAJOR),
  v.literal(JOB_PRIORITY.MINOR),
);

// Certificate types
export const CERT_TYPE = {
  ROLLING_STOCK: "rolling_stock",
  SIGNALLING: "signalling",
  TELECOM: "telecom",
  HVAC: "hvac",
  BRAKES: "brakes",
  DOORS: "doors",
} as const;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // Trainsets - Core fleet data
    trainsets: defineTable({
      trainsetNumber: v.string(), // e.g., "T-01", "T-02"
      currentStatus: trainsetStatusValidator,
      totalMileage: v.number(), // Total kilometers traveled
      lastServiceDate: v.optional(v.number()),
      brandingCampaign: v.optional(v.string()), // Active advertising campaign
      brandingHoursThisMonth: v.optional(v.number()),
      brandingTargetHours: v.optional(v.number()),
      bayPosition: v.optional(v.string()), // Current depot bay location
      notes: v.optional(v.string()),
      failureRisk: v.optional(v.number()), // 0-100 risk score
    })
      .index("by_trainset_number", ["trainsetNumber"])
      .index("by_status", ["currentStatus"]),

    // Fitness Certificates
    fitnessCertificates: defineTable({
      trainsetId: v.id("trainsets"),
      certificateType: v.string(), // rolling_stock, signalling, telecom, hvac, brakes, doors
      issuedBy: v.string(), // Department name
      issueDate: v.number(),
      expiryDate: v.number(),
      isValid: v.boolean(),
      certificateNumber: v.string(),
      fileId: v.optional(v.id("_storage")), // Uploaded certificate document
      previousVersions: v.optional(
        v.array(
          v.object({
            expiryDate: v.number(),
            certificateNumber: v.string(),
            renewedAt: v.number(),
            renewedBy: v.id("users"),
          }),
        ),
      ),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_expiry", ["expiryDate"]),

    // Job Cards (from Maximo)
    jobCards: defineTable({
      trainsetId: v.id("trainsets"),
      jobCardNumber: v.string(),
      priority: jobPriorityValidator,
      description: v.string(),
      status: v.string(), // open, in_progress, completed
      createdDate: v.number(),
      estimatedCompletionDate: v.optional(v.number()),
      actualCompletionDate: v.optional(v.number()),
      assignedTo: v.optional(v.string()),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_status", ["status"]),

    // Daily Induction Decisions
    inductionDecisions: defineTable({
      date: v.number(), // Date of the decision (midnight timestamp)
      trainsetId: v.id("trainsets"),
      allocatedStatus: trainsetStatusValidator,
      bayPosition: v.optional(v.string()),
      scheduledDeparture: v.optional(v.string()),
      reasoning: v.string(), // Why this decision was made
      overrideReason: v.optional(v.string()), // If OCC overrode the system
      decidedBy: v.optional(v.id("users")),
      isSystemGenerated: v.boolean(),
      approved: v.optional(v.boolean()),
      approvedBy: v.optional(v.id("users")),
      approvedAt: v.optional(v.number()),
      overridden: v.optional(v.boolean()),
    })
      .index("by_date", ["date"])
      .index("by_trainset", ["trainsetId"]),

    // Cleaning Schedule
    cleaningSchedule: defineTable({
      trainsetId: v.id("trainsets"),
      cleaningType: v.string(), // daily, deep, special
      scheduledDate: v.number(),
      duration: v.number(), // minutes
      status: v.string(), // scheduled, in_progress, completed, cancelled
      completedDate: v.optional(v.number()),
      bayAssignment: v.optional(v.string()),
      assignedCrew: v.optional(v.id("cleaningCrew")),
      assignedBy: v.optional(v.id("users")),
      notes: v.optional(v.string()),
      cancelledReason: v.optional(v.string()),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_date", ["scheduledDate"])
      .index("by_crew", ["assignedCrew"])
      .index("by_status", ["status"]),

    // Cleaning Crew
    cleaningCrew: defineTable({
      name: v.string(),
      teamLead: v.string(),
      memberCount: v.number(),
      specialization: v.string(), // daily, deep, special
      status: v.string(), // available, busy, off_duty
      currentAssignment: v.optional(v.id("cleaningSchedule")),
    }).index("by_status", ["status"]),

    // Bay Availability
    bayAvailability: defineTable({
      bayName: v.string(),
      bayType: v.string(), // cleaning, maintenance, storage
      capacity: v.number(), // max trainsets
      currentOccupancy: v.number(),
      status: v.string(), // available, occupied, maintenance
      occupiedBy: v.optional(v.array(v.id("trainsets"))),
      reservedUntil: v.optional(v.number()),
    }).index("by_type", ["bayType"]),

    // Mileage Log
    mileageLog: defineTable({
      trainsetId: v.id("trainsets"),
      date: v.number(),
      dailyMileage: v.number(),
      serviceHours: v.number(),
      tripCount: v.number(),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_date", ["date"]),

    // System Alerts
    alerts: defineTable({
      trainsetId: v.optional(v.id("trainsets")),
      alertType: v.string(), // certificate_expiry, job_card_critical, branding_shortfall, etc.
      severity: v.string(), // critical, warning, info
      message: v.string(),
      isResolved: v.boolean(),
      resolvedDate: v.optional(v.number()),
      resolvedBy: v.optional(v.id("users")),
      assignedTo: v.optional(v.id("users")),
      assignedAt: v.optional(v.number()),
      status: v.optional(v.string()), // open, assigned, in_progress, pending_verification, resolved
      dueDate: v.optional(v.number()),
      resolutionNotes: v.optional(v.string()),
      resolutionProof: v.optional(v.array(v.id("_storage"))), // Photos/documents
      correctiveAction: v.optional(v.string()),
      verifiedBy: v.optional(v.id("users")),
      verifiedAt: v.optional(v.number()),
      escalated: v.optional(v.boolean()),
      escalatedAt: v.optional(v.number()),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_severity", ["severity"])
      .index("by_status", ["status"])
      .index("by_assigned", ["assignedTo"]),

    // Nightly Run Tracking
    nightlyRuns: defineTable({
      date: v.number(), // UTC midnight timestamp for the day
      status: v.string(), // "pending" | "in_progress" | "completed" | "failed"
      checkpoints: v.array(
        v.object({
          time: v.number(),
          label: v.string(),
          details: v.optional(v.string()),
        }),
      ),
      summary: v.optional(v.string()),
      errors: v.optional(v.array(v.string())),
      metrics: v.optional(
        v.object({
          serviceEligible: v.optional(v.number()),
          hardBlocked: v.optional(v.number()),
          selectedService: v.optional(v.number()),
          selectedStandby: v.optional(v.number()),
          totalTrainsets: v.optional(v.number()),
        }),
      ),
    }).index("by_date", ["date"]),

    // Audit Logs
    auditLogs: defineTable({
      actorId: v.id("users"),
      action: v.string(),
      entity: v.string(),
      entityId: v.optional(v.string()),
      payload: v.string(), // JSON stringified
    })
      .index("by_action", ["action"])
      .index("by_entity", ["entity"]),

    // Approvals
    approvals: defineTable({
      date: v.number(),
      approvedBy: v.id("users"),
      approvedAt: v.number(),
      comment: v.optional(v.string()),
      pinMasked: v.optional(v.string()),
    }).index("by_date", ["date"]),

    // Shunting Plans
    shuntingPlans: defineTable({
      date: v.number(),
      createdBy: v.id("users"),
      status: v.string(), // pending, in_progress, completed, issues
      signedOffBy: v.optional(v.id("users")),
      signedOffAt: v.optional(v.number()),
      note: v.optional(v.string()),
    }).index("by_date", ["date"]),

    // Shunting Steps
    shuntingSteps: defineTable({
      planId: v.id("shuntingPlans"),
      order: v.number(),
      trainsetId: v.id("trainsets"),
      from: v.string(),
      to: v.string(),
      distance: v.number(),
      status: v.string(), // pending, in_progress, done, issue
      startedAt: v.optional(v.number()),
      completedAt: v.optional(v.number()),
      issueType: v.optional(v.string()),
      issueNote: v.optional(v.string()),
    }).index("by_plan_and_order", ["planId", "order"]),

    // Maintenance Inspections
    maintenanceInspections: defineTable({
      trainsetId: v.id("trainsets"),
      alertId: v.optional(v.id("alerts")),
      status: v.string(), // scheduled, acknowledged, in_progress, completed, cancelled
      scheduledDate: v.optional(v.number()),
      assignedTo: v.optional(v.id("users")),
      assignedAt: v.optional(v.number()),
      priority: v.optional(v.string()), // critical, high, medium, low
      estimatedDuration: v.optional(v.number()), // minutes
      checklist: v.array(
        v.object({
          label: v.string(),
          done: v.boolean(),
        }),
      ),
      report: v.optional(v.string()),
      photos: v.optional(v.array(v.id("_storage"))),
      findings: v.optional(v.string()),
      recommendations: v.optional(v.string()),
      startedAt: v.optional(v.number()),
      completedAt: v.optional(v.number()),
      createdBy: v.id("users"),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_assigned", ["assignedTo"])
      .index("by_status", ["status"])
      .index("by_scheduled_date", ["scheduledDate"]),

    // Branding Reports
    brandingReports: defineTable({
      date: v.number(),
      csv: v.string(),
      summary: v.string(),
    }).index("by_date", ["date"]),

    // Optimization Config
    optimizationConfig: defineTable({
      updatedBy: v.id("users"),
      updatedAt: v.number(),
      weights: v.object({
        service: v.number(),
        branding: v.number(),
        mileage: v.number(),
        risk: v.number(),
        shunting: v.number(),
      }),
    }),

    // SOP Rules
    sopRules: defineTable({
      code: v.string(),
      name: v.string(),
      active: v.boolean(),
      details: v.string(),
    }).index("by_code", ["code"]),

    // Notifications
    notifications: defineTable({
      type: v.string(), // depot, maintenance, branding, occ
      message: v.string(),
      link: v.optional(v.string()),
      seenBy: v.optional(v.array(v.id("users"))),
    }).index("by_type", ["type"]),

    // Branding Campaigns
    brandingCampaigns: defineTable({
      name: v.string(),
      advertiserName: v.string(),
      trainsetId: v.id("trainsets"),
      startDate: v.number(),
      endDate: v.number(),
      targetHoursPerMonth: v.number(),
      currentHours: v.number(),
      penaltyRatePerHour: v.number(),
      bonusRatePerHour: v.number(),
      status: v.string(), // active, completed, cancelled
      createdBy: v.id("users"),
    })
      .index("by_trainset", ["trainsetId"])
      .index("by_status", ["status"]),

    // Branding Alerts
    brandingAlerts: defineTable({
      campaignId: v.id("brandingCampaigns"),
      type: v.string(), // shortfall, at_risk, exceeded
      severity: v.string(), // info, warning, critical
      message: v.string(),
      createdBy: v.id("users"),
      acknowledgedBy: v.optional(v.id("users")),
      acknowledgedAt: v.optional(v.number()),
      escalatedToOCC: v.boolean(),
    }).index("by_campaign", ["campaignId"]),

    // Branding Communications
    brandingCommunications: defineTable({
      campaignId: v.id("brandingCampaigns"),
      type: v.string(), // email, occ_request, meeting, call
      recipient: v.string(),
      subject: v.string(),
      body: v.string(),
      sentAt: v.number(),
      sentBy: v.id("users"),
    }).index("by_campaign", ["campaignId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
