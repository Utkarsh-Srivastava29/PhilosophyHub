"""FastAPI service: map an argument from text or speech, and read the map aloud in Hindi or English.

Built for screen-reader and voice users: every response carries a plain-language `summary`, and the voice
endpoints accept Hindi/Hinglish speech and answer with spoken Hindi.
"""
from __future__ import annotations

import os

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .generator import Mapper
from .sarvam import Sarvam, SarvamError
from .schema import ArgumentMap

MAX_TEXT = 6000
MAX_AUDIO = 5 * 1024 * 1024
LANGS = {"hi-IN", "en-IN"}

app = FastAPI(title="PhilosophyHub argument maps", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["*"])
mapper = Mapper()
sarvam = Sarvam()


class MapRequest(BaseModel):
    text: str = Field(min_length=20, max_length=MAX_TEXT)


class MapResponse(BaseModel):
    map: ArgumentMap
    summary: str
    backend: str


class SpeakRequest(BaseModel):
    map: ArgumentMap
    language: str = "hi-IN"


class VoiceResponse(MapResponse):
    transcript: str
    spoken_summary: str
    audio_base64_wav: list[str]


@app.get("/health")
def health():
    return {"ok": True, "mapper": mapper.backend, "voice": sarvam.configured}


@app.post("/map", response_model=MapResponse)
def map_text(req: MapRequest):
    try:
        amap, backend = mapper.map(req.text)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return MapResponse(map=amap, summary=amap.summary(), backend=backend)


async def _spoken(summary: str, language: str) -> tuple[str, list[str]]:
    text = summary if language == "en-IN" else await sarvam.translate(summary, target=language)
    return text, await sarvam.speak(text, language)


@app.post("/speak")
async def speak(req: SpeakRequest):
    if req.language not in LANGS:
        raise HTTPException(400, f"language must be one of {sorted(LANGS)}")
    try:
        text, audio = await _spoken(req.map.summary(), req.language)
    except SarvamError as e:
        raise HTTPException(503, str(e)) from e
    return {"spoken_summary": text, "audio_base64_wav": audio}


@app.post("/voice/map", response_model=VoiceResponse)
async def voice_map(audio: UploadFile = File(...), language: str = Form("hi-IN")):
    """Speak an argument (Hindi, Hinglish or English); get its map back as text and as Hindi speech."""
    if language not in LANGS:
        raise HTTPException(400, f"language must be one of {sorted(LANGS)}")
    data = await audio.read()
    if not data or len(data) > MAX_AUDIO:
        raise HTTPException(413 if data else 400, "audio must be between 1 byte and 5 MB")
    try:
        transcript, _ = await sarvam.speech_to_english(data, audio.filename or "speech.wav",
                                                       audio.content_type or "audio/wav")
        amap, backend = mapper.map(transcript)
        spoken, clips = await _spoken(amap.summary(), language)
    except SarvamError as e:
        raise HTTPException(503, str(e)) from e
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return VoiceResponse(map=amap, summary=amap.summary(), backend=backend, transcript=transcript,
                         spoken_summary=spoken, audio_base64_wav=clips)
