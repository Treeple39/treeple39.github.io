// Use the same two masks for document navigation and in-page media changes.
const setupSceneTransitions = reducedMotion => {
  const root = document.documentElement;
  const wash = document.createElement("div");
  wash.className = "transition-wash";
  wash.setAttribute("aria-hidden", "true");
  let activeTransition;

  function prepare(transition) {
    activeTransition = transition;
    transition.types.add("open-project");
    document.body.append(wash);
    root.classList.add("project-arrival");

    function cleanup() {
      // Another transition may have taken over the same wash before this finishes.
      if (activeTransition !== transition) return;
      activeTransition = null;
      wash.remove();
      root.classList.remove("project-arrival");
    }
    transition.finished.then(cleanup, cleanup);
  }

  window.addEventListener("pagereveal", event => {
    const transition = event.viewTransition;
    if (!transition) return;

    const from = window.navigation?.activation?.from?.url;
    const previous = from && new URL(from);
    const changesPage = previous?.origin === location.origin &&
      (previous.pathname !== location.pathname || previous.search !== location.search);
    if (!changesPage || reducedMotion.matches || !transition.types) {
      // An intentional skip rejects ready even though navigation succeeded.
      transition.ready.catch(error => {
        if (error.name !== "AbortError") throw error;
      });
      transition.skipTransition();
      return;
    }
    prepare(transition);
  });

  return function changeScene(update) {
    if (reducedMotion.matches || !document.startViewTransition ||
        !window.ViewTransition || !("types" in ViewTransition.prototype)) {
      update();
      return;
    }

    const transition = document.startViewTransition(() => {
      prepare(transition);
      return update();
    });
    return transition.finished;
  };
};
