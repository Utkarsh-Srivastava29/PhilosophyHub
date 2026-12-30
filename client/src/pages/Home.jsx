import { useEffect, useRef, useState } from "react";
import Solid3D from "../components/Solid3D";
import Constellation3D from "../components/Constellation3D";
import { Link } from "react-router-dom";
import {
  FiArrowRight, FiBookOpen, FiHelpCircle, FiUsers, FiCpu, FiGitBranch, FiVolume2, FiCommand, FiHeart, FiMessageCircle, FiCalendar, FiMapPin,
} from "react-icons/fi";
import { api } from "../lib/api";
import { categoryTone } from "../lib/tone";
import { usePalette } from "../components/CommandPalette";
import {
  CountUp, Magnetic, Marquee, Reveal, RotatingWord, ScrollHighlight, SplitReveal, Spotlight, TiltCard, useScrollProgress, useStepper,
} from "../components/Motion";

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
const SAMPLES = [
  { label: "Epictetus", text: "Some things are within our power and some are not. Our opinions, desires and aversions are up to us; our body, our reputation and our office are not. Do not be troubled by what is not in your control, and accept calmly whatever nature brings." },
  { label: "Locke", text: "All our ideas come from experience. The mind at first is like white paper, void of all characters, and it is furnished only by sensation and reflection upon the operations of the mind itself." },
  { label: "Rousseau", text: "Man is born free, and everywhere he is in chains. The social pact gives the body politic power over its members, and this power, directed by the general will, bears the name of sovereignty." },
  { label: "Descartes", text: "I resolved to doubt everything that could possibly be doubted. The senses sometimes deceive us, but reason clearly and distinctly perceives that I think, and therefore that I exist as a thinking thing." },
];

const STEPS = [
  { n: "01", title: "Read slowly", text: "Essays across fifteen fields, from ethics to Eastern philosophy, written by the community. Like them, discuss them, write your own.", to: "/content", cta: "Browse articles" },
  { n: "02", title: "Ask without fear", text: "Post any question. Answers from philosophers are clearly marked, so you always know who is speaking.", to: "/doubts", cta: "Ask a question" },
  { n: "03", title: "Meet in seminars", text: "Live sessions hosted by philosophers. Reserve a seat in one click, and the seat is yours: no double booking.", to: "/seminars", cta: "See seminars" },
  { n: "04", title: "See the structure", text: "Paste a passage to see which tradition it reads like, or turn a paragraph into a map of its thesis, claims, objections and replies.", to: "/analyze", cta: "Analyse a passage" },
  { n: "05", title: "Listen to arguments", text: "Hear any argument map read aloud, step by step. Built with visually impaired readers in mind.", to: "/argument-map", cta: "Try listening" },
];

/* ---------- Sticky "how it works" ---------- */

