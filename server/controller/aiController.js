import { predictSchool } from "../utils/schoolModel.js";
import { mapArgument, summarize } from "../utils/argumentMap.js";
import { SarvamError, speak, speechToEnglish, translate, voiceConfigured } from "../utils/sarvam.js";

const MAX_TEXT = 6000;
const LANGS = new Set(["hi-IN", "en-IN"]);

const textOf = (req) => (typeof req.body?.text === "string" ? req.body.text.trim() : "");

function checkText(text, res) {
  if (text.length < 20) {
    res.status(400).json({ success: false, message: "Please write at least a couple of sentences (20+ characters)." });
    return false;
  }
  if (text.length > MAX_TEXT) {
    res.status(413).json({ success: false, message: `Please keep the text under ${MAX_TEXT} characters.` });
    return false;
  }
  return true;
}

const voiceError = (res, err) =>
  err instanceof SarvamError
    ? res.status(503).json({ success: false, message: err.message })
    : res.status(500).json({ success: false, message: "Voice is not available right now. Please try again in a moment." });

// Only the mapper's own "too short" message is meant for readers; anything else stays in the log.
const mapError = (res, err) => {
  if (!/too short/.test(err.message)) console.error("argument map failed:", err);
  res.status(422).json({
    success: false,
    message: /too short/.test(err.message) ? err.message : "We couldn't map this text. Try writing it as full sentences.",
  });
};

async function spoken(summary, language) {
  const text = language === "en-IN" ? summary : await translate(summary, language);
  return { spokenSummary: text, audio: await speak(text, language) };
}

/** GET /api/ai/status: which AI features this server offers. */
export const status = (req, res) =>
  res.json({ success: true, voice: voiceConfigured(), classifier: true, mapper: true });

/** POST /api/ai/school { text }: predict the school of thought of a passage. */
export const school = (req, res) => {
  const text = textOf(req);
  if (!checkText(text, res)) return;
  const result = predictSchool(text);
  if (result.wordsRecognised < 3) {
    return res.status(422).json({
      success: false,
      message: "Too few recognisable philosophical words. Try a longer passage in English.",
    });
  }
  res.json({ success: true, ...result, model: "TF-IDF + logistic regression (6 schools, 23 books)" });
};

/** POST /api/ai/map { text }: map an argument into thesis, claims, objections and replies. */
export const map = (req, res) => {
  const text = textOf(req);
  if (!checkText(text, res)) return;
  try {
    const amap = mapArgument(text);
    res.json({ success: true, map: amap, summary: summarize(amap), backend: "rules" });
  } catch (err) {
    mapError(res, err);
  }
};

/** POST /api/ai/speak { summary, language }: read a map summary aloud (Hindi or English). */
export const speakSummary = async (req, res) => {
  const { summary, language = "hi-IN" } = req.body || {};
  if (!LANGS.has(language)) return res.status(400).json({ success: false, message: "language must be hi-IN or en-IN" });
  if (typeof summary !== "string" || !summary.trim()) {
    return res.status(400).json({ success: false, message: "summary is required" });
  }
  try {
    res.json({ success: true, ...(await spoken(summary.slice(0, MAX_TEXT), language)) });
  } catch (err) {
    voiceError(res, err);
  }
};

/** POST /api/ai/voice/map?language=hi-IN (raw audio body): speak an argument, get its map as text and speech. */
export const voiceMap = async (req, res) => {
  const language = req.query.language || "hi-IN";
  if (!LANGS.has(language)) return res.status(400).json({ success: false, message: "language must be hi-IN or en-IN" });
  if (!Buffer.isBuffer(req.body) || !req.body.length) {
    return res.status(400).json({ success: false, message: "Send the recording as the request body." });
  }
  try {
    const transcript = await speechToEnglish(req.body, req.headers["content-type"] || "audio/webm");
    const amap = mapArgument(transcript);
    const summary = summarize(amap);
    res.json({ success: true, transcript, map: amap, summary, backend: "rules", ...(await spoken(summary, language)) });
  } catch (err) {
    if (err instanceof SarvamError) return voiceError(res, err);
    mapError(res, err);
  }
};
