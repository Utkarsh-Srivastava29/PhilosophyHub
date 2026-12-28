import { useEffect, useRef, useState } from "react";

// The argument-map service (ml/argument_maps). Set VITE_ARGMAP_URI in client/.env.
const ARGMAP_URI = import.meta.env.VITE_ARGMAP_URI || "http://localhost:8000";

const LABELS = { claim: "Supporting claim", objection: "Objection", reply: "Reply" };
const STYLES = {
  claim: "border-green-600 bg-green-50",
  objection: "border-red-600 bg-red-50",
  reply: "border-blue-600 bg-blue-50",
};

function MapView({ map }) {
  const byId = Object.fromEntries(map.nodes.map((n) => [n.id, n]));
  const target = (n) => {
    const e = map.edges.find((x) => x.source === n.id);
    if (!e) return null;
    return e.target === "thesis" ? "the thesis" : byId[e.target]?.text;
  };
  return (
    <section aria-labelledby="map-heading" className="mt-6">
      <h2 id="map-heading" className="text-xl font-bold mb-3">Argument map</h2>
      <p className="p-4 border-l-4 border-gray-800 bg-gray-100 rounded mb-3">
        <span className="font-semibold">Main thesis: </span>{map.thesis}
      </p>
      <ol className="space-y-2">
        {map.nodes.map((n) => (
          <li key={n.id} className={`p-3 border-l-4 rounded ${STYLES[n.type]}`}>
            <span className="font-semibold">{LABELS[n.type]}: </span>
            {n.text}
            {n.type !== "claim" && target(n) && (
              <span className="block text-sm text-gray-700 mt-1">Responds to: {target(n)}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ArgumentMap() {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const player = useRef(null);
  const queue = useRef([]);

  useEffect(() => () => recorder.current?.stream?.getTracks().forEach((t) => t.stop()), []);

  const playClips = (clips) => {
    queue.current = [...clips];
    const next = () => {
      const clip = queue.current.shift();
      if (!clip || !player.current) return;
      player.current.src = `data:audio/wav;base64,${clip}`;
      player.current.onended = next;
      player.current.play().catch(() => setStatus("Press play on the audio player to hear the map."));
    };
    next();
  };

  const call = async (path, options) => {
    const res = await fetch(`${ARGMAP_URI}${path}`, options);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.detail || `Request failed (${res.status})`);
    return body;
  };

  const mapText = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus("Mapping the argument…");
    try {
      const body = await call("/map", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      setResult(body);
      setStatus(`Map ready: ${body.map.nodes.length} points found.`);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  };

  const readAloud = async () => {
    if (!result) return;
    setBusy(true);
    setStatus(language === "hi-IN" ? "Hindi audio ban raha hai…" : "Preparing audio…");
    try {
      const body = await call("/speak", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ map: result.map, language }),
      });
      setResult((r) => ({ ...r, spoken_summary: body.spoken_summary }));
      setStatus("Playing the map aloud.");
      playClips(body.audio_base64_wav);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setBusy(true);
        setStatus("Listening to your argument…");
        try {
          const form = new FormData();
          form.append("audio", new Blob(chunks.current, { type: rec.mimeType }), "speech.webm");
          form.append("language", language);
          const body = await call("/voice/map", { method: "POST", body: form });
          setText(body.transcript);
          setResult(body);
          setStatus(`Map ready: ${body.map.nodes.length} points found. Playing it aloud.`);
          playClips(body.audio_base64_wav);
        } catch (err) {
          setStatus(err.message);
        } finally {
          setBusy(false);
        }
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      setStatus("Recording. Speak your argument in Hindi, Hinglish or English, then press the button again.");
    } catch {
      setStatus("Microphone access was blocked. Allow it in the browser to use voice.");
    }
  };

  return (
    <main className="max-w-3xl mx-auto p-6" aria-busy={busy}>
      <h1 className="text-3xl font-bold mb-2">Argument Map</h1>
      <p className="text-gray-700 mb-4">
        Paste an argument or speak it. You get its thesis, supporting claims, objections and replies, and can
        hear them read aloud in Hindi or English.
      </p>

      <form onSubmit={mapText} className="space-y-3">
        <label htmlFor="argument" className="block font-semibold">Argument text</label>
        <textarea
          id="argument"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          minLength={20}
          className="w-full border rounded p-3 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <div className="flex flex-wrap gap-3 items-center">
          <button type="submit" disabled={busy || text.trim().length < 20}
            className="px-4 py-2 rounded bg-gray-900 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-600">
            Map this argument
          </button>
          <button type="button" onClick={toggleRecording} disabled={busy && !recording} aria-pressed={recording}
            className="px-4 py-2 rounded bg-red-700 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-600">
            {recording ? "Stop recording" : "Speak an argument"}
          </button>
          <label htmlFor="lang" className="font-semibold">Read aloud in</label>
          <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value)} className="border rounded p-2">
            <option value="hi-IN">Hindi</option>
            <option value="en-IN">English</option>
          </select>
          <button type="button" onClick={readAloud} disabled={busy || !result}
            className="px-4 py-2 rounded border border-gray-900 disabled:opacity-50 focus:ring-2 focus:ring-blue-600">
            Read map aloud
          </button>
        </div>
      </form>

      <p role="status" aria-live="polite" className="mt-4 text-gray-800">{status}</p>
      <audio ref={player} controls className="mt-2 w-full" aria-label="Spoken argument map" />

      {result && <MapView map={result.map} />}
      {result?.spoken_summary && (
        <section aria-labelledby="spoken-heading" className="mt-6">
          <h2 id="spoken-heading" className="text-xl font-bold mb-2">Spoken summary</h2>
          <p className="whitespace-pre-line">{result.spoken_summary}</p>
        </section>
      )}
    </main>
  );
}
