/**
 * Akhila & Joyal — RSVP + wishes backup to Google Sheets (Mode B)
 *
 * Setup (see README for screenshots-free steps):
 *  1. Create a Google Sheet → Extensions → Apps Script → paste this whole file.
 *  2. Deploy → New deployment → Web app
 *       Execute as: Me      Who has access: Anyone
 *  3. Copy the web-app URL into src/config.js → rsvp.appsScriptUrl
 *
 * Two tabs are created automatically: "RSVPs" and "Wishes".
 */

const RSVP_SHEET = "RSVPs";
const WISH_SHEET = "Wishes";
const RSVP_HEADERS = ["Timestamp", "Name", "Phone", "Attending", "Guests", "Meal", "Message", "Invite link name"];
const WISH_HEADERS = ["Timestamp", "Name", "Wish", "Invite link name"];

// Spam protection limits
const PER_SENDER_SECONDS = 30; // same name/phone can't submit twice within 30 s
const GLOBAL_PER_MINUTE = 40; // at most 40 submissions per minute overall

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Honeypot: real guests never fill the hidden "website" field
    if (data.website) return ok_("ignored");

    const type = data.type === "wish" ? "wish" : "rsvp";
    const name = clean_(data.name, 80);
    if (name.length < 2) return ok_("invalid");

    if (isRateLimited_(type + ":" + (clean_(data.phone, 20) || name).toLowerCase())) return ok_("rate-limited");

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (type === "wish") {
        sheet_(WISH_SHEET, WISH_HEADERS).appendRow([
          new Date(),
          name,
          clean_(data.message, 500),
          clean_(data.guestLink, 40),
        ]);
      } else {
        const attending = ["yes", "maybe", "no"].indexOf(data.attending) >= 0 ? data.attending : "";
        if (!attending) return ok_("invalid");
        sheet_(RSVP_SHEET, RSVP_HEADERS).appendRow([
          new Date(),
          name,
          clean_(data.phone, 20),
          attending === "yes" ? "Yes" : attending === "maybe" ? "Maybe" : "No",
          attending === "no" ? 0 : Math.max(1, Math.min(20, parseInt(data.guests, 10) || 1)),
          data.meal === "veg" ? "Veg" : data.meal === "non-veg" ? "Non-veg" : "",
          clean_(data.message, 500),
          clean_(data.guestLink, 40),
        ]);
      }
    } finally {
      lock.releaseLock();
    }
    return ok_("saved");
  } catch (err) {
    console.error(err);
    return ok_("error");
  }
}

// Visiting the web-app URL in a browser shows this — handy to check it's live.
function doGet() {
  return ContentService.createTextOutput("Akhila & Joyal RSVP endpoint is running ✔");
}

// ---------- helpers ----------
function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f4e6d0");
    sh.setFrozenRows(1);
  }
  return sh;
}

// Trims, limits length, and stops spreadsheet formula injection (=, +, -, @)
function clean_(v, max) {
  let s = String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B-\u001F]/g, "").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isRateLimited_(key) {
  const cache = CacheService.getScriptCache();
  const k = "rl:" + Utilities.base64EncodeWebSafe(key).slice(0, 200);
  if (cache.get(k)) return true;
  cache.put(k, "1", PER_SENDER_SECONDS);

  const minute = "g:" + Math.floor(Date.now() / 60000);
  const n = parseInt(cache.get(minute) || "0", 10) + 1;
  cache.put(minute, String(n), 120);
  return n > GLOBAL_PER_MINUTE;
}

function ok_(status) {
  return ContentService.createTextOutput(JSON.stringify({ status: status })).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor (▶ Run → testSetup) to create the tabs and grant permission. */
function testSetup() {
  sheet_(RSVP_SHEET, RSVP_HEADERS);
  sheet_(WISH_SHEET, WISH_HEADERS);
}
