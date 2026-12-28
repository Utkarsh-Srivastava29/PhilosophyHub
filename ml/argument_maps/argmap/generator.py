"""Produces argument maps: the LoRA model when configured, otherwise the rule-based mapper."""
from __future__ import annotations

import logging
import os
import threading

from .heuristic import heuristic_map
from .parse import parse_map
from .prompt import messages
from .schema import ArgumentMap

log = logging.getLogger(__name__)


class Mapper:
    """ARGMAP_ADAPTER points at a trained LoRA adapter; ARGMAP_BASE_MODEL at its base model."""

    def __init__(self, adapter: str | None = None, base: str | None = None, max_new_tokens: int = 512):
        self.adapter = adapter if adapter is not None else os.getenv("ARGMAP_ADAPTER") or None
        self.base = base or os.getenv("ARGMAP_BASE_MODEL", "Qwen/Qwen2.5-0.5B-Instruct")
        self.max_new_tokens = max_new_tokens
        self._model = self._tok = None
        self._lock = threading.Lock()

    @property
    def backend(self) -> str:
        return "lora" if self.adapter else "rules"

    def _load(self):
        if self._model is None:
            from peft import PeftModel
            from transformers import AutoModelForCausalLM, AutoTokenizer
            self._tok = AutoTokenizer.from_pretrained(self.adapter)
            base = AutoModelForCausalLM.from_pretrained(self.base)
            self._model = PeftModel.from_pretrained(base, self.adapter).eval()
        return self._model, self._tok

    def map(self, text: str) -> tuple[ArgumentMap, str]:
        """Returns the map and which backend made it. Falls back to rules if the model's output is invalid."""
        if self.adapter:
            try:
                import torch
                with self._lock:
                    model, tok = self._load()
                    ids = tok.apply_chat_template(messages(text), add_generation_prompt=True, return_tensors="pt")
                    if hasattr(ids, "input_ids"):
                        ids = ids["input_ids"]
                    with torch.no_grad():
                        out = model.generate(ids, max_new_tokens=self.max_new_tokens, do_sample=False,
                                             pad_token_id=tok.eos_token_id)
                return parse_map(tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)), "lora"
            except Exception as e:  # noqa: BLE001 - any model failure degrades to the rule-based map
                log.warning("model mapping failed, using rules: %s", e)
        return heuristic_map(text), "rules"
