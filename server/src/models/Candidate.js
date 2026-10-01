import mongoose from "mongoose";

const CandidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: String,
  phone: String,
  linkedin: String,
  location: String,
  relocation: String,
  workAuth: String,
  availability: String,
  experience: String,
  primaryRole: { type: String, required: true },
  searchRoles: [String],
  exclusionKeywords: [String],
  resumePath: String
}, { timestamps: true });

CandidateSchema.index({ email: 1 });

export default mongoose.model("Candidate", CandidateSchema);
