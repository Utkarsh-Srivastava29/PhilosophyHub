import mongoose from "mongoose";

// One connection per process, reused across serverless invocations (Vercel keeps warm instances).
let pending = null;
let lastError = null;

/** Short, secret-free reason for the last failed connection, to help fix deployment settings. */
function describe(err) {
  const msg = String(err?.message || err);
  if (/bad auth|authentication failed/i.test(msg)) return "authentication failed: check the username and password in MONGO_URI";
  if (/querySrv|ENOTFOUND|EAI_AGAIN/i.test(msg)) return "cluster host not found: check the host name in MONGO_URI";
  if (/whitelist|IP address|ECONNREFUSED|ETIMEDOUT|Server selection timed out|ReplicaSetNoPrimary|timed out/i.test(msg))
    return "cannot reach the cluster: allow 0.0.0.0/0 in Atlas Network Access, and check that the cluster is not paused";
  if (/Invalid scheme|Invalid connection string/i.test(msg)) return "MONGO_URI is not a valid connection string";
  return "connection failed";
}

export function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (!process.env.MONGO_URI) {
    lastError = "MONGO_URI is not set";
    return Promise.reject(new Error(lastError));
  }
  if (!pending) {
    pending = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 10 })
      .then((m) => {
        lastError = null;
        return m.connection;
      })
      .catch((err) => {
        lastError = describe(err);
        console.error("MongoDB connection error:", err.message);
        pending = null; // allow a retry on the next request
        throw err;
      });
  }
  return pending;
}

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

export function dbStatus() {
  return { state: STATES[mongoose.connection.readyState] || "unknown", error: lastError };
}

/** Express middleware: wait for the database, or answer 503 quickly with a clear message. */
export async function requireDb(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  try {
    await connectDB();
    next();
  } catch {
    res.status(503).json({ success: false, message: "Database is unavailable. Please try again shortly.", reason: lastError });
  }
}
