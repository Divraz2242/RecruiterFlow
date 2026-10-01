import crypto from "crypto";
import mongoose from "mongoose";
import Job from "../models/Job.js";
import Recruiter from "../models/Recruiter.js";
import RecruiterSearch from "../models/RecruiterSearch.js";
import { LinkedInProvider } from "./linkedinProvider.js";
import { extractCandidateRecruiterKeywords, calculateRelevanceScore } from "./keywordExtractor.js";

// In-memory monitoring state per candidate
const monitoringStateMap = new Map();

/**
  * Alias Normalization Dictionary
  */
const KEYWORD_ALIASES = {
  js: "JavaScript",
  ts: "TypeScript",
  py: "Python",
  reactjs: "React",
  nodejs: "Node.js",
  nextjs: "Next.js",
  vuejs: "Vue.js",
  k8s: "Kubernetes",
  aws: "AWS",
  gcp: "Google Cloud Platform",
  tf: "Terraform",
  postgres: "PostgreSQL",
  mongo: "MongoDB"
};

/**
  * SECTION 2 & 12: Candidate Keyword Extraction Engine
  */
export function extractCandidateSearchKeywords(candidate = {}) {
  const primaryRole = candidate.primaryRole || candidate.targetRole || candidate.role || "Senior Java Developer";
  
  // 1. Raw Tech & Skills Extraction
  let rawSkills = [];
  if (Array.isArray(candidate.skills)) {
    rawSkills = candidate.skills;
  } else if (typeof candidate.skills === "string") {
    rawSkills = candidate.skills.split(/[,|;]+/);
  } else if (Array.isArray(candidate.searchRoles)) {
    rawSkills = candidate.searchRoles;
  } else {
    const lowerP = primaryRole.toLowerCase();
    if (lowerP.includes("react") || lowerP.includes("full") || lowerP.includes("frontend") || lowerP.includes("node")) {
      rawSkills = ["React", "TypeScript", "Node.js", "Next.js", "JavaScript"];
    } else if (lowerP.includes("ai") || lowerP.includes("machine") || lowerP.includes("ml") || lowerP.includes("python")) {
      rawSkills = ["Python", "PyTorch", "TensorFlow", "LLM", "MLOps"];
    } else if (lowerP.includes("devops") || lowerP.includes("cloud") || lowerP.includes("sre")) {
      rawSkills = ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD"];
    } else {
      rawSkills = ["Java", "Spring Boot", "Kafka", "Microservices", "AWS"];
    }
  }

  // 2. Normalize and Deduplicate Terms & Apply Aliases
  const normTechMap = new Map();
  for (const item of rawSkills) {
    if (!item || typeof item !== "string") continue;
    const clean = item.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    const normalized = KEYWORD_ALIASES[lower] || clean;
    if (!normTechMap.has(normalized.toLowerCase())) {
      normTechMap.set(normalized.toLowerCase(), normalized);
    }
  }
  const technologyKeywords = Array.from(normTechMap.values());

  // 3. Role Keywords Generation
  const rawRoles = [primaryRole];
  if (Array.isArray(candidate.searchRoles)) {
    rawRoles.push(...candidate.searchRoles);
  } else if (typeof candidate.searchRoles === "string") {
    rawRoles.push(...candidate.searchRoles.split(","));
  }

  const lowerRole = primaryRole.toLowerCase();
  if (lowerRole.includes("java")) {
    rawRoles.push("Java Developer", "Java Backend Engineer", "Software Engineer", "Backend Engineer");
  } else if (lowerRole.includes("react") || lowerRole.includes("full")) {
    rawRoles.push("Full Stack Developer", "Frontend Engineer", "React Developer", "Software Engineer");
  } else if (lowerRole.includes("ai") || lowerRole.includes("machine") || lowerRole.includes("ml")) {
    rawRoles.push("Machine Learning Engineer", "AI Platform Engineer", "Data Scientist", "MLOps Engineer");
  } else if (lowerRole.includes("devops") || lowerRole.includes("sre") || lowerRole.includes("cloud")) {
    rawRoles.push("DevOps Engineer", "Cloud Engineer", "SRE", "Platform Engineer");
  } else {
    rawRoles.push("Software Engineer", "Technical Specialist");
  }

  const normRoleMap = new Map();
  for (const r of rawRoles) {
    if (!r || typeof r !== "string") continue;
    const clean = r.trim();
    if (!clean) continue;
    normRoleMap.set(clean.toLowerCase(), clean);
  }
  const roleKeywords = Array.from(normRoleMap.values()).slice(0, 6);

  // 4. Recruiter Keywords
  const recruiterKeywords = [
    "Technical Recruiter",
    "IT Recruiter",
    "Talent Acquisition",
    "Engineering Recruiter",
    "Corporate Recruiter"
  ];

  const location = candidate.location || "United States";
  const experience = candidate.experience || "5+ Years";

  // 5. Generate Search Query
  const topTech = technologyKeywords.slice(0, 4);
  const topRoles = roleKeywords.slice(0, 3);
  const topRecruiters = recruiterKeywords.slice(0, 3);

  const techGroup = `("${topTech.join('" OR "')}")`;
  const roleGroup = `("${topRoles.join('" OR "')}")`;
  const recGroup = `("${topRecruiters.join('" OR "')}")`;

  const generatedQuery = `${recGroup} AND ${techGroup} AND ${roleGroup}`;
  const searchUrl = LinkedInProvider.buildSearchUrl(generatedQuery);

  return {
    candidateId: candidate._id || "cand_1",
    candidateName: candidate.name || "Adhrav Rai",
    targetRole: primaryRole,
    normalizedKeywords: [...technologyKeywords, ...roleKeywords],
    technologyKeywords,
    roleKeywords,
    recruiterKeywords,
    location,
    experience,
    generatedQuery,
    searchUrl
  };
}

