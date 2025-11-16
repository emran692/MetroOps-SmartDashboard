import { mutation } from "./_generated/server";

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if data already exists
    const existing = await ctx.db.query("trainsets").first();
    if (existing) {
      return {
        message: "Data already seeded. Clear database first to re-seed.",
      };
    }

    // Create 25 trainsets with realistic distribution
    const trainsetIds = [];
    const brandingCampaigns = [
      { name: "Coca-Cola", train: 15, target: 200, current: 172 },
      { name: "Amazon", train: 8, target: 200, current: 215 },
      { name: "Flipkart", train: 22, target: 200, current: 192 },
    ];

    for (let i = 1; i <= 25; i++) {
      const trainsetNumber = `T-${i.toString().padStart(2, "0")}`;

      // Realistic status distribution: ~18 service, ~4 standby, ~3 IBL
      let currentStatus: "service" | "standby" | "ibl";
      if (i <= 18) {
        currentStatus = "service";
      } else if (i <= 22) {
        currentStatus = "standby";
      } else {
        currentStatus = "ibl";
      }

      // Check if this train has a branding campaign
      const brandingCampaign = brandingCampaigns.find((b) => b.train === i);

      // Realistic mileage distribution around 102,300 km average
      const avgMileage = 102300;
      const mileageVariance = Math.floor(Math.random() * 30000) - 15000;
      const totalMileage = avgMileage + mileageVariance;

      // Failure risk: most trains low (5-10%), some medium (15-20%), one high (23% for Train 09)
      let failureRisk = Math.floor(Math.random() * 6) + 5; // 5-10%
      if (i === 9) failureRisk = 23; // Train 09 has elevated risk
      if (i === 12) failureRisk = 8; // Train 12 is healthy but high mileage

      // Bay positions based on status
      let bayPosition: string;
      if (currentStatus === "service") {
        const line = Math.floor((i - 1) / 3) + 1;
        const pos = ((i - 1) % 3) + 1;
        bayPosition = `Stabling L${line}-P${pos}`;
      } else if (currentStatus === "standby") {
        const line = i <= 20 ? 1 : 2;
        const pos = i <= 20 ? i - 18 : i - 20;
        bayPosition = `Standby L${line}-P${pos}`;
      } else {
        bayPosition = `IBL Bay ${i - 22}`;
      }

      const trainsetId = await ctx.db.insert("trainsets", {
        trainsetNumber,
        currentStatus,
        totalMileage,
        brandingCampaign: brandingCampaign?.name,
        brandingTargetHours: brandingCampaign?.target,
        brandingHoursThisMonth: brandingCampaign?.current,
        bayPosition,
        failureRisk,
        notes:
          i === 9
            ? "Flagged for maintenance inspection - elevated failure risk"
            : "",
        lastServiceDate:
          Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000,
      });

      trainsetIds.push({ id: trainsetId, number: trainsetNumber });

      // Add fitness certificates with specific scenarios
      const certTypes = [
        "rolling_stock",
        "signalling",
        "telecom",
        "hvac",
        "brakes",
        "doors",
      ];
      const departments = [
        "RS Department",
        "S&T Department",
        "Telecom",
        "HVAC Team",
        "Brake Team",
        "Door Systems",
      ];
      const daysValid = [45, 23, 67, 12, 8, 34]; // Days until expiry for Train 15 scenario

      for (let j = 0; j < certTypes.length; j++) {
        let issueDate: number;
        let expiryDate: number;
        let isValid: boolean;

        if (i === 7 && certTypes[j] === "telecom") {
          // Train 07: Telecom certificate EXPIRED yesterday
          issueDate = Date.now() - 91 * 24 * 60 * 60 * 1000;
          expiryDate = Date.now() - 1 * 24 * 60 * 60 * 1000; // Expired yesterday
          isValid = false;
        } else if (i === 15) {
          // Train 15: Use specific days from operational flow
          issueDate = Date.now() - (90 - daysValid[j]) * 24 * 60 * 60 * 1000;
          expiryDate = Date.now() + daysValid[j] * 24 * 60 * 60 * 1000;
          isValid = true;
        } else {
          // Other trains: random but mostly valid
          const isExpiringSoon = Math.random() > 0.9;
          issueDate = isExpiringSoon
            ? Date.now() - 85 * 24 * 60 * 60 * 1000
            : Date.now() - Math.floor(Math.random() * 60) * 24 * 60 * 60 * 1000;
          expiryDate = isExpiringSoon
            ? Date.now() + 5 * 24 * 60 * 60 * 1000
            : issueDate + 90 * 24 * 60 * 60 * 1000;
          isValid = !isExpiringSoon || (isExpiringSoon && Math.random() > 0.3);
        }

        await ctx.db.insert("fitnessCertificates", {
          trainsetId,
          certificateType: certTypes[j],
          issuedBy: departments[j],
          issueDate,
          expiryDate,
          isValid,
          certificateNumber: `CERT-${trainsetNumber}-${certTypes[j].toUpperCase()}-${Math.floor(Math.random() * 9999)}`,
        });
      }

      // Add job cards based on specific scenarios from the operational flow
      if (i === 3) {
        // Train 03: Critical brake job (85% complete, finishing tonight)
        const createdDate = Date.now() - 2 * 24 * 60 * 60 * 1000; // Started 2 days ago
        await ctx.db.insert("jobCards", {
          trainsetId,
          jobCardNumber: "JC-45821",
          priority: "critical",
          description: "Brake pad replacement - all 4 bogies",
          status: "in_progress",
          createdDate,
          estimatedCompletionDate: Date.now() + 2 * 60 * 60 * 1000, // ~2 hours from now (22:45)
          assignedTo: "Mechanical Team B - Arun M.",
        });
      } else if (i === 7) {
        // Train 07: No job cards (but has expired cert)
        // Intentionally no job cards
      } else if (Math.random() > 0.6) {
        // Other trains: random job cards
        const priorities = ["critical", "major", "minor"];
        const descriptions = [
          "HVAC compressor maintenance",
          "Door sensor calibration",
          "CBTC antenna alignment",
          "Interior lighting repair",
          "Seat upholstery cleaning",
          "Pantograph inspection",
          "Wheel profile measurement",
        ];

        const numJobCards = Math.floor(Math.random() * 2) + 1;
        for (let k = 0; k < numJobCards; k++) {
          const priority =
            priorities[Math.floor(Math.random() * priorities.length)];
          const createdDate =
            Date.now() - Math.floor(Math.random() * 10) * 24 * 60 * 60 * 1000;

          await ctx.db.insert("jobCards", {
            trainsetId,
            jobCardNumber: `JC-${Math.floor(Math.random() * 99999)}`,
            priority: priority as any,
            description:
              descriptions[Math.floor(Math.random() * descriptions.length)],
            status: Math.random() > 0.3 ? "open" : "in_progress",
            createdDate,
            estimatedCompletionDate: createdDate + 48 * 60 * 60 * 1000,
            assignedTo: `Tech-${Math.floor(Math.random() * 20) + 1}`,
          });
        }
      }

      // Add mileage logs for last 30 days
      for (let d = 0; d < 30; d++) {
        const date = Date.now() - d * 24 * 60 * 60 * 1000;
        await ctx.db.insert("mileageLog", {
          trainsetId,
          date,
          dailyMileage: Math.floor(Math.random() * 300) + 100,
          serviceHours: Math.floor(Math.random() * 12) + 4,
          tripCount: Math.floor(Math.random() * 20) + 10,
        });
      }
    }

    // Create specific alerts matching operational flow scenarios
    const specificAlerts = [
      {
        trainsetNumber: "T-07",
        type: "certificate_expiry",
        severity: "critical",
        message: "Telecom fitness certificate expired yesterday - HARD BLOCK",
      },
      {
        trainsetNumber: "T-03",
        type: "job_card_critical",
        severity: "critical",
        message: "Critical brake pad replacement in progress (Job #45821)",
      },
      {
        trainsetNumber: "T-15",
        type: "branding_shortfall",
        severity: "warning",
        message:
          "Coca-Cola campaign 28 hours short of 200-hour target (3 days remaining)",
      },
      {
        trainsetNumber: "T-09",
        type: "failure_risk",
        severity: "warning",
        message:
          "Elevated failure risk detected (23%) - motor temp, battery voltage, high door cycles",
      },
      {
        trainsetNumber: "T-12",
        type: "mileage_imbalance",
        severity: "info",
        message:
          "Highest mileage in fleet (126,800 km vs 102,300 avg) - recommend rest day",
      },
      {
        trainsetNumber: "T-18",
        type: "cleaning_overdue",
        severity: "warning",
        message: "Deep cleaning overdue (8 days since last clean)",
      },
    ];

    for (const alert of specificAlerts) {
      const trainset = trainsetIds.find(
        (t) => t.number === alert.trainsetNumber,
      );
      if (trainset) {
        await ctx.db.insert("alerts", {
          trainsetId: trainset.id,
          alertType: alert.type,
          severity: alert.severity as any,
          message: `${alert.trainsetNumber}: ${alert.message}`,
          isResolved: false,
        });
      }
    }

    // Add a few more random alerts
    for (let i = 0; i < 3; i++) {
      const randomTrainset =
        trainsetIds[Math.floor(Math.random() * trainsetIds.length)];
      await ctx.db.insert("alerts", {
        trainsetId: randomTrainset.id,
        alertType: "maintenance_due",
        severity: "info",
        message: `${randomTrainset.number}: Preventive maintenance due within 7 days`,
        isResolved: false,
      });
    }

    // Create nightly runs for the past 7 days
    for (let d = 0; d < 7; d++) {
      const runDate = Date.now() - d * 24 * 60 * 60 * 1000;
      const midnight = new Date(runDate);
      midnight.setHours(0, 0, 0, 0);

      const status =
        d === 0 ? "completed" : Math.random() > 0.9 ? "failed" : "completed";

      const runId = await ctx.db.insert("nightlyRuns", {
        date: midnight.getTime(),
        status: status as any,
        checkpoints: [
          {
            time: midnight.getTime() + 1000,
            label: "Pipeline started",
            details: "Nightly allocation pipeline initiated",
          },
          {
            time: midnight.getTime() + 5000,
            label: "Data ingestion started",
            details: "Fetching trainsets, certificates, and job cards",
          },
          {
            time: midnight.getTime() + 10000,
            label: "Rules evaluation completed",
            details: "Evaluated SOP constraints and identified hard blocks",
          },
          {
            time: midnight.getTime() + 15000,
            label: "Optimization completed",
            details: `Selected 18 for service, 4 for standby`,
          },
          {
            time: midnight.getTime() + 20000,
            label: "Decisions written",
            details: "Induction decisions recorded for all trainsets",
          },
        ],
        errors: status === "failed" ? ["Simulated error for testing"] : [],
        summary:
          status === "completed"
            ? `Successfully allocated ${trainsetIds.length} trainsets`
            : undefined,
        metrics: {
          totalTrainsets: trainsetIds.length,
          hardBlocked: Math.floor(Math.random() * 3),
          serviceEligible: trainsetIds.length - Math.floor(Math.random() * 3),
          selectedService: 18,
          selectedStandby: 4,
        },
      });

      // Create induction decisions for this run
      const serviceCount = 18;
      const standbyCount = 4;

      for (let i = 0; i < trainsetIds.length; i++) {
        let allocatedStatus: "service" | "standby" | "ibl";
        let reasoning: string;

        if (i < serviceCount) {
          allocatedStatus = "service";
          reasoning =
            "Selected for passenger service based on fitness, priority, and optimization";
        } else if (i < serviceCount + standbyCount) {
          allocatedStatus = "standby";
          reasoning = "Allocated to standby reserve";
        } else {
          allocatedStatus = "ibl";
          reasoning = "Hard block: Maintenance required";
        }

        await ctx.db.insert("inductionDecisions", {
          date: midnight.getTime(),
          trainsetId: trainsetIds[i].id,
          allocatedStatus,
          reasoning,
          isSystemGenerated: true,
          approved: d > 0,
          approvedAt: d > 0 ? midnight.getTime() + 30000 : undefined,
        });
      }
    }

    // Create optimization config (will be updated by actual users later)
    await ctx.db.insert("optimizationConfig", {
      updatedBy: "system" as any,
      updatedAt: Date.now(),
      weights: {
        service: 100,
        branding: 50,
        mileage: 30,
        risk: 40,
        shunting: 20,
      },
    });

    // Create SOP rules
    const sopRules = [
      {
        code: "SOP-001",
        name: "Minimum Standby Reserve",
        active: true,
        details: "At least 4 trainsets must be in standby at all times",
      },
      {
        code: "SOP-002",
        name: "Certificate Validity",
        active: true,
        details:
          "All fitness certificates must be valid for service allocation",
      },
      {
        code: "SOP-003",
        name: "Critical Job Cards",
        active: true,
        details:
          "Trainsets with critical job cards cannot be allocated to service",
      },
      {
        code: "SOP-004",
        name: "Branding Priority",
        active: true,
        details:
          "Trainsets with active branding campaigns should be prioritized for service",
      },
    ];

    for (const rule of sopRules) {
      await ctx.db.insert("sopRules", rule);
    }

    // Create cleaning schedules for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 5; i++) {
      const randomTrainset =
        trainsetIds[Math.floor(Math.random() * trainsetIds.length)];
      await ctx.db.insert("cleaningSchedule", {
        trainsetId: randomTrainset.id,
        cleaningType: ["interior", "exterior", "deep_clean"][
          Math.floor(Math.random() * 3)
        ],
        scheduledDate: today.getTime(),
        duration: 120,
        status: ["scheduled", "in_progress", "completed"][
          Math.floor(Math.random() * 3)
        ] as any,
        bayAssignment: `Cleaning Bay ${i + 1}`,
        completedDate: Math.random() > 0.5 ? Date.now() : undefined,
      });
    }

    // Create maintenance inspections
    for (let i = 0; i < 3; i++) {
      const randomTrainset =
        trainsetIds[Math.floor(Math.random() * trainsetIds.length)];
      const statuses = ["acknowledged", "in_progress", "completed"];
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      await ctx.db.insert("maintenanceInspections", {
        trainsetId: randomTrainset.id,
        status: status as any,
        checklist: [
          { label: "Visual inspection", done: status === "completed" },
          { label: "Component check", done: status === "completed" },
          { label: "Calibration", done: status === "completed" },
          { label: "Safety test", done: status === "completed" },
        ],
        createdBy: "system" as any,
        startedAt: status !== "acknowledged" ? Date.now() - 3600000 : undefined,
        completedAt: status === "completed" ? Date.now() : undefined,
        report:
          status === "completed"
            ? "All systems checked and operational. Minor calibration adjustments made."
            : undefined,
      });
    }

    // Create notifications
    const notifications = [
      {
        type: "occ",
        message: "Daily allocation approved for today",
        link: "/roles/occ",
      },
      {
        type: "depot",
        message: "Shunting plan ready for execution",
        link: "/roles/depot",
      },
      {
        type: "maintenance",
        message: "3 inspections pending review",
        link: "/roles/maintenance",
      },
      {
        type: "branding",
        message: "2 campaigns at risk of missing SLA",
        link: "/roles/branding",
      },
    ];

    for (const notif of notifications) {
      await ctx.db.insert("notifications", {
        type: notif.type,
        message: notif.message,
        link: notif.link,
      });
    }

    return {
      message: `Successfully seeded ${trainsetIds.length} trainsets with complete operational data including nightly runs, decisions, schedules, and notifications`,
    };
  },
});

export const clearAllData = mutation({
  args: {},
  handler: async (ctx) => {
    // Get all tables to clear
    const tables = [
      "trainsets",
      "fitnessCertificates",
      "jobCards",
      "mileageLog",
      "alerts",
      "nightlyRuns",
      "inductionDecisions",
      "auditLogs",
      "approvals",
      "shuntingPlans",
      "shuntingSteps",
      "maintenanceInspections",
      "brandingReports",
      "brandingCampaigns",
      "brandingAlerts",
      "brandingCommunications",
      "optimizationConfig",
      "sopRules",
      "cleaningSchedule",
      "cleaningCrew",
      "bayAvailability",
      "notifications",
    ];

    let totalDeleted = 0;

    for (const tableName of tables) {
      const records = await ctx.db.query(tableName as any).collect();
      for (const record of records) {
        await ctx.db.delete(record._id);
        totalDeleted++;
      }
    }

    return {
      message: `Successfully cleared ${totalDeleted} records from ${tables.length} tables`,
      totalDeleted,
      tablesCleared: tables.length,
    };
  },
});
