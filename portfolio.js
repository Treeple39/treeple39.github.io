// src/core/router.js
// Links remain ordinary document navigations so history and view transitions
// work for deep links, new tabs and the browser's back/forward cache.
const routes = {
  resolve(search, projects) {
    const params = new URLSearchParams(search);
    const id = params.get("project");
    const project = projects.find(entry => entry.id === id);
    if (project) return { page: "project", project };
    return { page: params.get("page") === "about" ? "about" : "menu" };
  },

  projectHref(id) {
    return "?project=" + encodeURIComponent(id);
  }
};

;
// src/core/projects.js
// Adapt the editable catalog at the boundary. A video uses image as its
// poster, not a second slide. Explicit media can mix images and videos.
const projectDetails = project => {
  const { title, description, portrait, url, image, images, video } = project;
  let media = project.media;
  if (!media) {
    media = [];
    if (video) media.push({ type: "video", src: video, poster: image });
    const gallery = images ?? (image && !video ? [image] : []);
    for (const src of gallery) media.push({ type: "image", src });
  }

  const link = url && {
    href: url,
    label: project.linkLabel ?? (url.includes("taptap") ? "Play on TapTap ↗" : "Play on itch.io ↗")
  };
  return { title, description, portrait, link, media };
};

;
// src/core/transitions.js
// Use the same two masks for document navigation and in-page media changes.
const setupSceneTransitions = reducedMotion => {
  const root = document.documentElement;
  const wash = document.createElement("div");
  wash.className = "transition-wash";
  wash.setAttribute("aria-hidden", "true");
  let activeTransition;

  function prepare(transition) {
    activeTransition = transition;
    transition.types.add("open-project");
    document.body.append(wash);
    root.classList.add("project-arrival");

    function cleanup() {
      // Another transition may have taken over the same wash before this finishes.
      if (activeTransition !== transition) return;
      activeTransition = null;
      wash.remove();
      root.classList.remove("project-arrival");
    }
    transition.finished.then(cleanup, cleanup);
  }

  window.addEventListener("pagereveal", event => {
    const transition = event.viewTransition;
    if (!transition) return;

    const from = window.navigation?.activation?.from?.url;
    const previous = from && new URL(from);
    const changesPage = previous?.origin === location.origin &&
      (previous.pathname !== location.pathname || previous.search !== location.search);
    if (!changesPage || reducedMotion.matches || !transition.types) {
      // An intentional skip rejects ready even though navigation succeeded.
      transition.ready.catch(error => {
        if (error.name !== "AbortError") throw error;
      });
      transition.skipTransition();
      return;
    }
    prepare(transition);
  });

  return function changeScene(update) {
    if (reducedMotion.matches || !document.startViewTransition ||
        !window.ViewTransition || !("types" in ViewTransition.prototype)) {
      update();
      return;
    }

    const transition = document.startViewTransition(() => {
      prepare(transition);
      return update();
    });
    return transition.finished;
  };
};

;
// src/rendering/ink.js
const setupInkWaves = (buttons, reducedMotion) => {
  const definitions = document.getElementById("wave-filters");

  function svg(tag, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, value);
    }
    return element;
  }

  // Store sine and cosine in separate channels of a single shared texture.
  // A color matrix can then shift the phase without regenerating the texture.
  function createTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    const field = context.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const u = x / canvas.width;
        const v = y / canvas.height;
        const phase = 2 * Math.PI * (u + .85 * v) + .27 * Math.sin(5 * u - 3 * v);
        const offset = 4 * (y * canvas.width + x);
        field.data[offset] = 128 + 127 * Math.sin(phase);
        field.data[offset + 1] = 128;
        field.data[offset + 2] = 128 + 127 * Math.cos(phase);
        field.data[offset + 3] = 255;
      }
    }
    context.putImageData(field, 0, 0);
    return canvas.toDataURL();
  }

  function wavePhases(initialPhase) {
    return Array.from({ length: 33 }, (_, step) => {
      const progress = 2 * Math.PI * step / 32;
      const theta = initialPhase - progress + .12 * Math.sin(2 * progress + initialPhase);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      return `${c} 0 ${s} 0 ${(1 - c - s) / 2}  0 0 0 0 .5  0 0 0 0 0  0 0 0 0 1`;
    });
  }

  const texture = createTexture();
  const waves = new Map();
  buttons.forEach((button, index) => {
    const id = "ink-wave-" + index;
    const filter = svg("filter", {
      id, x: "-12%", y: "-18%", width: "124%", height: "136%",
      "color-interpolation-filters": "sRGB"
    });
    const image = svg("feImage", { href: texture, preserveAspectRatio: "none" });
    const phases = wavePhases(Math.random() * Math.PI * 2);
    const period = 4.4 + Math.random() * 1.2;
    const matrix = svg("feColorMatrix", { values: phases[0], result: "bend" });
    const animation = svg("animate", {
      attributeName: "values", values: phases.join(";"), dur: period + "s", repeatCount: "indefinite"
    });
    const displacement = svg("feDisplacementMap", {
      in: "SourceGraphic", in2: "bend", xChannelSelector: "R", yChannelSelector: "G"
    });
    filter.append(image, matrix, displacement, svg("feGaussianBlur", { stdDeviation: ".38" }));
    definitions.append(filter);
    button.style.setProperty("--ink-filter", `url(#${id})`);
    waves.set(button, { matrix, animation, displacement });
  });

  function syncMotion() {
    for (const { matrix, animation } of waves.values()) {
      if (reducedMotion.matches) animation.remove();
      else matrix.append(animation);
    }
  }

  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const size = parseFloat(getComputedStyle(target).fontSize);
      waves.get(target).displacement.setAttribute("scale", size * .04);
    }
  });
  for (const button of buttons) observer.observe(button);
  reducedMotion.addEventListener("change", syncMotion);
  syncMotion();
};

