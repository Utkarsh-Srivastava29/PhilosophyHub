# Argument maps

Turns a philosophical passage into an **argument map**: its thesis, the claims that support it, the
objections against it and the replies to those objections. It is served by a FastAPI service that also
works by voice in **Hindi, Hinglish or English** through Sarvam AI, so visually impaired users can speak
an argument and hear its structure read back.

> Status: in progress. The service, the rule-based mapper, the LoRA training pipeline and Sarvam voice
> are built and tested. The LoRA model has so far only been trained in a short CPU smoke test on the
> 12-example seed set; a full run needs a larger annotated set and a GPU.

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
python data/make_seed.py                   # 12 hand-written, schema-validated maps of classic arguments
python train_lora.py --data data/seed.jsonl --eval-before
mlflow ui --backend-store-uri sqlite:///mlflow.db
```

`train_lora.py` freezes the base model and trains rank-16 LoRA adapters on the attention projections,
with the loss on the JSON answer only. It logs parameters, loss and two eval metrics to MLflow:
the share of held-out passages that produce a valid map, and node-type F1 against the reference map.

**Baseline to beat:** `python eval_rules.py` scores the rule-based mapper at node-type F1 0.92 on the
seed set. That is optimistic, because the rules were tuned on the same 12 passages.

**Next steps:** annotate a few hundred passages from the school-classifier corpus (by hand or with a
larger model, then reviewed) to replace the seed set, train on a GPU, and report the held-out scores.
