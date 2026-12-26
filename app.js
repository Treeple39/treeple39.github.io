(() => {
  const { projects } = window.PORTFOLIO;
  const params = new URLSearchParams(location.search);
  const projectId = params.get("project");
  const project = projects.find(item => item.id === projectId);
  const isAbout = !project && params.get("page") === "about";
  const isMenu = !project && !isAbout;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const changeScene = setupSceneTransitions(reducedMotion);
  document.getElementById("projects").hidden = !isMenu;
  document.getElementById("page").hidden = isMenu;

  if (isMenu) {
    renderMenu(projects, reducedMotion);
  } else if (isAbout) {
    document.title = "About Treeple";
    const about = document.getElementById("about-view");
    document.getElementById("inside").replaceChildren(about.content.cloneNode(true));
  } else {
    renderStory(project, changeScene);
  }

  // The static backdrop also supports opening index.html directly from disk.
  if (!isAbout && location.protocol !== "file:") {
    const canvas = document.getElementById("sea");
    import("./sea.js")
      .then(({ drawSea }) => drawSea(canvas, reducedMotion))
      .catch(error => {
        canvas.hidden = true;
        console.warn("Water background unavailable", error);
      });
  }
})();
