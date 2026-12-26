import * as THREE from "./assets/vendor/three.module.min.js";
import { waterRamp, waterColours } from "./water-ramp.js";

export function drawSea(canvas, reducedMotion) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: false, powerPreference: "low-power"
  });
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const uniforms = { time: { value: 0 }, aspect: { value: 1 }, seaColours: waterColours() };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      varying vec2 st;
      uniform float time, aspect;
      ${waterRamp}
      float wave(vec2 p){
        p += .65*vec2(sin(p.y*1.3+time),cos(p.x*.8-time*.7));
        return sin(p.x+p.y*.8)+.58*sin(p.y*1.7-p.x*.6)+.32*cos(p.x*2.3+p.y*.45);
      }
      float hash(vec2 p){
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }
      float field(vec2 p){
        vec2 cell=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
                   mix(hash(cell+vec2(0,1)),hash(cell+vec2(1)),f.x),f.y);
      }
      void main(){
        float depth=1.-st.y;
        vec3 water=waterAt(depth);
        float x=(st.x-.745)*min(aspect,2.);
        if (depth < .62) {
          float shafts=wave(vec2((x+depth*.24)*8.,time*.24));
          water+=seaColours[0]*.075*smoothstep(.1,1.6,shafts)*(1.-smoothstep(.08,.62,depth));
        }
        if (depth < .26) {
          // The reflection narrows and breaks into short glints near the horizon.
          float perspective=1./(1.-depth*2.91);
          vec2 p=vec2(x*5.4,3.3)*perspective + vec2(time*.43,time*.21);
          p.y+=.39*wave(p*.72);
          p.x+=.25*wave(p.yx*.68+1.8);
          float crest=.64*field(p)+.25*field(p*2.72)+.11*field(p*5.7);
          float beam=1.-smoothstep(.085,.46,abs(x)*perspective);
          float roof=1.-smoothstep(.195,.26,depth);
          float level=.61-.18*beam+.05*smoothstep(.11,.25,depth);
          float reflection=smoothstep(level-.026,level+.026,crest);
          water=mix(water,mix(seaColours[0],vec3(1.),.52),roof*reflection*(.32+.56*beam));
        }
        gl_FragColor=vec4(water,1.);
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  let frame;
  let last = 0;
  function paint(now) {
    const elapsed = now - last;
    if (elapsed >= 1000 / 30 - 1) {
      uniforms.time.value += Math.min(elapsed, 80) * .00058;
      renderer.render(scene, camera);
      last = now;
    }
    frame = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(1, 1100 / width);
    const renderWidth = Math.round(width * scale);
    const renderHeight = Math.round(height * scale);
    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      renderer.setSize(renderWidth, renderHeight, false);
    }
    uniforms.aspect.value = width / height;
    renderer.render(scene, camera);
    if (!reducedMotion.matches) frame = requestAnimationFrame(paint);
  }

  window.addEventListener("resize", refresh);
  document.addEventListener("visibilitychange", refresh);
  reducedMotion.addEventListener("change", refresh);
  refresh();
}
