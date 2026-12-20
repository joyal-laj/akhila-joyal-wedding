import { gsap } from "gsap";
import { $, reducedMotion } from "./utils.js";

/** Wax-seal envelope. Calls onOpen(withMusic) once, inside the tap so audio may start. */
export function initIntro(onOpen) {
  const intro = $("#intro");
  const seal = $("#seal");
  const skip = $("#intro-skip");
  let done = false;

  document.body.classList.add("intro-open");
  seal.focus({ preventScroll: true });

  const finish = () => {
    intro.classList.add("is-gone");
    document.body.classList.remove("intro-open");
    $("#main").focus?.({ preventScroll: true });
  };

  const open = (withMusic) => {
    if (done) return;
    done = true;
    onOpen(withMusic); // synchronous, inside the user gesture

    // "Skip" goes straight in
    if (!withMusic) {
      gsap.to(intro, { opacity: 0, duration: 0.3, onComplete: finish });
      return;
    }
    seal.style.animation = "none";
    const tl = gsap.timeline({ onComplete: finish });

    // Phones with "Reduce Motion" on (common on iPhones) get a calmer opening:
    // no bounce and no zoom, but the flap still opens and the card still rises.
    if (reducedMotion()) {
      tl.to(".intro-hint, .intro-skip, .intro-for", { opacity: 0, duration: 0.3 }, 0)
        .to(seal, { opacity: 0, duration: 0.45, ease: "power1.out" }, 0)
        .to(".env-flap", { rotateX: 180, duration: 0.8, ease: "power1.inOut" }, 0.35)
        .set(".env-flap", { zIndex: 0 }, 0.75)
        .to(".env-card", { yPercent: -50, duration: 1, ease: "power1.out" }, 0.95)
        .to(intro, { opacity: 0, duration: 0.7, ease: "power1.inOut" }, "+=0.6");
      return;
    }

    tl.to(".intro-hint, .intro-skip, .intro-for", { opacity: 0, duration: 0.3 }, 0)
      .to(seal, { scale: 1.18, duration: 0.15, ease: "power1.out" }, 0)
      .to(seal, { scale: 0, rotate: -40, opacity: 0, duration: 0.35, ease: "back.in(2)" })
      .to(".env-flap", { rotateX: 180, duration: 0.65, ease: "power2.inOut" }, "-=0.05")
      .set(".env-flap", { zIndex: 0 }, "-=0.3")
      .to(".env-card", { yPercent: -58, duration: 0.8, ease: "power2.out" }, "-=0.15")
      .to("#envelope", { scale: 1.12, duration: 0.6, ease: "power1.in" }, "+=0.35")
      .to(intro, { opacity: 0, duration: 0.55, ease: "power1.in" }, "-=0.3");
  };

  seal.addEventListener("click", () => open(true));
  $("#envelope").addEventListener("click", (e) => {
    if (e.target !== seal) open(true);
  });
  skip.addEventListener("click", () => open(false));
  intro.addEventListener("keydown", (e) => {
    if (e.key === "Escape") open(false);
    // keep focus inside the dialog
    if (e.key === "Tab") {
      e.preventDefault();
      (document.activeElement === seal ? skip : seal).focus();
    }
  });
}