;
// src/rendering/portrait.js
// Frame both the poster and the WebGL camera around the same point on the head.
const portraitFrame = (width, height, framing = {}) => {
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
};

const mountPortrait = (stage, config, motion, selection) => {
  if (!config?.src) return;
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
    const still = motion.reduced || navigator.connection?.saveData;
    const usePoster = still && poster.naturalWidth > 0;
    // If the preference changes during loading, keep the still until the
    // live camera can take over at that same pose.
    if (usePoster) fallback = true;
    canvas.hidden = !portrait || contextLost || usePoster;
    poster.hidden = !canvas.hidden || !poster.naturalWidth || !(still || contextLost || fallback);
    layer.hidden = canvas.hidden && poster.hidden;
    portrait?.pause(motion.paused || canvas.hidden || still);
    if (started || motion.paused || location.protocol === "file:") return;
    if (still && posterPath && (!poster.complete || usePoster)) return;
    started = true;
    // Do not flash a fully open eye just before the closed-eye entrance.
    // On a slow load keep a usable still and resume in the matching idle pose.
    const posterDelay = setTimeout(() => { fallback = true; update(); }, 650);
    import(new URL("src/rendering/portrait-scene.js", document.baseURI))
      .then(({ createPortrait }) => createPortrait(canvas, config, selection))
      .then(scene => {
        scene.resize(frame, !still && !fallback && !motion.paused);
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
  layout();
  motion.subscribe(update);
};

;
// src/rendering/backdrop.js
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

;
// src/players/image.js
const createImagePlayer = (slide, { title, advance }) => {
  const image = new Image();
  image.alt = slide.alt ?? title + " screenshot";
  image.onerror = () => image.remove();
  image.src = slide.src;

  let element = image;
  if (advance) {
    element = document.createElement("button");
    element.type = "button";
    element.setAttribute("aria-label", "Show next image");
    element.onclick = advance;
    element.append(image);
  }

  return {
    element,
    // Only transitions need to wait for decoding before taking a snapshot.
    ready: () => image.decode().catch(() => {}),
    dispose() {
      element.onclick = null;
      image.onerror = null;
      image.removeAttribute("src");
    }
  };
};

;
// src/players/video.js
const createVideoPlayer = slide => {
  const video = document.createElement("video");
  video.onerror = () => video.remove();
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  if (slide.poster) video.poster = slide.poster;
  video.src = slide.src;

  return {
    element: video,
    dispose() {
      // A detached media element can keep playing and downloading.
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  };
};

;
// src/players/gallery.js
// Only the active slide owns a player. A factory returns an element, an
// optional ready() for transition snapshots, and an optional dispose().
const mountGallery = ({ frame, nextButton }, { title, media }, players, changeScene) => {
  const slides = media.filter(slide => players.has(slide.type));
  const count = slides.length;
  let index = 0;
  let current;
  let switching = false;
  let disposed = false;

  function show() {
    const slide = slides[index];
    const create = players.get(slide.type);
    current?.dispose?.();
    current = create(slide, { title, advance: count > 1 ? next : null });
    frame.replaceChildren(current.element);
    nextButton.textContent = `${index + 1} / ${count}   Next →`;
  }

  async function next() {
    if (disposed || switching || count < 2) return;
    switching = true;
    try {
      await changeScene(() => {
        if (disposed) return;
        index = (index + 1) % count;
        show();
        return current.ready?.();
      });
    } finally {
      switching = false;
    }
  }

  nextButton.hidden = count < 2;
  if (count > 1) nextButton.onclick = next;
  if (count) {
    frame.removeAttribute("aria-label");
    show();
  } else {
    frame.setAttribute("aria-label", "Project artwork pending");
  }

  return function dispose() {
    if (disposed) return;
    disposed = true;
    nextButton.onclick = null;
    current?.dispose?.();
    current = null;
    frame.replaceChildren();
  };
};

;
// src/views/menu.js
const renderMenu = (projects, reducedMotion, projectHref) => {
  const list = document.getElementById("list");
  const template = document.getElementById("menu-option");
  const guide = document.getElementById("guide-title");
  const confirm = document.getElementById("guide-confirm");
  let selected = -1;
  let entering = false;

  function select(index) {
    if (entering || selected === index) return;
    buttons[selected]?.setAttribute("aria-pressed", "false");
    selected = index;
    const project = projects[index];
    guide.textContent = project.guideTitle;
    confirm.href = projectHref(project.id);

    const tip = 55 + Math.random() * 6;
    const shoulder = 84 + Math.random() * 4;
    buttons[index].style.setProperty("--shard", `polygon(0 ${tip}%, 100% 0, ${shoulder}% 100%)`);
    buttons[index].setAttribute("aria-pressed", "true");
  }

  function enterProject(index) {
    if (entering) return;
    select(index);
    entering = true;
    location.assign(confirm.href);
  }

  const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  const buttons = projects.map((project, index) => {
    const button = template.content.firstElementChild.cloneNode(true);
    button.setAttribute("aria-label", project.title);
    for (const label of button.querySelectorAll(".ink-base, .ink-red")) {
      label.textContent = project.title;
    }

    button.onfocus = button.onpointerenter = () => select(index);
    button.onclick = () => enterProject(index);
    button.onkeydown = event => {
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + projects.length) % projects.length;
      buttons[next].focus();
    };
    return button;
  });

  list.replaceChildren(...buttons);
  if (!buttons.length) return;
  setupInkWaves(buttons, reducedMotion);
  select(0);

  confirm.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    enterProject(selected);
  });
  // The previous document can be restored from the back-forward cache.
  window.addEventListener("pageshow", () => { entering = false; });
  return () => selected / Math.max(1, buttons.length - 1);
};

