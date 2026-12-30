// Integration tests: the real Express app against a real (in-memory) MongoDB.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { seed } from "../bench/seed.js";
import User from "../models/User.js";
import Doubt from "../models/Doubt.js";

process.env.JWT_SECRET = "test-secret";
process.env.AUTH_RATE_LIMIT = "5";
let mongo, server, base, philosopher, other;
const auth = (u) => ({ authorization: `Bearer ${jwt.sign({ id: String(u._id), userType: u.userType }, process.env.JWT_SECRET)}`, "content-type": "application/json" });
const get = (p, h = {}) => fetch(base + p, { headers: h }).then(async (r) => ({ status: r.status, body: await r.json() }));
const send = (m, p, b, h) => fetch(base + p, { method: m, headers: h, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, body: await r.json() }));

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  ({ philosopher } = await seed({ users: 10, contents: 60, doubts: 20, seminars: 5 }));
  other = await User.findOne({ userType: "normal" });
  const { default: app } = await import("../app.js");
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await mongoose.disconnect(); await mongo.stop(); });

test("feed returns cards with counts and time, without full text", async () => {
  const { status, body } = await get("/api/content?limit=5");
  assert.equal(status, 200);
  assert.equal(body.contents.length, 5);
  const c = body.contents[0];
  assert.equal(typeof c.likeCount, "number");
  assert.equal(typeof c.commentCount, "number");
  assert.match(c.timeAgo, /ago$/);
  assert.ok(c.author.name);
  assert.equal(c.fullContent, undefined);
  assert.ok(body.contents.every((x, i, a) => i === 0 || new Date(a[i - 1].createdAt) >= new Date(x.createdAt)));
});

test("feed clamps the page size and ignores unknown sort fields", async () => {
  const { body } = await get("/api/content?limit=5000&sortBy=password");
  assert.equal(body.contents.length, 50);
});

test("search treats regex characters as plain text", async () => {
  const { status, body } = await get("/api/content?search=(virtue");
  assert.equal(status, 200);
  assert.deepEqual(body.contents, []);
});

test("my content needs a token", async () => {
  assert.equal((await get("/api/content/me")).status, 401);
  const { body } = await get("/api/content/me", auth(philosopher));
  assert.ok(body.contents.every((c) => String(c.author._id) === String(philosopher._id)));
});

test("all doubts keeps the shape the page uses", async () => {
  const { body } = await get("/api/doubts/all");
  const d = body.doubts[0];
  for (const k of ["id", "question", "tags", "author", "isExpert", "dateTime", "answers", "likeCount"]) assert.ok(k in d, k);
});

test("discussions: create, list, like twice, unlike, comment", async () => {
  const created = await send("POST", "/api/discussions/create", { title: "Is free will real?", content: "Compatibilism vs hard determinism.", tags: ["ethics", "mind"] }, auth(other));
  assert.equal(created.status, 201);
  const id = created.body.discussion._id;

  const list = await get("/api/discussions/all");
  assert.equal(list.body.discussions[0]._id, id);
  assert.deepEqual(list.body.discussions[0].tags.map((t) => t.name).sort(), ["ethics", "mind"]);

  await send("PUT", `/api/discussions/${id}/like`, {}, auth(other));
  const liked = await send("PUT", `/api/discussions/${id}/like`, {}, auth(other));
  assert.equal(liked.body.likesCount, 1);
  const unliked = await send("PUT", `/api/discussions/${id}/dislike`, {}, auth(other));
  assert.equal(unliked.body.likesCount, 0);

  const comment = await send("POST", "/api/comments/create", { id, content: "Frankfurt cases help here." }, auth(philosopher));
  assert.equal(comment.status, 201);
  const cLike = await send("PUT", `/api/comments/${comment.body.comment._id}/like`, {}, auth(other));
  assert.equal(cLike.body.likesCount, 1);

  const one = await get(`/api/discussions/${id}`);
  assert.equal(one.body.discussion.comments[0].user.name, philosopher.name);
});

test("only the author can edit a discussion", async () => {
  const { body } = await send("POST", "/api/discussions/create", { title: "T", content: "C" }, auth(other));
  const res = await send("PUT", `/api/discussions/${body.discussion._id}/update`, { title: "X", content: "Y" }, auth(philosopher));
  assert.equal(res.status, 403);
});

test("bad ids return 400, not 500", async () => {
  assert.equal((await get("/api/discussions/not-an-id")).status, 400);
});

test("only the author can close a doubt, and inactive really deactivates", async () => {
  const doubt = await Doubt.findOne({ user: other._id });
  const stranger = await User.findOne({ _id: { $ne: other._id }, userType: "normal" });
  assert.equal((await send("PUT", `/api/doubts/${doubt._id}/inactive`, {}, auth(stranger))).status, 403);
  const closed = await send("PUT", `/api/doubts/${doubt._id}/inactive`, {}, auth(other));
  assert.equal(closed.status, 200);
  assert.equal(closed.body.doubt.isActive, false);
});

test("security headers are set and the token algorithm is pinned", async () => {
  const res = await fetch(base + "/api/content?limit=1");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  const none = jwt.sign({ id: String(other._id) }, null, { algorithm: "none" });
  assert.equal((await get("/api/content/me", { authorization: `Bearer ${none}` })).status, 401);
});

test("login is rate limited", async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await send("POST", "/api/auth/login", { email: "x@y.z", password: "p" }, { "content-type": "application/json" });
  assert.equal(last.status, 429);
});

test("health reports a connected database", async () => {
  const { status, body } = await get("/api/health");
  assert.equal(status, 200);
  assert.equal(body.db.state, "connected");
});

test("public seminar and article responses do not expose other users' email addresses", async () => {
  const seminars = await get("/api/seminars");
  assert.equal(seminars.status, 200);
  assert.ok(!JSON.stringify(seminars.body).includes("@"), "seminar list leaks an email");
  const one = await get(`/api/seminars/${seminars.body.seminars[0]._id}`);
  assert.ok(!JSON.stringify(one.body).includes("@"), "seminar detail leaks an email");
  const feed = await get("/api/content?limit=1");
  assert.ok(!JSON.stringify(feed.body).includes("@"), "article feed leaks an email");
  const article = await get(`/api/content/${feed.body.contents[0]._id}`);
  assert.ok(!JSON.stringify(article.body).includes("@"), "article leaks an email");
});
