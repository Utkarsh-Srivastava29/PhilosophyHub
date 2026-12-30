import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiBookOpen, FiHelpCircle, FiUsers, FiCpu, FiGitBranch, FiVolume2 } from "react-icons/fi";
import { api } from "../lib/api";
import { categoryTone } from "../lib/tone";
import { CountUp, Marquee, Reveal, RotatingWord, Spotlight, useStepper } from "../components/Motion";

const QUOTES = [
  ["The unexamined life is not worth living.", "Socrates"],
  ["Happiness depends upon ourselves.", "Aristotle"],
  ["You have power over your mind, not outside events.", "Marcus Aurelius"],
  ["I think, therefore I am.", "René Descartes"],
  ["Man is born free, and everywhere he is in chains.", "Jean-Jacques Rousseau"],
  ["Reason is, and ought only to be, the slave of the passions.", "David Hume"],
  ["Act only according to that maxim you can will as a universal law.", "Immanuel Kant"],
  ["He who has a why to live can bear almost any how.", "Friedrich Nietzsche"],
  ["Man is condemned to be free.", "Jean-Paul Sartre"],
  ["You cannot step into the same river twice.", "Heraclitus"],
];

const SCHOOLS = [
  { name: "Ancient Greek", who: "Plato · Aristotle", era: "5th–4th c. BCE", idea: "Behind changing appearances lie unchanging forms, and the good life is a life of virtue lived in a city of friends.", q: "What is the good, and how do we live it?" },
  { name: "Stoicism", who: "Epictetus · Seneca · Marcus Aurelius", era: "3rd c. BCE – 2nd c. CE", idea: "Some things are within our control and some are not. Peace comes from caring only for the first: our judgements and our character.", q: "What is truly up to me?" },
  { name: "Rationalism", who: "Descartes · Spinoza · Leibniz", era: "17th c.", idea: "Reason, not the senses, is the surest road to knowledge. Begin from what cannot be doubted and build with care.", q: "What can I know for certain?" },
  { name: "Empiricism", who: "Locke · Berkeley · Hume", era: "17th–18th c.", idea: "The mind begins as a blank page. Every idea we have is built, one way or another, from experience.", q: "Where do our ideas come from?" },
  { name: "German Idealism", who: "Kant · Fichte · Hegel", era: "late 18th – 19th c.", idea: "The mind does not just receive the world; it shapes how anything can appear to us at all.", q: "What does the mind bring to experience?" },
  { name: "Social Contract", who: "Hobbes · Locke · Rousseau", era: "17th–18th c.", idea: "Political authority is legitimate only because free people would agree to it, to escape the state of nature.", q: "Why should anyone obey the state?" },
];

const DEMO = [
  { k: "claim", tag: "Supports", text: "We learn colours only by seeing them.", cls: "bg-sage-soft/70 text-sage", indent: "" },
  { k: "claim", tag: "Supports", text: "A person born blind has no idea of red.", cls: "bg-sage-soft/70 text-sage", indent: "" },
  { k: "objection", tag: "Objection", text: "Mathematics seems known without experience.", cls: "bg-accent-soft/80 text-accent-dark", indent: "" },
  { k: "reply", tag: "Reply", text: "Its ideas are built from counting real things.", cls: "bg-indigo-soft/80 text-indigo", indent: "ml-6" },
];

function DemoMap() {
  const n = useStepper(DEMO.length + 1);
  return (
    <div className="card relative overflow-hidden p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <span className="eyebrow !text-muted">Argument map</span>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          building
        </span>
      </div>
      <div className={`mt-6 rounded-xl bg-ink p-5 text-paper transition-all duration-500 ${n >= 1 ? "opacity-100" : "opacity-0 translate-y-2"}`}>
        <div className="text-[11px] font-semibold uppercase tracking-widest text-paper/50">Thesis</div>
        <p className="mt-1 font-serif text-lg leading-snug">Therefore all knowledge rests on experience.</p>
      </div>
      <div className="mt-4 min-h-[15.5rem] space-y-3 border-l-2 border-line pl-5">
        {DEMO.map((d, i) =>
          n >= i + 2 ? (
            <div key={i} className={`animate-pop rounded-xl border border-line p-3.5 text-sm ${d.indent} ${d.cls.split(" ")[0]}`}>
              <span className={`font-semibold ${d.cls.split(" ")[1]}`}>{d.tag} · </span>
              <span className="text-ink">{d.text}</span>
            </div>
          ) : null
        )}
      </div>
      <Link to="/argument-map" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-dark">
        Map your own argument <FiArrowRight />
      </Link>
    </div>
  );
}

