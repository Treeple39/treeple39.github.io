const projects = window.PORTFOLIO.projects;
const el = id => document.getElementById(id);

let selected = -1;
const buttons = projects.map((project,index) => {
  const button = document.createElement("button");
  const number = document.createElement("i");
  number.textContent = String(index+1).padStart(2,"0");
  button.style.setProperty("--row", index);
  const label = document.createElement("span");
  button.setAttribute("aria-label",project.title);
  label.textContent = project.title;
  label.className = "ink-base";
  const overlay = document.createElement("span");
  overlay.className = "ink-mask";
  overlay.setAttribute("aria-hidden", "true");
  const redInk = document.createElement("b");
  redInk.className = "ink-red";
  redInk.textContent = project.title;
  overlay.append(redInk);
  const pink = overlay.cloneNode(false);
  pink.classList.add("ink-pink");
  const register = document.createElement("div");
  register.className = "ink-register";
  register.append(redInk.cloneNode(true));
  pink.append(register);
  button.append(number, label, pink, overlay);
  button.onfocus = button.onpointerenter = () => select(index);
  button.onclick = () => enterProject(index);
  button.onkeydown = event => {
    const step = {ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index+step+projects.length)%projects.length;
    select(next);
    buttons[next].focus();
  };
  el("list").append(button);
  return button;
});
let entering = false;
function enterProject(index) {
  if (entering) return;
  select(index);
  entering = true;
  location.assign("?project=" + projects[index].id);
}
el("guide-confirm").addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  enterProject(selected);
});
addEventListener("pageshow", () => {
  entering = false;
});
addEventListener("pagereveal", event => {
  const from = window.navigation?.activation?.from;
  const previous = from?.url && new URL(from.url);
  const changesPage = previous?.origin === location.origin &&
    (previous.pathname !== location.pathname || previous.search !== location.search);
  if (event.viewTransition && changesPage && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    prepareSceneTransition(event.viewTransition);
  } else {
    event.viewTransition?.skipTransition();
  }
});
function startInkWaves() {
  // The two channels store a sine and its quadrature, so changing phase
  // moves a continuous wave without rebuilding its texture on every frame.
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  const field = ctx.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = x / canvas.width, v = y / canvas.height;
      const phase = 2 * Math.PI * (u + .85 * v) + .27 * Math.sin(5 * u - 3 * v);
      field.data.set([128 + 127 * Math.sin(phase), 128, 128 + 127 * Math.cos(phase), 255], 4 * (y * canvas.width + x));
    }
  }
  ctx.putImageData(field, 0, 0);
  const texture = canvas.toDataURL();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function node(tag, attrs) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name,value] of Object.entries(attrs)) element.setAttribute(name,value);
    return element;
  }
  buttons.forEach((button,index) => {
    const id = "ink-wave-" + index;
    const filter = node("filter",{id,x:"-12%",y:"-18%",width:"124%",height:"136%","color-interpolation-filters":"sRGB"});
    const image = node("feImage",{href:texture,preserveAspectRatio:"none"});
    const ripplePhase = Math.random() * Math.PI * 2;
    const period = 4.4 + Math.random() * 1.2;
    const phases = Array.from({length:33},(_,step) => {
      const progress = 2 * Math.PI * step / 32;
      const theta = ripplePhase - progress + .12 * Math.sin(2 * progress + ripplePhase);
      const c = Math.cos(theta), s = Math.sin(theta);
      return `${c} 0 ${s} 0 ${(1-c-s)/2}  0 0 0 0 .5  0 0 0 0 0  0 0 0 0 1`;
    });
    const matrix = node("feColorMatrix",{values:phases[0],result:"bend"});
    const animation = node("animate",{attributeName:"values",values:phases.join(";"),dur:period+"s",repeatCount:"indefinite"});
    const displacement = node("feDisplacementMap",{in:"SourceGraphic",in2:"bend",xChannelSelector:"R",yChannelSelector:"G"});
    const softenEdges = node("feGaussianBlur",{stdDeviation:".38"});
    filter.append(image,matrix,displacement,softenEdges);
    el("wave-filters").append(filter);
    button.style.setProperty("--ink-filter",`url(#${id})`);
    const syncMotion = () => reduced.matches ? animation.remove() : matrix.append(animation);
    syncMotion();
    reduced.addEventListener("change",syncMotion);
    const sizeWave = () => displacement.setAttribute("scale",parseFloat(getComputedStyle(button).fontSize)*.04);
    sizeWave();
    new ResizeObserver(sizeWave).observe(button);
  });
}
if (!location.search) startInkWaves();
function select(index) {
  if (entering || selected === index) return;
  selected = index;
  el("guide-title").textContent = projects[index].guideTitle;
  el("guide-confirm").href = "?project=" + projects[index].id;
  const tip = 55 + Math.random() * 6;
  const shoulder = 84 + Math.random() * 4;
  buttons[index].style.setProperty("--shard", `polygon(0 ${tip}%, 100% 0, ${shoulder}% 100%)`);
  buttons.forEach((b,i) => b.setAttribute("aria-pressed",i===index));
}
const params = new URLSearchParams(location.search);
const project = projects.find(item => item.id === params.get("project"));
if (project || params.get("page") === "about") {
  el("projects").hidden = true;
  el("page").hidden = false;
  if (project) {
    renderStory(project);
  } else {
    document.title = "About Treeple";
    el("inside").innerHTML = "<h1>About Treeple</h1><p>My path into game development began with architecture. I have programmed five games and am currently building an Unreal Engine prototype and TreeAgent.</p>";
  }
} else select(0);
