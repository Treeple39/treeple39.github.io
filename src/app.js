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
