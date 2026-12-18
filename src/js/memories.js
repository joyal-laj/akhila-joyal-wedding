import { config } from "../config.js";
import { $, h, guestName, celebrate, toast } from "./utils.js";

// Guests share photos → shrunk in the browser → sent one by one to the Apps Script,
// which saves them in a private Google Drive folder that only the couple can see.

const MAX_FILES = 10;
const MAX_SIDE = 1600; // pixels: plenty for viewing, small enough for mobile data
const QUALITY = 0.82;

async function shrink(file) {
  // createImageBitmap respects phone photo orientation (EXIF)
  let bmp;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bmp = await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = URL.createObjectURL(file);
    });
  }
  const w = bmp.width || bmp.naturalWidth;
  const hgt = bmp.height || bmp.naturalHeight;
  const k = Math.min(1, MAX_SIDE / Math.max(w, hgt));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(hgt * k);
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL("image/jpeg", QUALITY);
  return dataUrl.split(",")[1]; // base64 only
}

async function send(payload) {
  const url = config.rsvp.appsScriptUrl.trim();
  const body = JSON.stringify(payload);
  try {
    // Apps Script answers with JSON we can read
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
    const j = await r.json();
    return j.status;
  } catch {
    // Some browsers block reading the answer; send anyway and assume it arrived
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });
    return "saved";
  }
}

export function renderMemories() {
  const card = $("#memories-card");
  const ready = Boolean((config.rsvp.appsScriptUrl || "").trim());

  if (!ready) {
    card.replaceChildren(
      h(
        "div",
        { class: "closed-note" },
        h("h3", {}, "Coming soon"),
        h("p", {}, "Photo sharing opens shortly. Please check back!"),
      ),
    );
    return;
  }

  let files = [];
  const input = h("input", {
    type: "file",
    id: "mem-files",
    accept: "image/*",
    multiple: true,
    class: "visually-hidden",
  });
  const previews = h("div", { class: "mem-previews", "aria-live": "polite" });
  const drop = h(
    "label",
    { class: "mem-drop", for: "mem-files" },
    h("span", { class: "mem-drop-icon", "aria-hidden": "true" }, "📷"),
    h("strong", {}, "Choose photos"),
    h("span", { class: "muted" }, `or drag them here — up to ${MAX_FILES} at a time`),
  );
  const name = h("input", { class: "input", id: "mem-name", autocomplete: "name", maxlength: 80 });
  name.value = guestName;
  const note = h("textarea", {
    class: "textarea",
    id: "mem-note",
    rows: 2,
    maxlength: 300,
    placeholder: "Where, when, what made it special (optional)",
  });
  const hp = h("input", { name: "website", tabindex: "-1", autocomplete: "off" });
  const status = h("p", { class: "form-note", "aria-live": "polite" }, "No photos selected yet.");
  const submit = h("button", { class: "btn", type: "submit", disabled: true }, "Share photos");
  const err = h("p", { class: "error", id: "mem-name-err", "aria-live": "polite" });

  const refresh = () => {
    previews.replaceChildren(
      ...files.map((f, i) => {
        const url = URL.createObjectURL(f);
        return h(
          "figure",
          { class: "mem-thumb" },
          h("img", { src: url, alt: `Selected photo ${i + 1}`, onload: () => URL.revokeObjectURL(url) }),
          h(
            "button",
            {
              type: "button",
              class: "mem-remove",
              "aria-label": `Remove photo ${i + 1}`,
              onclick: () => {
                files.splice(i, 1);
                refresh();
              },
            },
            "×",
          ),
        );
      }),
    );
    submit.disabled = files.length === 0;
    status.textContent = files.length
      ? `${files.length} photo${files.length > 1 ? "s" : ""} selected.`
      : "No photos selected yet.";
  };

  const add = (list) => {
    const imgs = [...list].filter((f) => f.type.startsWith("image/"));
    if (imgs.length < list.length) toast("Only photos can be shared here.");
    files = [...files, ...imgs].slice(0, MAX_FILES);
    if (imgs.length && files.length === MAX_FILES)
      toast(`Up to ${MAX_FILES} photos at a time — you can send more afterwards.`);
    refresh();
  };
  input.addEventListener("change", () => {
    add(input.files);
    input.value = "";
  });
  ["dragenter", "dragover"].forEach((ev) =>
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add("is-over");
    }),
  );
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("is-over")));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    add(e.dataTransfer.files);
  });

  const form = h(
    "form",
    { class: "form", novalidate: true, "aria-label": "Share your photos" },
    drop,
    input,
    previews,
    h("div", { class: "field" }, h("label", { for: "mem-name" }, "Your name"), name, err),
    h("div", { class: "field" }, h("label", { for: "mem-note" }, "A few words"), note),
    h("div", { class: "hp", "aria-hidden": "true" }, hp),
    status,
    submit,
    h("p", { class: "form-note" }, "Your photos go straight to a private folder that only the two of us can see."),
  );

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = name.value.trim();
    if (n.length < 2) {
      err.textContent = "Please add your name so we know who to thank.";
      name.focus();
      return;
    }
    err.textContent = "";
    if (hp.value) return done(n, files.length);

    submit.disabled = true;
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      status.textContent = `Sending photo ${i + 1} of ${files.length}… please keep this page open.`;
      try {
        const data = await shrink(files[i]);
        const res = await send({
          type: "photo",
          name: n,
          message: note.value.trim(),
          mime: "image/jpeg",
          data,
          index: i + 1,
          guestLink: guestName,
          website: "",
        });
        if (res === "saved") ok++;
        else if (res === "rate-limited") {
          status.textContent = "That's a lot of photos at once! Please wait a few minutes and send the rest.";
          break;
        }
      } catch (er) {
        console.warn(er);
      }
    }
    if (ok) done(n, ok);
    else {
      status.textContent = "Sorry, the photos couldn't be sent. Please check your connection and try again.";
      submit.disabled = false;
    }
  });

  function done(n, count) {
    files = [];
    note.value = "";
    const box = h(
      "div",
      { class: "thanks", tabindex: "-1" },
      h("h3", {}, "Thank you!"),
      h("p", {}, `${count} photo${count > 1 ? "s" : ""} received, ${n.split(" ")[0]}. We'll treasure every one.`),
      h(
        "button",
        {
          class: "btn btn-ghost",
          type: "button",
          onclick: () => {
            refresh();
            card.replaceChildren(form);
          },
        },
        "Share more photos",
      ),
    );
    card.replaceChildren(box);
    box.focus({ preventScroll: true });
    celebrate();
  }

  card.replaceChildren(form);
}
