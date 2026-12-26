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
