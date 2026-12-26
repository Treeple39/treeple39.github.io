import * as THREE from "./assets/vendor/three.module.min.js";

export function drawSea(canvas, reducedMotion) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: false, powerPreference: "low-power"
  });
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const uniforms = { time: { value: 0 }, aspect: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      varying vec2 st;
      uniform float time, aspect;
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
        float x=(st.x-.5)*aspect;
        float horizon=.245+.005*sin(x*2.);
        float perspective=horizon/max(.055,horizon-depth);
        vec2 surface=vec2(x*2.1,2.8)*perspective;
        surface+=vec2(time*.19,time*.10);
        surface.y+=.48*wave(surface*.60);
        float crest=.80*field(surface)+.20*field(surface*2.4);
        float roof=1.-smoothstep(.12,horizon,depth);
        vec3 water=mix(vec3(.09,.75,.95),vec3(.027,.064,.49),pow(depth,.72));
        float shafts=wave(vec2((x+depth*.24)*8.,time*.24));
        water+=vec3(.014,.11,.14)*smoothstep(.1,1.45,shafts)*exp(-depth*2.4);
        water=mix(water,vec3(.23,.78,.99),.42*(1.-smoothstep(.12,.60,depth)));
        float softness=.032+.035*smoothstep(.12,.40,depth);
        float reflection=smoothstep(.48-softness,.48+softness,crest);
        water=mix(water,vec3(.33,.96,.98),roof*reflection*.72);
        water+=vec3(.035,.035,.012)*roof*smoothstep(.60,.84,crest);
        gl_FragColor=vec4(water,1.);
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  let frame;
  let last = 0;
  function paint(now) {
    const elapsed = now - last;
    if (elapsed >= 40) {
      uniforms.time.value += Math.min(elapsed, 80) * .00035;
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
