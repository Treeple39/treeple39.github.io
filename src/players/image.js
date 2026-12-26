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
