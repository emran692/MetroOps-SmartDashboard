import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Run nightly allocation at 21:00 (9 PM) every day
// Note: Convex cron runs in UTC. Adjust the hour based on your deployment timezone.
// For Asia/Kolkata (UTC+5:30), 21:00 IST = 15:30 UTC
crons.cron(
  "nightly-allocation",
  "30 15 * * *", // 15:30 UTC = 21:00 IST
  internal.pipeline.runNightly,
  {},
);

export default crons;
