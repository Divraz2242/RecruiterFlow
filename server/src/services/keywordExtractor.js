import { getRoleConfigById } from "../config/keywordMatrix.js";

/**
 * Normalizes keyword arrays, removing duplicates, empty values, and extra spaces
 */
export function normalizeKeywords(keywords = []) {
  if (!Array.isArray(keywords)) keywords = [keywords];
  const map = new Map();
  for (const item of keywords) {
    if (!item || typeof item !== "string") continue;
    const clean = item.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (!map.has(lower)) {
      map.set(lower, clean);
    }
  }
  return Array.from(map.values());
}

/**
 * SECTION 2: Extract candidate keywords from available profile details
 */
export function extractCandidateRecruiterKeywords(candidate = {}) {
  const primaryRole = candidate.primaryRole || candidate.targetRole || "Senior Java Developer";
  const roleConfig = getRoleConfigById(primaryRole);

  // 1. Core Technology Keywords
  let rawTech = [];
  if (Array.isArray(candidate.skills) && candidate.skills.length) {
    rawTech = candidate.skills;
  } else if (typeof candidate.skills === "string") {
    rawTech = candidate.skills.split(/[,|;]+/);
  } else if (Array.isArray(candidate.searchRoles) && candidate.searchRoles.length) {
    rawTech = candidate.searchRoles;
  } else if (roleConfig?.coreSkills) {
    rawTech = roleConfig.coreSkills;
  } else {
    rawTech = ["Java", "Spring Boot", "Microservices", "AWS"];
  }

  const coreTechKeywords = normalizeKeywords(rawTech);

  // 2. Candidate Role Keywords
  let rawRoles = [primaryRole];
  if (Array.isArray(candidate.searchRoles) && candidate.searchRoles.length) {
    rawRoles = [...rawRoles, ...candidate.searchRoles];
  }
  if (roleConfig?.titleTargets) {
    rawRoles = [...rawRoles, ...roleConfig.titleTargets];
  }

  // Common generic fallback roles
  const lowerRole = primaryRole.toLowerCase();
  if (lowerRole.includes("java")) {
    rawRoles.push("Java Developer", "Backend Engineer", "Software Engineer", "Java Backend Engineer");
  } else if (lowerRole.includes("react") || lowerRole.includes("fullstack") || lowerRole.includes("full stack")) {
    rawRoles.push("Full Stack Developer", "Frontend Engineer", "Software Engineer", "React Developer");
  } else if (lowerRole.includes("ai") || lowerRole.includes("machine") || lowerRole.includes("ml")) {
    rawRoles.push("Machine Learning Engineer", "AI Platform Engineer", "Data Scientist", "MLOps Engineer");
  } else if (lowerRole.includes("devops") || lowerRole.includes("sre") || lowerRole.includes("cloud")) {
    rawRoles.push("DevOps Engineer", "Cloud Infrastructure Engineer", "SRE", "Platform Engineer");
  } else {
    rawRoles.push("Software Engineer", "Technology Specialist");
  }

  const roleKeywords = normalizeKeywords(rawRoles).slice(0, 6);

  // 3. SECTION 3: Recruiter-Specific Keywords (Tailored to Candidate Role)
  let recruiterKeywords = [
    "Technical Recruiter",
    "IT Recruiter",
    "Talent Acquisition",
    "Corporate Recruiter",
    "Engineering Recruiter",
    "Technical Sourcer"
  ];

  if (lowerRole.includes("java") || lowerRole.includes("backend")) {
    recruiterKeywords = [
      "Technical Recruiter",
      "IT Recruiter",
      "Talent Acquisition",
      "Engineering Recruiter",
      "Java Technical Recruiter",
      "Software Engineering Recruiter"
    ];
  } else if (lowerRole.includes("react") || lowerRole.includes("frontend") || lowerRole.includes("fullstack")) {
    recruiterKeywords = [
      "Frontend Recruiter",
      "Technical Recruiter",
      "Talent Acquisition",
      "Engineering Recruiter",
      "UI Recruiter",
      "Software Engineering Recruiter"
    ];
  } else if (lowerRole.includes("ai") || lowerRole.includes("ml") || lowerRole.includes("machine")) {
    recruiterKeywords = [
      "AI Talent Specialist",
      "Machine Learning Recruiter",
      "Technical Recruiter",
      "Talent Acquisition",
      "AI Lead Recruiter",
      "Quant & Tech Talent Acquisition"
    ];
  } else if (lowerRole.includes("devops") || lowerRole.includes("sre") || lowerRole.includes("cloud")) {
    recruiterKeywords = [
      "DevOps Recruiter",
      "Cloud Infrastructure Talent Partner",
      "SRE Recruiter",
      "Technical Recruiter",
      "Talent Acquisition"
    ];
  }

  const location = candidate.location || "United States";
  const exclusionKeywords = normalizeKeywords(candidate.exclusionKeywords || ["c2c", "bench", "hotlist", "3rd-party"]);

  return {
    candidateName: candidate.name || "Adhrav Rai",
    primaryRole,
    coreTechKeywords,
    roleKeywords,
    recruiterKeywords,
    location,
    exclusionKeywords
  };
}

