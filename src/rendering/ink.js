const setupInkWaves = (buttons, reducedMotion) => {
  const definitions = document.getElementById("wave-filters");

  function svg(tag, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, value);
    }
    return element;
  }

  // Store sine and cosine in separate channels of a single shared texture.
  // A color matrix can then shift the phase without regenerating the texture.
  function createTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    const field = context.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const u = x / canvas.width;
        const v = y / canvas.height;
        const phase = 2 * Math.PI * (u + .85 * v) + .27 * Math.sin(5 * u - 3 * v);
        const offset = 4 * (y * canvas.width + x);
        field.data[offset] = 128 + 127 * Math.sin(phase);
        field.data[offset + 1] = 128;
        field.data[offset + 2] = 128 + 127 * Math.cos(phase);
        field.data[offset + 3] = 255;
      }
    }
    context.putImageData(field, 0, 0);
    return canvas.toDataURL();
  }

  function wavePhases(initialPhase) {
    return Array.from({ length: 33 }, (_, step) => {
      const progress = 2 * Math.PI * step / 32;
      const theta = initialPhase - progress + .12 * Math.sin(2 * progress + initialPhase);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      return `${c} 0 ${s} 0 ${(1 - c - s) / 2}  0 0 0 0 .5  0 0 0 0 0  0 0 0 0 1`;
    });
  }

  const texture = createTexture();
  const waves = new Map();
  buttons.forEach((button, index) => {
    const id = "ink-wave-" + index;
    const filter = svg("filter", {
      id, x: "-12%", y: "-18%", width: "124%", height: "136%",
      "color-interpolation-filters": "sRGB"
    });
    const image = svg("feImage", { href: texture, preserveAspectRatio: "none" });
    const phases = wavePhases(Math.random() * Math.PI * 2);
    const period = 4.4 + Math.random() * 1.2;
    const matrix = svg("feColorMatrix", { values: phases[0], result: "bend" });
    const animation = svg("animate", {
      attributeName: "values", values: phases.join(";"), dur: period + "s", repeatCount: "indefinite"
    });
    const displacement = svg("feDisplacementMap", {
      in: "SourceGraphic", in2: "bend", xChannelSelector: "R", yChannelSelector: "G"
    });
    filter.append(image, matrix, displacement, svg("feGaussianBlur", { stdDeviation: ".38" }));
    definitions.append(filter);
    button.style.setProperty("--ink-filter", `url(#${id})`);
    waves.set(button, { matrix, animation, displacement });
  });

  function syncMotion() {
    for (const { matrix, animation } of waves.values()) {
      if (reducedMotion.matches) animation.remove();
      else matrix.append(animation);
    }
  }

  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const size = parseFloat(getComputedStyle(target).fontSize);
      waves.get(target).displacement.setAttribute("scale", size * .04);
    }
  });
  for (const button of buttons) observer.observe(button);
  reducedMotion.addEventListener("change", syncMotion);
  syncMotion();
};
