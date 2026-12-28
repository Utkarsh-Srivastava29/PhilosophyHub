// Seeds a realistic dataset for latency benchmarks. Deterministic (fixed PRNG seed).
import mongoose from "mongoose";
import User from "../models/User.js";
import Content from "../models/Content.js";
import Doubt from "../models/Doubt.js";
import Response from "../models/Response.js";
import Tag from "../models/Tag.js";
import Seminar from "../models/Seminar.js";

const CATEGORIES = Content.schema.path("category").enumValues;
const WORDS = "reason virtue being truth mind justice freedom knowledge duty soul nature good beauty logic form cause will power state god self time".split(" ");

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export async function seed({ users = 60, contents = 3000, doubts = 800, seminars = 300 } = {}) {
  const r = rng(42);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const words = (n) => Array.from({ length: n }, () => pick(WORDS)).join(" ");

  const userDocs = await User.insertMany(
    Array.from({ length: users }, (_, i) => ({
      email: `user${i}@bench.test`,
      name: `User ${i}`,
      password: "x".repeat(60),
      phone: "9000000000",
      userType: i % 5 === 0 ? "philosopher" : "normal",
    }))
  );
  const philosophers = userDocs.filter((u) => u.userType === "philosopher");
  const base = Date.now() - 1000 * 3600 * 24 * 365;

  const contentRows = Array.from({ length: contents }, (_, i) => ({
    title: `On ${words(4)} ${i}`,
    description: words(40),
    fullContent: words(1200),
    author: pick(philosophers)._id,
    category: pick(CATEGORIES),
    likes: Array.from({ length: Math.floor(r() * 30) }, () => ({ user: pick(userDocs)._id })),
    comments: Array.from({ length: Math.floor(r() * 25) }, () => ({ user: pick(userDocs)._id, text: words(25) })),
    status: r() < 0.9 ? "published" : "draft",
    tags: [pick(WORDS), pick(WORDS)],
    createdAt: new Date(base + i * 10_000_000),
  }));
  await Content.insertMany(contentRows, { timestamps: false });

  const tags = await Tag.insertMany(WORDS.map((name) => ({ name })));
  const doubtRows = await Doubt.insertMany(
    Array.from({ length: doubts }, (_, i) => ({
      user: pick(userDocs)._id,
      question: `Is ${words(12)}?`,
      tags: [pick(tags)._id, pick(tags)._id],
      likes: Array.from({ length: Math.floor(r() * 10) }, () => pick(userDocs)._id),
      isActive: r() < 0.95,
      createdAt: new Date(base + i * 30_000_000),
    })),
    { timestamps: false }
  );
  const responseRows = [];
  for (const d of doubtRows) {
    const n = Math.floor(r() * 6);
    for (let k = 0; k < n; k++) responseRows.push({ user: pick(userDocs)._id, doubt: d._id, response: words(60) });
  }
  const responses = await Response.insertMany(responseRows);
  const byDoubt = new Map();
  for (const x of responses) byDoubt.set(String(x.doubt), [...(byDoubt.get(String(x.doubt)) || []), x._id]);
  await Doubt.bulkWrite(
    [...byDoubt].map(([id, ids]) => ({ updateOne: { filter: { _id: id }, update: { $set: { responses: ids } } } }))
  );

  await Seminar.insertMany(
    Array.from({ length: seminars }, (_, i) => {
      const host = pick(philosophers);
      return {
        title: `Seminar ${i}`,
        description: words(60),
        host: host._id,
        hostName: host.name,
        place: "Online",
        date: new Date(base + i * 100_000_000),
        timing: { startTime: "10:00", endTime: "12:00" },
        attendees: Array.from({ length: Math.floor(r() * 40) }, () => pick(userDocs)._id),
      };
    })
  );
  return { philosopher: philosophers[0] };
}

export default mongoose;
