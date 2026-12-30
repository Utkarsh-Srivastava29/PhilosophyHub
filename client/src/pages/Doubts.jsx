import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiSearch, FiChevronDown, FiCheckCircle, FiThumbsUp, FiHelpCircle, FiSend, FiRefreshCw } from "react-icons/fi";
import PageHeader from "../components/ui/PageHeader";
import { EmptyState, Spinner } from "../components/ui/States";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const TAGS = [
  "Ethics",
  "Metaphysics",
  "Epistemology",
  "Logic",
  "Aesthetics",
  "Political Philosophy",
  "Philosophy of Mind",
  "Existentialism",
  "Eastern Philosophy",
  "Ancient Philosophy",
  "Modern Philosophy",
];

function Avatar({ name, expert }) {
  return (
    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${expert ? "bg-accent text-white" : "bg-paper-2 text-ink"}`}>
      {name?.charAt(0)?.toUpperCase() || "?"}
    </span>
  );
}

function Question({ q, isLoggedIn, onAnswered, onLiked }) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [posting, setPosting] = useState(false);

  const post = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      await api("/api/responses/create", { method: "POST", body: { doubtId: q.id, response: answer.trim() } });
      toast.success("Answer posted");
      setAnswer("");
      onAnswered();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPosting(false);
    }
  };

  const like = async () => {
    if (!isLoggedIn) return toast.warning("Log in to upvote questions");
    try {
      const d = await api(`/api/doubts/${q.id}/like`, { method: "PUT" });
      onLiked(q.id, d.likesCount);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <li className="card glow-card card-hover p-6">
      <div className="flex gap-4">
        <Avatar name={q.author} expert={q.isExpert} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{q.author}</span>
            {q.isExpert && <span className="badge ml-2 bg-accent-soft text-accent-dark">Philosopher</span>}
            <span className="ml-2">· {q.dateTime}</span>
          </p>
          <h3 className="mt-2 font-serif text-xl font-semibold leading-snug">{q.question}</h3>
          {q.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {q.tags.map((t) => (
                <span key={t} className="badge bg-paper-2 text-ink-soft">{t}</span>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={like} className="btn-ghost btn-sm" aria-label="Upvote">
              <FiThumbsUp /> {q.likeCount ?? 0}
            </button>
            <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn-ghost btn-sm">
              {q.answers.length} {q.answers.length === 1 ? "answer" : "answers"}
              <FiChevronDown className={`transition ${open ? "rotate-180" : ""}`} />
            </button>
          </div>

          {open && (
            <div className="mt-5 space-y-4 border-t border-line pt-5">
              {q.answers.length === 0 && <p className="text-sm text-muted">No answers yet. Be the first.</p>}
              {q.answers.map((a) => (
                <div key={a.id} className={`rounded-2xl border p-4 ${a.verified ? "border-sage/30 bg-sage-soft/50" : "border-line bg-paper"}`}>
                  <p className="text-sm">
                    <span className="font-semibold">{a.author}</span>
                    {a.verified && (
                      <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-sage">
                        <FiCheckCircle /> Philosopher’s answer
                      </span>
                    )}
                    <span className="ml-2 text-xs text-muted">· {a.dateTime}</span>
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[15px] text-ink-soft">{a.content}</p>
                </div>
              ))}
              {isLoggedIn ? (
                <form onSubmit={post} className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor={`ans-${q.id}`} className="sr-only">Your answer</label>
                  <textarea
                    id={`ans-${q.id}`}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={2}
                    placeholder="Write a thoughtful answer…"
                    className="input flex-1"
                  />
                  <button type="submit" disabled={posting || !answer.trim()} className="btn-primary self-end">
                    {posting ? <Spinner /> : <FiSend />} Answer
                  </button>
                </form>
              ) : (
                <p className="text-sm text-ink-soft">
                  <Link to="/login" className="font-semibold text-accent underline">Log in</Link> to answer.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Doubts() {
  const { isLoggedIn } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [tags, setTags] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const load = async () => {
    setError("");
    try {
      const d = await api("/api/doubts/all");
      setQuestions(d.doubts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const ask = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) return toast.warning("Log in to ask a question");
    setSubmitting(true);
    try {
      await api("/api/doubts/create", { method: "POST", body: { question: newQuestion.trim(), tags } });
      toast.success("Your question is posted");
      setNewQuestion("");
      setTags([]);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((x) => {
      if (filter === "unanswered" && x.answers.length) return false;
      if (filter === "answered" && !x.answers.length) return false;
      return !q || x.question.toLowerCase().includes(q) || x.tags?.some((t) => t.toLowerCase().includes(q));
    });
  }, [questions, query, filter]);

  return (
    <>
      <PageHeader eyebrow="Ask" title="Questions worth thinking about" solid="tetrahedron">
        Ask anything, from “Who am I?” to the trolley problem. Philosophers’ answers are marked so you know who is
        speaking.
      </PageHeader>

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_20rem]">
        <div className="order-2 lg:order-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative sm:w-72">
              <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search questions" aria-label="Search questions" className="input !rounded-full !pl-11" />
            </div>
            <div className="flex gap-2" role="group" aria-label="Filter">
              {[["all", "All"], ["unanswered", "Unanswered"], ["answered", "Answered"]].map(([v, l]) => (
                <button key={v} onClick={() => setFilter(v)} aria-pressed={filter === v} className={`chip ${filter === v ? "chip-active" : ""}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            {loading ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="card h-36 animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <EmptyState icon={FiRefreshCw} title="Questions could not be loaded" action={<button onClick={load} className="btn-primary">Try again</button>}>
                {error}
              </EmptyState>
            ) : shown.length === 0 ? (
              <EmptyState icon={FiHelpCircle} title={questions.length ? "Nothing matches" : "No questions yet"}>
                {questions.length ? "Try another search or filter." : "Ask the first question."}
              </EmptyState>
            ) : (
              <ul className="stagger-3d space-y-4">
                {shown.map((q) => (
                  <Question
                    key={q.id}
                    q={q}
                    isLoggedIn={isLoggedIn}
                    onAnswered={load}
                    onLiked={(id, n) => setQuestions((prev) => prev.map((x) => (x.id === id ? { ...x, likeCount: n } : x)))}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="order-1 lg:order-2">
          <form onSubmit={ask} className="card p-6 lg:sticky lg:top-24">
            <h2 className="text-xl font-semibold">Ask a question</h2>
            <label htmlFor="new-question" className="sr-only">Your question</label>
            <textarea
              id="new-question"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="What would you like to understand?"
              className="input mt-4"
            />
            <p className="label mt-4">Topics</p>
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setTags((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))}
                  aria-pressed={tags.includes(t)}
                  className={`chip !text-[11px] ${tags.includes(t) ? "chip-active" : ""}`}
                >
                  {t}
                </button>
              ))}
            </div>
            {isLoggedIn ? (
              <button type="submit" disabled={submitting || !newQuestion.trim()} className="btn-primary mt-5 w-full">
                {submitting ? <Spinner /> : <FiSend />} Post question
              </button>
            ) : (
              <Link to="/login" className="btn-primary mt-5 w-full">Log in to ask</Link>
            )}
          </form>
        </aside>
      </section>
    </>
  );
}
