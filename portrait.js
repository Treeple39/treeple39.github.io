// Frame both the poster and the WebGL camera around the same point on the head.
function portraitFrame(width, height, framing = {}) {
  const aspect = width / height;
  const unit = n => Math.min(1, Math.max(0, n));
  const tall = unit((1.1 - aspect) / .38);
  // The wider touch targets also need space along the earcup on square displays.
  const mobile = width <= 700;
  const compact = mobile
    ? unit((aspect - .49) / .25) * unit((1.72 - aspect) / .58)
    : unit((aspect - .70) / .22) * unit((1.26 - aspect) / .24) * .6;
  const size = Math.min(height, width * .97) * (1 - .25 * compact);
  const wide = unit((aspect - 1.25) * 2);
  const middle = 1 - tall - wide;
  // Lean the shoulder away from the title card before switching to a
  // lower-left crop on phones. The poster uses the same pivot as the camera.
  const turn = mobile
    ? Math.max(0, (1.5 - aspect) * 12) + tall * 29
    : tall * (29 + (1.5 - aspect) * 12) - 6 * middle;
  const anchor = (framing.x ?? .221) * wide + (mobile ? .19 : .208) * middle + .26 * tall;
  const x = width * (anchor - (.062 + .055 * tall) * compact);
  const y = height - size * ((framing.below ?? .32) * wide + .365 * middle + .395 * tall);
  return { x, y, size, turn, tall: aspect < 1.08, width: Math.min(width, Math.ceil(x + .53 * size)), height };
}

function mountMenuPortrait(config, reducedMotion, selection) {
  if (!config?.src) return;
  const stage = document.querySelector(".water-stage");
  const layer = document.createElement("div");
  layer.id = "portrait";
  layer.hidden = true;
  const canvas = document.createElement("canvas");
  const poster = new Image();
  poster.alt = "";
  layer.append(poster, canvas);
  stage.append(layer);

  let frame, portrait, posterPath;
  let tallPoster = config.posterTall;
  let started = false, contextLost = false, fallback = location.protocol === "file:";

  function layout() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    frame = portraitFrame(stage.clientWidth, stage.clientHeight, config.framing);
    const { x, y, size, turn, tall } = frame;
    stage.style.setProperty("--head-x", x + "px");
    stage.style.setProperty("--head-y", y + "px");
    stage.style.setProperty("--head-size", size + "px");
    // Let the ends of the hair dissolve into the moving water before the camera edge.
    layer.style.width = frame.width + "px";
    layer.style.maskImage = `linear-gradient(90deg, black ${x + (tall ? .34 : .25) * size}px, transparent ${x + .47 * size}px)`;
    const path = (tall && tallPoster) || config.poster;
    if (path && path !== posterPath) {
      posterPath = path;
      poster.src = path;
    }
    // The still spans .96 x 1.6 camera heights, with 1.1 above the anchor.
    poster.style.width = size * .96 + "px";
    poster.style.height = size * 1.6 + "px";
    poster.style.transform = `translate(${x - .48 * size}px, ${y - 1.1 * size}px) rotate(${-turn}deg)`;
    if (portrait && !contextLost) portrait.resize(frame);
  }

  function update() {
    const still = reducedMotion.matches || navigator.connection?.saveData;
    const usePoster = still && poster.naturalWidth > 0;
    // If the preference changes during loading, keep the still until the
    // live camera can take over at that same pose.
    if (usePoster) fallback = true;
    canvas.hidden = !portrait || contextLost || usePoster;
    poster.hidden = !canvas.hidden || !poster.naturalWidth || !(still || contextLost || fallback);
    layer.hidden = canvas.hidden && poster.hidden;
    portrait?.pause(document.hidden || canvas.hidden || still);
    if (started || document.hidden || location.protocol === "file:") return;
    if (still && posterPath && (!poster.complete || usePoster)) return;
    started = true;
    // Do not flash a fully open eye just before the closed-eye entrance.
    // On a slow load keep a usable still and resume in the matching idle pose.
    const posterDelay = setTimeout(() => { fallback = true; update(); }, 650);
    import("./portrait-scene.js")
      .then(({ createPortrait }) => createPortrait(canvas, config, selection))
      .then(scene => {
        scene.resize(frame, !still && !fallback && !document.hidden);
        portrait = scene;
        update();
      })
      .catch(error => {
        fallback = true;
        update();
        console.warn("Menu portrait unavailable", error);
      })
      .finally(() => clearTimeout(posterDelay));
  }

  canvas.addEventListener("webglcontextlost", () => {
    contextLost = true;
    update();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    // Three restores its resources in the same event, before the next frame.
    requestAnimationFrame(() => {
      contextLost = false;
      layout();
      update();
    });
  });
  poster.onload = update;
  poster.onerror = () => {
    if (config.poster && posterPath !== config.poster) {
      tallPoster = null;
      posterPath = config.poster;
      poster.src = config.poster;
    } else update();
  };
  window.addEventListener("resize", layout);
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
  layout();
  update();
}
