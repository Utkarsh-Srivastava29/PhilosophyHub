# API latency benchmark

Real Express app, real MongoDB (mongodb-memory-server), real HTTP requests from the same machine.
Seeded data: 60 users, 3,000 articles (up to 30 likes and 25 comments each), 800 doubts with
up to 5 answers each, 300 seminars. 150 timed requests per endpoint after 20 warm-up requests.

| Endpoint | Path | Mean before (ms) | Mean after (ms) | Reduction | p95 (ms) | Response (KB) |
|---|---|---|---|---|---|---|
| content feed | `/api/content?page=1&limit=10` | 11.9 | 5.81 | **51%** | 13.79 → 7.12 | 126.5 → 11.1 |
| content feed page 50 | `/api/content?page=50&limit=10` | 12.66 | 6.62 | **48%** | 15.03 → 7.46 | 129.2 → 11.3 |
| content by category | `/api/content?category=Ethics&limit=10` | 6.38 | 2.29 | **64%** | 7.75 → 2.68 | 125 → 9.8 |
| content search | `/api/content?search=virtue%20truth&limit=10` | 8.42 | 5.66 | **33%** | 9.94 → 5.97 | 121.5 → 9.9 |
| my content (auth) | `/api/content/me?limit=10` | 6.53 | 2.34 | **64%** | 8.19 → 2.78 | 116.2 → 9.3 |
| all doubts | `/api/doubts/all` | 79.91 | 38.43 | **52%** | 92.69 → 44.83 | 1002.3 → 1002.3 |
| seminars | `/api/seminars` | 17.66 | 8.3 | **53%** | 18.95 → 9.26 | 423.9 → 423.9 |

**Average of the mean latencies: 20.5 ms → 9.9 ms (52% lower).**

What changed:
- Compound indexes for the feed, category filter, author profile, doubts and answers.
- The content list runs as one aggregation: it skips the full text and comment bodies, counts likes
  and comments with `$size`, and fetches only the author's name and email. The total is counted in parallel.
- Doubts and seminars use `.lean()` and select only the fields the pages show.

Reproduce: `npm run bench` (writes nothing) or `node bench/run.js --out bench/optimized.json && npm run bench:report`.
Numbers depend on the machine; compare before and after on the same machine.
