// Links remain ordinary document navigations so history and view transitions
// work for deep links, new tabs and the browser's back/forward cache.
const routes = {
  resolve(search, projects) {
    const params = new URLSearchParams(search);
    const id = params.get("project");
    const project = projects.find(entry => entry.id === id);
    if (project) return { page: "project", project };
    return { page: params.get("page") === "about" ? "about" : "menu" };
  },

  projectHref(id) {
    return "?project=" + encodeURIComponent(id);
  }
};