/**
 * SECTION 4: Generate dynamic Boolean Search Query & LinkedIn Search URL
 */
export function generateRecruiterBooleanQuery(candidate = {}) {
  const extracted = extractCandidateRecruiterKeywords(candidate);

  const topRecruiterTerms = extracted.recruiterKeywords.slice(0, 4);
  const topTechTerms = extracted.coreTechKeywords.slice(0, 4);
  const topRoleTerms = extracted.roleKeywords.slice(0, 3);

  const recruiterGroup = `("${topRecruiterTerms.join('" OR "')}")`;
  const techGroup = topTechTerms.length > 0 ? `("${topTechTerms.join('" OR "')}")` : `("${extracted.primaryRole}")`;
  const roleGroup = `("${topRoleTerms.join('" OR "')}")`;

  const booleanQuery = `${recruiterGroup}\nAND\n${techGroup}\nAND\n${roleGroup}`;
  const inlineQuery = `${recruiterGroup} AND ${techGroup} AND ${roleGroup}`;

  // Generated Official LinkedIn Search URL
  const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(inlineQuery)}&origin=GLOBAL_SEARCH_HEADER`;

  return {
    candidateId: candidate._id || null,
    candidateName: extracted.candidateName,
    primaryRole: extracted.primaryRole,
    candidateKeywords: extracted.coreTechKeywords,
    roleKeywords: extracted.roleKeywords,
    recruiterKeywords: extracted.recruiterKeywords,
    location: extracted.location,
    booleanQuery,
    inlineQuery,
    searchUrl
  };
}

/**
 * SECTION 8: Deterministic Relevance Scoring Algorithm
 * Technology match: 35%
 * Role match: 25%
 * Recruiter role match: 20%
 * Location match: 10%
 * Industry/company match: 10%
 */
export function calculateRelevanceScore(recruiter = {}, candidate = {}) {
  const extracted = extractCandidateRecruiterKeywords(candidate);

  const rTitle = (recruiter.headline || recruiter.role || "").toLowerCase();
  const rCompany = (recruiter.company || "").toLowerCase();
  const rLocation = (recruiter.location || "").toLowerCase();
  const rTech = (recruiter.extractedTech || recruiter.matchedKeywords || []).map(t => String(t).toLowerCase());

  const matchedKeywords = [];

  // 1. Tech Match (35%)
  let techScore = 0;
  if (extracted.coreTechKeywords.length > 0) {
    let techHits = 0;
    for (const tech of extracted.coreTechKeywords) {
      const tLower = tech.toLowerCase();
      if (rTech.includes(tLower) || rTitle.includes(tLower) || (recruiter.jobDescription && recruiter.jobDescription.toLowerCase().includes(tLower))) {
        techHits++;
        matchedKeywords.push(tech);
      }
    }
    const ratio = Math.min(1, techHits / Math.min(4, extracted.coreTechKeywords.length));
    techScore = ratio * 35;
  } else {
    techScore = 25;
  }

  // 2. Candidate Role Match (25%)
  let roleScore = 0;
  const primaryRoleLower = extracted.primaryRole.toLowerCase();
  if (rTitle.includes(primaryRoleLower) || primaryRoleLower.split(" ").some(w => w.length > 3 && rTitle.includes(w))) {
    roleScore = 25;
    matchedKeywords.push(extracted.primaryRole);
  } else {
    for (const rKey of extracted.roleKeywords) {
      if (rTitle.includes(rKey.toLowerCase())) {
        roleScore = 18;
        matchedKeywords.push(rKey);
        break;
      }
    }
    if (roleScore === 0) roleScore = 10;
  }

  // 3. Recruiter Role Match (20%)
  let recruiterRoleScore = 0;
  for (const recKey of extracted.recruiterKeywords) {
    if (rTitle.includes(recKey.toLowerCase())) {
      recruiterRoleScore = 20;
      matchedKeywords.push(recKey);
      break;
    }
  }
  if (recruiterRoleScore === 0) {
    if (rTitle.includes("recruiter") || rTitle.includes("talent") || rTitle.includes("sourcer") || rTitle.includes("hiring")) {
      recruiterRoleScore = 15;
    } else {
      recruiterRoleScore = 8;
    }
  }

  // 4. Location Match (10%)
  let locationScore = 0;
  const cLocLower = extracted.location.toLowerCase();
  if (rLocation.includes("remote") || rLocation.includes("usa") || rLocation.includes("united states") || (cLocLower && rLocation.includes(cLocLower.split(",")[0]))) {
    locationScore = 10;
    matchedKeywords.push(extracted.location);
  } else {
    locationScore = 5;
  }

  // 5. Industry / Company Match (10%)
  let companyScore = 0;
  if (rCompany && rCompany !== "tech company" && rCompany !== "tech venture") {
    companyScore = 10;
  } else {
    companyScore = 5;
  }

  const totalScore = Math.min(99, Math.max(55, Math.round(techScore + roleScore + recruiterRoleScore + locationScore + companyScore)));

  return {
    relevanceScore: totalScore,
    matchedKeywords: normalizeKeywords(matchedKeywords)
  };
}
