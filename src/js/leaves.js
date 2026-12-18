import { reducedMotion } from "./utils.js";

/** Gentle falling autumn leaves on a canvas. Very light: ~10–16 leaves, paused when hidden. */
export function initLeaves() {
  if (reducedMotion()) return;
  const canvas = document.getElementById("leaves");
  const ctx = canvas.getContext("2d");
  const colors = ["#c4622d", "#9a3b1f", "#d9a441", "#b5482a", "#e08a55", "#6b1e2e"];
  let w,
    h,
    dpr,
    leaves,
    raf,
    last = 0;

  const make = (initial) => ({
    x: Math.random() * w,
    y: initial ? Math.random() * h : -30,
    r: 7 + Math.random() * 9,
    vy: 18 + Math.random() * 26, // px / second
    sway: 20 + Math.random() * 40,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 1.6,
    rot: Math.random() * Math.PI * 2,
    flip: Math.random() * Math.PI * 2,
    color: colors[(Math.random() * colors.length) | 0],
    alpha: 0.45 + Math.random() * 0.35,
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = w < 600 ? 10 : 16;
    leaves = Array.from({ length: n }, () => make(true));
  }

  function drawLeaf(l) {
    ctx.save();
    ctx.translate(l.x + Math.sin(l.phase) * l.sway, l.y);
    ctx.rotate(l.rot);
    ctx.scale(Math.cos(l.flip) * 0.6 + 0.4 * Math.sign(Math.cos(l.flip) || 1), 1);
    ctx.globalAlpha = l.alpha;
    ctx.fillStyle = l.color;
    const r = l.r;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.55, r * 0.7, r * 0.5, 0, r);
    ctx.bezierCurveTo(-r * 0.7, r * 0.5, -r * 0.75, -r * 0.55, 0, -r);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,245,230,0.55)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(0, r * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (const l of leaves) {
      l.y += l.vy * dt;
      l.phase += dt * 0.9;
      l.rot += l.spin * dt;
      l.flip += dt * 1.4;
      if (l.y > h + 30) Object.assign(l, make(false));
      drawLeaf(l);
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  addEventListener("resize", () => {
    clearTimeout(resize.t);
    resize.t = setTimeout(resize, 200);
  });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
}
