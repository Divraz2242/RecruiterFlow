import express from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  getConnectUrl,
  oauthCallback,
  getStatus,
  sendTestEmail,
  disconnect,
  updateLegacyConfig
} from "../controllers/gmailController.js";

const router = express.Router();

const sendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Outreach send rate limit reached for this hour." }
});

// Public callback endpoint hit by Google OAuth consent screen redirect
router.get("/callback", oauthCallback);

// Protected endpoints (use Bearer token / requireAuth middleware)
router.get("/connect", requireAuth, getConnectUrl);
router.get("/status", requireAuth, getStatus);
router.post("/send-test", requireAuth, requireRole("admin"), sendLimiter, sendTestEmail);
router.post("/disconnect", requireAuth, requireRole("admin"), disconnect);
router.post("/legacy-config", requireAuth, requireRole("admin"), updateLegacyConfig);

export default router;
