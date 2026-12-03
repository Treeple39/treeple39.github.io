function prepareSceneTransition(transition) {
  const root = document.documentElement;
  const wash = document.createElement("div");
  wash.className = "transition-wash";
  wash.setAttribute("aria-hidden", "true");
  document.body.append(wash);
  root.classList.add("project-arrival");
  transition.types.add("open-project");
  transition.finished.finally(() => {
    wash.remove();
    root.classList.remove("project-arrival");
  });
}

function renderStory(project) {
  document.body.classList.add("story");
  document.querySelector("#page > a").textContent = "BACK";
  document.title = project.title + " · Treeple";
  const article = document.getElementById("inside");
  article.innerHTML = `<section class="screen"><div class="footage"></div></section>
    <div class="record-controls"><button class="next" hidden></button></div>
    <section class="dialogue"><h1></h1><p></p></section><footer class="story-actions"></footer>`;
  const find = selector => article.querySelector(selector);
  find("h1").textContent = project.title;
  find(".dialogue p").textContent = project.description;
  if (project.portrait) {
    const portrait = new Image();
    portrait.className = "story-portrait";
    portrait.alt = "";
    portrait.src = project.portrait;
    article.append(portrait);
  }
  if (project.url) {
    const link = document.createElement("a");
    link.href = project.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = project.url.includes("taptap") ? "Play on TapTap ↗" : "Play on itch.io ↗";
    find("footer").append(link);
  }
  const slides = [];
  if (project.video) slides.push({video:project.video});
  const images = project.images ?? (project.image && !project.video ? [project.image] : []);
  for (const image of images) slides.push({image});
  let index = 0;
  let switching = false;
  function next() {
    if (switching) return;
    function advance() {
      index = (index + 1) % slides.length;
      draw();
    }
    if (!document.startViewTransition || !window.ViewTransition?.prototype.hasOwnProperty("types") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) {
      advance();
      return;
    }
    switching = true;
    const transition = document.startViewTransition(async () => {
      advance();
      prepareSceneTransition(transition);
      const image = find(".footage img");
      if (image) await image.decode().catch(() => {});
    });
    transition.finished.finally(() => { switching = false; });
  }
  function draw() {
    const frame = find(".footage");
    frame.replaceChildren();
    const slide = slides[index];
    if (!slide) { frame.setAttribute("aria-label","Project artwork pending"); return; }
    const item = document.createElement(slide.video ? "video" : "img");
    item.onerror = () => item.remove();
    if (slide.video) {
      item.controls = true;
      item.playsInline = true;
      item.preload = "metadata";
      if (project.image) item.poster = project.image;
      item.src = slide.video;
    } else {
      item.alt = project.title + " screenshot";
      item.src = slide.image;
    }
    if (!slide.video && slides.length > 1) {
      const advance = document.createElement("button");
      advance.setAttribute("aria-label","Show next image");
      advance.onclick = next;
      advance.append(item);
      frame.append(advance);
    } else frame.append(item);
    find(".next").hidden = slides.length < 2;
    find(".next").textContent = (index+1) + " / " + slides.length + "   Next →";
  }
  find(".next").onclick = next;
  draw();
}
