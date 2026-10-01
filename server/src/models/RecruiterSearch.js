import mongoose from "mongoose";

const RecruiterSearchSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  candidateName: { type: String, required: true },
  primaryRole: String,
  searchQuery: String,
  keywords: [String],
  numberOfResults: { type: Number, default: 0 },
  newResults: { type: Number, default: 0 },
  existingResults: { type: Number, default: 0 },
  provider: { type: String, default: "LinkedIn Search Mode" },
  status: { type: String, default: "SEARCH_COMPLETE" }
}, { timestamps: true });

RecruiterSearchSchema.index({ candidateId: 1, createdAt: -1 });

export default mongoose.model("RecruiterSearch", RecruiterSearchSchema);
