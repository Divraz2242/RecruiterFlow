import cron from "node-cron";
import Outreach from "../models/Outreach.js";
import { checkReplies } from "./imapService.js";
import { sendFollowups } from "./emailService.js";

/**
 * Automated jobs so reply-detection and follow-ups don't depend on someone
 * clicking a button in the dashboard. Both are safe to run repeatedly:
 * checkReplies() is idempotent (re-marks the same senders as replied) and
 * sendFollowups() only touches outreach rows that haven't been followed up yet.
 *
 * LIVE_MODE gates whether follow-ups actually send email or just log what
 * they would have sent — defaults to false (safe) so a fresh checkout never
 * emails real recruiters until someone deliberately turns it on.
 */
export function startScheduler() {
  if (process.env.ENABLE_SCHEDULER !== "true") {
    console.log("Scheduler disabled (set ENABLE_SCHEDULER=true in .env to enable).");
    return;
  }

  const replyCron = process.env.REPLY_SYNC_CRON || "0 */2 * * *"; // every 2 hours
  const followupCron = process.env.FOLLOWUP_CRON || "0 9 * * 1-5"; // 9am on weekdays
  const liveMode = process.env.LIVE_MODE === "true";

  cron.schedule(replyCron, async () => {
    try {
      const emails = await checkReplies();
      if (emails.length) {
        const result = await Outreach.updateMany(
          { recruiterEmail: { $in: emails } },
          { $set: { replied: true } }
        );
        console.log(`[scheduler] reply sync: ${result.modifiedCount} outreach record(s) marked replied.`);
      } else {
        console.log("[scheduler] reply sync: no new senders found.");
      }
    } catch (e) {
      console.error("[scheduler] reply sync failed:", e.message);
    }
  });

  cron.schedule(followupCron, async () => {
    try {
      const count = await sendFollowups(Number(process.env.FOLLOWUP_DAYS || 7), !liveMode);
      console.log(`[scheduler] follow-ups: ${count} sent (${liveMode ? "live" : "test mode"}).`);
    } catch (e) {
      console.error("[scheduler] follow-up run failed:", e.message);
    }
  });

  // Rolling 24-Hour Job & Recruiter Discovery Service Cron (Section 2, 5, 26)
  const discoveryIntervalMinutes = parseInt(process.env.RECRUITER_DISCOVERY_INTERVAL_MINUTES || "5", 10);
  const discoveryCron = `*/${Math.min(59, Math.max(1, discoveryIntervalMinutes))} * * * *`;

  cron.schedule(discoveryCron, async () => {
    try {
      const CandidateModule = await import("../models/Candidate.js");
      const Candidate = CandidateModule.default;
      const { JobDiscoveryService } = await import("./jobDiscoveryService.js");

      const candidates = await Candidate.find().limit(5);
      if (candidates.length) {
        for (const cand of candidates) {
          await JobDiscoveryService.runDiscoveryForCandidate(cand);
        }
        console.log(`[scheduler] Recruiter Discovery: executed 24h sweep for ${candidates.length} candidate(s).`);
      }
    } catch (e) {
      console.error("[scheduler] Recruiter Discovery run failed:", e.message);
    }
  });

  console.log(`Scheduler enabled — reply sync "${replyCron}", follow-ups "${followupCron}", discovery every ${discoveryIntervalMinutes}m ("${discoveryCron}").`);
}
