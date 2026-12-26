function renderStory(project, changeScene) {
  document.body.classList.add("story");
  document.querySelector("#page > a").textContent = "BACK";
  document.title = project.title + " · Treeple";

  const article = document.getElementById("inside");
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
  if (project.url) {
    const link = document.createElement("a");
    link.href = project.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = project.url.includes("taptap") ? "Play on TapTap ↗" : "Play on itch.io ↗";
    article.querySelector("footer").append(link);
  }

  // A single image doubles as the poster when a video is present.
  const slides = [];
  if (project.video) slides.push({ video: project.video });
  const images = project.images ?? (project.image && !project.video ? [project.image] : []);
  for (const image of images) slides.push({ image });

  const frame = article.querySelector(".footage");
  if (!slides.length) {
    frame.setAttribute("aria-label", "Project artwork pending");
    return;
  }

  const nextButton = article.querySelector(".next");
  const hasGallery = slides.length > 1;
  let index = 0;
  let switching = false;

  async function next() {
    if (switching || !hasGallery) return;
    switching = true;
    try {
      await changeScene(() => {
        index = (index + 1) % slides.length;
        const image = draw();
        // Wait for the incoming image before capturing the new scene.
        return image?.decode().catch(() => {});
      });
    } finally {
      switching = false;
    }
  }

  function draw() {
    const slide = slides[index];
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

    if (!slide.video && hasGallery) {
      const advance = document.createElement("button");
      advance.type = "button";
      advance.setAttribute("aria-label", "Show next image");
      advance.onclick = next;
      advance.append(item);
      frame.replaceChildren(advance);
    } else {
      frame.replaceChildren(item);
    }
    nextButton.textContent = `${index + 1} / ${slides.length}   Next →`;
    return slide.video ? null : item;
  }

  nextButton.hidden = !hasGallery;
  nextButton.onclick = next;
  draw();
}
