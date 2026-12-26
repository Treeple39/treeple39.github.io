import * as THREE from "../../assets/vendor/three.module.min.js";
import { GLTFLoader } from "../../assets/vendor/GLTFLoader.min.js";
import { stylePortrait } from "./portrait-material.js";
import { idlePose } from "./portrait-motion.js";

const rad = THREE.MathUtils.degToRad;

function frameModel(model, config) {
  // The bust and head can be framed independently on a close-up rig.
  for (const [name, scale] of Object.entries(config.scales || {})) {
    model.getObjectByName(name)?.scale.multiply(new THREE.Vector3(...scale));
  }
  for (const [name, degrees] of Object.entries(config.pose || {})) {
    const bone = model.getObjectByName(name);
    if (bone) bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...degrees.map(rad))));
  }
  model.updateMatrixWorld(true);
  const head = model.getObjectByName(config.head || "J_Bip_C_Head") ||
    model.getObjectByName("Head") || model.getObjectByName("mixamorigHead");
  const center = new THREE.Vector3();
  if (config.anchor) center.fromArray(config.anchor);
  else if (head) head.getWorldPosition(center);

  // Avoid a CPU skinning pass when the framing is already specified.
  let height = config.height;
  if (!height || (!head && !config.anchor)) {
    const bounds = new THREE.Box3().setFromObject(model);
    if (bounds.isEmpty()) throw new Error("The portrait has no geometry");
    if (!head && !config.anchor) bounds.getCenter(center);
    height ||= head
      ? Math.max((bounds.max.y - center.y) * 3, (bounds.max.y - bounds.min.y) * .3)
      : bounds.getSize(new THREE.Vector3()).length() * 1.6;
  }
  if (!(height > 0)) throw new Error("Invalid portrait height");

  const rig = new THREE.Group();
  model.position.sub(center);
  rig.add(model);
  rig.rotation.set(rad(config.pitch ?? 0), rad(config.yaw ?? 50), rad(config.roll ?? 166), "ZYX");
  return { rig, head, height };
}

function motion(model, animations, head, config) {
  const clip = animations.find(item => item.name === config.clip);
  if (!clip) return idlePose(model, head, config);
  const mixer = new THREE.AnimationMixer(model);
  mixer.clipAction(clip).play();
  return t => mixer.setTime(t);
}

export async function createPortrait(canvas, config, selection = () => 0) {
  const context = canvas.getContext("webgl2", {
    alpha: true, antialias: true, powerPreference: "low-power"
  });
  if (!context) throw new Error("WebGL 2 is not available");
  const { scene: model, animations } = await new GLTFLoader().loadAsync(config.src);
  const { rig, head, height } = frameModel(model, config);
  const hideTall = (config.hideTall || []).map(name => model.getObjectByName(name)).filter(Boolean);
  const pose = motion(model, animations, head, config);
  const phase = { value: 0 };
  const depthPlane = { value: new THREE.Vector3(0, 1, 0) };
  stylePortrait(model, config, height, phase, depthPlane);
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new THREE.Scene();
  scene.add(rig);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01 * height, 20 * height);
  camera.position.z = 5 * height;
  await renderer.compileAsync(scene, camera);

  let request, last = 0, time = 0, entering = false;
  const interval = 1000 / (matchMedia("(pointer: coarse)").matches ? 30 : 60);
  const yaw = rig.rotation.y;
  function draw(dt = 0) {
    pose(time, selection(), dt, entering);
    // Offset the two drift cycles so the body never retraces a straight line.
    rig.rotation.y = yaw + .006 * Math.sin(time * .29);
    rig.position.x = -height * .0105 * Math.sin(time * .32 - .04);
    rig.position.y = height * (.012 * Math.sin(time * .39 - .68) +
      .0058 * Math.sin(time * .22 - .72));
    phase.value = Math.sin(time * .42);
    renderer.render(scene, camera);
  }

  function paint(now) {
    const delta = now - last;
    if (delta >= interval - 1) {
      const dt = Math.min(delta, 80) / 1000;
      time += dt;
      last = now;
      draw(dt);
    }
    request = requestAnimationFrame(paint);
  }

  function pause(stopped) {
    cancelAnimationFrame(request);
    if (!stopped) {
      last = performance.now();
      request = requestAnimationFrame(paint);
    }
  }

  function resize({ width: w, height: h, size, x, y, turn, tall, viewport }, enter = false) {
    if (enter && config.glance) entering = true;
    for (const obj of hideTall) obj.visible = !(viewport?.tall ?? tall);
    // Bake the poster's final screen Y, including CSS rotation about its anchor.
    if (viewport) {
      const angle = rad(viewport.turn);
      const unit = viewport.size / size / viewport.height;
      const slopeX = -Math.sin(angle) * unit;
      const slopeY = Math.cos(angle) * unit;
      depthPlane.value.set(w * slopeX, h * slopeY, viewport.y / viewport.height - x * slopeX - y * slopeY);
    } else depthPlane.value.set(0, 1, 0);
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(1600000 / (w * h)));
    renderer.setDrawingBufferSize(w, h, dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const scale = height / size;
    camera.left = -x * scale;
    camera.right = (w - x) * scale;
    camera.top = y * scale;
    camera.bottom = (y - h) * scale;
    camera.updateProjectionMatrix();
    // Roll the image about the anchor without changing the light on the face.
    camera.projectionMatrix.multiply(new THREE.Matrix4().makeRotationZ(rad(turn)));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    draw();
  }

  return { pause, resize };
}
