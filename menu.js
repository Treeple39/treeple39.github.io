function renderMenu(projects, reducedMotion) {
  const list = document.getElementById("list");
  const template = document.getElementById("menu-option");
  const guide = document.getElementById("guide-title");
  const confirm = document.getElementById("guide-confirm");
  let selected = -1;
  let entering = false;

  function select(index) {
    if (entering || selected === index) return;
    buttons[selected]?.setAttribute("aria-pressed", "false");
    selected = index;
    const project = projects[index];
    guide.textContent = project.guideTitle;
    confirm.href = "?project=" + encodeURIComponent(project.id);

    const tip = 55 + Math.random() * 6;
    const shoulder = 84 + Math.random() * 4;
    buttons[index].style.setProperty("--shard", `polygon(0 ${tip}%, 100% 0, ${shoulder}% 100%)`);
    buttons[index].setAttribute("aria-pressed", "true");
  }

  function enterProject(index) {
    if (entering) return;
    select(index);
    entering = true;
    location.assign(confirm.href);
  }

  const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  const buttons = projects.map((project, index) => {
    const button = template.content.firstElementChild.cloneNode(true);
    button.setAttribute("aria-label", project.title);
    for (const label of button.querySelectorAll(".ink-base, .ink-red")) {
      label.textContent = project.title;
    }

    button.onfocus = button.onpointerenter = () => select(index);
    button.onclick = () => enterProject(index);
    button.onkeydown = event => {
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + projects.length) % projects.length;
      buttons[next].focus();
    };
    return button;
  });

  list.replaceChildren(...buttons);
  if (!buttons.length) return;
  setupInkWaves(buttons, reducedMotion);
  select(0);

  confirm.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    enterProject(selected);
  });
  // The previous document can be restored from the back-forward cache.
  window.addEventListener("pageshow", () => { entering = false; });
  return () => selected / Math.max(1, buttons.length - 1);
}
