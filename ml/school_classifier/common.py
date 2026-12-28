"""Shared helpers: load passages, split by book, score predictions."""
from __future__ import annotations

import json
from pathlib import Path

from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score

HERE = Path(__file__).parent
PASSAGES = HERE / "data" / "passages.jsonl"
RESULTS = HERE / "results"


def load_passages(path: Path = PASSAGES) -> list[dict]:
    if not path.exists():
        raise SystemExit(f"{path} not found: run `python data.py` first")
    return [json.loads(line) for line in path.open()]


def split(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    """Train on some books, test on books never seen in training."""
    train = [r for r in rows if r["split"] == "train"]
    test = [r for r in rows if r["split"] == "test"]
    assert not {r["book_id"] for r in train} & {r["book_id"] for r in test}, "book leaked into both splits"
    return train, test


def scores(y_true: list[str], y_pred: list[str], labels: list[str]) -> dict:
    return {
        "accuracy": round(accuracy_score(y_true, y_pred), 4),
        "macro_f1": round(f1_score(y_true, y_pred, average="macro", labels=labels), 4),
        "per_class": classification_report(y_true, y_pred, labels=labels, output_dict=True, zero_division=0),
        "confusion": {"labels": labels, "matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist()},
    }


def book_votes(rows: list[dict], preds: list[str]) -> dict:
    """Book-level accuracy: each held-out book gets the majority label of its passages."""
    votes: dict[int, dict[str, int]] = {}
    truth = {}
    for r, p in zip(rows, preds):
        votes.setdefault(r["book_id"], {}).setdefault(p, 0)
        votes[r["book_id"]][p] += 1
        truth[r["book_id"]] = r["label"]
    per_book = {b: max(v, key=v.get) for b, v in votes.items()}
    correct = sum(per_book[b] == truth[b] for b in per_book)
    return {"books": len(per_book), "correct": correct, "predicted": {str(b): per_book[b] for b in per_book}}


def save(name: str, payload: dict) -> Path:
    RESULTS.mkdir(exist_ok=True)
    p = RESULTS / f"{name}.json"
    p.write_text(json.dumps(payload, indent=2))
    return p
