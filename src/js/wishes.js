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
  contacts,
  contactByName,
  sendToField,
  alsoSendButtons,
} from "./utils.js";

const MAX = 500;

export function renderWishes() {
  const card = $("#wishes-card");
  const name = h("input", {
    class: "input",
    id: "wish-name",
    autocomplete: "name",
    maxlength: 80,
    required: true,
    "aria-describedby": "wish-name-err",
  });
  name.value = guestName;
  const text = h("textarea", {
    class: "textarea",
    id: "wish-text",
    maxlength: MAX,
    rows: 4,
    required: true,
    placeholder: "Your blessings, advice or a favourite memory…",
    "aria-describedby": "wish-text-err wish-count",
  });
  const count = h("p", { class: "char-count", id: "wish-count" }, `0 / ${MAX}`);
  const nameErr = h("p", { class: "error", id: "wish-name-err", "aria-live": "polite" });
  const textErr = h("p", { class: "error", id: "wish-text-err", "aria-live": "polite" });
  const hp = h("input", { name: "website", tabindex: "-1", autocomplete: "off" });

  text.addEventListener("input", () => {
    count.textContent = `${text.value.length} / ${MAX}`;
    textErr.textContent = "";
  });
  name.addEventListener("input", () => (nameErr.textContent = ""));

  const form = h(
    "form",
    { class: "form", novalidate: true, "aria-label": "Send a wish" },
    h("div", { class: "field" }, h("label", { for: "wish-name" }, "Your name"), name, nameErr),
    h("div", { class: "field" }, h("label", { for: "wish-text" }, "Your wish"), text, count, textErr),
    sendToField("wishto", "Send my wish to"),
    h("div", { class: "hp", "aria-hidden": "true" }, hp),
    h("button", { class: "btn", type: "submit" }, "Send your wish 💛"),
    h("p", { class: "form-note" }, "Only the two of us will see your message."),
  );

  form.addEventListener("change", (e) => {
    if (e.target.name === "wishto") {
      form.querySelector("#f-wishto")?.classList.remove("has-error");
      const er = form.querySelector("#wishto-err");
      if (er) er.textContent = "";
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = name.value.trim();
    const t = text.value.trim();
    const to = contacts.length > 1 ? form.wishto.value : contacts[0]?.name;
    if (n.length < 2) nameErr.textContent = "Please add your name.";
    if (t.length < 2) textErr.textContent = "Please write a few words.";
    if (!to) {
      form.querySelector("#f-wishto").classList.add("has-error");
      form.querySelector("#wishto-err").textContent = "Please choose who to send it to.";
    }
    if (n.length < 2) return name.focus();
    if (t.length < 2) return text.focus();
    if (!to) return form.querySelector("input[name=wishto]").focus();
    if (hp.value) return done(n, null);
    try {
      const last = +localStorage.getItem("aj-last-wish") || 0;
      if (Date.now() - last < 15000) return toast("Your wish is on its way — give it a moment.");
      localStorage.setItem("aj-last-wish", String(Date.now()));
    } catch {}
    const msg = `💛 A wish for ${config.couple.displayNames}\nFrom: ${n}\n\n${t}`;
    const url = waLink(msg, contactByName(to));
    postToSheet({ type: "wish", name: n, message: t, sentTo: to, guestLink: guestName, website: "" });
    openWhatsApp(url);
    done(n, url, msg, to);
  });

  function done(n, url, msg, to) {
    const box = h(
      "div",
      { class: "thanks", tabindex: "-1" },
      h("h3", {}, "Thank you!"),
      h("p", {}, `Your wish means the world to us, ${n.split(" ")[0]}.`),
      h(
        "div",
        { class: "event-actions" },
        url ? h("a", { class: "btn", href: url, target: "_blank", rel: "noopener" }, "Open WhatsApp again") : null,
        url && msg ? alsoSendButtons(msg, to) : null,
        h(
          "button",
          {
            class: "btn btn-ghost",
            type: "button",
            onclick: () => {
              text.value = "";
              count.textContent = `0 / ${MAX}`;
              card.replaceChildren(form);
              text.focus();
            },
          },
          "Write another",
        ),
      ),
    );
    card.replaceChildren(box);
    box.focus({ preventScroll: true });
    celebrate();
  }

  card.replaceChildren(form);
}
