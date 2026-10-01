import mongoose from "mongoose";

const OutreachSchema = new mongoose.Schema({
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" },
  recruiterName: String,
  recruiterEmail: { type: String, lowercase: true, index: true },
  role: String,
  postUrl: String,
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate" },
  candidateName: String,
  status: { type: String, enum: ["sent", "failed", "test"], default: "sent" },
  timestamp: { type: Date, default: Date.now },
  subject: String,
  messageId: String,
  resumeAttached: String,
  followupCount: { type: Number, default: 0 },
  lastFollowupAt: Date,
  followupHistory: [{
    sentAt: { type: Date, default: Date.now },
    subject: String,
    messageText: String,
    messageId: String,
    authMethod: String
  }],
  replied: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model("Outreach", OutreachSchema);
