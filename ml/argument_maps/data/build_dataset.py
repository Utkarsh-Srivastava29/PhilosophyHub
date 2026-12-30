"""Builds the LoRA training data: passages written from the argument bank in topics.py, with their correct maps.

Each argument is written out many times in different ways: thesis first or last, different discourse markers
("moreover", "a natural worry is that", "the answer is that" ...), claims dropped, merged or reordered,
objections with or without replies. Because every passage is built from known parts, its map is correct by
construction. Many passages use wording that the rule-based mapper does not recognise, which is what the
fine-tuned model has to learn.

  python data/build_dataset.py            # writes data/train.jsonl and data/dev.jsonl

Splits never share an argument: the dev arguments are held out of training, and data/seed.jsonl
(hand-written maps of famous arguments) is the final test set.
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))
from argmap.schema import ArgumentMap  # noqa: E402
from topics import ARGUMENTS  # noqa: E402

THESIS_FIRST = ["{X}.", "I will argue that {x}.", "My claim is that {x}.", "I hold that {x}.",
                "The view defended here is that {x}.", "It can be shown that {x}.", "{X}, or so I shall argue."]
THESIS_LAST = ["Therefore, {x}.", "So {x}.", "It follows that {x}.", "For these reasons, {x}.", "Hence {x}.",
               "We should conclude that {x}.", "Thus {x}.", "This is why {x}.", "All this shows that {x}.",
               "Taken together, these points mean that {x}."]
CLAIM_FIRST = ["{X}.", "First, {x}.", "To begin with, {x}.", "Consider that {x}.", "Note that {x}.", "For one thing, {x}."]
CLAIM_NEXT = ["{X}.", "Moreover, {x}.", "Also, {x}.", "In addition, {x}.", "Besides, {x}.", "Further, {x}.",
              "And {x}.", "What is more, {x}."]
CLAIM_PAIR = ["{X}, and {y}.", "{X}; moreover, {y}.", "{X}, and besides, {y}."]
SUB = ["This is because {x}.", "After all, {x}.", "Indeed, {x}.", "For {x}.", "The reason is that {x}.",
       "To see this, note that {x}."]
OBJECTION = ["Some might object that {x}.", "Critics say that {x}.", "It may be objected that {x}.",
             "A natural worry is that {x}.", "Admittedly, someone could insist that {x}.",
             "Against this, it is often said that {x}.", "One might reply that {x}.", "Opponents point out that {x}.",
             "It is tempting to think that {x}.", "A sceptic will answer that {x}.", "The obvious complaint is that {x}.",
             "Many people feel that {x}."]
OBJECTION_ON_CLAIM = ["Someone may doubt this, saying that {x}.", "Here a critic will say that {x}.",
                      "This step can be challenged: {x}.", "Not everyone accepts this, since {x}.",
                      "One might object to this point that {x}."]
REPLY = ["In reply, {x}.", "But {x}.", "However, {x}.", "The answer is that {x}.", "Yet {x}.",
         "This objection fails, because {x}.", "In response, {x}.", "This worry is misplaced: {x}.",
         "Still, {x}.", "That is too quick, since {x}.", "The worry dissolves once we see that {x}."]


def cap(s: str) -> str:
    return s[0].upper() + s[1:]


def fill(template: str, x: str, y: str = "") -> str:
    return template.format(x=x, X=cap(x), y=y)


def render(arg, rng: random.Random) -> dict:
    thesis, claims, subs, objections = arg
    idx = list(range(len(claims)))
    if len(idx) >= 3 and rng.random() < 0.3:
        idx.remove(rng.choice(idx))
    if rng.random() < 0.25:
        rng.shuffle(idx)
    subs = [s for s in subs if s[0] in idx and rng.random() < 0.7]
    objs = [o for o in objections if (o[2] is None or o[2] in idx) and rng.random() < 0.8]
    if objections and not objs and rng.random() < 0.6:
        cand = [o for o in objections if o[2] is None or o[2] in idx]
        objs = cand[:1]

    nodes, edges, sents = [], [], []
    counts = {"claim": 0, "objection": 0, "reply": 0}

    def add(kind: str, text: str, target: str, relation: str) -> str:
        counts[kind] += 1
        nid = f"{kind[0]}{counts[kind]}"
        nodes.append({"id": nid, "type": kind, "text": cap(text) + "."})
        edges.append({"source": nid, "target": target, "relation": relation})
        return nid

    def add_objection(o, target_id: str, on_claim: bool):
        text, reply, _ = o
        oid = add("objection", text, target_id, "attacks")
        sents.append(fill(rng.choice(OBJECTION_ON_CLAIM if on_claim else OBJECTION), text))
        if reply and rng.random() < 0.85:
            add("reply", reply, oid, "attacks")
            sents.append(fill(rng.choice(REPLY), reply))

    first = rng.random() < 0.45
    if first:
        sents.append(fill(rng.choice(THESIS_FIRST), thesis))
    later = []  # objections against the thesis, placed after the claims
    i = 0
    while i < len(idx):
        c = idx[i]
        nxt = idx[i + 1] if i + 1 < len(idx) else None
        if nxt is not None and rng.random() < 0.15 and not any(s[0] == c for s in subs):
            add("claim", claims[c], "thesis", "supports")
            add("claim", claims[nxt], "thesis", "supports")
            sents.append(fill(rng.choice(CLAIM_PAIR), claims[c], claims[nxt]))
            done = [c, nxt]
            i += 2
        else:
            cid = add("claim", claims[c], "thesis", "supports")
            sents.append(fill(rng.choice(CLAIM_FIRST if not counts["claim"] - 1 else CLAIM_NEXT), claims[c]))
            for parent, text in subs:
                if parent == c:
                    add("claim", text, cid, "supports")
                    sents.append(fill(rng.choice(SUB), text))
            done = [c]
            i += 1
        for o in objs:
            if o[2] in done:
                target = next(n["id"] for n in nodes if n["text"] == cap(claims[o[2]]) + ".")
                add_objection(o, target, on_claim=True)
    later = [o for o in objs if o[2] is None]
    if first:
        for o in later:
            add_objection(o, "thesis", on_claim=False)
    else:
        before = rng.random() < 0.6
        if not before:
            for o in later:
                add_objection(o, "thesis", on_claim=False)
        sents.append(fill(rng.choice(THESIS_LAST), thesis))
        if before:
            for o in later:
                add_objection(o, "thesis", on_claim=False)

    amap = {"thesis": cap(thesis) + ".", "nodes": nodes, "edges": edges}
    ArgumentMap.model_validate(amap)  # every generated map must pass the API's own schema
    return {"passage": " ".join(sents), "map": amap}


def build(per_arg: int, dev_args: int, seed: int) -> tuple[list[dict], list[dict]]:
    rng = random.Random(seed)
    order = list(range(len(ARGUMENTS)))
    rng.shuffle(order)
    dev_ids, train_ids = set(order[:dev_args]), order[dev_args:]
    out = {"train": [], "dev": []}
    for split, ids, n in (("train", train_ids, per_arg), ("dev", sorted(dev_ids), max(2, per_arg // 3))):
        for a in ids:
            seen, tries = set(), 0
            while len(seen) < n and tries < n * 20:
                tries += 1
                ex = render(ARGUMENTS[a], rng)
                if ex["passage"] in seen:
                    continue
                seen.add(ex["passage"])
                out[split].append(ex | {"argument": a})
    rng.shuffle(out["train"])
    return out["train"], out["dev"]


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-arg", type=int, default=10, help="training passages written from each argument")
    ap.add_argument("--dev-args", type=int, default=6, help="arguments held out for the dev set")
    ap.add_argument("--seed", type=int, default=11)
    a = ap.parse_args()
    train, dev = build(a.per_arg, a.dev_args, a.seed)
    for name, rows in (("train", train), ("dev", dev)):
        path = HERE / f"{name}.jsonl"
        path.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows))
        print(f"{path.name}: {len(rows)} passages from {len({r['argument'] for r in rows})} arguments")
