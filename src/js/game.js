import { config } from "../config.js";
import { $, h, photoUrl, galleryNames, monogram, celebrate } from "./utils.js";

const BEST_KEY = "aj-pairs-best";

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function renderGame() {
  const root = $("#game");
  // Pick photos from config.gamePhotos (gallery numbers), fall back to the first gallery photos
  let pics = config.gamePhotos
    .map((n) => `gallery-${String(n).padStart(2, "0")}`)
    .filter((n) => galleryNames.includes(n));
  for (const n of galleryNames) if (pics.length < 8 && !pics.includes(n)) pics.push(n);
  pics = pics.slice(0, 8);
  if (pics.length < 2) {
    $("#play .section-title").hidden = true;
    root.hidden = true;
    return;
  }

  const stat = (label) => {
    const b = h("b", {}, "0");
    return [h("span", {}, label, b), b];
  };
  const [movesEl, movesB] = stat("Moves");
  const [timeEl, timeB] = stat("Time");
  const [pairsEl, pairsB] = stat("Pairs");
  const [bestEl, bestB] = stat("Best");
  const grid = h("div", { class: "game-grid", role: "group", "aria-label": "Memory cards" });
  const win = h("p", { class: "game-win", "aria-live": "polite" });
  const restart = h("button", { class: "btn btn-ghost", type: "button" }, "Shuffle & restart");

  root.replaceChildren(
    h("p", { class: "muted", style: "margin-top:0" }, "Flip two cards at a time and match every pair of our photos."),
    h("div", { class: "game-stats" }, movesEl, timeEl, pairsEl, bestEl),
    grid,
    win,
    h("div", { class: "game-actions" }, restart),
  );

  let first, lock, moves, matched, seconds, timer;

  const showBest = () => {
    try {
      const b = JSON.parse(localStorage.getItem(BEST_KEY));
      bestB.textContent = b ? `${b.moves} · ${fmtTime(b.time)}` : "–";
    } catch {
      bestB.textContent = "–";
    }
  };

  function start() {
    clearInterval(timer);
    timer = null;
    first = null;
    lock = false;
    moves = 0;
    matched = 0;
    seconds = 0;
    movesB.textContent = "0";
    timeB.textContent = "0:00";
    pairsB.textContent = `0/${pics.length}`;
    win.textContent = "";
    showBest();
    const deck = shuffle([...pics, ...pics]);
    grid.replaceChildren(
      ...deck.map((name, i) => {
        const card = h(
          "button",
          { class: "gcard", type: "button", "aria-label": `Card ${i + 1}, face down`, dataset: { name } },
          h(
            "span",
            { class: "gcard-face gcard-back", "aria-hidden": "true" },
            h("span", { style: "white-space:nowrap" }, ...monogram()),
          ),
          h(
            "span",
            { class: "gcard-face gcard-front", "aria-hidden": "true" },
            h("img", { src: photoUrl(name, true), alt: "", loading: "lazy", decoding: "async" }),
          ),
        );
        card.addEventListener("click", () => flip(card, i));
        return card;
      }),
    );
  }

  function flip(card, i) {
    if (lock || card === first || card.classList.contains("is-matched")) return;
    if (!timer)
      timer = setInterval(() => {
        seconds++;
        timeB.textContent = fmtTime(seconds);
      }, 1000);
    card.classList.add("is-flipped");
    card.setAttribute("aria-label", `Card ${i + 1}, photo ${pics.indexOf(card.dataset.name) + 1}`);
    if (!first) {
      first = card;
      return;
    }
    moves++;
    movesB.textContent = moves;
    const a = first;
    first = null;
    if (a.dataset.name === card.dataset.name) {
      for (const c of [a, card]) {
        c.classList.add("is-matched");
        c.setAttribute("aria-disabled", "true");
        c.setAttribute("aria-label", `${c.getAttribute("aria-label")}, matched`);
      }
      matched++;
      pairsB.textContent = `${matched}/${pics.length}`;
      if (matched === pics.length) finish();
    } else {
      lock = true;
      setTimeout(() => {
        for (const [c, n] of [
          [a, [...grid.children].indexOf(a)],
          [card, i],
        ]) {
          c.classList.remove("is-flipped");
          c.setAttribute("aria-label", `Card ${n + 1}, face down`);
        }
        lock = false;
      }, 850);
    }
  }

  function finish() {
    clearInterval(timer);
    let best = null;
    try {
      best = JSON.parse(localStorage.getItem(BEST_KEY));
    } catch {}
    const isBest = !best || moves < best.moves || (moves === best.moves && seconds < best.time);
    if (isBest)
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify({ moves, time: seconds }));
      } catch {}
    showBest();
    win.textContent = `You found all our pairs in ${moves} moves and ${fmtTime(seconds)}!${isBest ? " That's your best yet 🍂" : ""}`;
    celebrate(true);
  }

  restart.addEventListener("click", start);
  start();
}