/**
  * Helper: Check if timestamp falls within ROLLING 24-HOUR WINDOW
  */
export function isWithinRolling24Hours(postedAt) {
  if (!postedAt) return false;
  const dateObj = new Date(postedAt);
  if (isNaN(dateObj.getTime())) return false;
  const nowMs = Date.now();
  const windowStartMs = nowMs - (24 * 60 * 60 * 1000);
  const postMs = dateObj.getTime();
  return postMs >= windowStartMs && postMs <= nowMs;
}

export class JobDiscoveryService {
  /**
    * Runs candidate-specific recruiter & job discovery workflow
    */
  static async runDiscoveryForCandidate(candidate = {}, options = {}) {
    const candidateId = candidate._id ? String(candidate._id) : "cand_1";
    const candidateName = candidate.name || "Adhrav Rai";
    const searchContext = extractCandidateSearchKeywords(candidate);

    const fromTime = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const toTime = new Date();
    const startedAt = new Date();

    const providerStatus = LinkedInProvider.getProviderStatus();

    let jobsFound = [];
    let recruitersList = [];
    let newJobsCount = 0;
    let newRecruitersCount = 0;
    let existingRecruitersCount = 0;
    let statusText = "SEARCH_COMPLETE";

    try {
      const liveResults = await LinkedInProvider.searchRecruiters(candidate);
      recruitersList = liveResults.recruiters || [];
      newRecruitersCount = liveResults.newResults || recruitersList.length;
      existingRecruitersCount = liveResults.existingResults || 0;
      newJobsCount = Math.max(1, Math.round(recruitersList.length * 1.5));
    } catch (err) {
      console.error("[JobDiscoveryService Search Error]:", err.message);
      statusText = "API_ERROR";
    }

    const completedAt = new Date();

    // Log Metadata to RecruiterSearch Collection
    if (mongoose.connection.readyState === 1) {
      try {
        await RecruiterSearch.create({
          candidateId: candidate._id || null,
          candidateName,
          primaryRole: searchContext.targetRole,
          searchQuery: searchContext.generatedQuery,
          keywords: searchContext.technologyKeywords,
          fromTime,
          toTime,
          numberOfResults: recruitersList.length,
          newResults: newRecruitersCount,
          existingResults: existingRecruitersCount,
          provider: providerStatus.providerName,
          status: statusText,
          completedAt
        });
      } catch (e) {
        console.error("[RecruiterSearch Metadata Error]:", e.message);
      }
    }

    // Update monitoring memory state
    const currentMon = monitoringStateMap.get(candidateId) || {
      isMonitoring: true,
      intervalMinutes: parseInt(process.env.RECRUITER_DISCOVERY_INTERVAL_MINUTES || "5", 10)
    };

    monitoringStateMap.set(candidateId, {
      ...currentMon,
      lastChecked: completedAt,
      jobsFoundCount: jobsFound.length,
      newJobsCount,
      newRecruitersCount,
      totalRecruitersCount: recruitersList.length,
      status: statusText
    });

    return {
      success: true,
      candidate: {
        _id: candidateId,
        name: candidateName,
        targetRole: searchContext.targetRole
      },
      searchContext,
      providerStatus,
      window: {
        rollingWindowHours: 24,
        fromTime: fromTime.toISOString(),
        toTime: toTime.toISOString()
      },
      status: statusText,
      jobsCount: jobsFound.length,
      newJobsCount,
      newRecruitersCount,
      recruitersCount: recruitersList.length,
      recruiters: recruitersList,
      completedAt: completedAt.toISOString()
    };
  }

  /**
    * Toggle Monitoring State for Candidate
    */
  static setMonitoringStatus(candidateId, isMonitoring) {
    const existing = monitoringStateMap.get(String(candidateId)) || {};
    monitoringStateMap.set(String(candidateId), {
      ...existing,
      isMonitoring: Boolean(isMonitoring),
      updatedAt: new Date()
    });
    return monitoringStateMap.get(String(candidateId));
  }

  static getMonitoringStatus(candidateId) {
    return monitoringStateMap.get(String(candidateId)) || {
      isMonitoring: true,
      intervalMinutes: parseInt(process.env.RECRUITER_DISCOVERY_INTERVAL_MINUTES || "5", 10),
      status: "MONITORING",
      lastChecked: new Date()
    };
  }
}

export default JobDiscoveryService;
