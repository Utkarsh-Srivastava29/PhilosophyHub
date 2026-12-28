"""A transparent rule-based mapper: the fallback when no fine-tuned model is loaded, and a baseline.

It splits the text into sentences and labels them by discourse markers: "one might object", "critics say"
mark objections; "in reply", or a "but/however" sentence right after an objection, mark replies; "therefore",
"thus" mark the thesis. Everything else is a supporting claim.
"""
from __future__ import annotations

import re

from .schema import ArgumentMap, Edge, Node

OBJECTION = re.compile(r"\b((some|one|someone|others?|critics|opponents|skeptics)\s+(may|might|could|will|would)?\s*"
                       r"(object|reply|say|argue|point out|claim|identify)|it (may|might|could) be (objected|said|argued)|"
                       r"(an|the) objection|it is objected|critics|opponents)\b", re.I)
REPLY = re.compile(r"^(in reply|in response|to this|the answer|this objection fails|this misses)\b", re.I)
CONTRAST = re.compile(r"^(but|however|yet|nevertheless|still)\b", re.I)
THESIS = re.compile(r"\b(therefore|thus|hence|so it follows|consequently|we must conclude|in conclusion)\b", re.I)


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"'(])", re.sub(r"\s+", " ", text).strip())
    return [p.strip() for p in parts if len(p.split()) >= 3]


def heuristic_map(text: str) -> ArgumentMap:
    sents = sentences(text)[:30]
    if not sents:
        raise ValueError("text too short to map")
    thesis_i = next((i for i, s in enumerate(sents) if THESIS.search(s)), 0)
    thesis = sents[thesis_i][:400]
    nodes, edges = [], []
    last_claim, last_obj, prev = None, None, None
    counts = {"claim": 0, "objection": 0, "reply": 0}
    for i, s in enumerate(sents):
        if i == thesis_i:
            continue
        if OBJECTION.search(s):
            kind = "objection"
        elif last_obj and (REPLY.search(s) or (CONTRAST.search(s) and prev == "objection")):
            kind = "reply"
        else:
            kind = "claim"
        counts[kind] += 1
        nid = f"{kind[0]}{counts[kind]}"
        nodes.append(Node(id=nid, type=kind, text=s[:400]))
        if kind == "claim":
            edges.append(Edge(source=nid, target="thesis", relation="supports"))
            last_claim = nid
            prev = kind
        elif kind == "objection":
            edges.append(Edge(source=nid, target=last_claim or "thesis", relation="attacks"))
            last_obj = nid
            prev = kind
        else:
            edges.append(Edge(source=nid, target=last_obj, relation="attacks"))
        prev = kind
    return ArgumentMap(thesis=thesis, nodes=nodes, edges=edges)
