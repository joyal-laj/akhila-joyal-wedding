// Builds calendar data from an event in config.js (used by the site and the build).

const pad = (n) => String(n).padStart(2, "0");
export const toUtcStamp = (iso) => {
  const d = new Date(iso);
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
};
const escIcs = (s) =>
  String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Lines longer than 75 octets must be folded (RFC 5545)
const fold = (line) => {
  const out = [];
  let cur = "";
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > 73) {
      out.push(cur);
      cur = " " + ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
};

export function eventTitle(config, ev) {
  return `${ev.name} · ${config.couple.displayNames}`;
}

export function eventDetails(config, ev) {
  return `${ev.description}\n\nDirections: ${ev.mapsUrl}\nInvitation & RSVP: ${config.site.url}`;
}

export function buildIcs(config, ev) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Akhila and Joyal//Wedding Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.id}-${toUtcStamp(ev.start)}@${new URL(config.site.url).host}`,
    `DTSTAMP:${toUtcStamp(new Date().toISOString())}`,
    `DTSTART:${toUtcStamp(ev.start)}`,
    `DTEND:${toUtcStamp(ev.end || ev.start)}`,
    `SUMMARY:${escIcs(eventTitle(config, ev))}`,
    `LOCATION:${escIcs(ev.address)}`,
    `DESCRIPTION:${escIcs(eventDetails(config, ev))}`,
    `URL:${config.site.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escIcs(`Tomorrow: ${eventTitle(config, ev)}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(config, ev) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(config, ev),
    dates: `${toUtcStamp(ev.start)}/${toUtcStamp(ev.end || ev.start)}`,
    details: eventDetails(config, ev),
    location: ev.address,
    ctz: "Asia/Kolkata",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
