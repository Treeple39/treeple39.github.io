import * as THREE from "../../assets/vendor/three.module.min.js";
import { waterRamp, waterColours } from "./water-ramp.js";

// Name matching is a default for VRoid exports. Other GLBs can assign roles by material name.
const roles = {
  hair: /hair|bangs|ponytail|髪|头发/i,
  iris: /iris|pupil|瞳/i,
  highlight: /highlight|eyewhite|sclera/i,
  ink: /brow|lash|eyeline|eyeextra|accessory|tie/i,
  skin: /face|skin|body/i,
  shirt: /tops|cloth|shirt|jacket/i
};

// Author hex colours in the same display space as the water and CSS.
function color(value, fallback) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  if (value && value !== hex) console.warn("Invalid portrait colour", value);
  return { value: new THREE.Color(hex).convertLinearToSRGB() };
}

function paletteUniforms(palette = {}) {
  const { hair = "water", hairMix = .58 } = palette;
  const useSource = hair === "source";
  const strength = Number.isFinite(hairMix) ? THREE.MathUtils.clamp(hairMix, 0, 1) : .58;
  return {
    seaColours: waterColours(),
    hairTint: color(hair === "water" || useSource ? null : hair, "#65efb4"),
    hairMix: { value: hair === "water" ? 0 : strength },
    useSource: { value: useSource },
    iris: color(palette.iris, "#11ee97"),
    rim: color(palette.rim, "#20fac2"),
    shadow: color(palette.shadow, "#a6ffdc"),
    coat: color(palette.coat, "#c3ffe1"),
    accent: color(palette.accent, "#ff4067"),
    line: color(palette.line, "#037059"),
    ink: color(palette.ink, "#03160f")
  };
}

const vertexShader = `
  #include <common>
  #include <color_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  uniform mat3 uvMatrix;
  uniform float outline;
  uniform float frameHeight;
  uniform vec3 depthPlane;
  varying vec2 texCoord;
  varying vec3 viewNormal;
  varying vec2 inFrame;
  varying float depth;
  void main() {
    texCoord = (uvMatrix * vec3(uv, 1.)).xy;
    #include <color_vertex>
    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    viewNormal = normalize(transformedNormal);
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    // BackSide reverses the normal. Extrude after skinning and model scaling
    // so centimetre and metre rigs have the same on-screen line thickness.
    #ifdef FLIP_SIDED
      gl_Position -= projectionMatrix * vec4(viewNormal * outline, 0.);
    #endif
    inFrame = mvPosition.xy / frameHeight;
    vec2 screen = .5 + vec2(.5, -.5) * gl_Position.xy / gl_Position.w;
    depth = dot(depthPlane, vec3(screen, 1.));
  }
`;

