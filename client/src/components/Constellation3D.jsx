import { useEffect, useRef } from "react";

/**
 * A slowly turning 3D cloud of points ("a constellation of ideas"). Nearby points are joined by lines,
 * points nearer the viewer are larger and brighter, the cloud leans toward the pointer and swells on scroll.
 */
export default function Constellation3D({ count = 110, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const n = window.innerWidth < 768 ? Math.round(count * 0.55) : count;
    // Points on a fuzzy sphere, a few brighter "ideas" among them.
    const pts = Array.from({ length: n }, (_, i) => {
      const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = 0.65 + Math.random() * 0.45;
      const s = Math.sqrt(1 - u * u);
      return { x: s * Math.cos(t) * r, y: u * r, z: s * Math.sin(t) * r, big: i % 11 === 0 };
    });
    let w = 0, h = 0, raf = 0, last = performance.now(), ay = 0, ax = 0.3, tx = 0, ty = 0, px = 0, py = 0, visible = true;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      const swell = 1 + Math.min(0.35, window.scrollY / 1600);
      const R = Math.min(w, h) * 0.55 * swell;
      const cx = w * 0.62, cy = h * 0.48;
      const cY = Math.cos(ay + px), sY = Math.sin(ay + px), cX = Math.cos(ax + py), sX = Math.sin(ax + py);
      const proj = pts.map((p) => {
        const x1 = p.x * cY + p.z * sY, z1 = -p.x * sY + p.z * cY;
        const y1 = p.y * cX - z1 * sX, z2 = p.y * sX + z1 * cX;
        const k = 2.6 / (2.6 + z2);
        return { x: cx + x1 * R * k, y: cy + y1 * R * k, z: z2, big: p.big };
      });
      ctx.clearRect(0, 0, w, h);
      const link = R * 0.33;
      for (let i = 0; i < proj.length; i++) {
        for (let j = i + 1; j < proj.length; j++) {
          const a = proj[i], b = proj[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < link) {
            const front = (2 - a.z - b.z) / 4;
            ctx.globalAlpha = (1 - d / link) * (0.08 + front * 0.32);
            ctx.strokeStyle = front > 0.6 ? "#b4532a" : "#4a423c";
            ctx.lineWidth = 0.6 + front;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      proj.sort((a, b) => b.z - a.z);
      for (const p of proj) {
        const front = (1 - p.z) / 2;
        ctx.globalAlpha = 0.2 + front * 0.8;
        if (p.big) {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10 + front * 14);
          g.addColorStop(0, "rgba(180,83,42,0.55)");
          g.addColorStop(1, "rgba(180,83,42,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10 + front * 14, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = p.big || front > 0.75 ? "#b4532a" : "#1f1a17";
        ctx.beginPath();
        ctx.arc(p.x, p.y, (p.big ? 2.6 : 1.1) + front * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ay += dt * 0.08;
      px += (tx - px) * 0.04;
      py += (ty - py) * 0.04;
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    };
    const onPointer = (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.8;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.5;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw();
    });
    ro.observe(canvas);
    if (still) {
      draw();
      return () => ro.disconnect();
    }
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);
    window.addEventListener("pointermove", onPointer, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, [count]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}
