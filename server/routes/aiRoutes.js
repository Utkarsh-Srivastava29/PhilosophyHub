import express from "express";
import rateLimit from "express-rate-limit";
import { map, school, speakSummary, status, voiceMap } from "../controller/aiController.js";

const router = express.Router();

// The AI routes need no database. Voice calls cost money, so they are limited more tightly.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.AI_RATE_LIMIT || 30),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => process.env.RATE_LIMIT_OFF === "1",
  message: { success: false, message: "Too many requests. Please wait a minute and try again." },
});
const voiceLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.VOICE_RATE_LIMIT || 6),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => process.env.RATE_LIMIT_OFF === "1",
  message: { success: false, message: "Too many voice requests. Please wait a minute and try again." },
});

router.get("/status", status);
router.post("/school", aiLimiter, school);
router.post("/map", aiLimiter, map);
router.post("/speak", voiceLimiter, speakSummary);
router.post("/voice/map", voiceLimiter, express.raw({ type: ["audio/*", "application/octet-stream"], limit: "5mb" }), voiceMap);

export default router;
