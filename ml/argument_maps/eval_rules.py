"""Scores the rule-based mapper on a dataset, as the baseline the LoRA model has to beat.

  python eval_rules.py                       # hand-written test set (data/seed.jsonl)
  python eval_rules.py data/dev.jsonl
"""
import json
import sys
from pathlib import Path

from argmap.heuristic import heuristic_map
from argmap.metrics import average, score


def evaluate(path: str) -> dict:
    rows = [json.loads(l) for l in Path(path).open()]
    return average([score(heuristic_map(x["passage"]), x["map"]) for x in rows]) | {"passages": len(rows)}


if __name__ == "__main__":
    for path in sys.argv[1:] or ["data/seed.jsonl"]:
        r = evaluate(path)
        print(f"rule-based mapper on {path} ({r.pop('passages')} passages): "
              + "  ".join(f"{k} {v:.3f}" for k, v in r.items()))
