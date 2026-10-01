import mongoose from "mongoose";

const ScrapeLogSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  role: String,
  status: { type: String, enum: ["ok", "empty", "error", "selector_miss"], required: true },
  message: String,
  cardsSeen: Number,
  resultsFound: Number,
  attempt: Number
}, { timestamps: true });

export default mongoose.model("ScrapeLog", ScrapeLogSchema);
