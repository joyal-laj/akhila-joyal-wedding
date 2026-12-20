import { gsap } from "gsap";
import { $, h, reducedMotion } from "./utils.js";

const KEY = "aj-lanterns";

export function initLantern() {
  const sky = $("#sky");
  const btn = $("#lantern-btn");
  const count = $("#lantern-count");
  let n = 0;
  try {
    n = +localStorage.getItem(KEY) || 0;
  } catch {}
  const show = () => {
    count.textContent = n ? `You've sent ${n} lantern${n === 1 ? "" : "s"} our way. Thank you 💛` : "";
  };
  show();

  const release = () => {
    const l = h("div", { class: "lantern" });
    const x = 10 + Math.random() * 80;
    l.style.left = `${x}%`;
    sky.append(l);
    const H = sky.clientHeight;
    if (reducedMotion()) {
      // Calmer for "Reduce Motion": a slow, straight rise with no sway or flicker
      gsap.fromTo(
        l,
        { y: 0, scale: 1, opacity: 1 },
        { y: -(H + 30), scale: 0.6, duration: 10, ease: "power1.in", onComplete: () => l.remove() },
      );
    } else {
      const drift = (Math.random() - 0.5) * 120;
      gsap.fromTo(
        l,
        { y: 0, scale: 1 },
        { y: -(H + 30), scale: 0.45, duration: 7 + Math.random() * 2, ease: "sine.in", onComplete: () => l.remove() },
      );
      gsap.to(l, { x: drift, rotation: drift / 10, duration: 3.5, ease: "sine.inOut", yoyo: true, repeat: 2 });
      gsap.to(l, { opacity: 0.75, duration: 0.4, yoyo: true, repeat: 16, ease: "sine.inOut" });
    }
  };

  btn.addEventListener("click", () => {
    release();
    n++;
    try {
      localStorage.setItem(KEY, String(n));
    } catch {}
    show();
  });
  // A couple of lanterns already floating when the section is reached
  // (not with "Reduce Motion": then lanterns only rise when the guest taps)
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || reducedMotion()) return;
    io.disconnect();
    release();
    setTimeout(release, 1400);
  });
  io.observe(sky);
}
