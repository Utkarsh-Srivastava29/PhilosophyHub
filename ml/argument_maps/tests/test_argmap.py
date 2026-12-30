import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from argmap import api
from argmap.heuristic import heuristic_map
from argmap.parse import parse_map
from argmap.sarvam import Sarvam, _chunks
from argmap.schema import ArgumentMap

SEED = [json.loads(l) for l in (Path(__file__).parents[1] / "data" / "seed.jsonl").open()]
PASSAGE = SEED[0]["passage"]


def test_seed_maps_are_valid_and_summarised():
    for ex in SEED:
        amap = ArgumentMap.model_validate(ex["map"])
        assert amap.summary().startswith("Main thesis:")


def test_schema_rejects_dangling_edges():
    with pytest.raises(ValueError):
        ArgumentMap.model_validate({"thesis": "t", "nodes": [], "edges": [{"source": "x", "target": "thesis", "relation": "supports"}]})


def test_parser_recovers_json_from_chatty_output():
    raw = "Sure! Here it is:\n```json\n" + json.dumps(SEED[1]["map"]) + ",\n```\nHope this helps {not json}"
    assert parse_map(raw).thesis == SEED[1]["map"]["thesis"]


def test_parser_drops_edges_to_missing_nodes():
    m = dict(SEED[0]["map"]); m["edges"] = m["edges"] + [{"source": "zz", "target": "thesis", "relation": "supports"}]
    assert len(parse_map(json.dumps(m)).edges) == len(SEED[0]["map"]["edges"])


def test_parser_rejects_garbage():
    with pytest.raises(ValueError):
        parse_map("no map here")


def test_rules_find_thesis_objection_and_reply():
    amap = heuristic_map(PASSAGE)
    assert "exist" in amap.thesis.lower()
    types = [n.type for n in amap.nodes]
    assert "objection" in types and "reply" in types
    reply = next(n for n in amap.nodes if n.type == "reply")
    assert any(e.source == reply.id and e.relation == "attacks" for e in amap.edges)


def test_chunks_respect_limit():
    text = "Ek. " * 400
    assert all(len(c) <= 100 for c in _chunks(text, 100))


def fake_sarvam(calls):
    def handler(request: httpx.Request):
        calls.append(request.url.path)
        assert request.headers["api-subscription-key"] == "k"
        if request.url.path == "/speech-to-text":
            return httpx.Response(200, json={"transcript": PASSAGE, "language_code": "hi-IN"})
        if request.url.path == "/translate":
            return httpx.Response(200, json={"translated_text": "मुख्य निष्कर्ष"})
        if request.url.path == "/text-to-speech":
            return httpx.Response(200, json={"audios": ["UklGRg=="]})
        return httpx.Response(404)
    return Sarvam(api_key="k", base_url="https://sarvam.test", transport=httpx.MockTransport(handler))


@pytest.fixture
def client(monkeypatch):
    calls = []
    monkeypatch.setattr(api, "sarvam", fake_sarvam(calls))
    c = TestClient(api.app)
    c.calls = calls
    return c


def test_map_endpoint(client):
    r = client.post("/map", json={"text": PASSAGE})
    assert r.status_code == 200
    assert r.json()["backend"] == "rules" and r.json()["summary"].startswith("Main thesis")


def test_map_endpoint_validates_input(client):
    assert client.post("/map", json={"text": "short"}).status_code == 422


def test_voice_round_trip_in_hindi(client):
    r = client.post("/voice/map", files={"audio": ("q.wav", b"RIFF....", "audio/wav")}, data={"language": "hi-IN"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["transcript"] == PASSAGE
    assert body["spoken_summary"].startswith("मुख्य")
    assert body["audio_base64_wav"] == ["UklGRg=="]
    assert client.calls[0] == "/speech-to-text" and "/text-to-speech" in client.calls


def test_voice_without_key_is_503(monkeypatch):
    monkeypatch.setattr(api, "sarvam", Sarvam(api_key=""))
    r = TestClient(api.app).post("/voice/map", files={"audio": ("q.wav", b"x", "audio/wav")})
    assert r.status_code == 503


def test_speak_in_english_skips_translation(client):
    r = client.post("/speak", json={"map": SEED[0]["map"], "language": "en-IN"})
    assert r.status_code == 200 and "/translate" not in client.calls


def test_generated_dataset_is_valid_and_splits_do_not_share_arguments():
    import sys
    sys.path.insert(0, str(Path(__file__).parents[1] / "data"))
    from build_dataset import build

    train, dev = build(per_arg=3, dev_args=6, seed=1)
    assert len(train) > 100 and dev
    assert not {r["argument"] for r in train} & {r["argument"] for r in dev}
    for ex in train + dev:
        amap = ArgumentMap.model_validate(ex["map"])
        assert any(n.type == "claim" for n in amap.nodes)
        assert ex["map"]["thesis"][:-1].lower() in ex["passage"].lower()


def test_metrics_reward_exact_maps_and_penalise_missing_output():
    from argmap.metrics import score

    ref = SEED[0]["map"]
    perfect = score(ArgumentMap.model_validate(ref), ref)
    assert perfect == {"node_type_f1": 1.0, "node_match_f1": 1.0, "edge_f1": 1.0, "thesis_f1": 1.0}
    assert score(None, ref)["node_match_f1"] == 0.0
    assert 0 < score(heuristic_map(PASSAGE), ref)["node_match_f1"] <= 1
