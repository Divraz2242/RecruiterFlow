import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import mongoose from "mongoose";

// Global process safety handlers to keep server running reliably
process.on("unhandledRejection", (err) => {
  console.warn("[Server Protection] Caught unhandled rejection:", err?.message || err);
});
process.on("uncaughtException", (err) => {
  console.warn("[Server Protection] Caught uncaught exception:", err?.message || err);
});
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.js";
import candidateRoutes from "./routes/candidates.js";
import recruiterRoutes from "./routes/recruiters.js";
import outreachRoutes from "./routes/outreach.js";
import pipelineRoutes from "./routes/pipeline.js";
import analyticsRoutes from "./routes/analytics.js";
import gmailRoutes from "./routes/gmailRoutes.js";
import { requireAuth } from "./middleware/auth.js";
import { startScheduler } from "./services/scheduler.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

fs.mkdirSync(path.resolve("uploads"), { recursive: true });
fs.mkdirSync(path.resolve("generated"), { recursive: true });
fs.mkdirSync(path.resolve("logs"), { recursive: true });

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set in .env. Refusing to start without it.");
  process.exit(1);
}

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

// Blanket API rate limit as a backstop against scraping/abuse; the login route has its own tighter limit.
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false
}));

app.get("/api/health", (_, res) => res.json({ ok: true, service: "recruitment-api" }));

// Public endpoints
app.use("/api/auth", authRoutes);
app.use("/api/gmail/callback", (req, res, next) => {
  // Pass through to gmailRoutes callback handler
  req.url = "/callback";
  gmailRoutes(req, res, next);
});

// Everything below this line requires a valid Bearer token.
app.use("/api", requireAuth);

// Resumes and AI-tailored output contain PII, so they're behind auth too, not served as plain static assets.
app.use("/uploads", requireAuth, express.static(path.resolve("uploads")));
app.use("/generated", requireAuth, express.static(path.resolve("generated")));

app.get("/api/auth/me", (req, res) => res.json({ user: req.user }));

app.use("/api/candidates", candidateRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/outreach", outreachRoutes);
app.use("/api/pipeline", pipelineRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/gmail", gmailRoutes);

// Centralized error handler (catches multer errors like file-too-large / bad type).
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: err.message || "Unexpected server error." });
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 3000 })
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`API running on http://localhost:${PORT}`);
      startScheduler();
    });
  })
  .catch((err) => {
    console.warn("MongoDB connection unavailable (running in memory/mock fallback mode):", err.message);
    app.listen(PORT, () => {
      console.log(`API running on http://localhost:${PORT} (standalone mode)`);
    });
  });
