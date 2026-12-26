// One document owns one backdrop. Both WebGL layers follow the same
// visibility and motion preferences, including back/forward cache restores.
const mountBackdrop = (stage, reducedMotion, portrait, selection) => {
  const listeners = new Set();
  let inactive = false;
  const motion = {
    get paused() { return inactive || document.hidden; },
    get reduced() { return reducedMotion.matches; },
    subscribe(refresh) {
      listeners.add(refresh);
      refresh();
    }
  };

  function refresh() {
    for (const listener of listeners) listener();
  }
  function setInactive(value) {
    if (inactive === value) return;
    inactive = value;
    refresh();
  }

  document.addEventListener("visibilitychange", refresh);
  reducedMotion.addEventListener("change", refresh);
  window.addEventListener("pagehide", () => setInactive(true));
  window.addEventListener("pageshow", () => setInactive(false));

  if (portrait) mountPortrait(stage, portrait, motion, selection);
  if (location.protocol === "file:") return;

  const canvas = stage.querySelector("#sea");
  // Resolve from the page so the same code works in the published bundle.
  import(new URL("src/rendering/sea.js", document.baseURI))
    .then(({ drawSea }) => drawSea(canvas, motion))
    .catch(error => {
      canvas.hidden = true;
      console.warn("Water background unavailable", error);
    });
};
