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
