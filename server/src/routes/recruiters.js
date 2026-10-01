import express from "express";
import mongoose from "mongoose";
import Recruiter from "../models/Recruiter.js";
import { KEYWORD_MATRIX, getRoleConfigById } from "../config/keywordMatrix.js";
import IngestionService from "../services/ingestionService.js";
import { parseRecruiterFromText, parseLinkedInCSV } from "../utils/filters.js";

const router = express.Router();

// GET /api/recruiters/matrix - Exposes keyword mapping clusters and boolean query definitions
router.get("/matrix", (req, res) => {
  res.json({ success: true, matrix: KEYWORD_MATRIX });
});

// GET /api/recruiters - Paginated directory query supporting filters for roleId, status, and case-insensitive search
router.get("/", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);

    const filter = {};
    if (req.query.roleId) filter.targetRoleId = req.query.roleId;
    if (req.query.status) {
      filter.$or = [{ status: req.query.status }, { emailSentStatus: req.query.status }];
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search, "i");
      filter.$or = [
        { fullName: regex },
        { recruiterName: regex },
        { company: regex },
        { headline: regex },
        { email: regex },
        { recruiterEmail: regex }
      ];
    }

    const rows = await Recruiter.find(filter)
      .populate("candidate", "name primaryRole")
      .sort({ updatedAt: -1, createdAt: -1 });

    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/recruiters/ingest-live - Dispatches Pathway A live scraper worker
router.post("/ingest-live", async (req, res) => {
  try {
    const { roleId, candidateId, candidate, limit = 5 } = req.body;
    const roleConfig = getRoleConfigById(roleId || candidate?.primaryRole);

    const stats = await IngestionService.runLiveKeywordScraper(roleConfig.roleId || roleConfig.id || roleId, {
      candidateId,
      candidate,
      role: roleId || candidate?.primaryRole,
      limit: Number(limit) || 5
    });

    res.json({
      success: true,
      message: `Live LinkedIn import complete for ${roleConfig.title}`,
      stats,
      count: stats.recruiters?.length || (stats.created + stats.updated),
      recruiters: stats.recruiters || [],
      role: roleConfig.title
    });
  } catch (error) {
    console.error("Ingest route error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/recruiters/bulk-ingest - Dispatches Pathway B high-throughput batch loader
router.post("/bulk-ingest", async (req, res) => {
  try {
    const { records, targetRoleId } = req.body;
    if (!Array.isArray(records)) {
      return res.status(400).json({ error: "records must be an array" });
    }
    const result = await IngestionService.bulkIngest(records, targetRoleId || "role_java_sr");
    res.status(201).json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// PATCH /api/recruiters/:id/status - Direct state transition controller
router.patch("/:id/status", async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!status) return res.status(400).json({ error: "status is required" });

    const legacyStatusMap = {
      UNCONTACTED: "ai_ready",
      QUEUED: "queued",
      SENT: "sent",
      FOLLOWUP_DUE: "sent",
      FOLLOWUP_SENT: "followup_sent",
      REPLIED: "replied",
      BOUNCED: "failed",
      CLOSED: "mismatched_role"
    };

    if (mongoose.connection.readyState === 1) {
      const row = await Recruiter.findByIdAndUpdate(
        req.params.id,
        {
          status,
          emailSentStatus: legacyStatusMap[status] || "ai_ready",
          $push: { statusHistory: { status, note: note || `State transitioned to ${status}`, at: new Date() } }
        },
        { new: true, runValidators: true }
      );
      if (!row) return res.status(404).json({ error: "Recruiter not found" });
      return res.json(row);
    }

    res.json({ _id: req.params.id, status, emailSentStatus: legacyStatusMap[status] || "ai_ready" });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Legacy Export CSV Route
router.get("/export.csv", async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const rows = await Recruiter.find(filter).populate("candidate", "name primaryRole").sort({ createdAt: -1 });
  const header = ["Full Name", "Email", "Company", "Headline", "Confidence", "Status", "LinkedIn URL", "Discovered At"];
  const escape = (v = "") => `"${String(v).replaceAll('"', '""')}"`;

  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push([
      r.fullName || r.recruiterName,
      r.email || r.recruiterEmail,
      r.company,
      r.headline || r.role,
      `${Math.round((r.emailConfidence || 0.85) * 100)}%`,
      r.status || r.emailSentStatus,
      r.linkedinUrl || r.postUrl,
      new Date(r.lastDiscoveredAt || r.updatedAt || Date.now()).toISOString()
    ].map(escape).join(","));
  }

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=recruiters.csv");
  res.send(lines.join("\n"));
});

// Legacy single add and import routes
router.post("/", async (req, res) => {
  try {
    const processed = await IngestionService.processRawRecruiterRecord(req.body, req.body.targetRoleId);
    if (mongoose.connection.readyState === 1) {
      const doc = await Recruiter.create(processed);
      return res.status(201).json(doc);
    }
    res.status(201).json({ _id: "rec_" + Date.now(), ...processed });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/import-csv", async (req, res) => {
  try {
    const { csvText, items, targetRoleId } = req.body;
    let records = items || [];
    if (csvText) records = parseLinkedInCSV(csvText);

    const result = await IngestionService.bulkIngest(records, targetRoleId || "role_java_sr");
    res.status(201).json({
      success: true,
      count: result.recruiters.length,
      items: result.recruiters
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/parse-text", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "Text content is required" });
    const parsed = parseRecruiterFromText(text);
    const processed = await IngestionService.processRawRecruiterRecord(parsed, "role_java_sr");
    res.json({ success: true, recruiter: processed });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

export default router;
