import "./style.css";
import { config } from "./config.js";
import { $, $$, reducedMotion, toast } from "./js/utils.js";
import { initIntro } from "./js/intro.js";
import { initMusic, startFromIntro } from "./js/music.js";
import { initLeaves } from "./js/leaves.js";
import {
  renderBindings,
  renderHero,
  renderCountdown,
  renderEvents,
  renderVenue,
  renderFamilies,
  renderGallery,
} from "./js/sections.js";
import { renderRsvp } from "./js/rsvp.js";
import { renderWishes } from "./js/wishes.js";
import { renderMemories } from "./js/memories.js";
import { applyAfterWedding } from "./js/after.js";
import { renderGame } from "./js/game.js";
import { initLantern } from "./js/lantern.js";

// ---------- Render content from config.js ----------
renderBindings();
renderHero();
renderCountdown();
renderEvents();
renderVenue();
renderFamilies();
renderGallery();
renderRsvp();
renderWishes();
renderMemories();
applyAfterWedding();
renderGame();
initLantern();
initMusic();

// ---------- Intro → reveal the site ----------
const nav = $("#nav");
const reveal = () => {
  nav.classList.add("is-visible");
  initLeaves();
};
// Deep links (e.g. …/#rsvp) skip the envelope
if (location.hash && location.hash.length > 1 && $(location.hash)) {
  $("#intro").classList.add("is-gone");
  reveal();
} else {
  initIntro((withMusic) => {
    startFromIntro(withMusic);
    reveal();
  });
}

// ---------- Theme toggle ----------
const themeBtn = $("#theme-btn");
const applyThemeUi = () => {
  const dark = document.documentElement.dataset.theme === "dark";
  themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  $('meta[name="theme-color"]').content = dark ? "#1c130e" : "#6B1E2E";
};
applyThemeUi();
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {}
  applyThemeUi();
});

// ---------- Mobile menu ----------
const menuBtn = $("#menu-btn");
const links = $("#nav-links");
const setMenu = (open) => {
  links.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
menuBtn.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
links.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
document.addEventListener("click", (e) => {
  if (!nav.contains(e.target)) setMenu(false);
});

// ---------- Share ----------
$("#share-btn").addEventListener("click", async () => {
  const data = {
    title: `${config.couple.displayNames} · Wedding Invitation`,
    text: config.site.shareText,
    url: config.site.url,
  };
  if (navigator.share) {
    try {
      await navigator.share(data);
    } catch {}
    return;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${data.text}\n${data.url}`)}`, "_blank", "noopener");
  toast("Opening WhatsApp to share…");
});

// ---------- Scroll reveal ----------
if (!reducedMotion() && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }),
    { rootMargin: "0px 0px -8% 0px" },
  );
  $$(".reveal").forEach((el) => io.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("is-in"));
}
