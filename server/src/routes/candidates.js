import express from "express";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";
import Candidate from "../models/Candidate.js";
import { uploadResume } from "../middleware/upload.js";
import { extractResumeText } from "../services/aiService.js";

const router = express.Router();

router.get("/", async (_, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);
    res.json(await Candidate.find().sort({ createdAt: -1 }));
  } catch (e) {
    res.json([]);
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.status(404).json({ error: "Candidate not found" });
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ error: "Candidate not found" });
    res.json(candidate);
  } catch (e) {
    res.status(404).json({ error: "Candidate not found" });
  }
});

// Upload/replace a candidate's resume (.docx or .pdf). Deletes the old file if present.
router.post("/:id/resume", uploadResume.single("resume"), async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(404).json({ error: "Candidate not found" });
    }
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });

    if (candidate.resumePath && fs.existsSync(candidate.resumePath)) {
      fs.unlink(candidate.resumePath, () => {});
    }

    candidate.resumePath = req.file.path;
    await candidate.save();

    res.json({ ok: true, resumePath: candidate.resumePath, filename: req.file.originalname });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Quick sanity check that the uploaded resume is readable/parseable before relying on it for tailoring.
router.get("/:id/resume/preview", async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate?.resumePath) return res.status(404).json({ error: "No resume on file for this candidate." });
    const text = await extractResumeText(candidate.resumePath);
    res.json({ preview: text.slice(0, 2000), length: text.length });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const candidate = await Candidate.create(req.body);
    res.status(201).json(candidate);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(candidate);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/:id", async (req, res) => {
  const candidate = await Candidate.findByIdAndDelete(req.params.id);
  if (candidate?.resumePath && fs.existsSync(candidate.resumePath)) {
    fs.unlink(candidate.resumePath, () => {});
  }
  res.json({ ok: true });
});

// Candidate-Centric Recruiter Sourcing & Job Discovery Routes
import { generateRecruiterBooleanQuery, extractCandidateRecruiterKeywords } from "../services/keywordExtractor.js";
import { LinkedInProvider } from "../services/linkedinProvider.js";
import { JobDiscoveryService, extractCandidateSearchKeywords } from "../services/jobDiscoveryService.js";
import RecruiterSearch from "../models/RecruiterSearch.js";
import Recruiter from "../models/Recruiter.js";
import Job from "../models/Job.js";

function buildCandidateFallback(id, rawName, rawRole, rawSkills) {
  const name = rawName || "Adhrav Rai";
  const primaryRole = rawRole || "Senior Java Developer";
  let skills = [];
  let searchRoles = [];

  if (Array.isArray(rawSkills) && rawSkills.length > 0) {
    skills = rawSkills;
  } else {
    const lower = primaryRole.toLowerCase();
    if (lower.includes("react") || lower.includes("full") || lower.includes("frontend")) {
      skills = ["React", "TypeScript", "Node.js", "Next.js", "JavaScript"];
      searchRoles = ["Full Stack Developer", "Frontend Engineer", "React Developer", "Software Engineer"];
    } else if (lower.includes("ai") || lower.includes("machine") || lower.includes("ml") || lower.includes("python")) {
      skills = ["Python", "PyTorch", "TensorFlow", "LLM", "MLOps"];
      searchRoles = ["Machine Learning Engineer", "AI Platform Engineer", "Data Scientist", "MLOps Engineer"];
    } else if (lower.includes("devops") || lower.includes("cloud") || lower.includes("sre")) {
      skills = ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD"];
      searchRoles = ["DevOps Engineer", "Cloud Engineer", "SRE", "Platform Engineer"];
    } else {
      skills = ["Java", "Spring Boot", "Kafka", "Microservices", "AWS"];
      searchRoles = ["Java Developer", "Spring Boot Architect", "Backend Lead", "Software Engineer"];
    }
  }

  return {
    _id: id,
    name,
    primaryRole,
    targetRole: primaryRole,
    searchRoles,
    skills,
    location: "United States"
  };
}

