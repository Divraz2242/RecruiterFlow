import mongoose from "mongoose";
import crypto from "crypto";

const JobSchema = new mongoose.Schema({
  externalId: { type: String },
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  companyDomain: { type: String, default: "" },
  location: { type: String, default: "United States" },
  description: { type: String, default: "" },
  url: { type: String, default: "" },

  // Timestamps for rolling 24-hour window
  postedAt: { type: Date, required: true, default: Date.now },
  discoveredAt: { type: Date, default: Date.now },

  // Sourcing intelligence
  keywords: [String],
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  candidateIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Candidate" }],
  recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" },

  // Provider & Deduplication
  source: { type: String, default: "Job Search Provider" },
  sourceProvider: { type: String, default: "LinkedIn Search Mode" },
  dedupHash: { type: String },

  // Verification & Status
  isWithin24Hours: { type: Boolean, default: true }
}, { timestamps: true });

JobSchema.pre("validate", function (next) {
  // Compute SHA-256 dedupHash
  let hashInput = "";
  if (this.externalId) {
    hashInput = `ext::${this.externalId.toLowerCase().trim()}`;
  } else if (this.url && this.url.startsWith("http")) {
    hashInput = `url::${this.url.toLowerCase().trim()}`;
  } else {
    const normTitle = (this.title || "job").toLowerCase().trim();
    const normComp = (this.company || "company").toLowerCase().trim();
    const postedStr = this.postedAt ? new Date(this.postedAt).toISOString().slice(0, 10) : "";
    hashInput = `${normComp}::${normTitle}::${postedStr}`;
  }

  this.dedupHash = crypto.createHash("sha256").update(hashInput).digest("hex");

  // Check 24 hour rolling window validity
  if (this.postedAt) {
    const ageMs = Date.now() - new Date(this.postedAt).getTime();
    this.isWithin24Hours = ageMs >= 0 && ageMs <= 24 * 60 * 60 * 1000;
  }

  next();
});

JobSchema.index({ dedupHash: 1 }, { unique: true, sparse: true });
JobSchema.index({ postedAt: -1 });
JobSchema.index({ candidateId: 1 });
JobSchema.index({ recruiterId: 1 });

export default mongoose.model("Job", JobSchema);
