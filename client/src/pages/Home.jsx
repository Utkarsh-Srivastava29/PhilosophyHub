import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiBookOpen, FiHelpCircle, FiUsers, FiCpu, FiGitBranch, FiMic } from "react-icons/fi";
import { api } from "../lib/api";
import { categoryTone } from "../lib/tone";

const SCHOOLS = ["Ancient Greek", "Stoicism", "Rationalism", "Empiricism", "German Idealism", "Social Contract"];

function Stat({ value, label }) {
  return (
    <div>
      <div className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{value ?? "—"}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [counts, setCounts] = useState({});
  const [seminar, setSeminar] = useState(null);

  useEffect(() => {
    api("/api/content?limit=3")
      .then((d) => {
        setArticles(d.contents || []);
        setCounts((c) => ({ ...c, articles: d.pagination?.totalContent ?? d.contents?.length }));
      })
      .catch(() => {});
    api("/api/doubts/all")
      .then((d) => setCounts((c) => ({ ...c, doubts: d.doubts?.length })))
      .catch(() => {});
    api("/api/seminars")
      .then((d) => {
        const list = d.seminars || [];
        setCounts((c) => ({ ...c, seminars: list.length }));
        const upcoming = list.filter((s) => new Date(s.date) >= new Date(Date.now() - 864e5));
        upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));
        setSeminar(upcoming[0] || null);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-accent-soft blur-3xl opacity-70" />
          <div className="absolute -left-32 top-40 h-[26rem] w-[26rem] rounded-full bg-indigo-soft blur-3xl opacity-60" />
        </div>
        <div className="container-page relative grid items-center gap-14 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
          <div className="animate-rise">
            <p className="eyebrow">A community for careful thinking</p>
            <h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.05] text-ink sm:text-6xl">
              Read, question and <em className="text-accent not-italic sm:italic">argue well</em>.
            </h1>
            <p className="lead mt-6 max-w-xl">
              PhilosophyHub brings together essays, open questions and live seminars, with AI tools that show which
              tradition a passage belongs to and how an argument is built, in English or Hindi.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/content" className="btn-primary !px-6 !py-3">
                Start reading <FiArrowRight />
              </Link>
              <Link to="/argument-map" className="btn-ghost !px-6 !py-3">
                Map an argument
              </Link>
            </div>
            <div className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-8">
              <Stat value={counts.articles} label="Articles" />
              <Stat value={counts.doubts} label="Open questions" />
              <Stat value={counts.seminars} label="Seminars" />
            </div>
          </div>

          {/* Argument preview card */}
          <div className="animate-rise [animation-delay:120ms]">
            <div className="card relative p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="eyebrow !text-muted">Argument map · live demo</span>
                <span className="badge bg-sage-soft text-sage">AI</span>
              </div>
              <div className="mt-6 rounded-xl bg-ink p-5 text-paper">
                <div className="text-[11px] font-semibold uppercase tracking-widest text-paper/50">Thesis</div>
                <p className="mt-1 font-serif text-lg leading-snug">Therefore all knowledge rests on experience.</p>
              </div>
              <div className="mt-4 space-y-3 border-l-2 border-line pl-5">
                <div className="rounded-xl border border-line bg-sage-soft/60 p-3.5 text-sm">
                  <span className="font-semibold text-sage">Supports · </span>We learn colours only by seeing them.
                </div>
                <div className="rounded-xl border border-line bg-accent-soft/70 p-3.5 text-sm">
                  <span className="font-semibold text-accent-dark">Objection · </span>Mathematics seems known without
                  experience.
                </div>
                <div className="ml-6 rounded-xl border border-line bg-indigo-soft/70 p-3.5 text-sm">
                  <span className="font-semibold text-indigo">Reply · </span>Its ideas are built from counting real
                  things.
                </div>
              </div>
              <Link to="/argument-map" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-dark">
                Try it with your own argument <FiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What you can do */}
      <section className="container-page py-16">
        <div className="max-w-2xl">
          <p className="eyebrow">The community</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Three ways to take part</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: FiBookOpen, title: "Read and write", text: "Essays across fifteen fields, from ethics to Eastern philosophy. Like, comment and publish your own.", to: "/content", cta: "Browse articles" },
            { icon: FiHelpCircle, title: "Ask anything", text: "Post a question, get answers from philosophers, and close it when you are satisfied.", to: "/doubts", cta: "Ask a question" },
            { icon: FiUsers, title: "Join seminars", text: "Live sessions hosted by philosophers. Reserve a seat in one click.", to: "/seminars", cta: "See seminars" },
          ].map(({ icon: Icon, title, text, to, cta }) => (
            <Link key={to} to={to} className="card card-hover group p-7">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-paper-2 text-ink">
                <Icon />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent group-hover:gap-2.5 transition-all">
                {cta} <FiArrowRight />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest articles */}
      {articles.length > 0 && (
        <section className="container-page py-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Fresh from the community</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Latest articles</h2>
            </div>
            <Link to="/content" className="btn-ghost btn-sm hidden sm:inline-flex">
              View all <FiArrowRight />
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {articles.map((a) => (
              <Link key={a._id} to={`/content/${a._id}`} className="card card-hover p-6">
                <span className={`badge ${categoryTone(a.category)}`}>{a.category}</span>
                <h3 className="mt-4 font-serif text-xl font-semibold leading-snug">{a.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{a.description}</p>
                <p className="mt-4 text-xs text-muted">
                  {a.author?.name} · {a.timeAgo}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* AI tools */}
      <section className="mt-10 bg-ink py-20 text-paper">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="eyebrow !text-[#e9a27f]">AI argument analysis</p>
            <h2 className="mt-3 text-3xl font-semibold text-paper sm:text-4xl">See the structure behind the words</h2>
            <p className="mt-4 text-paper/70">
              Two research projects, built in the open. Both are still in progress, and the Research page shows their
              honest results.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { icon: FiCpu, title: "School of thought", text: `Paste a passage and see which of six traditions it reads like: ${SCHOOLS.join(", ")}.`, to: "/analyze", cta: "Analyze a passage" },
              { icon: FiGitBranch, title: "Argument maps", text: "Turn a paragraph into its thesis, supporting claims, objections and replies.", to: "/argument-map", cta: "Map an argument" },
              { icon: FiMic, title: "Hindi & Hinglish voice", text: "Speak an argument and hear its map read back in Hindi, built for visually impaired users.", to: "/argument-map", cta: "Use voice" },
            ].map(({ icon: Icon, title, text, to, cta }) => (
              <Link key={title} to={to} className="group rounded-2xl border border-white/10 bg-white/[0.04] p-7 transition hover:border-white/25 hover:bg-white/[0.07]">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-paper">
                  <Icon />
                </span>
                <h3 className="mt-5 text-xl font-semibold text-paper">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/65">{text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#e9a27f]">
                  {cta} <FiArrowRight />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Next seminar + CTA */}
      <section className="container-page grid gap-5 py-20 lg:grid-cols-2">
        <div className="card p-8">
          <p className="eyebrow">Next seminar</p>
          {seminar ? (
            <>
              <h3 className="mt-3 text-2xl font-semibold">{seminar.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">
                {seminar.hostName || seminar.host?.name} · {seminar.place}
              </p>
              <p className="mt-1 text-sm text-muted">
                {new Date(seminar.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
              <Link to="/seminars" className="btn-accent mt-6">
                Reserve a seat <FiArrowRight />
              </Link>
            </>
          ) : (
            <p className="mt-3 text-ink-soft">No upcoming seminars right now. Philosophers can host one from their profile, and past sessions are on the Seminars page.</p>
          )}
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-accent p-8 text-white">
          <div aria-hidden className="absolute -right-10 -top-10 font-serif text-[12rem] leading-none text-white/10">φ</div>
          <h3 className="relative text-2xl font-semibold text-white sm:text-3xl">Bring your questions.</h3>
          <p className="relative mt-3 max-w-sm text-white/85">
            Join free to write articles, ask questions, register for seminars and save your arguments.
          </p>
          <Link to="/signup" className="btn relative mt-6 bg-white text-accent-dark hover:bg-paper">
            Create your account <FiArrowRight />
          </Link>
        </div>
      </section>
    </>
  );
}
