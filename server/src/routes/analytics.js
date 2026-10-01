import express from "express";
import Recruiter from "../models/Recruiter.js";
import Outreach from "../models/Outreach.js";

const router = express.Router();

router.get("/summary", async (_, res) => {
  const [recruiters, sent, replies, statuses] = await Promise.all([
    Recruiter.countDocuments(),
    Outreach.countDocuments({ status: "sent" }),
    Outreach.countDocuments({ replied: true }),
    Recruiter.aggregate([{ $group: { _id: "$emailSentStatus", count: { $sum: 1 } } }])
  ]);

  res.json({
    recruiterRecords: recruiters,
    emailsSent: sent,
    replies,
    replyRate: sent ? Number(((replies / sent) * 100).toFixed(1)) : 0,
    statuses
  });
});

export default router;
