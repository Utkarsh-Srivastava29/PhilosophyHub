// AI routes: classifier parity with scikit-learn, argument mapping, and voice behaviour without a key.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { predictSchool, tokenize } from "../utils/schoolModel.js";
import { chunks } from "../utils/sarvam.js";

process.env.RATE_LIMIT_OFF = "1";
delete process.env.SARVAM_API_KEY;
let server, base;
const post = (p, b) =>
  fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(
    async (r) => ({ status: r.status, body: await r.json() })
  );

before(async () => {
  const { default: app } = await import("../app.js");
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("classifier matches scikit-learn's predictions on reference passages", () => {
  const ref = JSON.parse(readFileSync(new URL("../ml/school_model_reference.json", import.meta.url)));
  const classes = JSON.parse(readFileSync(new URL("../ml/school_model.json", import.meta.url))).classes;
  for (const r of ref) {
    const p = predictSchool(r.text);
    assert.equal(p.school, r.label);
    const byClass = Object.fromEntries(p.probabilities.map((x) => [x.school, x.probability]));
    classes.forEach((c, i) => assert.ok(Math.abs(byClass[c] - r.proba[i]) < 0.001));
  }
});

test("tokenizer strips accents and drops one-letter words like scikit-learn", () => {
  assert.deepEqual(tokenize("Café a priori, I think"), ["cafe", "priori", "think"]);
});

test("POST /api/ai/school works without a database and explains its answer", async () => {
  const { status, body } = await post("/api/ai/school", {
    text: "Virtue alone is sufficient for happiness. Do not be disturbed by things outside your control; only your judgements about them are yours.",
  });
  assert.equal(status, 200);
  assert.equal(body.probabilities.length, 6);
  assert.ok(Math.abs(body.probabilities.reduce((s, p) => s + p.probability, 0) - 1) < 1e-6);
  assert.ok(Array.isArray(body.evidence));
});

test("POST /api/ai/school rejects text that is too short", async () => {
  const { status } = await post("/api/ai/school", { text: "too short" });
  assert.equal(status, 400);
});

test("POST /api/ai/map finds the thesis, an objection and its reply", async () => {
  const { status, body } = await post("/api/ai/map", {
    text: "Knowledge comes from experience. We learn colours by seeing them. Some might object that mathematics is known without experience. But mathematical ideas are built from counting real things. Therefore all knowledge rests on experience.",
  });
  assert.equal(status, 200);
  assert.match(body.map.thesis, /^Therefore/);
  const types = body.map.nodes.map((n) => n.type);
  assert.ok(types.includes("objection") && types.includes("reply"));
  assert.match(body.summary, /^Main thesis:/);
});

test("voice routes answer 503 with a plain message when Sarvam is not configured", async () => {
  const { status, body } = await post("/api/ai/speak", { summary: "Main thesis: x", language: "hi-IN" });
  assert.equal(status, 503);
  assert.match(body.message, /not available/);
  assert.doesNotMatch(body.message, /SARVAM|Sarvam|api|status/i); // nothing internal reaches readers
  const st = await fetch(base + "/api/ai/status").then((r) => r.json());
  assert.equal(st.voice, false);
});

test("long text is chunked for the speech API without losing words", () => {
  const text = "One sentence here. ".repeat(80);
  const parts = chunks(text, 450);
  assert.ok(parts.every((p) => p.length <= 450));
  assert.equal(parts.join(" ").split(" ").filter(Boolean).length, text.split(" ").filter(Boolean).length);
});
