"""Scores the rule-based mapper against the hand-written seed maps (node-type F1), as a baseline for the LoRA model."""
import json
from collections import Counter
from pathlib import Path

from argmap.heuristic import heuristic_map


def f1(pred, ref):
    p, r = Counter(n.type for n in pred.nodes), Counter(n["type"] for n in ref["nodes"])
    tp = sum((p & r).values())
    return 0.0 if tp == 0 else 2 * tp / (sum(p.values()) + sum(r.values()))


rows = [json.loads(l) for l in Path("data/seed.jsonl").open()]
scores = [f1(heuristic_map(x["passage"]), x["map"]) for x in rows]
print(f"rule-based mapper: node-type F1 {sum(scores) / len(scores):.3f} on {len(rows)} seed passages")
