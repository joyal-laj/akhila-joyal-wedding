import { config } from "../config.js";
import {
  $,
  h,
  guestName,
  waLink,
  openWhatsApp,
  postToSheet,
  celebrate,
  toast,
  mainEvent,
  contacts,
  contactByName,
  telHref,
  callNumbers,
  sendToField,
  alsoSendButtons,
} from "./utils.js";

const RATE_KEY = "aj-last-rsvp";
const SAVED_KEY = "aj-rsvp";

const ATTEND = [
  ["yes", "Yes, joyfully"],
  ["maybe", "Maybe"],
  ["no", "Sorry, can't make it"],
];
const MEALS = [
  ["veg", "Veg"],
  ["non-veg", "Non-veg"],
];

const pill = (name, value, label) =>
  h("label", { class: "pill" }, h("input", { type: "radio", name, value }), h("span", {}, label));

function field(id, label, input, { required = false, hint } = {}) {
  return h(
    "div",
    { class: "field", id: `f-${id}` },
    h("label", { for: id }, label, required ? h("span", { class: "req", "aria-hidden": "true" }, " *") : null),
    input,
    hint || null,
    h("p", { class: "error", id: `${id}-err`, "aria-live": "polite" }),
  );
}

// "Not on WhatsApp?" call links for guests who don't use WhatsApp
function callNote() {
  const callable = callNumbers;
  if (!callable.length) return null;
  return h(
    "div",
    { class: "call-note" },
    h("p", { style: "margin:0" }, "Not on WhatsApp? Call us:"),
    h(
      "p",
      { class: "call-links" },
      callable.map((c) =>
        h("a", { class: "call-link", href: telHref(c) }, `📞 ${c.label} · ${c.number}${c.note ? ` (${c.note})` : ""}`),
      ),
    ),
  );
}

function buildMessage(d) {
  const label = Object.fromEntries(ATTEND)[d.attending];
  const lines = [
    `💌 Wedding RSVP — ${config.couple.displayNames}`,
    "",
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    `Attending: ${label}`,
  ];
  if (d.attending !== "no") {
    lines.push(`Guests: ${d.guests}`);
    lines.push(`Meal: ${d.meal === "veg" ? "Veg" : "Non-veg"}`);
  }
  if (d.message) lines.push(`Note: ${d.message}`);
  return lines.join("\n");
}