const fragmentShader = `
  #include <color_pars_fragment>
  ${waterRamp}
  uniform sampler2D albedo;
  uniform bool textured;
  uniform vec3 base;
  uniform float alphaCut;
  uniform float phase;
  uniform int role;
  uniform float outline;
  uniform vec3 hairTint, iris, rim, shadow, line, ink, coat, accent;
  uniform bool useSource;
  uniform float hairMix;
  varying vec2 texCoord;
  varying vec3 viewNormal;
  varying vec2 inFrame;
  varying float depth;
  const vec3 paper = vec3(.992, 1., 1.);
  float cel(float edge, float value) {
    float aa = clamp(fwidth(value), .003, .06);
    return smoothstep(edge - aa, edge + aa, value);
  }
  // Shallow milled arcs and a single indicator, in the earcup's local UVs.
  vec3 earcup(vec2 p, vec3 shell) {
    float d = length(p);
    vec3 etch = mix(ink, paper, .31);
    vec3 disc = mix(paper, coat, .46 * cel(.5, d));
    float arc = abs(d - .42) + .6 * max(0., p.y + .5 * p.x - .26);
    float groove = min(abs(d - .56), arc);
    float aa = clamp(.6 * fwidth(d), .002, .024);
    disc = mix(etch, disc, smoothstep(.012 - aa, .012 + aa, groove));
    float pilot = length(p - vec2(.14, .318));
    disc = mix(etch, disc, cel(.052, pilot));
    disc = mix(accent, disc, cel(.032, pilot));
    return mix(disc, shell, cel(.59, d));
  }
  void main() {
    vec4 tex = textured ? texture2D(albedo, texCoord) : vec4(1.);
    #ifdef USE_COLOR_ALPHA
      tex *= vColor;
    #elif defined(USE_COLOR)
      tex.rgb *= vColor;
    #endif
    if (tex.a < alphaCut) discard;
    vec3 rgb = linearToOutputTexel(vec4(tex.rgb * base, 1.)).rgb;
    float tone = dot(rgb, vec3(.24, .65, .11));
    vec3 n = normalize(viewNormal);
    if (!gl_FrontFacing) n *= -1.;
    float light = dot(n, normalize(vec3(-.5, .54, .73)));
    vec3 color = paper;
    if (outline > 0.) {
      color = line;
    } else if (role == HAIR) {
      // Use the sea's colour at the pixel, even when a strand swings or the
      // camera rolls. Keep the silhouette along the outer fringe only.
      vec3 tint = useSource ? rgb : hairTint;
      float mask = (1. - smoothstep(.02, .22, inFrame.x)) * smoothstep(-.36, -.06, inFrame.y);
      float band = cel(.56, light - .2 * inFrame.y + phase * .016);
      color = mix(waterAt(depth), tint, hairMix * mask * (.18 + .48 * band));
      float edge = -inFrame.x + .18 * inFrame.y + .013 * light + phase * .003;
      // A second, narrower strip of reflected light catches the lower fringe.
      float fringe = cel(.113, -inFrame.x + .035 * light) * cel(.093, -inFrame.y);
      color = mix(color, rim, .84 * max(cel(.225, edge), fringe));
    } else if (role == IRIS) {
      color = mix(ink, iris, cel(.181, tone));
      color = mix(color, paper, cel(.91, tone));
    } else if (role == INK) {
      color = ink;
    } else if (role == ACCENT) {
      color = mix(accent, paper, .23 * cel(.76, light));
    } else if (role == JACKET) {
      color = mix(mix(coat, rim, .48), coat, cel(-.23, light));
      color = mix(color, mix(coat, paper, .81), cel(.38 + phase * .012, light));
      color = mix(line, color, cel(.065, tone));
    } else if (role == METAL) {
      color = mix(ink, line, cel(.35, light));
      color = mix(color, rim, cel(.83, light));
      color = mix(color, paper, cel(.96, light));
    } else if (role == SKIN) {
      float key = dot(n, normalize(vec3(.52, -.26, .82)));
      color = mix(shadow, paper, cel(.01, key));
      color = mix(color, mix(line, rim, .65), .48 * (1. - smoothstep(.56, .76, tone)));
      color = mix(ink, color, cel(.55, tone));
    } else if (role == SHIRT || role == HEADSET) {
      color = mix(shadow, paper, cel(-.01 + phase * .016, light));
      color = mix(rim, color, cel(-.53, light));
      color = mix(line, color, cel(.065, tone));
      if (role == HEADSET) {
        vec2 local = texCoord * 2. - 1.;
        color = mix(earcup(local, color), waterAt(depth), cel(.78, -local.y + .4 * local.x));
      }
    } else if (role == SUBMERGED) {
      color = mix(waterAt(depth), rgb, smoothstep(-.30, -.19, inFrame.y));
    } else if (role == SOURCE) {
      color = rgb;
    } else if (role == OTHER) {
      vec3 dark = mix(ink, waterAt(depth), cel(.26, tone + light * .16));
      color = mix(dark, mix(shadow, paper, cel(.21, light)), cel(.54, tone));
    }
    gl_FragColor = vec4(color, 1.);
  }
`;

const ids = Object.fromEntries([...Object.keys(roles), "metal", "headset", "source", "submerged", "jacket", "accent", "other"].map((key, i) => [key.toUpperCase(), i]));

export function materialRole(name, overrides) {
  if (overrides && Object.hasOwn(overrides, name)) {
    const role = overrides[name];
    if (role === "original" || Object.hasOwn(ids, String(role).toUpperCase())) return String(role).toLowerCase();
    console.warn("Unsupported portrait material role", role, name);
  }
  return Object.keys(roles).find(k => roles[k].test(name)) || "other";
}

export function stylePortrait(model, config, frameHeight, phase, depthPlane) {
  const palette = paletteUniforms(config.palette);
  const meshes = [];
  model.traverse(obj => { if (obj.isMesh) meshes.push(obj); });
  for (const mesh of meshes) {
    // A close-up rig stays in view. Recomputing animated bounds is unnecessary.
    if (mesh.isSkinnedMesh) mesh.frustumCulled = false;
    const source = mesh.material;
    const role = materialRole(source.name, config.materials);
    if (role === "original") continue;
    source.map?.updateMatrix();
    const material = new THREE.ShaderMaterial({
      name: source.name,
      side: source.side,
      vertexColors: source.vertexColors,
      defines: ids,
      vertexShader, fragmentShader,
      uniforms: {
        phase,
        depthPlane,
        ...palette,
        albedo: { value: source.map },
        textured: { value: !!source.map },
        base: { value: source.color },
        uvMatrix: { value: source.map?.matrix || new THREE.Matrix3() },
        alphaCut: { value: source.alphaTest || .42 },
        role: { value: ids[role.toUpperCase()] },
        frameHeight: { value: frameHeight },
        outline: { value: 0 }
      }
    });
    mesh.material = material;
    if (["skin", "shirt", "jacket", "other"].includes(role)) {
      const edge = mesh.clone(false);
      edge.material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, defines: ids, side: THREE.BackSide,
        uniforms: { ...material.uniforms, outline: { value: frameHeight * .002 } }
      });
      edge.morphTargetInfluences = mesh.morphTargetInfluences;
      edge.position.set(0, 0, 0);
      edge.quaternion.identity();
      edge.scale.setScalar(1);
      mesh.add(edge);
    }
    source.dispose();
  }
}
