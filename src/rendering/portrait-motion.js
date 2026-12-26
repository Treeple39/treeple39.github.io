import * as THREE from "../../assets/vendor/three.module.min.js";

const { degToRad: rad, smootherstep: ease } = THREE.MathUtils;
const rotation = degrees => new THREE.Quaternion().setFromEuler(new THREE.Euler(...degrees.map(rad)));

// One slow look towards the viewer, then an even longer return. Both speed
// and acceleration reach zero at the turnaround and across the loop seam.
function turnAt(seconds) {
  const t = Math.max(0, seconds) % 29;
  return t < 12.4 ? ease(t, 1.4, 12.4) : 1 - ease(t, 12.4, 25.6);
}

// Exact critically damped response to a new target. Keep velocity across
// menu changes so rapidly scrubbing the list cannot jerk the head around.
function follower(rate) {
  let value = 0, velocity = 0;
  return (target, dt) => {
    const offset = value - target;
    const slope = velocity + offset * rate;
    const decay = Math.exp(-rate * dt);
    value = target + (offset + slope * dt) * decay;
    velocity = (velocity - slope * rate * dt) * decay;
    return value;
  };
}

function blinkAt(t) {
  // Blinking stays quick, independent of the much slower body rhythm.
  const phase = t % 21.7;
  for (const start of [3.7, 8.25, 14.8, 18.62]) {
    const age = phase - start;
    if (age >= 0 && age < .24) return ease(age, 0, .085) * (1 - ease(age, .104, .24));
  }
  return 0;
}

function bustMotion(model, head, bust, glance) {
  if (!bust || !head?.parent || !glance) return;
  const parts = [];
  function joint(name, delay, angles, lift) {
    const bone = name && model.getObjectByName(name);
    if (!bone) return;
    const rest = bone.quaternion.clone();
    parts.push({ bone, delay, rest, end: rest.clone().multiply(rotation(angles)), lift: rad(lift) });
  }
  // Delay increases down the spine. The two clavicles move in opposition
  // during the turn, but lift together on the inhale.
  joint(bust.neck, .34, [1.6, -5.4, 1.2], 0);
  joint(bust.upperChest, .75, [.5, -3.1, .45], .24);
  joint(bust.chest, 1.1, [.22, -1.6, .2], .13);
  joint(bust.left, .85, [0, -.75, .8], .85);
  joint(bust.right, 1.04, [0, -.4, .65], -.85);

  // Subtract the inherited turn from the head goal once. The full pose
  // still lands on the authored face angle instead of turning past it.
  const parentRest = head.parent.getWorldQuaternion(new THREE.Quaternion());
  for (const { bone, end } of parts) bone.quaternion.copy(end);
  const parentEnd = head.parent.getWorldQuaternion(new THREE.Quaternion());
  glance.premultiply(parentEnd.invert().multiply(parentRest));
  for (const { bone, rest } of parts) bone.quaternion.copy(rest);

  return t => {
    const breath = Math.sin(.91 * t + .25 * Math.sin(.45 * t));
    for (const { bone, rest, end, delay, lift } of parts) {
      bone.quaternion.slerpQuaternions(rest, end, turnAt(t - delay));
      bone.rotateZ(lift * breath);
    }
  };
}

export function idlePose(model, head, config) {
  const blinks = [], hair = [];
  const rest = head?.quaternion.clone();
  const glance = config.glance && rotation(config.glance);
  const follow = bustMotion(model, head, config.bust, glance);
  const look = follower(13), lean = follower(2.8);
  const eyes = (config.eyes || []).map(name => model.getObjectByName(name))
    .filter(Boolean).map(bone => ({ bone, pitch: bone.rotation.x, yaw: bone.rotation.y }));
  model.traverse(obj => {
    const index = obj.morphTargetDictionary?.[config.blink || "Blink"];
    if (index !== undefined) blinks.push({ weights: obj.morphTargetInfluences, index });
    if (obj.parent === head && /^HairJoint/.test(obj.name)) {
      hair.push({ bone: obj, rest: obj.rotation.clone() });
    }
  });
  return (t, target, dt, entering) => {
    const gaze = look(target, dt), focus = lean(target, dt);
    const turn = glance ? turnAt(t) : 0;
    // The signed difference separates the outgoing and returning arcs.
    const arc = glance ? turn - turnAt(t - 2) : 0;
    follow?.(t);
    if (head) {
      if (glance) head.quaternion.slerpQuaternions(rest, glance, turn);
      else head.quaternion.copy(rest);
      head.rotateX(.014 * focus + .008 * Math.sin(.46 * t) + .055 * arc);
      head.rotateY(-.012 * focus + .009 * Math.sin(.32 * t));
      head.rotateZ(.006 * Math.sin(.53 * t) - .043 * arc);
    }
    const lead = glance ? turnAt(t + .78) : 0;
    for (const { bone, pitch, yaw } of eyes) {
      bone.rotation.x = pitch + (gaze - .5) * .08;
      bone.rotation.y = yaw - .065 * lead;
    }
    hair.forEach(({ bone, rest }, i) => {
      const drag = glance ? turn - turnAt(t - .65 - i * .18) : 0;
      bone.rotation.x = rest.x + .012 * Math.sin(.68 * t + i) - .19 * drag;
      bone.rotation.z = rest.z + .014 * Math.sin(.53 * t + i * .9) + .24 * drag;
    });
    const blink = entering && t < .95 ? 1 - ease(t, .14, .95) : blinkAt(t);
    for (const { weights, index } of blinks) weights[index] = blink;
  };
}
