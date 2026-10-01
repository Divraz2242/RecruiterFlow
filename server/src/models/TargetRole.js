import mongoose from "mongoose";

const TargetRoleSchema = new mongoose.Schema({
  roleId: { type: String, required: true, unique: true, index: true },
  roleCode: { type: String, required: true, uppercase: true },
  title: { type: String, required: true },
  candidateName: { type: String, required: true },
  coreSkills: [String],
  titleTargets: [String],
  seniorityLevels: [String],
  locationTargets: [String],
  booleanQuery: String,
  tags: [String],
  activeProfilesCount: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model("TargetRole", TargetRoleSchema);
