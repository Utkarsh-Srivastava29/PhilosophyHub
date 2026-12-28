"""The argument-map format the model is trained to produce and the API returns."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator

NodeType = Literal["claim", "objection", "reply"]
Relation = Literal["supports", "attacks"]


class Node(BaseModel):
    id: str = Field(pattern=r"^[A-Za-z][A-Za-z0-9_]{0,15}$")
    type: NodeType
    text: str = Field(min_length=1, max_length=400)


class Edge(BaseModel):
    source: str
    target: str
    relation: Relation


class ArgumentMap(BaseModel):
    """`thesis` is the main conclusion; claims support it, objections attack, replies answer objections."""

    thesis: str = Field(min_length=1, max_length=400)
    nodes: list[Node] = Field(default_factory=list, max_length=40)
    edges: list[Edge] = Field(default_factory=list, max_length=80)

    @model_validator(mode="after")
    def _consistent(self) -> "ArgumentMap":
        ids = [n.id for n in self.nodes]
        if len(ids) != len(set(ids)):
            raise ValueError("node ids must be unique")
        known = set(ids) | {"thesis"}
        for e in self.edges:
            if e.source not in known or e.target not in known:
                raise ValueError(f"edge {e.source}->{e.target} points to an unknown node")
            if e.source == e.target:
                raise ValueError("an edge cannot point to itself")
        return self

    def summary(self) -> str:
        """Plain-language reading of the map, used for screen readers and text-to-speech."""
        by_id = {n.id: n for n in self.nodes}
        lines = [f"Main thesis: {self.thesis}"]
        for kind, label in (("claim", "Supporting claim"), ("objection", "Objection"), ("reply", "Reply")):
            for n in (n for n in self.nodes if n.type == kind):
                targets = [by_id[e.target].text if e.target in by_id else "the thesis"
                           for e in self.edges if e.source == n.id]
                about = f" (against: {targets[0]})" if kind != "claim" and targets else ""
                lines.append(f"{label}: {n.text}{about}")
        return "\n".join(lines)
