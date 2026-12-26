// Read the CSS theme once per renderer. Both shaders use display-space RGB.
export function waterColours() {
  const styles = getComputedStyle(document.documentElement);
  const rgb = [0, 20, 45, 71, 83, 100].flatMap(stop => {
    const hex = styles.getPropertyValue("--sea-" + stop).trim();
    if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error("Invalid water colour at " + stop + "%");
    return hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255);
  });
  return { value: new Float32Array(rgb) };
}

export const waterRamp = `
  uniform vec3 seaColours[6];
  vec3 waterAt(float depth) {
    vec3 c = mix(seaColours[0], seaColours[1], clamp(depth / .20, 0., 1.));
    c = mix(c, seaColours[2], clamp((depth - .20) / .25, 0., 1.));
    c = mix(c, seaColours[3], clamp((depth - .45) / .26, 0., 1.));
    c = mix(c, seaColours[4], clamp((depth - .71) / .12, 0., 1.));
    return mix(c, seaColours[5], clamp((depth - .83) / .17, 0., 1.));
  }
`;
