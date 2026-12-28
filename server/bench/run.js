// Latency benchmark: real Express app + real MongoDB (in-memory server), real HTTP requests.
// Usage: node bench/run.js [--out file.json]
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { writeFileSync } from "fs";
import { seed } from "./seed.js";

process.env.JWT_SECRET ||= "bench-secret";
const ITER = Number(process.env.BENCH_ITER || 150);
const WARMUP = 20;

const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const { philosopher } = await seed();
const { default: app } = await import("../app.js");
// Build the indexes declared in the schemas, as Mongoose does on startup in production.
await Promise.all(Object.values(mongoose.models).map((m) => m.init().catch(() => {})));
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const token = jwt.sign({ id: String(philosopher._id), userType: "philosopher" }, process.env.JWT_SECRET);

const cases = [
  ["content feed", "/api/content?page=1&limit=10"],
  ["content feed page 50", "/api/content?page=50&limit=10"],
  ["content by category", "/api/content?category=Ethics&limit=10"],
  ["content search", "/api/content?search=virtue%20truth&limit=10"],
  ["my content (auth)", "/api/content/me?limit=10", true],
  ["all doubts", "/api/doubts/all"],
  ["seminars", "/api/seminars"],
];

const pct = (a, p) => a[Math.min(a.length - 1, Math.floor((p / 100) * a.length))];
const results = [];
for (const [name, path, auth] of cases) {
  const headers = auth ? { authorization: `Bearer ${token}` } : {};
  const times = [];
  let bytes = 0;
  for (let i = 0; i < WARMUP + ITER; i++) {
    const t = performance.now();
    const res = await fetch(base + path, { headers });
    const body = await res.arrayBuffer();
    if (!res.ok) throw new Error(`${path} -> ${res.status}`);
    if (i >= WARMUP) { times.push(performance.now() - t); bytes = body.byteLength; }
  }
  times.sort((a, b) => a - b);
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  results.push({ name, path, mean_ms: +mean.toFixed(2), p50_ms: +pct(times, 50).toFixed(2), p95_ms: +pct(times, 95).toFixed(2), kb: +(bytes / 1024).toFixed(1) });
}
console.table(results);
const out = process.argv.indexOf("--out");
if (out > 0) writeFileSync(process.argv[out + 1], JSON.stringify({ iterations: ITER, results }, null, 2));
server.close();
await mongoose.disconnect();
await mongo.stop();
