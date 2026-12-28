"""One prompt format shared by LoRA training and inference, so they never drift apart."""
from __future__ import annotations

SYSTEM = (
    "You map philosophical arguments. Read the passage and return only JSON with keys "
    '"thesis" (the main conclusion), "nodes" (each {"id","type","text"}, type is claim, objection or reply) '
    'and "edges" (each {"source","target","relation"}, relation is supports or attacks; target may be "thesis"). '
    "Claims support the thesis or another claim, objections attack, replies attack an objection. "
    "Paraphrase briefly. Do not add arguments that are not in the passage."
)


def messages(passage: str, answer: str | None = None) -> list[dict]:
    msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": passage.strip()}]
    if answer is not None:
        msgs.append({"role": "assistant", "content": answer})
    return msgs