function Schools() {
  const [i, setI] = useState(0);
  const s = SCHOOLS.at(i);
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist" aria-label="Schools of thought">
        {SCHOOLS.map((x, k) => (
          <button
            key={x.name}
            role="tab"
            aria-selected={k === i}
            onClick={() => setI(k)}
            className={`shrink-0 rounded-2xl border px-4 py-3 text-left transition-all duration-300 ${
              k === i ? "border-ink bg-ink text-paper shadow-lg lg:translate-x-2" : "border-line bg-white text-ink-soft hover:border-ink/30"
            }`}
          >
            <span className="block font-serif text-lg font-semibold">{x.name}</span>
            <span className={`block text-xs ${k === i ? "text-paper/60" : "text-muted"}`}>{x.era}</span>
          </button>
        ))}
      </div>
      <div key={s.name} role="tabpanel" className="card animate-pop relative self-start overflow-hidden p-8 sm:p-10">
        <div aria-hidden className="absolute right-6 top-2 font-serif text-[9rem] leading-[0.9] text-paper-2">“</div>
        <p className="eyebrow relative">{s.who}</p>
        <h3 className="relative mt-4 font-serif text-3xl font-semibold sm:text-4xl">{s.q}</h3>
        <p className="lead relative mt-5 max-w-2xl">{s.idea}</p>
        <div className="relative mt-8 flex flex-wrap gap-3">
          <Link to="/analyze" className="btn-primary">
            <FiCpu /> Does your writing sound {s.name === "Ancient Greek" ? "Greek" : s.name.split(" ")[0]}?
          </Link>
          <Link to="/content" className="btn-ghost">Read the community</Link>
        </div>
      </div>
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
        setCounts((c) => ({ ...c, articles: d.pagination?.totalContent ?? d.contents?.length ?? 0 }));
      })
      .catch(() => {});
    api("/api/doubts/all")
      .then((d) => setCounts((c) => ({ ...c, doubts: d.doubts?.length ?? 0 })))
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
          <div className="animate-drift absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-accent-soft opacity-70 blur-3xl" />
          <div className="animate-drift absolute -left-32 top-40 h-[26rem] w-[26rem] rounded-full bg-indigo-soft opacity-60 blur-3xl [animation-delay:-8s]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(31,26,23,0.07)_1px,transparent_0)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,#000,transparent_85%)]" />
        </div>
        <Spotlight />
        <div className="container-page relative grid items-center gap-14 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-xs font-medium text-ink-soft backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" /> A community for careful thinking
            </p>
            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.05] text-ink sm:text-6xl lg:text-7xl">
              Read, question
              <br />
              and{" "}
              <RotatingWord className="italic text-accent" words={["argue well.", "think clearly.", "doubt wisely.", "listen closely."]} />
            </h1>
            <p className="lead mt-6 max-w-xl">
              Essays, open questions and live seminars, with AI tools that reveal which tradition a passage belongs to and
              how an argument is built.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/content" className="btn-primary group !px-6 !py-3">
                Start reading <FiArrowRight className="transition group-hover:translate-x-1" />
              </Link>
              <Link to="/analyze" className="btn-ghost !px-6 !py-3">
                <FiCpu /> Analyse a passage
              </Link>
            </div>
            <div className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-8">
              {[
                [counts.articles, "Articles"],
                [counts.doubts, "Questions"],
                [counts.seminars, "Seminars"],
              ].map(([v, l]) => (
                <div key={l}>
                  <div className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
                    <CountUp value={v} />
                  </div>
                  <div className="mt-1 text-sm text-muted">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="animate-rise animate-float [animation-delay:120ms]">
            <DemoMap />
          </div>
        </div>
      </section>

      {/* Quotes strip */}
      <section aria-label="Words from philosophers" className="border-y border-line bg-white/60 py-5">
        <Marquee speed={60}>
          {QUOTES.map(([q, a]) => (
            <figure key={a + q} className="flex shrink-0 items-center gap-3 rounded-full border border-line bg-paper px-5 py-2.5">
              <span className="font-serif text-[15px] italic text-ink">“{q}”</span>
              <figcaption className="text-xs font-medium text-muted">{a}</figcaption>
            </figure>
          ))}
        </Marquee>
      </section>

      {/* Ways to take part */}
      <section className="container-page py-20">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">The community</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Three ways to take part</h2>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            { icon: FiBookOpen, title: "Read and write", text: "Essays across fifteen fields, from ethics to Eastern philosophy. Like, comment and publish your own.", to: "/content", cta: "Browse articles" },
            { icon: FiHelpCircle, title: "Ask anything", text: "Post a question and get answers from philosophers, clearly marked so you know who is speaking.", to: "/doubts", cta: "Ask a question" },
            { icon: FiUsers, title: "Join seminars", text: "Live sessions hosted by philosophers. Reserve a seat in one click.", to: "/seminars", cta: "See seminars" },
          ].map(({ icon: Icon, title, text, to, cta }, k) => (
            <Reveal key={to} delay={k * 120}>
              <Link to={to} className="card card-hover group block h-full p-7">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-paper-2 text-ink transition group-hover:bg-ink group-hover:text-paper">
                  <Icon />
                </span>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-all group-hover:gap-2.5">
                  {cta} <FiArrowRight />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Schools explorer */}
      <section className="bg-paper-2/60 py-20">
        <div className="container-page">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Explore</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Six traditions, six great questions</h2>
            <p className="lead mt-3">Pick a school to meet its thinkers and the question that drove them.</p>
          </Reveal>
          <Reveal className="mt-10" delay={100}>
            <Schools />
          </Reveal>
        </div>
      </section>

      {/* Latest articles */}
      {articles.length > 0 && (
        <section className="container-page py-20">
          <Reveal className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Fresh from the community</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Latest articles</h2>
            </div>
            <Link to="/content" className="btn-ghost btn-sm hidden sm:inline-flex">
              View all <FiArrowRight />
            </Link>
          </Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {articles.map((a, k) => (
              <Reveal key={a._id} delay={k * 120}>
                <Link to={`/content/${a._id}`} className="card card-hover block h-full p-6">
                  <span className={`badge ${categoryTone(a.category)}`}>{a.category}</span>
                  <h3 className="mt-4 font-serif text-xl font-semibold leading-snug">{a.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{a.description}</p>
                  <p className="mt-4 text-xs text-muted">
                    {a.author?.name} · {a.timeAgo}
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* AI tools */}
      <section className="relative overflow-hidden bg-ink py-24 text-paper">
        <div aria-hidden className="animate-drift absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent/25 blur-3xl" />
        <div className="container-page relative">
          <Reveal className="max-w-2xl">
            <p className="eyebrow !text-[#e9a27f]">AI argument analysis</p>
            <h2 className="mt-3 text-3xl font-semibold text-paper sm:text-5xl">See the structure behind the words</h2>
            <p className="mt-4 text-lg text-paper/70">
              Paste a passage, write an argument or listen to one. PhilosophyHub shows the tradition it belongs to and the
              shape of the reasoning.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { icon: FiCpu, title: "School of thought", text: "Paste a passage and see which of six traditions it reads like, with the words that gave it away.", to: "/analyze", cta: "Analyse a passage" },
              { icon: FiGitBranch, title: "Argument maps", text: "Turn a paragraph into its thesis, supporting claims, objections and replies, nested as a map.", to: "/argument-map", cta: "Map an argument" },
              { icon: FiVolume2, title: "Listen, don’t just read", text: "Hear any argument map read aloud, step by step. Built with visually impaired readers in mind.", to: "/argument-map", cta: "Try listening" },
            ].map(({ icon: Icon, title, text, to, cta }, k) => (
              <Reveal key={title} delay={k * 120}>
                <Link to={to} className="group block h-full rounded-2xl border border-white/10 bg-white/[0.04] p-7 transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.07]">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-paper transition group-hover:bg-accent">
                    <Icon />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold text-paper">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-paper/65">{text}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#e9a27f] transition-all group-hover:gap-2.5">
                    {cta} <FiArrowRight />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Next seminar + CTA */}
      <section className="container-page grid gap-5 py-20 lg:grid-cols-2">
        <Reveal className="card h-full p-8">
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
            <>
              <h3 className="mt-3 text-2xl font-semibold">New sessions are on the way</h3>
              <p className="mt-2 text-ink-soft">Philosophers announce seminars here. Browse past sessions in the meantime.</p>
              <Link to="/seminars" className="btn-ghost mt-6">
                See seminars <FiArrowRight />
              </Link>
            </>
          )}
        </Reveal>
        <Reveal delay={120} className="h-full">
          <div className="relative h-full overflow-hidden rounded-2xl bg-accent p-8 text-white">
            <div aria-hidden className="animate-float absolute -right-6 -top-10 font-serif text-[12rem] leading-none text-white/10">φ</div>
            <h3 className="relative text-2xl font-semibold text-white sm:text-3xl">Bring your questions.</h3>
            <p className="relative mt-3 max-w-sm text-white/85">
              Join free to write articles, ask questions, reserve seminar seats and map your arguments.
            </p>
            <Link to="/signup" className="btn relative mt-6 bg-white text-accent-dark hover:bg-paper">
              Create your account <FiArrowRight />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
