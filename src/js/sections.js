import { config } from "../config.js";
import { googleCalendarUrl } from "./ics.js";
import {
  $,
  $$,
  h,
  icon,
  fmt,
  longDate,
  shortDate,
  mainEvent,
  monogram,
  guestName,
  photoUrl,
  photos,
  hasPhoto,
  galleryNames,
} from "./utils.js";

const BASE = import.meta.env.BASE_URL;

// ---------- Text bindings + monograms ----------
export function renderBindings() {
  const c = config;
  const values = {
    names: c.couple.displayNames,
    tagline: c.couple.tagline,
    "tagline-sub": c.couple.taglineSub,
    "long-date": longDate(mainEvent.start),
    "time-text": mainEvent.timeText,
    "short-date": shortDate(mainEvent.start),
    "venue-line": `${mainEvent.venue}, ${mainEvent.address.split(",").slice(1, 2).join("").trim()}`,
    deadline: c.rsvp.deadlineText,
  };
  $$("[data-bind]").forEach((el) => (el.textContent = values[el.dataset.bind] ?? ""));
  if (c.music.credit) {
    const cr = $("#music-credit");
    cr.textContent = c.music.credit;
    cr.hidden = false;
  }
  $$(".seal-mono, .nav-mono, .footer-mono").forEach((el) => el.replaceChildren(...monogram()));

  if (guestName) {
    $("#intro-for").textContent = `For ${guestName}`;
    const g = $("#hero-greeting");
    g.textContent = `Dear ${guestName},`;
    g.hidden = false;
  }
}

// ---------- Hero photo ----------
export function renderHero() {
  const bg = $("#hero-bg");
  if (!hasPhoto("hero")) return;
  bg.style.backgroundImage = `url("${photoUrl("hero")}")`;
}

// ---------- Countdown ----------
export function renderCountdown() {
  const box = $("#countdown-clock");
  const target = new Date(mainEvent.start).getTime();
  const units = [
    ["days", 86400000],
    ["hours", 3600000],
    ["minutes", 60000],
    ["seconds", 1000],
  ];
  const nums = {};
  box.replaceChildren(
    ...units.map(([label]) =>
      h(
        "div",
        { class: "cd-unit" },
        (nums[label] = h("span", { class: "cd-num" }, "–")),
        h("span", { class: "cd-label" }, label),
      ),
    ),
  );
  box.setAttribute("aria-label", `Time until the wedding`);
  const tick = () => {
    let diff = target - Date.now();
    if (diff <= 0) {
      const after = Date.now() - target < 86400000 ? "Today's the day!" : "Just married!";
      box.replaceChildren(h("p", { class: "countdown-done" }, after));
      return;
    }
    for (const [label, ms] of units) {
      const v = Math.floor(diff / ms);
      diff -= v * ms;
      const s = label === "days" ? String(v) : String(v).padStart(2, "0");
      if (nums[label].textContent !== s) nums[label].textContent = s;
    }
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
}

// ---------- Events ----------
export function renderEvents() {
  $("#events").replaceChildren(
    ...config.events.map((ev) => {
      const ics = `${BASE}${ev.id}.ics`;
      return h(
        "article",
        { class: "event reveal", "aria-labelledby": `ev-${ev.id}` },
        h(
          "div",
          { class: "event-date", "aria-hidden": "true" },
          h("span", { class: "event-weekday" }, fmt(ev.start, { weekday: "long" })),
          h("span", { class: "event-day" }, fmt(ev.start, { day: "numeric" })),
          h("span", { class: "event-month" }, fmt(ev.start, { month: "long", year: "numeric" })),
        ),
        h(
          "div",
          { class: "event-body" },
          h("h3", { class: "event-name", id: `ev-${ev.id}` }, ev.name),
          h(
            "ul",
            { class: "event-meta" },
            h("li", {}, icon("calendar"), h("span", {}, longDate(ev.start))),
            h("li", {}, icon("clock"), h("span", {}, `${ev.timeText} (${config.timezoneLabel})`)),
            h("li", {}, icon("pin"), h("span", {}, ev.address)),
            ev.dressCode ? h("li", {}, icon("shirt"), h("span", {}, `Dress code: ${ev.dressCode}`)) : null,
          ),
          ev.description ? h("p", { class: "event-desc" }, ev.description) : null,
          h(
            "div",
            { class: "event-actions" },
            h("a", { class: "btn btn-sm", href: ev.mapsUrl, target: "_blank", rel: "noopener" }, "Open in Google Maps"),
            h(
              "a",
              { class: "btn btn-sm btn-ghost", href: googleCalendarUrl(config, ev), target: "_blank", rel: "noopener" },
              "Add to Google Calendar",
            ),
            h("a", { class: "btn btn-sm btn-ghost", href: ics, download: `${ev.id}.ics` }, "Apple / Outlook (.ics)"),
          ),
        ),
      );
    }),
  );
}

// ---------- Venue + QR ----------
export function renderVenue() {
  const ev = mainEvent;
  const canvas = h("canvas", { role: "img", "aria-label": `QR code with directions to ${ev.venue}` });
  $("#venue-box").replaceChildren(
    h("figure", { class: "venue-qr reveal", style: "margin:0" }, canvas, h("p", {}, "Scan for directions")),
    h(
      "div",
      { class: "venue-info reveal" },
      h("h3", {}, ev.venue),
      h("address", {}, ev.address),
      h(
        "p",
        { class: "muted" },
        "Scan the code with another phone, or tap the button to get directions straight away.",
      ),
      h(
        "div",
        { class: "event-actions" },
        h("a", { class: "btn", href: ev.mapsUrl, target: "_blank", rel: "noopener" }, "Open in Google Maps"),
      ),
    ),
  );
  // Load the QR library only when the venue comes into view
  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const QR = await import("qrcode");
      QR.toCanvas(canvas, ev.mapsUrl, {
        width: 400,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#3a2418", light: "#fffaf2" },
      });
    },
    { rootMargin: "300px" },
  );
  io.observe(canvas);
}

