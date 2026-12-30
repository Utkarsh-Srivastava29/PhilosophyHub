import { useEffect, useRef } from "react";

/* Plato's five solids, drawn as rotating 3D wireframes on a canvas. No libraries. */

const PHI = (1 + Math.sqrt(5)) / 2;
const signs = (arr) =>
  arr.flatMap((v) => {
    let out = [[]];
    for (const c of v) out = out.flatMap((p) => (c === 0 ? [[...p, 0]] : [[...p, c], [...p, -c]]));
    return out;
  });

const RAW = {
  tetrahedron: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  cube: signs([[1, 1, 1]]),
  octahedron: signs([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
  icosahedron: signs([[0, 1, PHI], [1, PHI, 0], [PHI, 0, 1]]),
  dodecahedron: signs([[1, 1, 1], [0, 1 / PHI, PHI], [1 / PHI, PHI, 0], [PHI, 0, 1 / PHI]]),
};

function build(points) {
  const r = Math.max(...points.map((p) => Math.hypot(...p)));
  const v = points.map((p) => p.map((c) => c / r));
  let min = Infinity;
  for (let i = 0; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++) min = Math.min(min, Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]));
  const e = [];
  for (let i = 0; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++)
      if (Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) < min * 1.01) e.push([i, j]);
  return { v, e };
}

const SOLIDS = Object.fromEntries(Object.entries(RAW).map(([k, p]) => [k, build(p)]));
export const SOLID_NAMES = Object.keys(SOLIDS);

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * A rotating wireframe solid. `shape` picks one solid; `morph` cycles through all five.
 * It leans toward the pointer, pauses when off screen, and holds still for reduced motion.
 */
export default function Solid3D({ shape = "icosahedron", morph = false, color = "#1f1a17", accent = "#b4532a", className = "", speed = 1, label }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const order = morph ? SOLID_NAMES : [shape];
    let idx = Math.max(0, order.indexOf(shape));
    let from = null;
    let fade = 1;
    let rx = 0.5, ry = 0.3, tiltX = 0, tiltY = 0, targetX = 0, targetY = 0;
    let last = performance.now(), since = 0, raf = 0, visible = true, w = 0, h = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawSolid = (solid, alpha, grow) => {
      const cx = Math.cos(rx + tiltX), sx = Math.sin(rx + tiltX), cy = Math.cos(ry + tiltY), sy = Math.sin(ry + tiltY);
      const size = Math.min(w, h) * 0.36 * grow;
      const pts = solid.v.map(([x, y, z]) => {
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
        const k = 3.2 / (3.2 + z2);
        return [w / 2 + x1 * size * k, h / 2 + y1 * size * k, z2];
      });
      ctx.lineCap = "round";
      const edges = solid.e.map(([a, b]) => [a, b, (pts[a][2] + pts[b][2]) / 2]).sort((p, q) => q[2] - p[2]);
      for (const [a, b, z] of edges) {
        const front = (1 - z) / 2; // 0 at the back, 1 at the front
        ctx.strokeStyle = front > 0.62 ? accent : color;
        ctx.globalAlpha = alpha * (0.12 + front * 0.75);
        ctx.lineWidth = 0.8 + front * 1.6;
        ctx.beginPath();
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
        ctx.stroke();
      }
      for (const [x, y, z] of pts) {
        const front = (1 - z) / 2;
        ctx.globalAlpha = alpha * (0.25 + front * 0.75);
        ctx.fillStyle = front > 0.62 ? accent : color;
        ctx.beginPath();
        ctx.arc(x, y, 1.4 + front * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      rx += dt * 0.25 * speed;
      ry += dt * 0.4 * speed;
      tiltX += (targetY - tiltX) * 0.06;
      tiltY += (targetX - tiltY) * 0.06;
      if (morph) {
        since += dt;
        if (since > 4.5) {
          since = 0;
          from = SOLIDS[order[idx]];
          idx = (idx + 1) % order.length;
          fade = 0;
        }
      }
      fade = Math.min(1, fade + dt * 1.4);
      ctx.clearRect(0, 0, w, h);
      const ease = 1 - Math.pow(1 - fade, 3);
      if (from && fade < 1) drawSolid(from, 1 - ease, 1 + ease * 0.25);
      drawSolid(SOLIDS[order[idx]], ease, 0.75 + ease * 0.25);
      if (visible) raf = requestAnimationFrame(frame);
    };

    const onPointer = (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 1.2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 1.2;
    };

    resize();
    if (reduced()) {
      fade = 1;
      ctx.clearRect(0, 0, w, h);
      drawSolid(SOLIDS[order[idx]], 1, 1);
      const ro = new ResizeObserver(() => {
        resize();
        drawSolid(SOLIDS[order[idx]], 1, 1);
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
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
  }, [shape, morph, color, accent, speed]);

  return <canvas ref={canvasRef} className={`block h-full w-full ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
