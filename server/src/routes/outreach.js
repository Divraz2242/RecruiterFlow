import express from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import Recruiter from "../models/Recruiter.js";
import Candidate from "../models/Candidate.js";
import { sendOutreach, sendFollowups, sendSingleFollowup } from "../services/emailService.js";
import { extractResumeText, generateTailoredContent, buildResumeDocx } from "../services/aiService.js";

const router = express.Router();

const sendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Outreach send rate limit reached for this hour." }
});

router.get("/", async (_, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);
    const Outreach = (await import("../models/Outreach.js")).default;
    res.json(await Outreach.find()
      .populate("candidate", "name primaryRole")
      .sort({ timestamp: -1 }));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/followups", async (_, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);
    const Outreach = (await import("../models/Outreach.js")).default;
    const records = await Outreach.find({
      $or: [
        { followupCount: { $gt: 0 } },
        { status: "followup_sent" },
        { "followupHistory.0": { $exists: true } }
      ]
    })
      .populate("candidate", "name primaryRole email")
      .populate("recruiter", "recruiterName company role emailSentStatus")
      .sort({ lastFollowupAt: -1, updatedAt: -1 });
    res.json(records);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/followups/reset", async (req, res) => {
  try {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (isDbConnected) {
      const Outreach = (await import("../models/Outreach.js")).default;
      const Recruiter = (await import("../models/Recruiter.js")).default;
      const { recruiterId } = req.body || {};

      if (recruiterId) {
        await Outreach.updateMany(
          { recruiter: recruiterId },
          { $set: { followupCount: 0, lastFollowupAt: null, followupHistory: [] } }
        );
        await Recruiter.findByIdAndUpdate(recruiterId, {
          emailSentStatus: "sent"
        }).catch(() => null);
      } else {
        await Outreach.updateMany(
          {},
          { $set: { followupCount: 0, lastFollowupAt: null, followupHistory: [] } }
        );
        await Recruiter.updateMany(
          { emailSentStatus: "followup_sent" },
          { $set: { emailSentStatus: "sent" } }
        ).catch(() => null);
      }
    }
    res.json({ success: true, message: "Follow-up counters reset to zero." });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/export.csv", async (_req, res) => {
  try {
    const { default: Outreach } = await import("../models/Outreach.js");
    const rows = await Outreach.find().populate("candidate", "name primaryRole").sort({ timestamp: -1 });

    const header = ["Candidate", "Recruiter Email", "Role", "Status", "Subject", "Sent At", "Follow-ups", "Replied"];
    const escape = (v = "") => `"${String(v).replaceAll('"', '""')}"`;

    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push([
        r.candidateName, r.recruiterEmail, r.role, r.status, r.subject,
        new Date(r.timestamp).toISOString(), r.followupCount, r.replied ? "yes" : "no"
      ].map(escape).join(","));
    }

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=outreach.csv");
    res.send(lines.join("\n"));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Live / Test Outreach Send Endpoint
router.post("/send", sendLimiter, async (req, res) => {
  try {
    const { recruiterIds, candidateId, candidate: bodyCandidate, recruiter: bodyRecruiter, recruiters: bodyRecruiters, testMode = false } = req.body;
    const isDbConnected = mongoose.connection.readyState === 1;

    let candidate = null;
    if (bodyCandidate && typeof bodyCandidate === "object" && bodyCandidate.name) {
      candidate = bodyCandidate;
    } else if (isDbConnected && candidateId) {
      candidate = await Candidate.findById(candidateId).catch(() => null);
    }

    if (!candidate) {
      candidate = {
        _id: candidateId || "cand_adhrav",
        name: req.body.candidateName || "Adhrav Rai",
        email: req.body.candidateEmail || "adhrav.rai.dev@gmail.com",
        primaryRole: req.body.candidateRole || "Senior Java Developer",
        resumePath: req.body.resumePath || "uploads/Adhrav_Rai_Master_Resume.docx"
      };
    }

    let recruiters = [];
    if (Array.isArray(bodyRecruiters) && bodyRecruiters.length > 0) {
      recruiters = bodyRecruiters;
    } else if (bodyRecruiter && typeof bodyRecruiter === "object" && (bodyRecruiter.recruiterName || bodyRecruiter.recruiterEmail)) {
      recruiters = [bodyRecruiter];
    } else if (isDbConnected && Array.isArray(recruiterIds) && recruiterIds.length > 0) {
      recruiters = await Recruiter.find({ _id: { $in: recruiterIds } }).catch(() => []);
    }

    if (recruiters.length === 0) {
      recruiters = [{
        _id: recruiterIds?.[0] || "rec_divit",
        recruiterName: req.body.recruiterName || "Divit Razdan",
        recruiterEmail: req.body.recruiterEmail || "divitrazdan1999@gmail.com",
        company: req.body.company || "Stripe",
        role: req.body.role || candidate.primaryRole || "Senior Java Developer",
        jobDescription: req.body.jobDescription || "Seeking Senior Java Developer with Java 17, Spring Boot, AWS",
        postUrl: req.body.postUrl || "https://linkedin.com/posts/stripe-hiring"
      }];
    }

    const results = [];

    for (const recruiter of recruiters.slice(0, Number(process.env.DAILY_SEND_LIMIT || 50))) {
      const result = await sendOutreach({
        recruiter,
        candidate,
        resumePath: candidate.resumePath,
        testMode: req.body.testMode === true,
        userId: req.user?.id || "dev_admin"
      });
      results.push({ recruiter: recruiter.recruiterEmail, ...result });
      await new Promise(r => setTimeout(r, 1000));
    }

    res.json({ results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/followups", async (req, res) => {
  try {
    const userId = req.user?.id || "dev_admin";
    const count = await sendFollowups({
      days: Number(req.body.days || process.env.FOLLOWUP_DAYS || 7),
      targetRecruiters: req.body.recruiters || [],
      candidate: req.body.candidate || null,
      testMode: req.body.testMode ?? false,
      userId
    });
    res.json({ count });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/followup/single", async (req, res) => {
  try {
    const userId = req.user?.id || "dev_admin";
    const { recruiterId, recruiterEmail, recruiterName, candidate, candidateName, candidateEmail, role, customMessage, testMode = false } = req.body;
    const result = await sendSingleFollowup({
      recruiterId,
      recruiterEmail,
      recruiterName,
      candidate,
      candidateName,
      candidateEmail,
      role,
      customMessage,
      testMode,
      userId
    });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
