// One-off script to create (or reset) an admin account.
// Usage: node src/scripts/create-admin.js "Jane Recruiter" jane@example.com "StrongPass123"
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const [, , name, email, password] = process.argv;

if (!name || !email || !password) {
  console.error('Usage: node src/scripts/create-admin.js "Full Name" email@example.com "password"');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

let user = await User.findOne({ email: email.toLowerCase() });
if (user) {
  await user.setPassword(password);
  user.name = name;
  user.role = "admin";
  await user.save();
  console.log(`Updated existing user ${email} and set role=admin.`);
} else {
  user = new User({ name, email, role: "admin" });
  await user.setPassword(password);
  await user.save();
  console.log(`Created admin user ${email}.`);
}

await mongoose.disconnect();
process.exit(0);