export function renderRsvp() {
  const card = $("#rsvp-card");
  const deadline = new Date(config.rsvp.deadline).getTime();

  if (Date.now() > deadline && Date.now() < new Date(mainEvent.start).getTime() + 86400000 * 3) {
    card.replaceChildren(
      h(
        "div",
        { class: "closed-note" },
        h("h3", {}, "RSVPs are closed"),
        h("p", {}, "We're no longer taking replies through the website — please message us directly."),
        h(
          "div",
          { class: "event-actions", style: "justify-content:center" },
          contacts.map((c) =>
            h(
              "a",
              { class: "btn", href: waLink(`Hi ${c.name}! `, c), target: "_blank", rel: "noopener" },
              `Message ${c.name}`,
            ),
          ),
          callNumbers.map((c) =>
            h("a", { class: "btn btn-ghost", href: telHref(c) }, `Call ${c.label}${c.note ? ` (${c.note})` : ""}`),
          ),
        ),
      ),
    );
    return;
  }
  if (Date.now() > deadline) {
    $("#rsvp").hidden = true;
    return;
  }

  let guests = 1;
  const max = config.rsvp.maxGuests || 10;
  const out = h("output", { id: "guests", "aria-live": "polite" }, "1");
  const step = (d) => () => {
    guests = Math.min(max, Math.max(1, guests + d));
    out.textContent = guests;
  };

  const name = h("input", {
    class: "input",
    id: "name",
    name: "name",
    autocomplete: "name",
    required: true,
    maxlength: 80,
    "aria-describedby": "name-err",
  });
  name.value = guestName;
  const phone = h("input", {
    class: "input",
    id: "phone",
    name: "phone",
    type: "tel",
    inputmode: "tel",
    autocomplete: "tel",
    required: true,
    maxlength: 20,
    placeholder: "+91 98xxx xxxxx",
    "aria-describedby": "phone-err",
  });
  const message = h("textarea", {
    class: "textarea",
    id: "message",
    name: "message",
    maxlength: 500,
    rows: 3,
    placeholder: "Anything you'd like us to know (optional)",
  });

  const attendSet = h(
    "fieldset",
    { class: "fieldset", id: "f-attending" },
    h("legend", {}, "Will you attend?", h("span", { class: "req", "aria-hidden": "true" }, " *")),
    h(
      "div",
      { class: "pills", role: "radiogroup" },
      ATTEND.map(([v, l]) => pill("attending", v, l)),
    ),
    h("p", { class: "error", id: "attending-err", "aria-live": "polite" }),
  );
  const guestsField = h(
    "div",
    { class: "field", id: "f-guests" },
    h("label", { id: "guests-label" }, "Number of guests (including you)"),
    h(
      "div",
      { class: "stepper", role: "group", "aria-labelledby": "guests-label" },
      h("button", { type: "button", "aria-label": "One fewer guest", onclick: step(-1) }, "−"),
      out,
      h("button", { type: "button", "aria-label": "One more guest", onclick: step(1) }, "+"),
    ),
  );
  const mealSet = h(
    "fieldset",
    { class: "fieldset", id: "f-meal" },
    h("legend", {}, "Meal preference", h("span", { class: "req", "aria-hidden": "true" }, " *")),
    h(
      "div",
      { class: "pills", role: "radiogroup" },
      MEALS.map(([v, l]) => pill("meal", v, l)),
    ),
    h("p", { class: "error", id: "meal-err", "aria-live": "polite" }),
  );

  const form = h(
    "form",
    { class: "form", novalidate: true, "aria-label": "RSVP form" },
    field("name", "Your name", name, { required: true }),
    field("phone", "Phone number", phone, { required: true }),
    attendSet,
    guestsField,
    mealSet,
    field("message", "Message to the couple", message),
    sendToField("sendto", "Send my reply to"),
    // Honeypot: hidden from people, bots fill it in
    h(
      "div",
      { class: "hp", "aria-hidden": "true" },
      h("label", { for: "website" }, "Website"),
      h("input", { id: "website", name: "website", tabindex: "-1", autocomplete: "off" }),
    ),
    h("button", { class: "btn", type: "submit" }, "Send RSVP via WhatsApp"),
    h("p", { class: "form-note" }, "This opens WhatsApp with your reply ready — just tap Send."),
    callNote(),
  );

  const toggleAttending = () => {
    const a = form.attending.value;
    guestsField.classList.toggle("is-hidden", a === "no");
    mealSet.classList.toggle("is-hidden", a === "no");
  };
  form.addEventListener("change", (e) => {
    if (e.target.name === "attending") toggleAttending();
    clearError(e.target.name);
  });
  form.addEventListener("input", (e) => clearError(e.target.name));

  function setError(key, msg) {
    const wrap = $(`#f-${key}`, form);
    wrap.classList.add("has-error");
    $(`#${key}-err`, form).textContent = msg;
    const inp = form[key];
    if (inp?.setAttribute) inp.setAttribute("aria-invalid", "true");
  }
  function clearError(key) {
    const wrap = key && form.querySelector(`#f-${key}`);
    if (!wrap) return;
    wrap.classList.remove("has-error");
    const err = $(`#${key}-err`, form);
    if (err) err.textContent = "";
    form[key]?.removeAttribute?.("aria-invalid");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = {
      name: name.value.trim(),
      phone: phone.value.trim(),
      attending: form.attending.value,
      guests,
      meal: form.meal.value,
      message: message.value.trim(),
      sentTo: contacts.length > 1 ? form.sendto.value : contacts[0]?.name,
    };
    let first = null;
    const fail = (k, m) => {
      setError(k, m);
      first ||= k;
    };
    if (d.name.length < 2) fail("name", "Please tell us your name.");
    if (d.phone.replace(/\D/g, "").length < 7) fail("phone", "Please enter a phone number we can reach you on.");
    if (!d.attending) fail("attending", "Please choose an option.");
    if (d.attending && d.attending !== "no" && !d.meal) fail("meal", "Please choose a meal preference.");
    if (!d.sentTo) fail("sendto", "Please choose who to send your reply to.");
    if (first) {
      const el = ["attending", "meal", "sendto"].includes(first)
        ? form.querySelector(`input[name=${first}]`)
        : form[first];
      el?.focus();
      return;
    }
    if (d.attending === "no") {
      d.guests = 0;
      d.meal = "";
    }

    // Honeypot filled → silently pretend success
    if (form.website.value) {
      showThanks(d, null);
      return;
    }
    // Simple client-side rate limit
    try {
      const last = +localStorage.getItem(RATE_KEY) || 0;
      if (Date.now() - last < 20000) {
        toast("You just sent an RSVP — please wait a few seconds.");
        return;
      }
      localStorage.setItem(RATE_KEY, String(Date.now()));
      localStorage.setItem(SAVED_KEY, JSON.stringify(d));
    } catch {}

    const text = buildMessage(d);
    const url = waLink(text, contactByName(d.sentTo));
    postToSheet({ type: "rsvp", ...d, guestLink: guestName, website: "" });
    openWhatsApp(url);
    showThanks(d, url, text);
  });

  function showThanks(d, url, text) {
    const first = d.name.split(" ")[0];
    const thanks = h(
      "div",
      { class: "thanks", tabindex: "-1" },
      h("h3", {}, d.attending === "no" ? `We'll miss you, ${first}` : `Thank you, ${first}!`),
      h(
        "p",
        {},
        d.attending === "no"
          ? "Thank you for letting us know. You'll be in our hearts on the day."
          : "We can't wait to celebrate with you.",
      ),
      h(
        "p",
        { class: "muted" },
        `WhatsApp should have opened with your RSVP to ${d.sentTo || "us"} — please make sure you tapped Send.`,
      ),
      h(
        "div",
        { class: "event-actions" },
        url ? h("a", { class: "btn", href: url, target: "_blank", rel: "noopener" }, "Open WhatsApp again") : null,
        url && text ? alsoSendButtons(text, d.sentTo) : null,
        h(
          "button",
          {
            class: "btn btn-ghost",
            type: "button",
            onclick: () => {
              card.replaceChildren(form);
              form.querySelector("button[type=submit]").focus();
            },
          },
          "Edit my reply",
        ),
      ),
    );
    card.replaceChildren(thanks);
    thanks.focus({ preventScroll: true });
    if (d.attending !== "no") celebrate(true);
  }

  card.replaceChildren(form);
}
