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
