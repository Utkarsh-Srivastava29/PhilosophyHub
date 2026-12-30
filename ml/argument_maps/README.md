# Argument maps

Turns a philosophical passage into an **argument map**: its thesis, the claims that support it, the
objections against it and the replies to those objections. It is served by a FastAPI service that also
works by voice in **Hindi, Hinglish or English** through Sarvam AI, so visually impaired users can speak
an argument and hear its structure read back.

> Status: in progress. The service, the rule-based mapper, the LoRA training pipeline, a 398-passage
> training set and Sarvam voice are built and tested. GPU training runs on Kaggle (`../kaggle/`).

## How it works

```
speech (hi/Hinglish/en) ──Sarvam speech-to-text, translate mode──▶ English text
text ──▶ mapper ──▶ ArgumentMap {thesis, nodes[claim|objection|reply], edges[supports|attacks]}
map ──▶ plain-language summary ──Sarvam translate──▶ Hindi ──Sarvam text-to-speech──▶ audio
```

- **Mapper.** If `ARGMAP_ADAPTER` points at a trained LoRA adapter, the small LLM writes the map as JSON.
  The output is parsed tolerantly (code fences, chatty text, trailing commas, edges to missing nodes) and
  validated against the schema. If the model is not configured or its output is invalid, a transparent
  rule-based mapper answers instead, so the service never returns nothing. Each response says which one
  answered (`backend: "lora" | "rules"`).
- **Accessibility.** Every response includes a plain-language `summary`. The web page
  (`client/src/pages/ArgumentMap.jsx`, route `/argument-map`) has labelled controls, a live status region
  for screen readers, a one-button voice recorder and an audio player that plays the clips in order.

## API

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/health` | | `{ok, mapper, voice}` |
| POST | `/map` | `{"text": "..."}` (20–6000 chars) | `{map, summary, backend}` |
| POST | `/speak` | `{"map": {...}, "language": "hi-IN" \| "en-IN"}` | `{spoken_summary, audio_base64_wav[]}` |
| POST | `/voice/map` | multipart `audio` (≤5 MB), `language` | map + `transcript`, `spoken_summary`, audio |

Voice endpoints return 503 with a clear message when `SARVAM_API_KEY` is not set.

## Run

```bash
pip install -r requirements.txt -r requirements-dev.txt
uvicorn argmap.api:app --reload            # http://localhost:8000/docs
pytest -q                                  # 12 tests, Sarvam mocked
```

With Docker (small image, rule-based mapper and voice):

```bash
docker build -t argmap-api .
docker run -p 8000:8000 -e SARVAM_API_KEY=your_key argmap-api
```

To serve a trained adapter, build with `--build-arg WITH_MODEL=1`, mount the adapter and set
`ARGMAP_ADAPTER`. `docker compose up` also starts an MLflow UI on port 5001.

| Variable | Purpose |
|---|---|
| `SARVAM_API_KEY` | Enables voice. Get one from the Sarvam AI dashboard. |
| `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TRANSLATE_MODEL`, `SARVAM_TTS_SPEAKER` | Override model or voice names without code changes. |
| `ARGMAP_ADAPTER`, `ARGMAP_BASE_MODEL` | LoRA adapter path and its base model (default `Qwen/Qwen2.5-0.5B-Instruct`). |
| `CORS_ORIGINS` | Comma-separated allowed origins for the web app. |

## Training the LoRA model

```bash
pip install -r requirements-ml.txt
python data/build_dataset.py               # 380 training + 18 dev passages with their correct maps
python eval_rules.py data/seed.jsonl data/dev.jsonl   # the baseline to beat
python train_lora.py --eval-before         # GPU recommended; see ../kaggle/ for a free Kaggle GPU
mlflow ui --backend-store-uri sqlite:///mlflow.db
```

**Data.** `data/topics.py` holds 44 philosophical arguments written as bare clauses (thesis, claims,
sub-claims, objections, replies). `data/build_dataset.py` writes each one out in many ways: thesis first or
last, about 70 different discourse markers, claims dropped, merged or reordered, objections with or without
replies. Because each passage is assembled from known parts, its map is correct by construction, and many
passages use wording the rule-based mapper does not know. Six arguments are held out as the dev set, and the
12 hand-written maps of famous arguments in `data/seed.jsonl` are the test set; neither is trained on.

**Training.** `train_lora.py` freezes the base model and trains rank-16 LoRA adapters on the attention and
MLP projections (1.75% of the weights), with the loss on the JSON answer only and a linear learning-rate
schedule. MLflow logs the parameters, the loss and the dev scores after each epoch.

**Scores** (`argmap/metrics.py`), for the model and the rule-based mapper on the same passages:

| Metric | Meaning |
|---|---|
| `valid_json_rate` | share of outputs that parse and pass the schema |
| `node_type_f1` | right number of claims, objections and replies |
| `node_match_f1` | nodes with the right type and wording that overlaps a reference node |
| `edge_f1` | matched nodes linked the same way (supports or attacks the same target) |
| `thesis_f1` | word overlap with the reference thesis |

**First full run** (CPU, 2 epochs, 380 passages, 46 minutes; `results/lora.json`):

| On the 12 hand-written test maps | LoRA model | Rule-based mapper |
|---|---|---|
| valid JSON | 1.00 | 1.00 |
| node-type F1 | 0.92 | 0.92 |
| node-match F1 | 0.62 | **0.76** |
| edge F1 | 0.46 | 0.47 |
| thesis F1 | **0.82** | 0.45 |

On the held-out dev arguments the model is far ahead (node-match F1 0.88–0.91 against 0.62 for the
rules), and on real passages it finds the thesis much better, but it does not yet beat the rules on the
hand-written maps: it paraphrases claims more than the references do, and the template-built training
passages are cleaner than real prose. Next: add real annotated passages to the training set and train
longer on a GPU (`../kaggle/`). Until the model wins, the live site keeps the rule-based mapper.
