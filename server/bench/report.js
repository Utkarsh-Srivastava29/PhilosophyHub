// Builds bench/RESULTS.md from bench/baseline.json (before) and bench/optimized.json (after).
import { readFileSync, writeFileSync } from "fs";
const load = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const before = load("./baseline.json"), after = load("./optimized.json");
const pct = (a, b) => Math.round((1 - b / a) * 100);
let rows = "", sumB = 0, sumA = 0;
for (const b of before.results) {
  const a = after.results.find((x) => x.name === b.name);
  sumB += b.mean_ms; sumA += a.mean_ms;
  rows += `| ${b.name} | \`${b.path}\` | ${b.mean_ms} | ${a.mean_ms} | **${pct(b.mean_ms, a.mean_ms)}%** | ${b.p95_ms} → ${a.p95_ms} | ${b.kb} → ${a.kb} |\n`;
}
const md = `# API latency benchmark

Real Express app, real MongoDB (mongodb-memory-server), real HTTP requests from the same machine.
Seeded data: 60 users, 3,000 articles (up to 30 likes and 25 comments each), 800 doubts with
up to 5 answers each, 300 seminars. ${before.iterations} timed requests per endpoint after 20 warm-up requests.

| Endpoint | Path | Mean before (ms) | Mean after (ms) | Reduction | p95 (ms) | Response (KB) |
|---|---|---|---|---|---|---|
${rows}
**Average of the mean latencies: ${(sumB / before.results.length).toFixed(1)} ms → ${(sumA / after.results.length).toFixed(1)} ms (${pct(sumB, sumA)}% lower).**

What changed:
- Compound indexes for the feed, category filter, author profile, doubts and answers.
- The content list runs as one aggregation: it skips the full text and comment bodies, counts likes
  and comments with \`$size\`, and fetches only the author's name and email. The total is counted in parallel.
- Doubts and seminars use \`.lean()\` and select only the fields the pages show.

Reproduce: \`npm run bench\` (writes nothing) or \`node bench/run.js --out bench/optimized.json && npm run bench:report\`.
Numbers depend on the machine; compare before and after on the same machine.
`;
writeFileSync(new URL("./RESULTS.md", import.meta.url), md);
console.log(md);
