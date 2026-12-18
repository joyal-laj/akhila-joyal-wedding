/**
 * Akhila & Joyal: backup for RSVPs, wishes and guest photos
 *
 * - RSVPs   → "RSVPs" tab of this Google Sheet
 * - Wishes  → "Wishes" tab
 * - Photos  → a private Google Drive folder ("Akhila & Joyal – Guest memories"),
 *             with one row per photo in the "Memories" tab
 *
 * Setup: see README section 4. In short:
 *  1. Google Sheet → Extensions → Apps Script → paste this whole file → Save.
 *  2. Run "testSetup" once and allow the permissions it asks for.
 *  3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 *  4. Copy the web-app URL (ends in /exec) into src/config.js → rsvp.appsScriptUrl
 */

const RSVP_SHEET = "RSVPs";
const WISH_SHEET = "Wishes";
const MEMORY_SHEET = "Memories";
const RSVP_HEADERS = ["Timestamp", "Name", "Phone", "Attending", "Guests", "Meal", "Message", "Sent to (WhatsApp)", "Invite link name"];
const WISH_HEADERS = ["Timestamp", "Name", "Wish", "Sent to (WhatsApp)", "Invite link name"];
const MEMORY_HEADERS = ["Timestamp", "Name", "Note", "Photo", "Invite link name"];
const FOLDER_NAME = "Akhila & Joyal – Guest memories";

// Spam protection limits
const PER_SENDER_SECONDS = 30; // the same person can't send two RSVPs/wishes within 30 s
const GLOBAL_PER_MINUTE = 40; // at most 40 RSVPs/wishes per minute overall
const PHOTOS_PER_SENDER_10MIN = 15; // one guest can send at most 15 photos per 10 minutes
const PHOTOS_PER_MINUTE = 60; // at most 60 photos per minute overall
const MAX_PHOTO_BYTES = 6 * 1024 * 1024; // 6 MB per photo (the site shrinks photos to ~0.5 MB first)

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Honeypot: real guests never fill the hidden "website" field
    if (data.website) return ok_("ignored");

    const name = clean_(data.name, 80);
    if (name.length < 2) return ok_("invalid");

    if (data.type === "photo") return savePhoto_(data, name);

    const type = data.type === "wish" ? "wish" : "rsvp";
    if (isRateLimited_(type + ":" + (clean_(data.phone, 20) || name).toLowerCase())) return ok_("rate-limited");

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (type === "wish") {
        sheet_(WISH_SHEET, WISH_HEADERS).appendRow([
          new Date(),
          name,
          clean_(data.message, 500),
          clean_(data.sentTo, 40),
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
          clean_(data.sentTo, 40),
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

// ---------- Guest photos ----------
function savePhoto_(data, name) {
  if (countOver_("ph:" + name.toLowerCase(), 600, PHOTOS_PER_SENDER_10MIN)) return ok_("rate-limited");
  if (countOver_("phg:" + Math.floor(Date.now() / 60000), 120, PHOTOS_PER_MINUTE)) return ok_("rate-limited");

  const mime = String(data.mime || "");
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime];
  if (!ext || typeof data.data !== "string") return ok_("invalid");

  const bytes = Utilities.base64Decode(data.data);
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) return ok_("too-large");
  if (!looksLikeImage_(bytes, mime)) return ok_("invalid");

  const stamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd_HHmmss");
  const safeName = name.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 40) || "guest";
  const fileName = `${stamp}_${safeName}_${parseInt(data.index, 10) || 1}.${ext}`;
  const blob = Utilities.newBlob(bytes, mime, fileName);
  const file = folder_().createFile(blob);
  const note = clean_(data.message, 300);
  if (note) file.setDescription(`From ${name}: ${note}`);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_(MEMORY_SHEET, MEMORY_HEADERS).appendRow([new Date(), name, note, file.getUrl(), clean_(data.guestLink, 40)]);
  } finally {
    lock.releaseLock();
  }
  return ok_("saved");
}

// Checks the first bytes really are a JPEG / PNG / WEBP
function looksLikeImage_(b, mime) {
  const u = (i) => (b[i] + 256) % 256;
  if (mime === "image/jpeg") return u(0) === 0xff && u(1) === 0xd8;
  if (mime === "image/png") return u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4e && u(3) === 0x47;
  if (mime === "image/webp") return u(0) === 0x52 && u(1) === 0x49 && u(8) === 0x57 && u(9) === 0x45;
  return false;
}

// Private Drive folder, created on first use (only you can see it)
function folder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("MEMORIES_FOLDER_ID");
  if (id) {
    try {
      return DriveApp.getFolderById(id);
    } catch (e) {
      /* folder was deleted: make a new one */
    }
  }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty("MEMORIES_FOLDER_ID", f.getId());
  return f;
}

// Visiting the web-app URL in a browser shows this: handy to check it's live.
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
  let s = String(v == null ? "" : v)
    .replace(/[\u0000-\u0008\u000B-\u001F]/g, "")
    .trim()
    .slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isRateLimited_(key) {
  const cache = CacheService.getScriptCache();
  const k = "rl:" + Utilities.base64EncodeWebSafe(key).slice(0, 200);
  if (cache.get(k)) return true;
  cache.put(k, "1", PER_SENDER_SECONDS);
  return countOver_("g:" + Math.floor(Date.now() / 60000), 120, GLOBAL_PER_MINUTE);
}

// Adds one to a counter that expires after `seconds`; true if it went over `limit`
function countOver_(key, seconds, limit) {
  const cache = CacheService.getScriptCache();
  const k = "c:" + Utilities.base64EncodeWebSafe(key).slice(0, 200);
  const n = parseInt(cache.get(k) || "0", 10) + 1;
  cache.put(k, String(n), seconds);
  return n > limit;
}

function ok_(status) {
  return ContentService.createTextOutput(JSON.stringify({ status: status })).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor (▶ Run → testSetup): creates the tabs and the Drive folder, and asks for permission. */
function testSetup() {
  sheet_(RSVP_SHEET, RSVP_HEADERS);
  sheet_(WISH_SHEET, WISH_HEADERS);
  sheet_(MEMORY_SHEET, MEMORY_HEADERS);
  const f = folder_();
  console.log("All set. Guest photos will be saved to: " + f.getUrl());
}