// ---------- Families ----------
export function renderFamilies() {
  const f = config.families;
  const card = (role, p) =>
    h(
      "article",
      { class: "family reveal" },
      h("span", { class: "family-role" }, role),
      h("p", { class: "family-name" }, p.name.split(" ")[0]),
      h("p", { class: "family-rel" }, p.relation),
      h("p", { class: "family-parents" }, p.parents),
      p.place ? h("p", { class: "muted", style: "margin:6px 0 0" }, p.place) : null,
    );
  $("#families").replaceChildren(card("The bride", f.bride), card("The groom", f.groom));
}

// ---------- Gallery ----------
export function renderGallery() {
  const grid = $("#gallery-grid");
  if (!galleryNames.length) {
    $("#gallery").hidden = true;
    $('a[href="#gallery"]')?.parentElement.remove();
    return;
  }
  grid.replaceChildren(
    ...galleryNames.map((name, i) => {
      const p = photos[name];
      const tw = p.w >= p.h ? 640 : Math.round((640 * p.w) / p.h);
      const th = p.w >= p.h ? Math.round((640 * p.h) / p.w) : 640;
      return h(
        "a",
        {
          href: photoUrl(name),
          "data-pswp-width": p.w,
          "data-pswp-height": p.h,
          target: "_blank",
          "aria-label": `Open photo ${i + 1} of ${galleryNames.length}`,
        },
        h("img", {
          src: photoUrl(name, true),
          alt: `Akhila and Joyal, photo ${i + 1}`,
          loading: "lazy",
          decoding: "async",
          width: tw,
          height: th,
        }),
      );
    }),
  );
  // Lightbox loads on first interaction
  import("photoswipe/lightbox").then(({ default: PhotoSwipeLightbox }) => {
    import("photoswipe/style.css");
    const lb = new PhotoSwipeLightbox({
      gallery: "#gallery-grid",
      children: "a",
      pswpModule: () => import("photoswipe"),
      bgOpacity: 0.95,
      showHideAnimationType: "zoom",
    });
    lb.init();
  });
}

// ---------- Our song (YouTube, loads only when tapped) ----------
export function renderSong() {
  const song = config.ourSong;
  const section = $("#song");
  if (song && song.player === "spotify" && song.spotifyTrackId) return renderSpotify(song);
  if (!song || !song.youtubeId) {
    section.hidden = true;
    $('a[href="#song"]')?.parentElement.remove();
    return;
  }
  const id = encodeURIComponent(song.youtubeId);
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  const frame = h("div", { class: "song-frame" });
  const play = h(
    "button",
    { class: "song-play", type: "button", "aria-label": `Play ${song.title} on YouTube` },
    h("img", {
      src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      alt: "",
      loading: "lazy",
      decoding: "async",
      width: 480,
      height: 360,
      style: `transform: scale(${song.coverZoom || 1})`,
      onerror: (e) => e.target.remove(),
    }),
    h("span", { class: "song-play-icon", "aria-hidden": "true" }),
  );
  play.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("aj:song-play")); // pauses background music
    const iframe = h("iframe", {
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
      title: `${song.title} — ${song.artist}`,
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
      allowfullscreen: true,
      referrerpolicy: "strict-origin-when-cross-origin",
    });
    frame.replaceChildren(iframe);
    iframe.focus();
  });
  frame.append(play);
  $("#song-box").replaceChildren(
    h(
      "div",
      { class: "song-card reveal" },
      frame,
      h(
        "div",
        { class: "song-info" },
        h("p", { class: "song-title" }, song.title),
        h("p", { class: "song-artist" }, song.artist),
        song.film ? h("p", { class: "song-film" }, song.film) : null,
        song.note ? h("p", { class: "song-note muted" }, song.note) : null,
        h("a", { class: "song-link", href: watchUrl, target: "_blank", rel: "noopener" }, "Watch on YouTube ↗"),
      ),
    ),
  );
}

function renderSpotify(song) {
  const id = encodeURIComponent(song.spotifyTrackId);
  const iframe = h("iframe", {
    class: "spotify-embed",
    src: `https://open.spotify.com/embed/track/${id}?utm_source=generator`,
    title: `${song.title} — ${song.artist} on Spotify`,
    allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
    loading: "lazy",
    height: 352,
  });
  $("#song-box").replaceChildren(
    h(
      "div",
      { class: "song-card song-card--spotify reveal" },
      h(
        "div",
        { class: "song-info" },
        song.note ? h("p", { class: "song-note muted" }, song.note.replace("Tap to play.", "Press play below.")) : null,
      ),
      h("div", { class: "spotify-wrap" }, iframe),
      h(
        "p",
        { class: "spotify-hint muted" },
        "Not signed in to Spotify? You'll hear a 30-second preview. ",
        h(
          "a",
          { class: "song-link", href: `https://open.spotify.com/track/${id}`, target: "_blank", rel: "noopener" },
          "Open the full song in Spotify ↗",
        ),
      ),
    ),
  );
}
