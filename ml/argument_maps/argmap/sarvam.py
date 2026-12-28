"""Minimal async client for Sarvam AI speech and translation APIs (Indian languages, including Hinglish).

Model names and the base URL are settings, so a model upgrade needs no code change:
  SARVAM_API_KEY      required for voice features (sent as the api-subscription-key header)
  SARVAM_BASE_URL     default https://api.sarvam.ai
  SARVAM_STT_MODEL    speech-to-text model (default saaras:v3); mode "translate" returns English text
  SARVAM_TTS_MODEL    text-to-speech model (default bulbul:v2)
  SARVAM_TTS_SPEAKER  optional voice name
  SARVAM_TRANSLATE_MODEL  text translation model (default mayura:v1)
"""
from __future__ import annotations

import os

import httpx


class SarvamError(RuntimeError):
    pass


class Sarvam:
    def __init__(self, api_key: str | None = None, base_url: str | None = None,
                 transport: httpx.AsyncBaseTransport | None = None, timeout: float = 30.0):
        self.api_key = api_key if api_key is not None else os.getenv("SARVAM_API_KEY", "")
        self.base_url = (base_url or os.getenv("SARVAM_BASE_URL", "https://api.sarvam.ai")).rstrip("/")
        self.stt_model = os.getenv("SARVAM_STT_MODEL", "saaras:v3")
        self.tts_model = os.getenv("SARVAM_TTS_MODEL", "bulbul:v2")
        self.tts_speaker = os.getenv("SARVAM_TTS_SPEAKER") or None
        self.translate_model = os.getenv("SARVAM_TRANSLATE_MODEL", "mayura:v1")
        self._transport, self._timeout = transport, timeout

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    async def _post(self, path: str, **kw) -> dict:
        if not self.configured:
            raise SarvamError("Voice is not set up on this server yet (SARVAM_API_KEY is missing).")
        async with httpx.AsyncClient(base_url=self.base_url, timeout=self._timeout, transport=self._transport) as c:
            r = await c.post(path, headers={"api-subscription-key": self.api_key}, **kw)
        if r.status_code >= 400:
            raise SarvamError(f"Sarvam {path} returned {r.status_code}: {r.text[:200]}")
        return r.json()

    async def speech_to_english(self, audio: bytes, filename: str, content_type: str) -> tuple[str, str | None]:
        """Hindi, Hinglish or English speech -> English text. Returns (text, detected language code)."""
        data = await self._post("/speech-to-text", files={"file": (filename, audio, content_type)},
                                data={"model": self.stt_model, "mode": "translate"})
        text = data.get("transcript") or data.get("text") or ""
        if not text.strip():
            raise SarvamError("no speech recognised")
        return text, data.get("language_code")

    async def translate(self, text: str, target: str = "hi-IN", source: str = "en-IN") -> str:
        """Translates in chunks (the API caps input length) and joins the result."""
        out = []
        for chunk in _chunks(text, 900):
            data = await self._post("/translate", json={"input": chunk, "source_language_code": source,
                                                        "target_language_code": target, "model": self.translate_model})
            out.append(data.get("translated_text", ""))
        return "\n".join(out)

    async def speak(self, text: str, language: str = "hi-IN") -> list[str]:
        """Text -> list of base64 WAV clips, one per chunk, played in order."""
        clips = []
        for chunk in _chunks(text, 450):
            body = {"text": chunk, "target_language_code": language, "model": self.tts_model}
            if self.tts_speaker:
                body["speaker"] = self.tts_speaker
            clips.extend((await self._post("/text-to-speech", json=body)).get("audios", []))
        return clips


def _chunks(text: str, limit: int) -> list[str]:
    """Split on line and sentence boundaries so no chunk exceeds `limit` characters."""
    import re
    pieces = [p for p in re.split(r"(?<=[.!?।])\s+|\n+", text) if p.strip()]
    out, cur = [], ""
    for p in pieces:
        while len(p) > limit:
            out.append(p[:limit]); p = p[limit:]
        if len(cur) + len(p) + 1 > limit and cur:
            out.append(cur); cur = p
        else:
            cur = f"{cur} {p}".strip()
    if cur:
        out.append(cur)
    return out
