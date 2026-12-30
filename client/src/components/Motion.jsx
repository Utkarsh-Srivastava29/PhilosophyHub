import { Fragment, useEffect, useRef, useState } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** True once the element has scrolled into view. */
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (!("IntersectionObserver" in window) || reduced()) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen];
}

/** Fades and lifts its children into place when they scroll into view. */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div", variant = "rise" }) {
  const [ref, seen] = useInView();
  const base = variant === "slab" ? "tumble" : "reveal";
  return (
    <Tag
      ref={ref}
      className={`${base} ${seen ? `${base}-in` : ""} ${className}`}
      style={{ transitionDelay: seen ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}

/** Counts up to `value` when it comes into view. */
export function CountUp({ value, duration = 1200 }) {
  const [ref, seen] = useInView(0.4);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen || value == null) return undefined;
    if (reduced()) {
      setShown(value);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value, duration]);
  return <span ref={ref}>{value == null ? "—" : shown}</span>;
}

/** Cycles through words with a soft slide. */
export function RotatingWord({ words, interval = 2600, className = "" }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced()) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);
  return (
    <span className={`relative inline-grid ${className}`} aria-live="off">
      {words.map((w, k) => (
        <span
          key={w}
          aria-hidden={k !== i}
          className={`col-start-1 row-start-1 transition-all duration-500 ease-out ${
            k === i ? "translate-y-0 opacity-100 blur-0" : "-translate-y-4 opacity-0 blur-sm"
          }`}
        >
          {w}
        </span>
      ))}
    </span>
  );
}

/** A soft glow that follows the pointer inside its parent. */
export function Spotlight() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el || reduced()) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      ref.current.style.setProperty("--x", `${e.clientX - r.left}px`);
      ref.current.style.setProperty("--y", `${e.clientY - r.top}px`);
      ref.current.style.opacity = "1";
    };
    const leave = () => {
      if (ref.current) ref.current.style.opacity = "0";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <div ref={ref} aria-hidden className="spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500" />;
}

/** An endless, slow horizontal strip. Pauses on hover. */
export function Marquee({ children, speed = 40 }) {
  return (
    <div className="marquee group relative overflow-hidden">
      <div className="marquee-track flex w-max gap-4 group-hover:[animation-play-state:paused]" style={{ animationDuration: `${speed}s` }}>
        {children}
        <div aria-hidden className="flex gap-4">{children}</div>
      </div>
    </div>
  );
}

/** Reveals `count` steps one after another, then starts again. */
export function useStepper(count, { step = 900, hold = 3200 } = {}) {
  const [n, setN] = useState(reduced() ? count : 0);
  useEffect(() => {
    if (reduced()) return undefined;
    const t = setTimeout(() => setN((x) => (x >= count ? 0 : x + 1)), n >= count ? hold : n === 0 ? 500 : step);
    return () => clearTimeout(t);
  }, [n, count, step, hold]);
  return n;
}

/** 0 → 1 as the element scrolls through the viewport (0 when its top reaches the bottom, 1 when its bottom leaves the top). */
export function useScrollProgress(ref, { start = "top", pinned = false } = {}) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = pinned ? r.height - vh : r.height + (start === "top" ? vh : 0);
      const done = pinned ? -r.top : vh - r.top;
      setP(Math.min(1, Math.max(0, total > 0 ? done / total : 0)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref, start, pinned]);
  return p;
}

/** A thin bar at the top of the window that fills as the page is read. */
export function ScrollProgressBar() {
  const ref = useRef(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div aria-hidden className="fixed inset-x-0 top-0 z-[70] h-[3px]">
      <div ref={ref} className="h-full origin-left bg-gradient-to-r from-accent via-[#d9824f] to-indigo" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

/** Splits text into words that rise out of a soft blur one after another. */
export function SplitReveal({ text, className = "", delay = 0, step = 70, as: Tag = "span" }) {
  const [ref, seen] = useInView(0.2);
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span
              className={`inline-block transition-all duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
                seen ? "translate-y-0 opacity-100 blur-0" : "translate-y-[0.6em] opacity-0 blur-[6px]"
              }`}
              style={{ transitionDelay: `${delay + i * step}ms` }}
            >
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Words light up one by one as the paragraph scrolls past. */
export function ScrollHighlight({ text, className = "" }) {
  const ref = useRef(null);
  const p = useScrollProgress(ref);
  const words = text.split(" ");
  const lit = reduced() ? words.length : Math.round(Math.min(1, Math.max(0, (p - 0.15) / 0.5)) * words.length);
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className={`transition-colors duration-300 ${i < lit ? "text-ink" : "text-ink/15"}`}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

/** Pulls its child gently toward the pointer, like a magnet. */
export function Magnetic({ children, strength = 0.3, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || window.matchMedia("(pointer: coarse)").matches) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * strength;
      const y = (e.clientY - r.top - r.height / 2) * strength;
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const leave = () => {
      el.style.transform = "";
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);
  return (
    <span ref={ref} className={`inline-block transition-transform duration-300 ease-out ${className}`}>
      {children}
    </span>
  );
}

/**
 * A solid 3D slab: tilts toward the pointer, lights its border where the pointer is, and shows its
 * thickness on the side facing away from the viewer (the extrusion follows the tilt).
 */
export function TiltCard({ children, className = "", max = 6, glow = true, slab = true, dark = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || window.matchMedia("(pointer: coarse)").matches) return undefined;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
      el.style.setProperty("--ex", (0.5 - px) * 1.6);
      el.style.setProperty("--ey", (0.5 - py) * 1.6 + 0.35);
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(14px)`;
    };
    const leave = () => {
      el.style.transform = "";
      el.style.removeProperty("--ex");
      el.style.removeProperty("--ey");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [max]);
  return (
    <div
      ref={ref}
      className={`${glow ? "glow-card" : ""} ${slab ? (dark ? "slab slab-dark" : "slab") : ""} transition-[transform,box-shadow] duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
