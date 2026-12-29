# PhilosophyHub

A discussion platform for philosophy: articles by philosophers, a Q&A board for doubts, open discussions
with comments, and seminars. Two AI projects sit alongside it: a classifier that names the **school of
thought** behind a passage, and **argument maps** with Hindi/Hinglish voice access for visually impaired users.

| Part | Stack | Folder |
|---|---|---|
| REST API | Node.js, Express 5, MongoDB (Mongoose), JWT | `server/` |
| Web app | React 19, Vite, Tailwind | `client/` |
| School-of-thought classifier (in progress) | PyTorch, Hugging Face Transformers, scikit-learn, MLflow | `ml/school_classifier/` |
| Argument maps (in progress) | LoRA (PEFT) on a small LLM, FastAPI, Docker, MLflow, Sarvam AI | `ml/argument_maps/` |

CI runs the API tests, the argument-map tests and the client build on every push.

## REST API

46 endpoints (45 under `/api`, plus `/`) for auth (email OTP, signup, login, profile), articles, doubts and
answers, discussions and comments, seminars, and AI (`/api/ai`: school-of-thought classifier, argument maps,
Hindi/Hinglish voice through Sarvam AI).

**Security**
- JWT bearer auth, verified with HS256 only, 7-day expiry. Passwords and OTPs are hashed with bcrypt.
- OTPs are generated with `crypto.randomInt`, and repeated wrong attempts block the email for a while.
- Signup requires an email verified by OTP, checked on the server, and a password of 8+ characters.
- Public responses never include other users' email addresses.
- Login, signup and OTP are rate-limited: 30 attempts per 15 minutes per IP.
- Security headers (helmet), and JSON bodies are capped at 100 KB.
- Only the author can edit or delete their own article, discussion or seminar, or open and close their own doubt.
- Search input is escaped before it reaches a regular expression.

**Performance.** List endpoints use compound indexes, lean queries and an aggregation that skips full
text and comment bodies. Measured on a seeded database (3,000 articles, 800 doubts, 300 seminars):

| Endpoint | Mean before | Mean after |
|---|---|---|
| Article feed | 11.9 ms | 5.8 ms |
| Article feed, filtered by category | 6.4 ms | 2.3 ms |
| All doubts with answers | 79.9 ms | 38.4 ms |
| Seminars | 17.7 ms | 8.3 ms |
| **Average across 7 list endpoints** | **20.5 ms** | **9.9 ms (52% lower)** |

Full table and method: [`server/bench/RESULTS.md`](server/bench/RESULTS.md). Reproduce with `npm run bench`.

```bash
cd server && npm install
npm test        # 23 integration tests against an in-memory MongoDB
npm run bench   # latency benchmark
npm start       # needs server/.env (see .env.example)
```

## School-of-thought classifier (in progress)

This fine-tunes a multilingual transformer (XLM-RoBERTa) on passages from 23 Project Gutenberg books in
six schools of thought. Evaluation uses books the model never saw, and the result is compared with a
TF-IDF baseline. See [`ml/school_classifier/README.md`](ml/school_classifier/README.md).

## Argument maps (in progress)

This maps a passage's thesis, claims, objections and replies. You can speak an argument in Hindi,
Hinglish or English and hear the map read back in Hindi through Sarvam AI. Parts:
- a FastAPI service in Docker
- a LoRA training pipeline tracked in MLflow
- an accessible `/argument-map` page in the web app

See [`ml/argument_maps/README.md`](ml/argument_maps/README.md).

## Deploying

Pushing to `main` runs CI. The two Vercel projects (API in `server`, website in `client`) then deploy
the new commit. Step-by-step instructions, including MongoDB Atlas settings and the `/api/health` check,
are in [DEPLOYMENT.md](DEPLOYMENT.md#updating-the-live-site-after-a-change).

## Local setup

See [LOCAL_SETUP.md](LOCAL_SETUP.md) and [DEPLOYMENT.md](DEPLOYMENT.md). In short:
- **API:** `server/.env` from `.env.example`, then `npm start` on port 5000. To try it with sample data and no database setup, run `node bench/devserver.js`.
- **Web app:** `client/.env` with `VITE_BACKEND_URI` and `VITE_ARGMAP_URI`, then `npm run dev`.
- **Argument-map service:** `uvicorn argmap.api:app` on port 8000.
