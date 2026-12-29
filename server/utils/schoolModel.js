// School-of-thought classifier: TF-IDF (1-2 grams) + logistic regression, exported from
// ml/school_classifier/export_web.py. This file reproduces scikit-learn's inference exactly:
// accent stripping, lowercasing, the \b\w\w+\b tokenizer, bigrams, sublinear TF, IDF, L2 norm, softmax.
import { readFileSync } from "node:fs";

const LABELS = {
  ancient_greek: "Ancient Greek",
  stoicism: "Stoicism",
  rationalism: "Rationalism",
  empiricism: "Empiricism",
  german_idealism: "German Idealism",
  social_contract: "Social Contract",
};

let model = null;

function load() {
  if (!model) {
    const raw = JSON.parse(readFileSync(new URL("../ml/school_model.json", import.meta.url), "utf8"));
    model = { ...raw, index: new Map(raw.vocab.map((w, i) => [w, i])) };
  }
  return model;
}

export function tokenize(text) {
  const clean = text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return clean.match(/[\p{L}\p{N}_]{2,}/gu) || [];
}

export function predictSchool(text) {
  const m = load();
  const words = tokenize(text);
  const counts = new Map();
  const add = (t) => {
    const i = m.index.get(t);
    if (i !== undefined) counts.set(i, (counts.get(i) || 0) + 1);
  };
  words.forEach(add);
  for (let i = 0; i + 1 < words.length; i++) add(`${words[i]} ${words[i + 1]}`);

  const feats = [];
  let norm = 0;
  for (const [i, tf] of counts) {
    const v = (1 + Math.log(tf)) * m.idf[i];
    feats.push([i, v]);
    norm += v * v;
  }
  norm = Math.sqrt(norm) || 1;

  const scores = m.coef.map((row, c) => feats.reduce((s, [i, v]) => s + row[i] * (v / norm), m.intercept[c]));
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const total = exps.reduce((a, b) => a + b, 0);
  const probabilities = m.classes
    .map((c, k) => ({ school: c, label: LABELS[c] || c, probability: exps[k] / total }))
    .sort((a, b) => b.probability - a.probability);

  // The words that pushed the prediction most towards the winning school, for an explanation.
  const best = m.classes.indexOf(probabilities[0].school);
  const evidence = feats
    .map(([i, v]) => ({ term: m.vocab[i], weight: m.coef[best][i] * (v / norm) }))
    .filter((e) => e.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8)
    .map((e) => e.term);

  return {
    school: probabilities[0].school,
    label: probabilities[0].label,
    confidence: probabilities[0].probability,
    probabilities,
    evidence,
    wordsRecognised: feats.length,
  };
}
