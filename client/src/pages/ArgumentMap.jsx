import { useEffect, useRef, useState } from "react";
import { FiGitBranch, FiMic, FiSquare, FiVolume2 } from "react-icons/fi";
import PageHeader from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/States";
import { API, api } from "../lib/api";

const EXAMPLE =
  "Knowledge comes from experience. We learn colours only by seeing them, and sounds only by hearing them. Some might object that mathematics is known without any experience at all. But mathematical ideas are built from counting and measuring real things. Therefore all knowledge rests on experience.";

const KIND = {
  claim: { label: "Supporting claim", box: "border-sage/30 bg-sage-soft/60", tag: "text-sage" },
  objection: { label: "Objection", box: "border-accent/30 bg-accent-soft/70", tag: "text-accent-dark" },
  reply: { label: "Reply", box: "border-indigo/30 bg-indigo-soft/70", tag: "text-indigo" },
};

function MapView({ map }) {
  const byId = Object.fromEntries(map.nodes.map((n) => [n.id, n]));
  const repliesTo = (id) =>
    map.nodes.filter((n) => n.type === "reply" && map.edges.some((e) => e.source === n.id && e.target === id));
  const objectionsTo = (id) =>
    map.nodes.filter((n) => n.type === "objection" && map.edges.some((e) => e.source === n.id && e.target === id));
  const claims = map.nodes.filter((n) => n.type === "claim");
  const shown = new Set();

  const renderNode = (n, depth = 0) => {
    shown.add(n.id);
    const k = KIND[n.type];
    return (
      <li key={n.id} className={depth ? "ml-5 sm:ml-8" : ""}>
        <div className={`rounded-xl border p-4 ${k.box}`}>
          <span className={`text-[11px] font-semibold uppercase tracking-widest ${k.tag}`}>{k.label}</span>
          <p className="mt-1 text-[15px] leading-relaxed text-ink">{n.text}</p>
        </div>
        {[...objectionsTo(n.id), ...repliesTo(n.id)].length > 0 && (
          <ul className="mt-3 space-y-3 border-l-2 border-line pl-3">
            {[...objectionsTo(n.id), ...repliesTo(n.id)].map((c) => renderNode(c, 1))}
          </ul>
        )}
      </li>
    );
  };

  const thesisObjections = objectionsTo("thesis");
  const tree = (
    <ul className="mt-4 space-y-3 border-l-2 border-line pl-3 sm:pl-5">
      {claims.map((n) => renderNode(n))}
      {thesisObjections.map((n) => renderNode(n))}
    </ul>
  );
  const rest = map.nodes.filter((n) => !shown.has(n.id));

  return (
    <section aria-labelledby="map-heading" className="card animate-rise p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 id="map-heading" className="text-2xl font-semibold">
          Argument map
        </h2>
        <span className="text-xs text-muted">
          {[["claim", "claim", "claims"], ["objection", "objection", "objections"], ["reply", "reply", "replies"]]
            .map(([t, one, many]) => {
              const k = map.nodes.filter((n) => n.type === t).length;
              return `${k} ${k === 1 ? one : many}`;
            })
            .join(" · ")}
        </span>
      </div>
      <div className="mt-5 rounded-xl bg-ink p-5 text-paper">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-paper/50">Main thesis</span>
        <p className="mt-1 font-serif text-xl leading-snug">{map.thesis}</p>
      </div>
      {tree}
      {rest.length > 0 && (
        <ul className="mt-3 space-y-3">
          {rest.map((n) => (
            <li key={n.id} className={`rounded-xl border p-4 ${KIND[n.type].box}`}>
              <span className={`text-[11px] font-semibold uppercase tracking-widest ${KIND[n.type].tag}`}>
                {KIND[n.type].label}
              </span>
              <p className="mt-1 text-[15px]">{n.text}</p>
              {byId[map.edges.find((e) => e.source === n.id)?.target] && (
                <p className="mt-1 text-xs text-muted">
                  Responds to: {byId[map.edges.find((e) => e.source === n.id).target].text}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ArgumentMap() {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceReady, setVoiceReady] = useState(null);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const player = useRef(null);
  const queue = useRef([]);

  useEffect(() => {
    api("/api/ai/status")
      .then((d) => setVoiceReady(Boolean(d.voice)))
      .catch(() => setVoiceReady(false));
    return () => {
      recorder.current?.stream?.getTracks().forEach((t) => t.stop());
      window.speechSynthesis?.cancel();
    };
  }, []);

  const fail = (err) => {
    setError(err.message);
    setStatus("");
  };

  const playClips = (clips) => {
    queue.current = [...clips];
    const next = () => {
      const clip = queue.current.shift();
      if (!clip || !player.current) return setStatus("");
      player.current.src = `data:audio/wav;base64,${clip}`;
      player.current.onended = next;
      player.current.play().catch(() => setStatus("Press play on the audio player to hear the map."));
    };
    next();
  };

  // Without a Sarvam key, read the English summary with the browser's own voice.
  const browserSpeak = (summary) => {
    const synth = window.speechSynthesis;
    if (!synth) return setError("This browser cannot read text aloud.");
    synth.cancel();
    const u = new SpeechSynthesisUtterance(summary.replace(/\n/g, ". "));
    u.lang = "en-IN";
    u.onend = () => setStatus("");
    synth.speak(u);
    setStatus("Reading the map aloud in English…");
  };

  const mapText = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setStatus("Mapping the argument…");
    try {
      const body = await api("/api/ai/map", { method: "POST", body: { text } });
      setResult(body);
      setStatus("");
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const speakMap = async () => {
    if (!result) return;
    setError("");
    if (!voiceReady) return browserSpeak(result.summary);
    setBusy(true);
    setStatus(language === "hi-IN" ? "Translating to Hindi and preparing audio…" : "Preparing audio…");
    try {
      const body = await api("/api/ai/speak", { method: "POST", body: { summary: result.summary, language } });
      setResult((r) => ({ ...r, spokenSummary: body.spokenSummary }));
      setStatus("Playing…");
      playClips(body.audio);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const startRecording = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (ev) => ev.data.size && chunks.current.push(ev.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
        setBusy(true);
        setStatus("Understanding your speech and mapping it…");
        try {
          const res = await fetch(`${API}/api/ai/voice/map?language=${language}`, {
            method: "POST",
            headers: { "content-type": (rec.mimeType || "audio/webm").split(";")[0] },
            body: blob,
          });
          const body = await res.json();
          if (!res.ok || !body.success) throw new Error(body.message || "Voice request failed");
          setText(body.transcript);
          setResult(body);
          setStatus("Playing…");
          playClips(body.audio || []);
        } catch (err) {
          fail(err);
        } finally {
          setBusy(false);
        }
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
      setStatus("Recording… press Stop when you finish speaking.");
    } catch {
      fail(new Error("Microphone access was refused or is not available."));
    }
  };

  const stopRecording = () => {
    recorder.current?.stop();
    setRecording(false);
  };

  return (
    <>
      <PageHeader eyebrow="AI argument analysis · in progress" title="Map an argument">
        Write or speak an argument. It is split into its main thesis, the claims that support it, the objections against
        it and the replies to them. Hindi and Hinglish voice makes it usable without a screen.
      </PageHeader>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <form onSubmit={mapText} className="card p-6 sm:p-8">
            <label htmlFor="argument" className="label">
              Your argument
            </label>
            <textarea
              id="argument"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              maxLength={6000}
              placeholder="Write a short argument: a claim, the reasons for it, an objection, and your reply…"
              className="input resize-y font-serif text-base leading-relaxed"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button type="button" className="chip" onClick={() => setText(EXAMPLE)}>
                Use an example
              </button>
              <span className="text-xs text-muted">Tip: “Some might object…” and “Therefore…” help the mapper.</span>
            </div>
            <button type="submit" disabled={busy || text.trim().length < 20} className="btn-primary mt-6 w-full !py-3">
              {busy && !recording ? <Spinner /> : <FiGitBranch />} Map the argument
            </button>
          </form>

          <div className="card p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Voice access</h2>
              <span
                className={`badge ${voiceReady ? "bg-sage-soft text-sage" : "bg-paper-2 text-muted"}`}
                title={voiceReady ? "Sarvam AI voice is on" : "Using the browser's voice"}
              >
                {voiceReady === null ? "Checking…" : voiceReady ? "Sarvam AI · Hindi" : "Browser voice"}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              Speak in Hindi, Hinglish or English and hear the map read back. Designed for visually impaired users, and
              fully usable with a keyboard and screen reader.
            </p>
            <fieldset className="mt-5">
              <legend className="label">Listen in</legend>
              <div className="flex gap-2">
                {[
                  ["hi-IN", "हिन्दी Hindi"],
                  ["en-IN", "English"],
                ].map(([v, l]) => (
                  <label key={v} className={`chip cursor-pointer ${language === v ? "chip-active" : ""}`}>
                    <input
                      type="radio"
                      name="language"
                      value={v}
                      checked={language === v}
                      onChange={() => setLanguage(v)}
                      className="sr-only"
                    />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 flex flex-wrap gap-3">
              {recording ? (
                <button onClick={stopRecording} className="btn-accent">
                  <FiSquare /> Stop recording
                </button>
              ) : (
                <button
                  onClick={startRecording}
                  disabled={busy || !voiceReady}
                  className="btn-ghost"
                  title={voiceReady ? "" : "Speaking an argument needs the Sarvam AI key on the server"}
                >
                  <FiMic /> Speak an argument
                </button>
              )}
              <button onClick={speakMap} disabled={busy || !result} className="btn-ghost">
                <FiVolume2 /> Read the map aloud
              </button>
            </div>
            {voiceReady === false && (
              <p className="mt-4 text-xs text-muted">
                Hindi speech is being set up on the server. Until then, “Read the map aloud” uses your browser’s English
                voice.
              </p>
            )}
            <audio ref={player} controls className="mt-5 w-full" aria-label="Spoken argument map" />
          </div>

          <p role="status" aria-live="polite" className="min-h-[1.25rem] text-sm text-ink-soft">
            {status}
          </p>
          {error && (
            <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
              {error}
            </p>
          )}
        </div>

        <div className="space-y-6">
          {result ? (
            <>
              <MapView map={result.map} />
              {result.transcript && (
                <div className="card p-6">
                  <h3 className="text-lg font-semibold">What we heard</h3>
                  <p className="mt-2 text-sm text-ink-soft">{result.transcript}</p>
                </div>
              )}
              <details className="card p-6">
                <summary className="cursor-pointer font-semibold">Plain-text reading (for screen readers)</summary>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-ink-soft">
                  {result.spokenSummary || result.summary}
                </pre>
              </details>
            </>
          ) : (
            <div className="card grid h-full min-h-[22rem] place-items-center p-8 text-center">
              <div>
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-paper-2 text-2xl">
                  <FiGitBranch />
                </span>
                <h2 className="mt-5 text-2xl font-semibold">Your map appears here</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">
                  Supporting claims in green, objections in red and replies in blue, nested under what they answer.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
