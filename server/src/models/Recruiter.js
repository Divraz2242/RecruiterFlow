import mongoose from "mongoose";
import crypto from "crypto";

const RecruiterStatusEnum = [
  "UNCONTACTED",
  "QUEUED",
  "SENT",
  "FOLLOWUP_DUE",
  "FOLLOWUP_SENT",
  "REPLIED",
  "BOUNCED",
  "CLOSED"
];

const RecruiterSchema = new mongoose.Schema({
  // Identity
  firstName: { type: String, default: "" },
  lastName: { type: String, default: "" },
  fullName: { type: String, default: "Unknown Recruiter" },
  headline: { type: String, default: "" },
  company: { type: String, default: "Tech Company" },
  companyDomain: { type: String, default: "" },
  location: { type: String, default: "United States" },
  linkedinUrl: { type: String, default: "" },
  avatarUrl: { type: String, default: "" },

  // Email Resolution & Scoring
  email: { type: String, lowercase: true, trim: true },
  emailConfidence: { type: Number, default: 0.0, min: 0.0, max: 1.0 },
  heuristicEmails: [{
    email: String,
    pattern: String,
    confidence: Number
  }],

  // State Machine
  status: {
    type: String,
    enum: RecruiterStatusEnum,
    default: "UNCONTACTED"
  },

  // Metadata & Deduplication
  targetRoleId: { type: String, default: "role_java_sr" },
  role: String,
  tags: [String],
  outreachAttempts: { type: Number, default: 0 },
  lastContactedAt: Date,
  lastDiscoveredAt: { type: Date, default: Date.now },
  dedupHash: { type: String },

  // Legacy Compatibility Mirrors
  recruiterName: String,
  recruiterEmail: String,
  emailSentStatus: String,

  // Candidate Relations & Sourcing Intelligence
  candidateIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Candidate" }],
  matchedKeywords: [String],
  relevanceScore: { type: Number, default: 85 },
  sourceProvider: { type: String, default: "LinkedIn Search Mode" },
  firstSeen: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
  pipelineState: { type: String, default: "UNCONTACTED" },

  // Job Opening Relationships (Candidate Discovery System)
  relatedJobIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
  currentJobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
  jobTitle: String,
  jobPostedAt: Date,

  // Outreach & Job Details
  postUrl: String,
  jobDescription: String,
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  source: { type: String, default: "LinkedIn Search" },
  notes: String,
  tailoredResumePath: String,
  extractedTech: [String],
  generatedHook: String,
  subject: String,
  messageId: String,
  followupCount: { type: Number, default: 0 },
  lastFollowupAt: Date,
  replied: { type: Number, default: 0 },
  statusHistory: [{
    status: String,
    note: String,
    at: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// Pre-validate hook for bidirectional legacy mapping, name parsing, and SHA-256 dedupHash computation
RecruiterSchema.pre("validate", function (next) {
  // 1. Name Parsing & Fallbacks
  if (this.fullName && this.fullName !== "Unknown Recruiter") {
    const parts = this.fullName.trim().split(/\s+/);
    if (!this.firstName) this.firstName = parts[0] || "";
    if (!this.lastName) this.lastName = parts.slice(1).join(" ") || "";
  } else if (this.firstName || this.lastName) {
    this.fullName = `${this.firstName} ${this.lastName}`.trim();
  } else if (this.recruiterName) {
    this.fullName = this.recruiterName;
    const parts = this.recruiterName.trim().split(/\s+/);
    this.firstName = parts[0] || "";
    this.lastName = parts.slice(1).join(" ") || "";
  }

  // 2. Bidirectional Email Mirroring
  if (this.email && !this.recruiterEmail) {
    this.recruiterEmail = this.email;
  } else if (this.recruiterEmail && !this.email) {
    this.email = this.recruiterEmail;
  }

  // 3. Bidirectional Name Mirroring
  if (this.fullName && !this.recruiterName) {
    this.recruiterName = this.fullName;
  } else if (this.recruiterName && !this.fullName) {
    this.fullName = this.recruiterName;
  }

  // 4. Bidirectional Status Mapping
  const legacyToStatusMap = {
    pending: "UNCONTACTED",
    ai_ready: "UNCONTACTED",
    queued: "QUEUED",
    sent: "SENT",
    followup_sent: "FOLLOWUP_SENT",
    replied: "REPLIED",
    failed: "BOUNCED",
    mismatched_role: "CLOSED",
    duplicate: "CLOSED"
  };

  const statusToLegacyMap = {
    UNCONTACTED: "ai_ready",
    QUEUED: "queued",
    SENT: "sent",
    FOLLOWUP_DUE: "sent",
    FOLLOWUP_SENT: "followup_sent",
    REPLIED: "replied",
    BOUNCED: "failed",
    CLOSED: "mismatched_role"
  };

  if (this.emailSentStatus && !this.isModified("status")) {
    this.status = legacyToStatusMap[this.emailSentStatus] || "UNCONTACTED";
  } else if (this.status && !this.isModified("emailSentStatus")) {
    this.emailSentStatus = statusToLegacyMap[this.status] || "ai_ready";
  }

  // 5. Compute Deterministic SHA-256 dedupHash
  let hashInput = "";
  if (this.linkedinUrl && this.linkedinUrl.includes("linkedin.com")) {
    hashInput = this.linkedinUrl.toLowerCase().trim();
  } else {
    const normName = (this.fullName || "unknown").toLowerCase().trim();
    const normComp = (this.company || "company").toLowerCase().trim();
    hashInput = `${normName}::${normComp}`;
  }

  this.dedupHash = crypto.createHash("sha256").update(hashInput).digest("hex");

  next();
});

RecruiterSchema.index({ dedupHash: 1 }, { unique: true, sparse: true });
RecruiterSchema.index({ email: 1 });
RecruiterSchema.index({ status: 1 });
RecruiterSchema.index({ targetRoleId: 1 });

export default mongoose.model("Recruiter", RecruiterSchema);
