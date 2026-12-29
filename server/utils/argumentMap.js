// Rule-based argument mapper (the same rules as ml/argument_maps/argmap/heuristic.py).
// Sentences are labelled by discourse markers: objections ("one might object", "critics say"),
// replies ("in reply", or "but/however" right after an objection), the thesis ("therefore", "thus").
const OBJECTION = new RegExp(
  "\\b((some|one|someone|others?|critics|opponents|skeptics)\\s+(may|might|could|will|would)?\\s*" +
    "(object|reply|say|argue|point out|claim|identify)|it (may|might|could) be (objected|said|argued)|" +
    "(an|the) objection|it is objected|critics|opponents)\\b",
  "i"
);
const REPLY = /^(in reply|in response|to this|the answer|this objection fails|this misses)\b/i;
const CONTRAST = /^(but|however|yet|nevertheless|still)\b/i;
const THESIS = /\b(therefore|thus|hence|so it follows|consequently|we must conclude|in conclusion)\b/i;

export function sentences(text) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z"'(])/)
    .map((s) => s.trim())
    .filter((s) => s.split(" ").length >= 3);
}

export function mapArgument(text) {
  const sents = sentences(text).slice(0, 30);
  if (!sents.length) throw new Error("The text is too short to map. Write at least two full sentences.");
  let thesisIndex = sents.findIndex((s) => THESIS.test(s));
  if (thesisIndex < 0) thesisIndex = 0;
  const nodes = [];
  const edges = [];
  const counts = { claim: 0, objection: 0, reply: 0 };
  let lastClaim = null;
  let lastObjection = null;
  let prev = null;
  sents.forEach((s, i) => {
    if (i === thesisIndex) return;
    let type = "claim";
    if (OBJECTION.test(s)) type = "objection";
    else if (lastObjection && (REPLY.test(s) || (CONTRAST.test(s) && prev === "objection"))) type = "reply";
    counts[type] += 1;
    const id = `${type[0]}${counts[type]}`;
    nodes.push({ id, type, text: s.slice(0, 400) });
    if (type === "claim") {
      edges.push({ source: id, target: "thesis", relation: "supports" });
      lastClaim = id;
    } else if (type === "objection") {
      edges.push({ source: id, target: lastClaim || "thesis", relation: "attacks" });
      lastObjection = id;
    } else {
      edges.push({ source: id, target: lastObjection, relation: "attacks" });
    }
    prev = type;
  });
  return { thesis: sents[thesisIndex].slice(0, 400), nodes, edges };
}

/** Plain-language reading of a map, for screen readers and text-to-speech. */
export function summarize(map) {
  const byId = Object.fromEntries(map.nodes.map((n) => [n.id, n]));
  const lines = [`Main thesis: ${map.thesis}`];
  for (const [type, label] of [["claim", "Supporting claim"], ["objection", "Objection"], ["reply", "Reply"]]) {
    for (const n of map.nodes.filter((x) => x.type === type)) {
      const edge = map.edges.find((e) => e.source === n.id);
      const target = edge && byId[edge.target] ? byId[edge.target].text : "the thesis";
      lines.push(`${label}: ${n.text}${type !== "claim" && edge ? ` (against: ${target})` : ""}`);
    }
  }
  return lines.join("\n");
}
