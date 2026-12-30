"""Scores a predicted argument map against a reference map. Used by eval_rules.py and train_lora.py.

- node_type_f1: agreement on how many claims, objections and replies there are (ignores wording).
- node_match_f1: a predicted node counts only if it has the right type AND its words overlap a reference
  node of that type (token F1 >= 0.5), each reference node matched at most once.
- edge_f1: matched nodes must also be linked the same way (same relation, same matched target).
- thesis_f1: word overlap between the predicted and reference thesis.
"""
from __future__ import annotations

import re
from collections import Counter

WORD = re.compile(r"[a-z0-9']+")
STOP = {"the", "a", "an", "of", "to", "and", "is", "that", "it", "in", "be", "as", "so", "this", "are", "or", "for"}


def _words(text: str) -> Counter:
    return Counter(w for w in WORD.findall(text.lower()) if w not in STOP)


def token_f1(a: str, b: str) -> float:
    x, y = _words(a), _words(b)
    tp = sum((x & y).values())
    return 0.0 if tp == 0 else 2 * tp / (sum(x.values()) + sum(y.values()))


def _f1(tp: int, n_pred: int, n_ref: int) -> float:
    return 0.0 if tp == 0 else 2 * tp / (n_pred + n_ref)


def score(pred, ref: dict, threshold: float = 0.5) -> dict:
    """`pred` is an ArgumentMap (or None when the output did not parse); `ref` is the reference map as a dict."""
    ref_nodes = ref["nodes"]
    if pred is None:
        return {"node_type_f1": 0.0, "node_match_f1": 0.0, "edge_f1": 0.0, "thesis_f1": 0.0}
    p_types, r_types = Counter(n.type for n in pred.nodes), Counter(n["type"] for n in ref_nodes)
    type_f1 = _f1(sum((p_types & r_types).values()), sum(p_types.values()), sum(r_types.values()))

    pairs = sorted(((token_f1(p.text, r["text"]), p.id, r["id"]) for p in pred.nodes for r in ref_nodes
                    if p.type == r["type"]), reverse=True)
    match, used = {"thesis": "thesis"}, set()
    for s, pid, rid in pairs:
        if s < threshold:
            break
        if pid not in match and rid not in used:
            match[pid] = rid
            used.add(rid)
    node_f1 = _f1(len(match) - 1, len(pred.nodes), len(ref_nodes))

    ref_edges = {(e["source"], e["target"], e["relation"]) for e in ref["edges"]}
    hits = sum((match.get(e.source), match.get(e.target), e.relation) in ref_edges for e in pred.edges)
    return {"node_type_f1": type_f1, "node_match_f1": node_f1, "edge_f1": _f1(hits, len(pred.edges), len(ref_edges)),
            "thesis_f1": token_f1(pred.thesis, ref["thesis"])}


def average(rows: list[dict]) -> dict:
    keys = rows[0].keys() if rows else []
    return {k: round(sum(r[k] for r in rows) / len(rows), 4) for k in keys}
