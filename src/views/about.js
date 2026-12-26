const renderAbout = article => {
  document.body.classList.add("about");
  document.title = "About Treeple";
  const template = document.getElementById("about-view");
  article.replaceChildren(template.content.cloneNode(true));
};
