"""Turn raw model output into a validated ArgumentMap, tolerating common small-model slips."""
from __future__ import annotations

import json
import re

from pydantic import ValidationError

from .schema import ArgumentMap

FENCE = re.compile(r"```(?:json)?\s*(.*?)```", re.S)


def _first_json_object(text: str) -> str | None:
    """The first balanced {...} block, ignoring braces inside strings."""
    start = text.find("{")
    while start != -1:
        depth, in_str, esc = 0, False, False
        for i in range(start, len(text)):
            c = text[i]
            if in_str:
                esc = (c == "\\") and not esc
                if c == '"' and not esc:
                    in_str = False
                continue
            if c == '"':
                in_str = True
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return text[start : i + 1]
        start = text.find("{", start + 1)
    return None


def parse_map(raw: str) -> ArgumentMap:
    """Raises ValueError when no valid map can be recovered."""
    m = FENCE.search(raw)
    candidate = _first_json_object(m.group(1) if m else raw)
    if candidate is None:
        raise ValueError("no JSON object in model output")
    candidate = re.sub(r",\s*([}\]])", r"\1", candidate)  # trailing commas
    try:
        data = json.loads(candidate)
    except json.JSONDecodeError as e:
        raise ValueError(f"invalid JSON: {e}") from e
    if isinstance(data, dict):
        # Drop edges that point at missing nodes instead of rejecting the whole map.
        ids = {n.get("id") for n in data.get("nodes", []) if isinstance(n, dict)} | {"thesis"}
        data["edges"] = [e for e in data.get("edges", []) if isinstance(e, dict)
                         and e.get("source") in ids and e.get("target") in ids and e.get("source") != e.get("target")]
    try:
        return ArgumentMap.model_validate(data)
    except ValidationError as e:
        raise ValueError(f"map failed validation: {e.error_count()} errors") from e
