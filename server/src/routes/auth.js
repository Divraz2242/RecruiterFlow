import express from "express";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";

const router = express.Router();

// Slow down credential-stuffing / brute force attempts against login.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Try again in 15 minutes." }
});

function sign(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "12h" }
  );
}

// Registration is intentionally open only when ALLOW_SELF_REGISTER=true.
// In production, seed the first admin via scripts/create-admin.js and turn this off.
router.post("/register", async (req, res) => {
  try {
    if (process.env.ALLOW_SELF_REGISTER !== "true") {
      return res.status(403).json({ error: "Self-registration is disabled. Ask an admin to create your account." });
    }

    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email, and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: "An account with this email already exists." });

    const user = new User({ name, email, role: role === "admin" ? "admin" : "recruiter" });
    await user.setPassword(password);
    await user.save();

    res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email and password are required." });

    const user = await User.findOne({ email: email.toLowerCase() });
    // Same generic error whether the email or password is wrong, to avoid leaking which accounts exist.
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/me", async (req, res) => {
  res.json({ user: req.user || null });
});

export default router;