function StepVisual({ i }) {
  const box = "card absolute inset-0 m-auto h-fit w-full max-w-sm p-6 transition-all duration-700 ease-[cubic-bezier(.2,.7,.2,1)]";
  const show = (k) => (i === k ? "opacity-100 translate-y-0 scale-100" : "pointer-events-none opacity-0 translate-y-6 scale-95");
  return (
    <div className="relative h-[26rem]">
      <div className={`${box} ${show(0)}`}>
        <span className="badge bg-indigo-soft text-indigo">Metaphysics</span>
        <h4 className="mt-4 font-serif text-2xl font-semibold leading-snug">Is time an illusion?</h4>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">Physics describes a block universe with no privileged present. Why, then, does it feel as if time flows?</p>
        <div className="mt-5 flex items-center gap-4 text-xs text-muted"><span className="flex items-center gap-1"><FiHeart className="text-accent" /> 24</span><span className="flex items-center gap-1"><FiMessageCircle /> 9</span><span>6 min read</span></div>
      </div>
      <div className={`${box} ${show(1)}`}>
        <p className="font-serif text-xl font-semibold">Can we be free if every choice has a cause?</p>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-line bg-paper p-3 text-sm"><span className="badge bg-accent text-white">Philosopher</span><p className="mt-2 text-ink-soft">Freedom may mean acting from your own reasons, not escaping causes.</p></div>
          <div className="rounded-xl border border-line bg-paper p-3 text-sm"><span className="badge bg-paper-2 text-ink-soft">Reader</span><p className="mt-2 text-ink-soft">Then a clever enough machine could be free too?</p></div>
        </div>
      </div>
      <div className={`${box} ${show(2)} !p-0 overflow-hidden`}>
        <div className="bg-ink p-6 text-paper"><p className="eyebrow !text-[#e9a27f]">Live seminar</p><p className="mt-2 font-serif text-2xl font-semibold">Reading Marcus Aurelius today</p></div>
        <div className="space-y-2 p-6 text-sm text-ink-soft">
          <p className="flex items-center gap-2"><FiCalendar /> Saturday, 6 pm</p>
          <p className="flex items-center gap-2"><FiMapPin /> Online</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2"><div className="h-full w-3/4 rounded-full bg-sage" /></div>
          <p className="text-xs text-muted">18 of 24 seats taken</p>
        </div>
      </div>
      <div className={`${box} ${show(3)}`}>
        <p className="eyebrow !text-muted">Reads like</p>
        <p className="mt-1 font-serif text-3xl font-semibold">Stoicism</p>
        <div className="mt-5 space-y-3">
          {[["Stoicism", 78], ["Ancient Greek", 11], ["Rationalism", 6], ["Empiricism", 5]].map(([l, v], k) => (
            <div key={l}>
              <div className="flex justify-between text-xs"><span className={k ? "text-ink-soft" : "font-semibold"}>{l}</span><span className="text-muted">{v}%</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2">{i === 3 && <div className={`animate-bar h-full rounded-full ${k ? "bg-ink/25" : "bg-accent"}`} style={{ width: `${v}%`, animationDelay: `${k * 120}ms` }} />}</div>
            </div>
          ))}
        </div>
      </div>
      <div className={`${box} ${show(4)}`}>
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-white"><FiVolume2 /></span><div><p className="text-sm font-semibold">Reading your map aloud</p><p className="text-xs text-muted">Thesis · 2 claims · 1 objection · 1 reply</p></div></div>
        <div className="mt-6 flex h-16 items-center gap-1">
          {Array.from({ length: 36 }, (_, k) => (
            <span key={k} className="wave-bar w-1.5 rounded-full bg-ink/70" style={{ animationDelay: `${(k % 9) * 90}ms`, height: `${20 + ((k * 37) % 70)}%` }} />
          ))}
        </div>
        <p className="mt-4 font-serif text-lg italic text-ink-soft">“Main thesis: we should fear death less than we do…”</p>
      </div>
    </div>
  );
}

