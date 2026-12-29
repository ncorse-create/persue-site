import { initAssignment } from "./assignment.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Each scene owns its play state. Scrolling away or hiding the tab suspends
// playback without clearing a visitor's pause or their choices in a demo.
function scene(root, onChange, watch = root) {
  let visible = !("IntersectionObserver" in window);
  let paused = false;
  function update() {
    const running = visible && !document.hidden && !paused && !reduced.matches;
    root.classList.toggle("running", running);
    onChange(running);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(watch);
  }
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  update();
  return value => { paused = value; update(); };
}

function playbackButton(button, playing, description) {
  button.hidden = reduced.matches;
  button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + description);
  button.querySelector("use").setAttribute("href", "/assets/icons.svg#" + (playing ? "pause" : "play"));
}

function heroPreview() {
  const hero = document.querySelector(".harbor");
  const cards = [...hero.querySelectorAll(".callout")];
  const screens = hero.querySelectorAll(".screen img");
  const pause = hero.querySelector(".hero-motion");
  let paused = false;
  let running = false;
  let frame;

  function move() {
    frame = null;
    if (!running) return;
    const ratio = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / hero.offsetHeight));
    hero.style.setProperty("--drift", ratio * 44 + "px");
    hero.style.setProperty("--lift", ratio * -18 + "px");
  }
  const stop = scene(hero, active => {
    running = active;
    playbackButton(pause, !paused, "hero animation");
    if (running) move();
    if (reduced.matches) {
      hero.style.removeProperty("--lift");
      hero.style.removeProperty("--drift");
    }
  });
  window.addEventListener("scroll", () => {
    if (running && !frame) frame = requestAnimationFrame(move);
  }, { passive: true });
  pause.addEventListener("click", () => {
    paused = !paused;
    stop(paused);
  });
  cards.forEach((card, index) => {
    card.disabled = false;
    card.addEventListener("click", () => {
      const selected = card.getAttribute("aria-pressed") === "true" ? 0 : index + 1;
      screens.forEach((img, i) => img.hidden = i !== selected);
      cards.forEach((btn, i) => btn.setAttribute("aria-pressed", i + 1 === selected));
    });
  });
}

heroPreview();
initAssignment({ scene, reduced, playbackButton });

function illustratedScene(root, description, watch = root) {
  const button = root.querySelector(".scene-play");
  let paused = false;
  // Leave the complete still illustration in place until it first appears.
  const suspend = scene(root, running => {
    if (running) root.classList.add("enhanced");
    playbackButton(button, !paused, description);
  }, watch);
  function setPaused(value) {
    paused = value;
    suspend(paused);
  }
  button.addEventListener("click", () => setPaused(!paused));
  return setPaused;
}

illustratedScene(document.querySelector(".place-scene"), "saved places animation");

// The delivery is the clock for the album, so offscreen and paused scenes
// never skip ahead. Radio buttons keep the tour usable without JavaScript.
function cloverTour() {
  const root = document.querySelector(".clover-tour");
  const rooms = root.querySelector(".rooms");
  const inputs = [...rooms.querySelectorAll("input")];
  const setPaused = illustratedScene(root, "Clover Lane tour", root.querySelector(".album"));
  root.querySelector(".parcel").addEventListener("animationiteration", event => {
    if (event.animationName !== "delivery") return;
    const current = inputs.findIndex(input => input.checked);
    inputs[(current + 1) % inputs.length].checked = true;
  });
  rooms.addEventListener("focusin", () => setPaused(true));
  rooms.addEventListener("change", () => setPaused(true));
}
cloverTour();
