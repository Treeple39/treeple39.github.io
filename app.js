(() => {
  const { projects, menuPortrait } = window.PORTFOLIO;
  const params = new URLSearchParams(location.search);
  const projectId = params.get("project");
  const project = projects.find(item => item.id === projectId);
  const isAbout = !project && params.get("page") === "about";
  const isMenu = !project && !isAbout;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const changeScene = setupSceneTransitions(reducedMotion);
  document.getElementById("projects").hidden = !isMenu;
  document.getElementById("page").hidden = isMenu;
  document.querySelector("header").hidden = !isMenu;

  if (project) {
    renderStory(project, changeScene);
  } else {
    if (isAbout) {
      document.body.classList.add("about");
      document.title = "About Treeple";
      const about = document.getElementById("about-view");
      document.getElementById("inside").replaceChildren(about.content.cloneNode(true));
    }
    const selection = isMenu ? renderMenu(projects, reducedMotion) : undefined;
    mountMenuPortrait(menuPortrait, reducedMotion, selection);
  }

  // The static backdrop also supports opening index.html directly from disk.
  if (location.protocol !== "file:") {
    const canvas = document.getElementById("sea");
    import("./sea.js")
      .then(({ drawSea }) => drawSea(canvas, reducedMotion))
      .catch(error => {
        canvas.hidden = true;
        console.warn("Water background unavailable", error);
      });
  }
})();
