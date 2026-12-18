import { config } from "../config.js";
import { $, assetUrl } from "./utils.js";

const KEY = "aj-music";
const audio = () => $("#bg-music");
const btn = () => $("#music-btn");
let fadeRaf;
let wantPlaying = false;

function setUi(playing) {
  const b = btn();
  b.setAttribute("aria-pressed", String(playing));
  b.setAttribute("aria-label", playing ? "Pause music" : "Play music");
}

function fadeTo(target, ms = 1800) {
  const a = audio();
  cancelAnimationFrame(fadeRaf);
  const from = a.volume;
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    try {
      a.volume = from + (target - from) * k; // iOS ignores volume; harmless
    } catch {}
    if (k < 1) fadeRaf = requestAnimationFrame(step);
  };
  fadeRaf = requestAnimationFrame(step);
}

export function play() {
  const a = audio();
  if (!a.src) a.src = assetUrl(config.music.file);
  a.volume = 0;
  wantPlaying = true;
  const p = a.play();
  setUi(true);
  fadeTo(config.music.volume);
  (p?.catch ? p : Promise.resolve()).catch(() => {
    wantPlaying = false;
    setUi(false);
  });
  try {
    localStorage.setItem(KEY, "on");
  } catch {}
}

export function pause(remember = true) {
  const a = audio();
  wantPlaying = !remember ? wantPlaying : false;
  fadeTo(0, 400);
  setTimeout(() => a.pause(), 420);
  setUi(false);
  if (remember)
    try {
      localStorage.setItem(KEY, "off");
    } catch {}
}

/** Called from the intro tap. Starts music unless the guest turned it off before. */
export function startFromIntro(withMusic) {
  let pref = "on";
  try {
    pref = localStorage.getItem(KEY) || "on";
  } catch {}
  if (withMusic && pref !== "off") play();
}

export function initMusic() {
  const a = audio();
  const b = btn();
  // Only show the button if the song file exists
  fetch(assetUrl(config.music.file), { method: "HEAD" })
    .then((r) => {
      const type = r.headers.get("content-type") || "";
      if (r.ok && !type.includes("html")) b.hidden = false;
    })
    .catch(() => {});
  a.addEventListener("error", () => {
    b.hidden = true;
  });
  b.addEventListener("click", () => (a.paused ? play() : pause()));
  // When a guest plays "Our song" (YouTube), fade out the background music so they don't clash
  document.addEventListener("aj:song-play", () => {
    if (!a.paused) pause(false);
  });
  // Pause in background tabs, resume on return
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !a.paused) {
      a.pause();
    } else if (!document.hidden && wantPlaying && a.paused) {
      a.play().catch(() => {});
    }
  });
}