/** The five steps on the faces of a pentagonal prism that turns to the active step. */
function Prism({ active }) {
  const R = 286; // apothem for 26rem-high faces: 416 / (2 * tan 36deg)
  return (
    <div className="relative h-[26rem] [perspective:1400px]">
      <div
        className="relative h-full w-full transition-transform duration-[1100ms] ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{ transformStyle: "preserve-3d", transform: `translateZ(-${R}px) rotateX(${active * 72}deg)` }}
      >
        {STEPS.map((st, k) => (
          <div
            key={st.n}
            className={`absolute inset-0 [backface-visibility:hidden] transition-opacity duration-700 ${k === active ? "opacity-100" : "opacity-40"}`}
            style={{ transform: `rotateX(${-k * 72}deg) translateZ(${R}px)` }}
          >
            <StepVisual i={k} />
          </div>
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute -bottom-10 left-1/2 h-10 w-3/4 -translate-x-1/2 rounded-[100%] bg-ink/15 blur-2xl" />
    </div>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number(e.target.dataset.step))),
      { rootMargin: "-45% 0px -45% 0px" }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section className="container-page py-24">
      <Reveal className="max-w-2xl">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">One place for the whole practice of philosophy</h2>
      </Reveal>
      <div className="mt-14 grid gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <Prism active={active} />
            <div className="mt-6 flex justify-center gap-2">
              {STEPS.map((s, k) => (
                <span key={s.n} className={`h-1.5 rounded-full transition-all duration-500 ${k === active ? "w-8 bg-accent" : "w-1.5 bg-line"}`} />
              ))}
            </div>
          </div>
        </div>
        <ol className="space-y-6 lg:space-y-0">
          {STEPS.map((s, k) => (
            <li
              key={s.n}
              ref={(el) => (refs.current[k] = el)}
              data-step={k}
              className={`flex min-h-[18rem] flex-col justify-center transition-all duration-500 lg:min-h-[70vh] ${k === active ? "opacity-100" : "lg:opacity-30"}`}
            >
              <span className="font-serif text-6xl font-semibold text-accent/25">{s.n}</span>
              <h3 className="mt-2 text-3xl font-semibold sm:text-4xl">{s.title}</h3>
              <p className="lead mt-4 max-w-md">{s.text}</p>
              <Link to={s.to} className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-accent transition-all hover:gap-2.5">
                {s.cta} <FiArrowRight />
              </Link>
              <div className="mt-8 lg:hidden"><StepVisual i={k} /></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Live classifier ---------- */

function LiveClassifier() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (text.trim().length < 20) {
      setError("Keep typing: a sentence or two is enough.");
      return undefined;
    }
    setBusy(true);
    const t = setTimeout(() => {
      api("/api/ai/school", { method: "POST", body: { text } })
        .then((r) => {
          setResult(r);
          setError("");
        })
        .catch((e) => setError(e.message || "Could not analyse this text."))
        .finally(() => setBusy(false));
    }, 650);
    return () => clearTimeout(t);
  }, [text]);
  const probs = result?.probabilities || [];
  return (
    <div className="grid h-full gap-6 p-7 sm:p-8 md:grid-cols-2">
      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Try it live</p>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <span className={`h-2 w-2 rounded-full ${busy ? "animate-pulse bg-accent" : "bg-sage"}`} /> {busy ? "reading" : "ready"}
          </span>
        </div>
        <h3 className="mt-3 text-2xl font-semibold">Which school does it sound like?</h3>
        <label htmlFor="live-text" className="sr-only">Passage to analyse</label>
        <textarea
          id="live-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          className="input mt-4 flex-1 resize-none font-serif text-[15px] leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button key={s.label} type="button" onClick={() => setText(s.text)} className={`chip ${text === s.text ? "chip-active" : ""}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center" aria-live="polite">
        {error && !result ? (
          <p className="text-sm text-muted">{error}</p>
        ) : (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">Reads like</p>
            <p key={result?.label} className="animate-pop font-serif text-4xl font-semibold text-ink">{result?.label || "…"}</p>
            <div className={`mt-5 space-y-2.5 transition-opacity ${busy ? "opacity-60" : ""}`}>
              {probs.map((p, k) => (
                <div key={p.label}>
                  <div className="flex justify-between text-xs">
                    <span className={k === 0 ? "font-semibold text-ink" : "text-ink-soft"}>{p.label}</span>
                    <span className="tabular-nums text-muted">{Math.round(p.probability * 100)}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2">
                    <div className={`h-full rounded-full transition-[width] duration-700 ease-out ${k === 0 ? "bg-accent" : "bg-ink/20"}`} style={{ width: `${Math.max(2, p.probability * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {error && <p className="mt-3 text-xs text-muted">{error}</p>}
            {result?.evidence?.length > 0 && (
              <p className="mt-5 text-xs text-muted">
                Words that gave it away:{" "}
                {result.evidence.slice(0, 5).map((w) => (
                  <span key={w.term || w} className="mr-1 rounded bg-accent-soft px-1.5 py-0.5 font-medium text-accent-dark">{w.term || w}</span>
                ))}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Bento() {
  const palette = usePalette();
  return (
    <section className="bg-paper-2/60 py-24">
      <div className="container-page">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">AI argument analysis</p>
          <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">
            See the <span className="text-shine italic">structure</span> behind the words
          </h2>
          <p className="lead mt-4">Edit the passage below and watch the reading change as you type.</p>
        </Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <Reveal className="lg:col-span-3">
            <TiltCard max={2} className="card rounded-2xl">
              <LiveClassifier />
            </TiltCard>
          </Reveal>
          {[
            { icon: FiGitBranch, title: "Argument maps", text: "Turn a paragraph into its thesis, claims, objections and replies.", to: "/argument-map", cta: "Map an argument", tone: "bg-sage-soft text-sage" },
            { icon: FiVolume2, title: "Listen, don’t just read", text: "Every map can be read aloud, step by step.", to: "/argument-map", cta: "Try listening", tone: "bg-accent-soft text-accent-dark" },
          ].map(({ icon: Icon, title, text, to, cta, tone }, k) => (
            <Reveal key={title} delay={k * 100} variant="slab">
              <TiltCard className="card h-full rounded-2xl">
                <Link to={to} className="group flex h-full flex-col p-7">
                  <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon /></span>
                  <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{text}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-all group-hover:gap-2.5">{cta} <FiArrowRight /></span>
                </Link>
              </TiltCard>
            </Reveal>
          ))}
          <Reveal delay={200} variant="slab">
            <TiltCard dark className="h-full rounded-2xl bg-ink text-paper">
              <button onClick={palette.open} className="group flex h-full w-full flex-col p-7 text-left">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10"><FiCommand /></span>
                <h3 className="mt-5 text-xl font-semibold text-paper">Find anything, fast</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-paper/65">Press <kbd className="rounded border border-white/20 px-1">/</kbd> or <kbd className="rounded border border-white/20 px-1">Ctrl K</kbd> on any page to search articles and jump anywhere.</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#e9a27f] transition-all group-hover:gap-2.5">Open search <FiArrowRight /></span>
              </button>
            </TiltCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3D ring of the six schools ---------- */

function SchoolCard({ s, k, className = "" }) {
  return (
    <article className={`card relative flex flex-col overflow-hidden p-7 ${className}`}>
      <span aria-hidden className="absolute right-6 top-5 font-serif text-6xl font-semibold leading-none text-paper-2">{String(k + 1).padStart(2, "0")}</span>
      <p className="relative text-xs font-semibold uppercase tracking-widest text-accent">{s.era}</p>
      <h3 className="relative mt-3 font-serif text-3xl font-semibold">{s.name}</h3>
      <p className="relative mt-1 text-sm text-muted">{s.who}</p>
      <p className="relative mt-6 font-serif text-xl italic leading-snug text-ink">“{s.q}”</p>
      <p className="relative mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{s.idea}</p>
      <Link to="/analyze" className="relative mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-all hover:gap-2.5">
        Does your writing sound like this? <FiArrowRight />
      </Link>
    </article>
  );
}

function SchoolsRing() {
  const section = useRef(null);
  const p = useScrollProgress(section, { pinned: true });
  const [drag, setDrag] = useState(0);
  const dragging = useRef(null);
  const step = 360 / SCHOOLS.length;
  const angle = -p * step * (SCHOOLS.length - 1) + drag;
  const front = ((Math.round(-angle / step) % SCHOOLS.length) + SCHOOLS.length) % SCHOOLS.length;
  const R = 400;

  const onDown = (e) => {
    dragging.current = { x: e.clientX, start: drag };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (dragging.current) setDrag(dragging.current.start + (e.clientX - dragging.current.x) * 0.35);
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = null;
    setDrag((d) => Math.round(d / step) * step); // snap to the nearest card
  };
  const header = (
    <div className="container-page">
      <p className="eyebrow">2,500 years of argument</p>
      <h2 className="mt-3 max-w-2xl text-4xl font-semibold sm:text-5xl">Six traditions, six great questions</h2>
    </div>
  );
  return (
    <>
      <section ref={section} className="relative hidden lg:block" style={{ height: "320vh" }}>
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          {header}
          <div
            className="relative mt-4 h-[34rem] cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective:1800px]"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            role="region"
            aria-label="Six schools of thought. Scroll or drag to turn the ring."
          >
            <div aria-hidden className="absolute bottom-6 left-1/2 h-16 w-[44rem] -translate-x-1/2 rounded-[100%] bg-ink/10 blur-2xl" />
            <div
              className={`absolute left-1/2 top-1/2 h-0 w-0 ${dragging.current ? "" : "transition-transform duration-500 ease-out"}`}
              style={{ transformStyle: "preserve-3d", transform: `translateZ(-${R}px) rotateY(${angle}deg)` }}
            >
              {SCHOOLS.map((sc, k) => {
                const rel = ((((k * step + angle) % 360) + 540) % 360) - 180;
                const facing = Math.max(0, 1 - Math.abs(rel) / 200);
                return (
                  <div
                    key={sc.name}
                    className="absolute -left-40 -top-[14rem] w-80"
                    style={{
                      transform: `rotateY(${k * step}deg) translateZ(${R}px)`,
                      opacity: Math.abs(rel) > 95 ? 0 : 0.35 + facing * 0.65,
                      pointerEvents: k === front ? "auto" : "none",
                      backfaceVisibility: "hidden",
                      transition: "opacity .4s ease-out",
                    }}
                    aria-hidden={k !== front}
                  >
                    <div className={`slab rounded-2xl transition-transform duration-500 ${k === front ? "scale-105" : "scale-95"}`}>
                      <SchoolCard s={sc} k={k} className="h-[28rem]" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="container-page flex items-center gap-3">
            {SCHOOLS.map((sc, k) => (
              <span key={sc.name} className={`h-1.5 rounded-full transition-all duration-500 ${k === front ? "w-8 bg-accent" : "w-1.5 bg-line"}`} />
            ))}
            <span className="ml-3 text-xs text-muted">Scroll or drag to turn</span>
          </div>
        </div>
      </section>
      <section className="py-20 lg:hidden">
        {header}
        <div className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6">
          {SCHOOLS.map((sc, k) => (
            <div key={sc.name} className="slab w-[19rem] shrink-0 snap-start rounded-2xl">
              <SchoolCard s={sc} k={k} className="h-full" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ---------- Page ---------- */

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
      <section className="relative -mt-16 overflow-hidden pt-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="aurora absolute -right-[10%] -top-[30%] h-[46rem] w-[46rem] rounded-full opacity-80" />
          <div className="aurora absolute -left-[15%] top-[30%] h-[30rem] w-[30rem] rounded-full opacity-60 [animation-delay:-11s]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(31,26,23,0.08)_1px,transparent_0)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
          <div className="grain absolute inset-0" />
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_50%,#000_35%,transparent_75%)]">
            <Constellation3D />
          </div>
        </div>
        <Spotlight />
        <div className="container-page relative grid min-h-[calc(100vh-4rem)] items-center gap-14 py-16 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-xs font-medium text-ink-soft backdrop-blur">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" /><span className="relative h-2 w-2 rounded-full bg-sage" /></span>
              A community for careful thinking
            </p>
            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.04] text-ink sm:text-6xl lg:text-[5.25rem]">
              <SplitReveal text="Read, question" />
              <br />
              <SplitReveal text="and" delay={180} />{" "}
              <RotatingWord className="text-3d whitespace-nowrap italic text-accent" words={["argue well.", "think clearly.", "doubt wisely.", "listen closely."]} />
            </h1>
            <p className="lead animate-rise mt-6 max-w-xl [animation-delay:350ms]">
              Essays, open questions and live seminars, with AI tools that reveal which tradition a passage belongs to and how an argument is built.
            </p>
            <div className="animate-rise mt-9 flex flex-wrap gap-3 [animation-delay:500ms]">
              <Magnetic>
                <Link to="/content" className="btn-primary group !px-7 !py-3.5 shadow-[0_10px_30px_-10px_rgba(31,26,23,0.6)]">
                  Start reading <FiArrowRight className="transition group-hover:translate-x-1" />
                </Link>
              </Magnetic>
              <Magnetic>
                <Link to="/analyze" className="btn-ghost !px-7 !py-3.5 backdrop-blur">
                  <FiCpu /> Analyse a passage
                </Link>
              </Magnetic>
            </div>
            <div className="animate-rise mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-8 [animation-delay:650ms]">
              {[[counts.articles, "Articles"], [counts.doubts, "Questions"], [counts.seminars, "Seminars"]].map(([v, l]) => (
                <div key={l}>
                  <div className="font-serif text-3xl font-semibold text-ink sm:text-4xl"><CountUp value={v} /></div>
                  <div className="mt-1 text-sm text-muted">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="animate-rise [animation-delay:250ms]">
            <TiltCard max={8} className="rounded-2xl">
              <DemoMap />
            </TiltCard>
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

      {/* Statement */}
      <section className="container-page py-28 sm:py-36">
        <ScrollHighlight
          className="max-w-5xl font-serif text-3xl font-medium leading-[1.3] sm:text-5xl sm:leading-[1.2]"
          text="Good thinking is a practice, not a possession. PhilosophyHub is a place to practise it: read slowly, ask without fear, disagree with care, and see the shape of an argument before you judge it."
        />
      </section>

      <HowItWorks />
      <Bento />
      <SchoolsRing />

      {/* Latest articles */}
      {articles.length > 0 && (
        <section className="container-page py-24">
          <Reveal className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Fresh from the community</p>
              <h2 className="mt-3 text-4xl font-semibold">Latest articles</h2>
            </div>
            <Link to="/content" className="btn-ghost btn-sm hidden sm:inline-flex">View all <FiArrowRight /></Link>
          </Reveal>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {articles.map((a, k) => (
              <Reveal key={a._id} delay={k * 120} variant="slab">
                <TiltCard className="card h-full rounded-2xl">
                  <Link to={`/content/${a._id}`} className="block h-full p-6">
                    <span className={`badge ${categoryTone(a.category)}`}>{a.category}</span>
                    <h3 className="mt-4 font-serif text-xl font-semibold leading-snug">{a.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{a.description}</p>
                    <p className="mt-4 text-xs text-muted">{a.author?.name} · {a.timeAgo}</p>
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Seminar + CTA */}
      <section className="container-page grid gap-5 py-24 lg:grid-cols-[1fr_1.3fr]">
        <Reveal className="h-full">
          <TiltCard className="card h-full rounded-2xl p-8">
            <p className="eyebrow">Next seminar</p>
            {seminar ? (
              <>
                <h3 className="mt-3 text-2xl font-semibold">{seminar.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{seminar.hostName || seminar.host?.name} · {seminar.place}</p>
                <p className="mt-1 text-sm text-muted">{new Date(seminar.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                <Link to="/seminars" className="btn-accent mt-6">Reserve a seat <FiArrowRight /></Link>
              </>
            ) : (
              <>
                <h3 className="mt-3 text-2xl font-semibold">New sessions are on the way</h3>
                <p className="mt-2 text-ink-soft">Philosophers announce seminars here. Browse past sessions in the meantime.</p>
                <Link to="/seminars" className="btn-ghost mt-6">See seminars <FiArrowRight /></Link>
              </>
            )}
          </TiltCard>
        </Reveal>
        <Reveal delay={120} className="h-full">
          <div className="relative h-full overflow-hidden rounded-2xl bg-ink p-10 text-paper">
            <div aria-hidden className="aurora absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-25" />
            <div aria-hidden className="absolute -bottom-16 -right-12 h-80 w-80 opacity-80"><Solid3D morph color="#faf7f2" accent="#e9a27f" speed={0.7} /></div>
            <h3 className="relative max-w-md text-3xl font-semibold text-paper sm:text-4xl">Bring your questions. <span className="text-shine italic">We’ll bring ours.</span></h3>
            <p className="relative mt-4 max-w-md text-paper/70">Join free to write articles, ask questions, reserve seminar seats and map your arguments.</p>
            <div className="relative mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Link to="/signup" className="btn bg-paper text-ink hover:bg-white">Create your account <FiArrowRight /></Link>
              </Magnetic>
              <Link to="/content" className="btn border border-white/20 text-paper hover:bg-white/10">Look around first</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
