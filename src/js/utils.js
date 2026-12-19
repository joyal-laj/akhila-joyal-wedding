import { config } from "../config.js";
import manifest from "../photos.json";

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Tiny element builder: h("p", {class: "x"}, "text", child) — text is always safe (textContent). */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isTouch = () => matchMedia("(pointer: coarse)").matches;
const BASE = import.meta.env.BASE_URL;

export const photos = manifest.photos || {};
export const galleryNames = manifest.gallery || [];
export const photoUrl = (name, thumb = false) => `${BASE}photos/${name}${thumb ? "-thumb" : ""}.webp`;
export const hasPhoto = (name) => Boolean(photos[name]);
export const assetUrl = (p) => `${BASE}${p.replace(/^\//, "")}`;

// ---- Dates (always shown in India time) ----
const TZ = "Asia/Kolkata";
export const mainEvent = config.events.find((e) => e.id === config.countdownEventId) || config.events[0];
export const fmt = (iso, opts) => new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, ...opts });
export const longDate = (iso) => fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const shortDate = (iso) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.day} · ${p.month} · ${p.year}`;
};

// ---- WhatsApp ----
export const contacts = config.rsvp.contacts || [];
const digits = (n) => String(n || "").replace(/\D/g, "");
export const contactByName = (name) => contacts.find((c) => c.name === name) || contacts[0];
export const waLink = (text, contact = contacts[0]) =>
  `https://wa.me/${digits(contact.whatsapp)}?text=${encodeURIComponent(text)}`;
export const callNumbers = config.rsvp.callNumbers || [];
export const telHref = (c) => `tel:+${digits(c.number)}`;

/** "Send my reply to: Joyal / Akhila" choice, shared by the RSVP and wishes forms */
export function sendToField(id, legend) {
  if (contacts.length < 2) return null;
  return h(
    "fieldset",
    { class: "fieldset", id: `f-${id}` },
    h("legend", {}, legend, h("span", { class: "req", "aria-hidden": "true" }, " *")),
    h(
      "div",
      { class: "pills", role: "radiogroup" },
      contacts.map((c) =>
        h("label", { class: "pill" }, h("input", { type: "radio", name: id, value: c.name }), h("span", {}, c.name)),
      ),
    ),
    h("p", { class: "error", id: `${id}-err`, "aria-live": "polite" }),
  );
}

/** "Also send to Akhila" buttons for everyone the guest didn't pick */
export function alsoSendButtons(text, sentTo) {
  return contacts
    .filter((c) => c.name !== sentTo)
    .map((c) =>
      h(
        "a",
        { class: "btn btn-ghost", href: waLink(text, c), target: "_blank", rel: "noopener" },
        `Also send to ${c.name}`,
      ),
    );
}
export function openWhatsApp(url) {
  if (isTouch()) {
    window.location.href = url; // same tab on phones → opens the app
    return true;
  }
  window.open(url, "_blank", "noopener");
  return true;
}

// ---- Google Sheet backup (Apps Script) ----
export function postToSheet(payload) {
  const url = (config.rsvp.appsScriptUrl || "").trim();
  if (!url) return Promise.resolve(false);
  return fetch(url, {
    method: "POST",
    mode: "no-cors", // Apps Script doesn't send CORS headers; text/plain avoids a preflight
    keepalive: true, // finishes even if the page navigates to WhatsApp
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  })
    .then(() => true)
    .catch(() => false);
}

// ---- Personalised guest name from ?guest=Name ----
export const guestName = (() => {
  try {
    const g = new URLSearchParams(location.search).get("guest");
    if (!g) return "";
    return g
      .replace(/[<>{}]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 40);
  } catch {
    return "";
  }
})();

// ---- Monogram "AJ" ----
export const monogram = () => [
  h("span", { class: "mono" }, config.couple.monogram.left + config.couple.monogram.right),
];

// ---- Toast ----
let toastTimer;
export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-shown"), 3200);
}

// ---- Celebration confetti (autumn colours) ----
export async function celebrate(strong = false) {
  if (reducedMotion()) return;
  const { default: confetti } = await import("canvas-confetti");
  const colors = ["#c4622d", "#9a3b1f", "#d9a441", "#6b1e2e", "#f4d79a"];
  const base = { colors, disableForReducedMotion: true, zIndex: 700 };
  confetti({ ...base, particleCount: strong ? 140 : 90, spread: 80, origin: { y: 0.65 } });
  if (strong)
    setTimeout(() => {
      confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
      confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
    }, 250);
}

export const icons = {
  calendar:
    '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  shirt: '<svg viewBox="0 0 24 24"><path d="M8 4l4 2 4-2 4 3-2 3-2-1v11H8V9L6 10 4 7z"/></svg>',
};
export const icon = (name) => {
  const s = h("span", { "aria-hidden": "true" });
  s.innerHTML = icons[name]; // static, trusted markup
  return s.firstChild;
};
