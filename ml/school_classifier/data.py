"""Download the books, strip Project Gutenberg boilerplate and cut them into labelled passages."""
from __future__ import annotations

import argparse
import json
import random
import re
import urllib.request
from pathlib import Path

import yaml

HERE = Path(__file__).parent
RAW = HERE / "data" / "raw"
OUT = HERE / "data" / "passages.jsonl"
URL = "https://www.gutenberg.org/cache/epub/{id}/pg{id}.txt"

START = re.compile(r"\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*", re.I | re.S)
END = re.compile(r"\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG EBOOK", re.I)


def load_books(path: Path = HERE / "books.yaml") -> list[dict]:
    cfg = yaml.safe_load(path.read_text())
    return [
        {**book, "school": school, "split": book.get("split", "train")}
        for school, books in cfg["schools"].items()
        for book in books
    ]


def download(book_id: int) -> str:
    RAW.mkdir(parents=True, exist_ok=True)
    f = RAW / f"{book_id}.txt"
    if not f.exists():
        with urllib.request.urlopen(URL.format(id=book_id), timeout=60) as r:
            f.write_bytes(r.read())
    return f.read_text(encoding="utf-8", errors="ignore")


def strip_boilerplate(text: str) -> str:
    m = START.search(text)
    if m:
        text = text[m.end():]
    m = END.search(text)
    if m:
        text = text[: m.start()]
    return text


def passages(text: str, words: int = 200, min_words: int = 120) -> list[str]:
    """Cut the body into ~`words`-word passages along paragraph boundaries.

    Short lines that look like headings, tables of contents or footnote markers are skipped.
    """
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    paras = [p for p in paras if len(p.split()) >= 12 and not p.isupper()]
    out, cur = [], []
    for p in paras:
        cur.extend(p.split())
        while len(cur) >= words:
            out.append(" ".join(cur[:words]))
            cur = cur[words:]
    if len(cur) >= min_words:
        out.append(" ".join(cur))
    # Drop the first few passages: prefaces and translators' notes are not the author's voice.
    return out[3:]


def build(max_per_book: int = 400, seed: int = 13) -> list[dict]:
    rng = random.Random(seed)
    rows = []
    for book in load_books():
        chunks = passages(strip_boilerplate(download(book["id"])))
        rng.shuffle(chunks)
        for i, text in enumerate(chunks[:max_per_book]):
            rows.append({
                "text": text,
                "label": book["school"],
                "book_id": book["id"],
                "author": book["author"],
                "split": book["split"],
                "idx": i,
            })
    return rows


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--max-per-book", type=int, default=400)
    args = ap.parse_args()
    rows = build(args.max_per_book)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    by = {}
    for r in rows:
        by.setdefault((r["label"], r["split"]), 0)
        by[(r["label"], r["split"])] += 1
    for (label, split), n in sorted(by.items()):
        print(f"{label:16s} {split:5s} {n}")
    print(f"wrote {len(rows)} passages to {OUT}")
