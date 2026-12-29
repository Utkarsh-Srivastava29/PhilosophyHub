import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiCpu } from "react-icons/fi";
import PageHeader from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/States";
import { api } from "../lib/api";

const EXAMPLES = [
  {
    label: "Marcus Aurelius",
    text: "Begin each day by telling yourself: today I shall meet with interference, ingratitude, insolence and selfishness. None of these things can harm me, for no one can implicate me in what is degrading. It is not events that disturb us but our judgements about them, and those judgements are within our power.",
  },
  {
    label: "John Locke",
    text: "Let us suppose the mind to be, as we say, white paper, void of all characters, without any ideas. How comes it to be furnished? Whence has it all the materials of reason and knowledge? To this I answer, in one word, from experience. In that all our knowledge is founded, and from that it ultimately derives itself.",
  },
  {
    label: "Rousseau",
    text: "Man is born free, and everywhere he is in chains. To find a form of association which will defend and protect with the whole common force the person and goods of each associate, and in which each, while uniting himself with all, may still obey himself alone: this is the fundamental problem of which the social contract provides the solution.",
  },
];

const BLURBS = {
  ancient_greek: "Plato and Aristotle: the forms, the soul, virtue, the good life of the city.",
  stoicism: "Epictetus, Seneca, Marcus Aurelius: what is in our control, judgement, living by nature.",
  rationalism: "Descartes, Spinoza, Leibniz: certainty from reason, substance, clear and distinct ideas.",
  empiricism: "Locke, Berkeley, Hume: knowledge built from experience, ideas and impressions.",
  german_idealism: "Kant, Fichte, Hegel: the conditions of experience, spirit, the dialectic.",
  social_contract: "Hobbes, Locke, Rousseau: sovereignty, consent, the state of nature.",
};

export default function Analyze() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      setResult(await api("/api/ai/school", { method: "POST", body: { text } }));
    } catch (err) {
      setResult(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="AI argument analysis · in progress" title="Which school of thought is this?">
        Paste a philosophical passage. A model trained on 7,156 passages from 23 classic books estimates which of six
        traditions it reads like, and shows the words that decided it.
      </PageHeader>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-[1.1fr_1fr]">
        <form onSubmit={run} className="card p-6 sm:p-8">
          <label htmlFor="passage" className="label">
            Passage (English, two sentences or more)
          </label>
          <textarea
            id="passage"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            maxLength={6000}
            placeholder="e.g. It is not events that disturb us, but our judgements about them…"
            className="input resize-y font-serif text-base leading-relaxed"
          />
          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>Try an example:</span>
            <span>{text.length} / 6000</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex.label} type="button" className="chip" onClick={() => setText(ex.text)}>
                {ex.label}
              </button>
            ))}
          </div>
          <button type="submit" disabled={busy || text.trim().length < 20} className="btn-primary mt-6 w-full !py-3">
            {busy ? <Spinner /> : <FiCpu />} {busy ? "Analysing…" : "Analyse passage"}
          </button>
          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
              {error}
            </p>
          )}
        </form>

        <div aria-live="polite">
          {result ? (
            <div className="card animate-rise p-6 sm:p-8">
              <p className="eyebrow !text-muted">Closest tradition</p>
              <h2 className="mt-2 text-4xl font-semibold">{result.label}</h2>
              <p className="mt-2 text-sm text-ink-soft">{BLURBS[result.school]}</p>
              <p className="mt-1 text-sm text-muted">Confidence {(result.confidence * 100).toFixed(0)}%</p>

              <ul className="mt-6 space-y-3">
                {result.probabilities.map((p, i) => (
                  <li key={p.school}>
                    <div className="flex justify-between text-sm">
                      <span className={i === 0 ? "font-semibold text-ink" : "text-ink-soft"}>{p.label}</span>
                      <span className="tabular-nums text-muted">{(p.probability * 100).toFixed(1)}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-2">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${i === 0 ? "bg-accent" : "bg-ink/25"}`}
                        style={{ width: `${Math.max(1, p.probability * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              {result.evidence?.length > 0 && (
                <div className="mt-7 border-t border-line pt-5">
                  <p className="text-sm font-medium text-ink-soft">Words that pointed to {result.label}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.evidence.map((w) => (
                      <span key={w} className="badge bg-accent-soft text-accent-dark">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-6 text-xs leading-relaxed text-muted">
                Model: {result.model}. It recognised {result.wordsRecognised} known terms. It reads vocabulary, not
                reasoning, so treat this as a hint, not a verdict.
              </p>
            </div>
          ) : (
            <div className="card h-full p-6 sm:p-8">
              <p className="eyebrow !text-muted">The six schools</p>
              <ul className="mt-4 space-y-4">
                {Object.entries(BLURBS).map(([k, v]) => (
                  <li key={k} className="text-sm">
                    <span className="font-serif text-base font-semibold capitalize text-ink">{k.replace("_", " ")}</span>
                    <span className="block text-ink-soft">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="container-page">
        <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">Research in progress.</span> We are fine-tuning a multilingual
            transformer (XLM-RoBERTa) and testing it on books it has never seen, against this TF-IDF baseline.
          </p>
          <Link to="/research" className="btn-ghost btn-sm shrink-0">
            See the results <FiArrowRight />
          </Link>
        </div>
      </section>
    </>
  );
}