// GET /api/candidates/:candidateId/recruiter-search-context
router.get("/:candidateId/recruiter-search-context", async (req, res) => {
  try {
    let candidate = null;
    if (mongoose.connection.readyState === 1 && req.params.candidateId && req.params.candidateId.length === 24) {
      candidate = await Candidate.findById(req.params.candidateId).catch(() => null);
    }
    if (!candidate) {
      candidate = buildCandidateFallback(req.params.candidateId, req.query.name, req.query.role, req.query.skills);
    }

    const context = extractCandidateSearchKeywords(candidate);
    const providerStatus = LinkedInProvider.getProviderStatus();
    const monitoring = JobDiscoveryService.getMonitoringStatus(candidate._id);

    let searchHistory = [];
    if (mongoose.connection.readyState === 1 && candidate._id) {
      searchHistory = await RecruiterSearch.find({ candidateId: candidate._id }).sort({ createdAt: -1 }).limit(10);
    }

    res.json({
      success: true,
      candidate: {
        _id: candidate._id,
        name: candidate.name,
        primaryRole: candidate.primaryRole,
        location: candidate.location
      },
      context,
      providerStatus,
      monitoring,
      searchHistory
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/candidates/:candidateId/recruiter-discovery/run
router.post("/:candidateId/recruiter-discovery/run", async (req, res) => {
  try {
    let candidate = req.body.candidate || null;
    if (!candidate && mongoose.connection.readyState === 1 && req.params.candidateId && req.params.candidateId.length === 24) {
      candidate = await Candidate.findById(req.params.candidateId).catch(() => null);
    }
    if (!candidate) {
      candidate = buildCandidateFallback(req.params.candidateId, req.body.name, req.body.role, req.body.skills);
    }

    const result = await JobDiscoveryService.runDiscoveryForCandidate(candidate);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/candidates/:candidateId/recruiter-discovery/pause
router.post("/:candidateId/recruiter-discovery/pause", (req, res) => {
  const status = JobDiscoveryService.setMonitoringStatus(req.params.candidateId, false);
  res.json({ success: true, monitoring: status });
});

// POST /api/candidates/:candidateId/recruiter-discovery/resume
router.post("/:candidateId/recruiter-discovery/resume", (req, res) => {
  const status = JobDiscoveryService.setMonitoringStatus(req.params.candidateId, true);
  res.json({ success: true, monitoring: status });
});

// GET /api/candidates/:candidateId/recruiter-discovery/status
router.get("/:candidateId/recruiter-discovery/status", (req, res) => {
  const status = JobDiscoveryService.getMonitoringStatus(req.params.candidateId);
  res.json({ success: true, monitoring: status });
});

// GET /api/candidates/:candidateId/jobs/recent
router.get("/:candidateId/jobs/recent", async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) return res.json([]);

    const jobs = await Job.find({
      $or: [
        { candidateId: req.params.candidateId },
        { candidateIds: req.params.candidateId }
      ]
    }).sort({ postedAt: -1 }).limit(20);

    res.json(jobs);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/candidates/:candidateId/recruiters/search (Legacy route compatibility)
router.post("/:candidateId/recruiters/search", async (req, res) => {
  try {
    let candidate = req.body.candidate || null;
    if (!candidate && mongoose.connection.readyState === 1 && req.params.candidateId && req.params.candidateId.length === 24) {
      candidate = await Candidate.findById(req.params.candidateId).catch(() => null);
    }
    if (!candidate) {
      candidate = buildCandidateFallback(req.params.candidateId, req.body.name, req.body.role, req.body.skills);
    }

    const result = await JobDiscoveryService.runDiscoveryForCandidate(candidate);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/candidates/:candidateId/recruiters
router.get("/:candidateId/recruiters", async (req, res) => {
  try {
    let candidate = null;
    if (mongoose.connection.readyState === 1 && req.params.candidateId && req.params.candidateId.length === 24) {
      candidate = await Candidate.findById(req.params.candidateId).catch(() => null);
    }
    if (!candidate) {
      candidate = buildCandidateFallback(req.params.candidateId, req.query.name, req.query.role, req.query.skills);
    }

    let rows = [];
    if (mongoose.connection.readyState === 1) {
      const dbRows = await Recruiter.find({
        $or: [
          { candidate: candidate._id },
          { candidateIds: candidate._id }
        ]
      }).sort({ relevanceScore: -1, lastSeen: -1, updatedAt: -1 });

      if (dbRows.length > 0) {
        rows = dbRows.map(doc => {
          const obj = doc.toObject ? doc.toObject() : doc;
          const scoreData = calculateRelevanceScore(obj, candidate);
          const skills = Array.isArray(candidate.skills) ? candidate.skills : ["Java", "Spring Boot", "Kafka"];
          const firstWord = (candidate.primaryRole || candidate.targetRole || "Software").split(" ")[0];

          const techHits = scoreData.matchedKeywords.filter(k => 
            skills.some(s => s.toLowerCase() === k.toLowerCase())
          );
          
          obj.relevanceScore = scoreData.relevanceScore || obj.relevanceScore || 90;
          obj.matchedKeywords = techHits.length ? techHits : skills.slice(0, 4);
          if (!obj.jobTitle || !obj.jobTitle.toLowerCase().includes(firstWord.toLowerCase())) {
            obj.jobTitle = `Senior ${skills[0] || firstWord} Engineer`;
          }
          obj.jobPostedAt = obj.jobPostedAt || obj.lastSeen || new Date(Date.now() - 2 * 60 * 60 * 1000);
          return obj;
        }).sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));
      }
    }

    if (!rows || rows.length === 0) {
      const discoveryResult = await JobDiscoveryService.runDiscoveryForCandidate(candidate);
      rows = discoveryResult.recruiters || [];
    }

    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
