import { defineConfig } from "vite";
import { config } from "./src/config.js";
import { buildIcs } from "./src/js/ics.js";

// Base path for GitHub Pages: https://joyal-laj.github.io/akhila-joyal-wedding/
// If you ever switch to a custom domain, change this to "/".
const base = "/akhila-joyal-wedding/";

const c = config;
const ev = c.events.find((e) => e.id === c.countdownEventId) || c.events[0];
const date = new Date(ev.start).toLocaleDateString("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Fills %TITLE% / %DESCRIPTION% / %SITE_URL% in index.html from src/config.js
const injectMeta = () => ({
  name: "inject-meta",
  transformIndexHtml(html) {
    return html
      .replaceAll("%TITLE%", esc(`${c.couple.displayNames} · Wedding Invitation`))
      .replaceAll("%DESCRIPTION%", esc(`${date} · ${ev.venue}. ${c.couple.tagline} Join us and RSVP.`))
      .replaceAll("%SITE_URL%", esc(c.site.url));
  },
});

// Generates one calendar file per event (e.g. wedding.ics) from config.js
const calendarFiles = () => ({
  name: "calendar-files",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const ev = c.events.find((e) => req.url === `${base}${e.id}.ics`);
      if (!ev) return next();
      res.setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.end(buildIcs(c, ev));
    });
  },
  generateBundle() {
    for (const ev of c.events) this.emitFile({ type: "asset", fileName: `${ev.id}.ics`, source: buildIcs(c, ev) });
  },
});

export default defineConfig({
  base,
  plugins: [injectMeta(), calendarFiles()],
  preview: { port: 4173 },
  build: { target: "es2019", assetsInlineLimit: 4096 },
});
