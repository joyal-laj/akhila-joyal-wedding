import { config } from "../config.js";
import { $, $$, h } from "./utils.js";

// After the wedding the invitation turns into a thank-you page:
// the RSVP form becomes a thank-you note, the countdown and calendar buttons
// disappear, and guests are pointed to "Share your memories".
// Preview it any time by adding ?preview=after to the link.

export function isAfterWedding() {
  const a = config.afterWedding;
  if (!a || !a.from) return false;
  try {
    if (new URLSearchParams(location.search).get("preview") === "after") return true;
  } catch {}
  return Date.now() >= new Date(a.from).getTime();
}

export function applyAfterWedding() {
  if (!isAfterWedding()) return;
  const a = config.afterWedding;
  document.documentElement.classList.add("after-wedding");

  // Hero
  const eyebrow = $(".hero .eyebrow");
  if (eyebrow) eyebrow.textContent = a.eyebrow;
  const ctas = $(".hero-ctas");
  if (ctas)
    ctas.replaceChildren(
      h("a", { class: "btn", href: "#memories" }, "Share your photos"),
      h("a", { class: "btn btn-ghost btn-light", href: "#gallery" }, "See the gallery"),
    );

  // Countdown and calendar buttons are no longer needed
  $("#countdown").hidden = true;
  $$('#events a[href*="calendar.google"], #events a[download]').forEach((el) => el.remove());

  // RSVP → thank-you note
  const rsvp = $("#rsvp");
  rsvp.hidden = false;
  $("#rsvp .eyebrow").textContent = "With gratitude";
  $("#rsvp-title").textContent = "Thank you";
  $("#rsvp-card").replaceChildren(
    h(
      "div",
      { class: "after-card" },
      h("h3", {}, a.title),
      h("p", {}, a.message),
      h(
        "div",
        { class: "event-actions", style: "justify-content:center" },
        h("a", { class: "btn", href: "#memories" }, "Share your photos"),
        h("a", { class: "btn btn-ghost", href: "#wishes" }, "Leave us a wish"),
      ),
    ),
  );
  const navRsvp = $('#nav-links a[href="#rsvp"]');
  if (navRsvp) navRsvp.textContent = "Thank you";
}