;
// src/views/about.js
const renderAbout = article => {
  document.body.classList.add("about");
  document.title = "About Treeple";
  const template = document.getElementById("about-view");
  article.replaceChildren(template.content.cloneNode(true));
};

;
// src/views/project.js
// The view owns the dialogue and actions. Media players only receive the
// elements inside this view that they can replace.
const renderProject = (article, project) => {
  document.body.classList.add("story");
  document.querySelector("#page > a").textContent = "BACK";
  document.title = project.title + " · Treeple";

  const template = document.getElementById("story-view");
  article.replaceChildren(template.content.cloneNode(true));
  article.querySelector("h1").textContent = project.title;
  article.querySelector(".dialogue p").textContent = project.description;

  if (project.portrait) {
    const portrait = new Image();
    portrait.className = "story-portrait";
    portrait.alt = "";
    portrait.src = project.portrait;
    article.append(portrait);
  }
  if (project.link) {
    const link = document.createElement("a");
    link.href = project.link.href;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = project.link.label;
    article.querySelector("footer").append(link);
  }

  return {
    frame: article.querySelector(".footage"),
    nextButton: article.querySelector(".next")
  };
};

;
// src/app.js
// Compose one page per document. Keep the shell usable on file:// and
// let the backdrop load the WebGL modules only when HTTP is available.
(() => {
  const { projects, menuPortrait } = window.PORTFOLIO;
  const route = routes.resolve(location.search, projects);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const changeScene = setupSceneTransitions(reducedMotion);

  const isMenu = route.page === "menu";
  document.getElementById("projects").hidden = !isMenu;
  document.getElementById("page").hidden = isMenu;
  document.querySelector("header").hidden = !isMenu;
  // A local directory does not automatically serve its index on BACK.
  if (!isMenu && location.protocol === "file:") {
    document.querySelector("#page > a").href = "./index.html";
  }

  const article = document.getElementById("inside");
  let selection;
  if (isMenu) {
    selection = renderMenu(projects, reducedMotion, routes.projectHref);
  } else if (route.page === "about") {
    renderAbout(article);
  } else {
    const project = projectDetails(route.project);
    const view = renderProject(article, project);
    const players = new Map([
      ["image", createImagePlayer],
      ["video", createVideoPlayer]
    ]);
    const dispose = mountGallery(view, project, players, changeScene);
    window.addEventListener("pagehide", event => {
      if (!event.persisted) dispose();
    });
  }

  const stage = document.querySelector(".water-stage");
  mountBackdrop(stage, reducedMotion, route.page === "project" ? null : menuPortrait, selection);
})();
