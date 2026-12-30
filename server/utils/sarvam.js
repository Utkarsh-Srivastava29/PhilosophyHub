// Sarvam AI client (speech-to-text, translation, text-to-speech) for Hindi/Hinglish voice access.
// Settings: SARVAM_API_KEY (required for voice), SARVAM_BASE_URL, SARVAM_STT_MODEL, SARVAM_TTS_MODEL,
// SARVAM_TTS_SPEAKER, SARVAM_TRANSLATE_MODEL.
export class SarvamError extends Error {}

const cfg = () => ({
  key: process.env.SARVAM_API_KEY || "",
  base: (process.env.SARVAM_BASE_URL || "https://api.sarvam.ai").replace(/\/$/, ""),
  stt: process.env.SARVAM_STT_MODEL || "saaras:v3",
  tts: process.env.SARVAM_TTS_MODEL || "bulbul:v3",
  speaker: process.env.SARVAM_TTS_SPEAKER || "",
  translate: process.env.SARVAM_TRANSLATE_MODEL || "mayura:v1",
});

export const voiceConfigured = () => Boolean(cfg().key);

async function post(path, body, isForm = false) {
  const c = cfg();
  if (!c.key) throw new SarvamError("Voice is not available right now. You can still read the map on screen.");
  let res;
  try {
    res = await fetch(c.base + path, {
    method: "POST",
    headers: isForm ? { "api-subscription-key": c.key } : { "api-subscription-key": c.key, "content-type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    console.error(`Sarvam ${path} failed:`, err.message);
    throw new SarvamError("Voice is not available right now. Please try again in a moment.");
  }
  if (!res.ok) {
    // Keep provider details in the server log; users get a plain message.
    console.error(`Sarvam ${path} returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
    throw new SarvamError(
      path === "/speech-to-text"
        ? "We couldn't understand that recording. Please try again."
        : "Voice is not available right now. Please try again in a moment.",
    );
  }
  return res.json();
}

export function chunks(text, limit) {
  const pieces = text.split(/(?<=[.!?।])\s+|\n+/).filter((p) => p.trim());
  const out = [];
  let cur = "";
  for (const p of pieces) {
    if (p.length > limit) {
      if (cur) out.push(cur), (cur = "");
      for (let i = 0; i < p.length; i += limit) out.push(p.slice(i, i + limit));
    } else if ((cur ? cur.length + 1 : 0) + p.length > limit) {
      out.push(cur);
      cur = p;
    } else cur = cur ? `${cur} ${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

/** Hindi, Hinglish or English speech -> English text. */
export async function speechToEnglish(buffer, mime = "audio/webm") {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mime }), "speech." + (mime.split("/")[1] || "webm").split(";")[0]);
  form.append("model", cfg().stt);
  form.append("mode", "translate");
  const data = await post("/speech-to-text", form, true);
  const text = data.transcript || data.text || "";
  if (!text.trim()) throw new SarvamError("No speech was recognised. Please try again, a little closer to the microphone.");
  return text;
}

export async function translate(text, target = "hi-IN", source = "en-IN") {
  const out = [];
  for (const chunk of chunks(text, 900)) {
    const data = await post("/translate", {
      input: chunk,
      source_language_code: source,
      target_language_code: target,
      model: cfg().translate,
    });
    out.push(data.translated_text || "");
  }
  return out.join("\n");
}

/** Text -> base64 WAV clips, one per chunk, to be played in order. */
export async function speak(text, language = "hi-IN") {
  const clips = [];
  for (const chunk of chunks(text, 450)) {
    const body = { text: chunk, target_language_code: language, model: cfg().tts };
    if (cfg().speaker) body.speaker = cfg().speaker;
    clips.push(...((await post("/text-to-speech", body)).audios || []));
  }
  return clips;
}
