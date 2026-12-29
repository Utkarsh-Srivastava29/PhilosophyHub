// A stable colour for each category name, from the site palette.
const TONES = ["bg-accent-soft text-accent-dark", "bg-sage-soft text-sage", "bg-indigo-soft text-indigo", "bg-paper-2 text-ink-soft"];

export function categoryTone(category = "") {
  let h = 0;
  for (const ch of category) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}
