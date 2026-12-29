import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiGithub } from "react-icons/fi";
import PageHeader from "../components/ui/PageHeader";
import { api } from "../lib/api";

const REPO = "https://github.com/Utkarsh-Srivastava29/PhilosophyHub";

const LATENCY = [
  ["Article feed", 11.9, 5.8],
  ["Feed by category", 6.4, 2.3],
  ["Article search", 8.4, 5.7],
  ["My articles", 6.5, 2.3],
  ["All doubts with answers", 79.9, 38.4],
  ["Seminars", 17.7, 8.3],
];

const pct = (x) => (x == null ? "—" : `${(x * 100).toFixed(1)}%`);

function Bar({ value, max, tone }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-paper-2">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
    </div>
  );
}

function Status({ children = "In progress" }) {
  return <span className="badge bg-accent-soft text-accent-dark">{children}</span>;
}

export default function Research() {
  const [m, setM] = useState(null);
  useEffect(() => {
    api("/api/ai/status")
      .then((d) => setM(d.metrics))
      .catch(() => setM(false));
  }, []);

  const sc = m?.school_classifier;
  const am = m?.argument_maps;
  const maxLatency = Math.max(...LATENCY.map((r) => r[1]));

  return (
    <>
      <PageHeader
        eyebrow="Engineering & research"
        title="How PhilosophyHub is built, and what we are testing"
        actions={
          <a href={REPO} target="_blank" rel="noreferrer" className="btn-ghost">
            <FiGithub /> Source & method
          </a>
        }
      >
        Every number here comes from a script in the repository that anyone can re-run. Work that is still in progress
        is marked as such.
      </PageHeader>

      <div className="container-page space-y-16 py-14">
        {/* Platform */}
        <section>
          <p className="eyebrow">The platform</p>
          <h2 className="mt-3 text-3xl font-semibold">A faster, safer API</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              ["52%", "lower mean latency", "20.5 ms → 9.9 ms across 7 list endpoints, after query optimisation"],
              ["46", "REST endpoints", "Auth, articles, questions, discussions, seminars and AI, with JWT authentication"],
              ["23", "integration tests", "Run on every push against a real in-memory MongoDB"],
            ].map(([big, small, text]) => (
              <div key={small} className="card p-7">
                <div className="font-serif text-5xl font-semibold text-accent">{big}</div>
                <div className="mt-1 font-semibold">{small}</div>
                <p className="mt-2 text-sm text-ink-soft">{text}</p>
              </div>
            ))}
          </div>
          <div className="card mt-5 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">Mean response time, before and after</h3>
              <div className="flex gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-ink/25" /> Before</span>
                <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-accent" /> After</span>
              </div>
            </div>
            <ul className="mt-6 space-y-5">
              {LATENCY.map(([name, before, after]) => (
                <li key={name} className="grid gap-2 sm:grid-cols-[12rem_1fr_7rem] sm:items-center">
                  <span className="text-sm font-medium">{name}</span>
                  <div className="space-y-1.5">
                    <Bar value={before} max={maxLatency} tone="bg-ink/25" />
                    <Bar value={after} max={maxLatency} tone="bg-accent" />
                  </div>
                  <span className="text-sm tabular-nums text-ink-soft sm:text-right">
                    {before} → <b className="text-ink">{after} ms</b>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-muted">
              Seeded database of 3,000 articles, 800 questions and 300 seminars; 150 timed requests per endpoint. Changes:
              compound indexes, lean queries, and an aggregation that skips full text and comment bodies.
            </p>
          </div>
        </section>

        {/* Classifier */}
        <section>
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">Research 1</p>
            <Status />
          </div>
          <h2 className="mt-3 text-3xl font-semibold">Identifying an argument’s school of thought</h2>
          <p className="lead mt-3 max-w-3xl">
            A multilingual transformer (XLM-RoBERTa, PyTorch and Hugging Face) is fine-tuned on passages from 23 public
            domain philosophy books across six schools, then tested on six whole books it never saw, against a TF-IDF
            baseline.
          </p>

          {m === false && <p className="mt-6 text-sm text-muted">The results could not be loaded right now.</p>}
          {sc && (
            <div className="mt-8 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
              <div className="card overflow-hidden">
                <table className="w-full text-left text-sm">
                  <caption className="px-6 pt-6 text-left text-base font-semibold">Results on unseen books</caption>
                  <thead>
                    <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                      <th className="px-6 py-3 font-medium">Model</th>
                      <th className="px-3 py-3 font-medium">Accuracy</th>
                      <th className="px-3 py-3 font-medium">Macro-F1</th>
                      <th className="px-6 py-3 font-medium">Books right</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    <tr>
                      <td className="px-6 py-4 font-medium">TF-IDF + logistic regression</td>
                      <td className="px-3 py-4 tabular-nums">{pct(sc.tfidf.accuracy)}</td>
                      <td className="px-3 py-4 tabular-nums">{pct(sc.tfidf.macro_f1)}</td>
                      <td className="px-6 py-4 tabular-nums">{sc.tfidf.books_correct} / {sc.tfidf.books}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 font-medium">
                        XLM-RoBERTa <span className="text-xs text-muted">({sc.transformer.epochs} epochs, CPU)</span>
                      </td>
                      <td className="px-3 py-4 tabular-nums">{pct(sc.transformer.accuracy)}</td>
                      <td className="px-3 py-4 tabular-nums">{pct(sc.transformer.macro_f1)}</td>
                      <td className="px-6 py-4 tabular-nums">{sc.transformer.books_correct} / {sc.transformer.books}</td>
                    </tr>
                    {sc.tfidf_leave_one_book_out?.accuracy && (
                      <tr className="bg-paper-2/50">
                        <td className="px-6 py-4 font-medium">
                          TF-IDF, leave one book out <span className="text-xs text-muted">(all 23 books)</span>
                        </td>
                        <td className="px-3 py-4 tabular-nums">{pct(sc.tfidf_leave_one_book_out.accuracy)}</td>
                        <td className="px-3 py-4 tabular-nums">{pct(sc.tfidf_leave_one_book_out.macro_f1)}</td>
                        <td className="px-6 py-4 tabular-nums">
                          {sc.tfidf_leave_one_book_out.books_correct} / {sc.tfidf_leave_one_book_out.books}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <p className="px-6 pb-6 pt-3 text-xs text-muted">
                  Chance is 16.7% (six schools). So far the transformer has had only a short CPU run and has not yet
                  beaten the baseline; longer GPU training is the next step.
                </p>
              </div>
              <div className="card p-6">
                <h3 className="text-base font-semibold">Transformer F1 by school</h3>
                <ul className="mt-5 space-y-4">
                  {Object.entries(sc.per_class_f1)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => (
                      <li key={k}>
                        <div className="flex justify-between text-sm">
                          <span className="capitalize">{k.replace("_", " ")}</span>
                          <span className="tabular-nums text-muted">{v.toFixed(2)}</span>
                        </div>
                        <div className="mt-1.5">
                          <Bar value={v} max={1} tone="bg-indigo" />
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          )}
          <Link to="/analyze" className="btn-primary mt-6">
            Try the live classifier <FiArrowRight />
          </Link>
        </section>

        {/* Argument maps */}
        <section>
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">Research 2</p>
            <Status />
          </div>
          <h2 className="mt-3 text-3xl font-semibold">Argument maps with a small fine-tuned LLM</h2>
          <p className="lead mt-3 max-w-3xl">
            LoRA fine-tuning of a small language model to turn a paragraph into claims, objections and replies, served
            with FastAPI in Docker and tracked in MLflow. Hindi and Hinglish voice through Sarvam AI makes the maps
            accessible to visually impaired users.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              ["Base model", am?.base_model?.split("/")[1] || "Qwen2.5-0.5B-Instruct"],
              ["Method", am?.method || "LoRA"],
              ["Trainable parameters", am ? `${(am.trainable_params / 1e6).toFixed(1)} M (${am.trainable_percent}%)` : "—"],
              ["Serving", "FastAPI · Docker · MLflow"],
            ].map(([k, v]) => (
              <div key={k} className="card p-5">
                <div className="text-xs uppercase tracking-wider text-muted">{k}</div>
                <div className="mt-2 font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <div className="card mt-5 p-6 sm:p-8">
            <h3 className="text-lg font-semibold">Where it stands</h3>
            <ul className="mt-4 space-y-3 text-sm text-ink-soft">
              <li className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sage" />
                The training, evaluation, API and Docker pipeline works end to end and is tested.
              </li>
              <li className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                A first CPU smoke run ({am?.smoke_run?.steps ?? 8} steps on {am?.smoke_run?.train_examples ?? 10} examples)
                proved the pipeline, but is far too short to learn the output format. A full run needs more labelled
                arguments and a GPU.
              </li>
              <li className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo" />
                Until then, the live Argument Map uses a transparent rule-based mapper, which the fine-tuned model must beat
                to replace it.
              </li>
            </ul>
          </div>
          <Link to="/argument-map" className="btn-primary mt-6">
            Try the argument mapper <FiArrowRight />
          </Link>
        </section>
      </div>
    </>
  );
}
