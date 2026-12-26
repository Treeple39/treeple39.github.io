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
