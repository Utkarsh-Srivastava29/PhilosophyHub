import express, { json } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { connectDB, dbStatus, requireDb } from "./db.js";
import authRouter from "./routes/authRoutes.js";
import contentRouter from "./routes/contentRoutes.js";
import seminarRouter from "./routes/seminarRoutes.js";
import doubtRouter from "./routes/doubtRoutes.js";
import responseRouter from "./routes/responseRoutes.js";
import discussionRouter from "./routes/discussionRoutes.js";
import commentRouter from "./routes/commentRoutes.js";
import aiRouter from "./routes/aiRoutes.js";


const app = express();
// Behind Vercel/other proxies: use the client IP from X-Forwarded-For for rate limiting.
app.set("trust proxy", 1);

// Middleware
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "http://localhost:5000",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (
        allowedOrigins.indexOf(origin) !== -1 ||
        origin.includes("vercel.app")
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);
app.use(helmet());
app.use(json({ limit: "100kb" }));

// Brute-force protection for login, signup and OTP (disabled in tests via RATE_LIMIT_OFF).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT || 30),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => process.env.RATE_LIMIT_OFF === "1",
  message: { success: false, message: "Too many attempts. Please try again in 15 minutes." },
});
app.use("/api/auth", authLimiter);

// Health check: reports whether the database is reachable (and why not), without secrets.
app.get("/api/health", async (req, res) => {
  // Try to connect first, so a cold serverless instance reports the real state, not a stale one.
  await connectDB().catch(() => {});
  const db = dbStatus();
  res.status(db.state === "connected" ? 200 : 503).json({ success: db.state === "connected", db });
});

// Every data route waits for the database connection, or fails fast with a clear 503.
const NO_DB = new Set(["/api/health", "/api/test"]);
const needsDb = (path) => !NO_DB.has(path) && !path.startsWith("/api/ai/");
app.use("/api", (req, res, next) => (needsDb(req.originalUrl.split("?")[0]) ? requireDb(req, res, next) : next()));

// AI features (school-of-thought classifier, argument maps, Sarvam voice) run without the database.
app.use("/api/ai", aiRouter);

app.use((req, res, next) => {
  next();
});

app.use("/api/auth", authRouter);
app.use("/api/content", contentRouter);
app.use("/api/seminars", seminarRouter);
app.use("/api/doubts", doubtRouter);
app.use("/api/responses", responseRouter);
app.use("/api/discussions", discussionRouter);
app.use("/api/comments", commentRouter);

// Root route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "PhilosophyHub API is running!",
    version: "1.0.0",
    endpoints: {
      test: "/api/test",
      auth: "/api/auth",
      content: "/api/content",
      seminars: "/api/seminars",
      doubts: "/api/doubts",
      health: "/api/health",
      responses: "/api/responses",
      discussions: "/api/discussions",
      comments: "/api/comments",
      ai: "/api/ai",
    },
  });
});

// Test route
app.get("/api/test", (req, res) => {
  console.log("Test route called");
  res.json({
    success: true,
    message: "Backend is working!",
    timestamp: new Date().toISOString(),
    env: {
      mongoExists: !!process.env.MONGO_URI,
      jwtExists: !!process.env.JWT_SECRET,
      nodeEnv: process.env.NODE_ENV,
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);
  res.status(err.status || 500).json({
    success: false,
    message: (err.status || 500) < 500 && err.message ? err.message : "Something went wrong. Please try again.",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

export default app;
