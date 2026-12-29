// Signup must be backed by a verified email, enforced on the server.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import Otp from "../models/otp.js";

process.env.JWT_SECRET = "test-secret";
let mongo, server, base;
const post = (p, b) =>
  fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(
    async (r) => ({ status: r.status, body: await r.json() })
  );

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const { default: app } = await import("../app.js");
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

const user = { email: "new.reader@example.com", name: "New Reader", password: "a-long-password", phone: "9999999999", userType: "normal" };

test("signup without a verified email is refused", async () => {
  const r = await post("/api/auth/signup", user);
  assert.equal(r.status, 403);
});

test("a correct OTP allows one signup, then the verification is used up", async () => {
  await Otp.create({ email: user.email, otp: await bcrypt.hash("123456", 4), validUntil: new Date(Date.now() + 600000) });
  const wrong = await post("/api/auth/verify-otp", { email: user.email, otp: "000000" });
  assert.equal(wrong.status, 400);
  const right = await post("/api/auth/verify-otp", { email: user.email, otp: "123456" });
  assert.equal(right.status, 200);
  const reuse = await post("/api/auth/verify-otp", { email: user.email, otp: "123456" });
  assert.equal(reuse.status, 400, "a used code cannot be verified again");
  const ok = await post("/api/auth/signup", user);
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  assert.ok(ok.body.token);
  assert.equal(await Otp.countDocuments({ email: user.email }), 0);
});

test("short passwords are refused", async () => {
  await Otp.create({ email: "b@example.com", otp: "x", validUntil: new Date(), verifiedUntil: new Date(Date.now() + 60000) });
  const r = await post("/api/auth/signup", { ...user, email: "b@example.com", password: "short" });
  assert.equal(r.status, 400);
});
