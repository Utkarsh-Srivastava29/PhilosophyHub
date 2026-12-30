import { useEffect, useRef, useState } from "react";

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
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }) {
  const [ref, seen] = useInView();
  return (
    <Tag
      ref={ref}
      className={`reveal ${seen ? "reveal-in" : ""} ${className}`}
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
          className={`col-start-1 row-start-1 transition-all duration-700 ease-out ${
            k === i ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[2px]"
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
