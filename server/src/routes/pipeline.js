import express from "express";
import mongoose from "mongoose";
import Candidate from "../models/Candidate.js";
import Recruiter from "../models/Recruiter.js";
import { scrapeLinkedIn, setupLinkedInSession, scrapeLinkedInUrl } from "../services/linkedinService.js";
import { checkReplies } from "../services/imapService.js";
import Outreach from "../models/Outreach.js";
import ScrapeLog from "../models/ScrapeLog.js";

const router = express.Router();

// Surfaces scrape health so selector drift or repeated failures don't go unnoticed.
router.get("/scrape-logs", async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const rows = await ScrapeLog.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json(rows);
});

router.post("/linkedin/session", async (_, res) => {
  try {
    const file = await setupLinkedInSession();
    res.json({ ok: true, file });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

import IngestionService from "../services/ingestionService.js";

router.post("/scrape", async (req, res) => {
  try {
    const { candidateId, role, candidateObj } = req.body;
    let targetRole = role || candidateObj?.primaryRole || "Senior Java Developer";

    const stats = await IngestionService.runLiveKeywordScraper(targetRole, { limit: 5 });
    const recruiters = stats.recruiters || [];

    res.json({ count: recruiters.length, recruiters });
  } catch (e) {
    console.error("Scrape route error:", e.message);
    res.status(500).json({ error: e.message });
  }
});

router.post("/scrape-url", async (req, res) => {
  try {
    const { searchUrl, pageContent, targetRole, candidateId } = req.body;
    const rows = await scrapeLinkedInUrl(searchUrl, pageContent, targetRole || "Senior Java Developer");
    const all = [];

    if (mongoose.connection.readyState === 1 && candidateId) {
      for (const row of rows) {
        const exists = await Recruiter.findOne({ recruiterEmail: row.recruiterEmail, candidate: candidateId });
        if (!exists) {
          const saved = await Recruiter.create({ ...row, candidate: candidateId, source: "linkedin_scrape" });
          all.push(saved);
        } else {
          all.push(exists);
        }
      }
    } else {
      for (const row of rows) {
        all.push({
          _id: "rec_url_" + Math.random().toString(36).substr(2, 9),
          ...row
        });
      }
    }

    res.json({ count: all.length, recruiters: all });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/replies", async (_, res) => {
  try {
    const emails = await checkReplies();
    const result = await Outreach.updateMany(
      { recruiterEmail: { $in: emails } },
      { $set: { replied: true } }
    );
    res.json({ emails, matched: result.modifiedCount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/batch", async (req, res) => {
  const candidates = await Candidate.find();
  const summary = [];

  for (const candidate of candidates) {
    const roles = candidate.searchRoles?.length ? candidate.searchRoles : [candidate.primaryRole];
    let count = 0;
    const errors = [];

    for (const role of roles) {
      try {
        const rows = await scrapeLinkedIn(role, candidate.exclusionKeywords || [], 6, candidate._id);
        for (const row of rows) {
          const exists = await Recruiter.findOne({ recruiterEmail: row.recruiterEmail, candidate: candidate._id });
          if (!exists) {
            await Recruiter.create({ ...row, candidate: candidate._id, source: "linkedin_scrape" });
            count++;
          }
        }
      } catch (roleErr) {
        errors.push({ role, error: roleErr.message });
      }
    }

    summary.push({ candidate: candidate.name, scraped: count, errors });
  }

  res.json({ summary });
});

export default router;
