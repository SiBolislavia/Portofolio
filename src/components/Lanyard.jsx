import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ORIENTATIONS = { portrait: [1.6, 2.4], landscape: [2.25, 1.6] };
const ANCHORS = { left: 0.27, center: 0.5, right: 0.73 };
const CARD_DEPTH = 0.018;
const CARD_BEVEL = 0.007;
const SEGMENTS = 4;
const NODE_INV_MASS = 20;
const SUBSTEP = 1 / 960;
const SOLVER_ITERS = 2;
const STRAP_SAMPLES = 72;
const CAMERA_FOV = 24;
const BASE_STRAP_WIDTH = 0.36;
const RING_RADIUS = 0.095;
const RING_TUBE = 0.0135;
const CLIP_RING_RADIUS = 0.036;
const TEX_WIDTH = 1024;

const FINISHES = {
  glossy: { roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, anisotropy: 0 },
  matte: { roughness: 0.85, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.6, anisotropy: 0 },
  metallic: { roughness: 0.36, metalness: 0.75, clearcoat: 0.5, clearcoatRoughness: 0.18, anisotropy: 0.7 },
};

const METALS = {
  silver: { color: '#d9dce2', roughness: 0.16 },
  gold: { color: '#e4b965', roughness: 0.2 },
  graphite: { color: '#4d4f55', roughness: 0.28 },
};

const STRAP_U = [0, 0.07, 0.93, 1];
const STRAP_PROFILE_ANGLES = [-0.95, -0.28, 0.28, 0.95];
const FLIP_IMPULSE = 9;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

function parseCssColor(css, fallback) {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return fallback;
    ctx.fillStyle = '#000000';
    ctx.fillStyle = css;
    const hex = ctx.fillStyle;
    if (hex.startsWith('#')) {
      const n = parseInt(hex.slice(1), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    const parts = hex.match(/[\d.]+/g);
    if (!parts || parts.length < 3) return fallback;
    return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255];
  } catch {
    return fallback;
  }
}

const luminance = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const rgbaStr = (c, a = 1) =>
  `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function roundedRectPath(path, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  const c = rad * 0.4477;
  path.moveTo(x + rad, y);
  path.lineTo(x + w - rad, y);
  path.bezierCurveTo(x + w - c, y, x + w, y + c, x + w, y + rad);
  path.lineTo(x + w, y + h - rad);
  path.bezierCurveTo(x + w, y + h - c, x + w - c, y + h, x + w - rad, y + h);
  path.lineTo(x + rad, y + h);
  path.bezierCurveTo(x + c, y + h, x, y + h - c, x, y + h - rad);
  path.lineTo(x, y + rad);
  path.bezierCurveTo(x, y + c, x + c, y, x + rad, y);
}

function loadImage(cache, url) {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  cache.set(url, p);
  return p;
}

function computeCardLayout(orientation, cornerRadius) {
  const [width, height] = ORIENTATIONS[orientation] || ORIENTATIONS.portrait;
  const radius = lerp(0.03, Math.min(width, height) * 0.2, clamp(cornerRadius, 0, 1));
  const slot = { width: 0.34, height: 0.07, y: height / 2 - 0.13 };
  const ringY = height / 2 - 0.055;
  return { width, height, radius, slot, ringY, hangY: ringY + RING_RADIUS };
}

function buildCardGeometries(layout) {
  const { width, height, radius, slot } = layout;
  const shape = new THREE.Shape();
  roundedRectPath(
    shape,
    -width / 2 + CARD_BEVEL,
    -height / 2 + CARD_BEVEL,
    width - CARD_BEVEL * 2,
    height - CARD_BEVEL * 2,
    Math.max(radius - CARD_BEVEL, 0.005)
  );
  const hole = new THREE.Path();
  roundedRectPath(
    hole,
    -slot.width / 2 - CARD_BEVEL,
    slot.y - slot.height / 2 - CARD_BEVEL,
    slot.width + CARD_BEVEL * 2,
    slot.height + CARD_BEVEL * 2,
    slot.height / 2 + CARD_BEVEL
  );
  shape.holes.push(hole);

  const body = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_DEPTH,
    bevelEnabled: true,
    bevelThickness: CARD_BEVEL,
    bevelSize: CARD_BEVEL,
    bevelSegments: 5,
    curveSegments: 24,
  });
  body.translate(0, 0, -CARD_DEPTH / 2);

  const face = new THREE.ShapeGeometry(shape, 24);
  const pos = face.getAttribute('position');
  const uv = face.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + width / 2) / width, (pos.getY(i) + height / 2) / height);
  }
  uv.needsUpdate = true;
  return { body, face };
}

function buildClipGeometry(strapWidth) {
  const shape = new THREE.Shape();
  const w = strapWidth * 1.16;
  roundedRectPath(shape, -w / 2 + 0.014, -0.061, w - 0.028, 0.122, 0.024);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 6,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.01);
  return geo;
}

function buildStrapGeometry(samples) {
  const cols = STRAP_U.length;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(samples * cols * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(samples * cols * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(samples * cols * 2), 2));
  const indices = [];
  for (let r = 0; r < samples - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i = r * cols + c;
      indices.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1);
    }
  }
  geo.setIndex(indices);
  return geo;
}

function buildStudioEnv(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.035, 0.035, 0.04);
  const plane = new THREE.PlaneGeometry(1, 1);
  const mats = [];
  const addLight = (intensity, pos, scale, rotZ = 0) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(intensity, intensity, intensity),
      side: THREE.DoubleSide,
    });
    mats.push(mat);
    const mesh = new THREE.Mesh(plane, mat);
    mesh.position.set(...pos);
    mesh.scale.set(scale[0], scale[1], 1);
    mesh.lookAt(0, 0, 0);
    mesh.rotateZ(rotZ);
    scene.add(mesh);
  };
  addLight(2.6, [0, 4.5, 8], [9, 4]);
  addLight(6, [-5.5, 0.5, 7], [0.9, 14]);
  addLight(4, [5, -0.5, 8], [0.6, 14]);
  addLight(3.5, [0, -1, 9], [24, 0.35], Math.PI / 3);
  addLight(2.5, [1, 2.5, 9], [24, 0.2], Math.PI / 3);
  addLight(1.4, [0, 6, -6], [12, 4]);
  addLight(0.5, [0, -7, 1], [16, 6]);
  addLight(0.9, [8, 0, -2], [4, 10]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  plane.dispose();
  mats.forEach((m) => m.dispose());
  return rt;
}

function makeCanvasTexture(canvas, anisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildCardNormalMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const rng = mulberry32(7);
  const noise = Float32Array.from({ length: 16384 }, () => rng());
  const sample = (x, y) => {
    let acc = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        acc += noise[((y + dy + 128) % 128) * 128 + ((x + dx + 128) % 128)];
      }
    }
    return (acc / 9) * 1.6;
  };
  const img = ctx.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const gx = sample((x - 1 + 128) % 128, y) - sample((x + 1) % 128, y);
      const gy = sample(x, (y - 1 + 128) % 128) - sample(x, (y + 1) % 128);
      const len = Math.hypot(gx, gy, 1);
      const idx = (y * 128 + x) * 4;
      img.data[idx] = ((gx / len) * 0.5 + 0.5) * 255;
      img.data[idx + 1] = ((gy / len) * 0.5 + 0.5) * 255;
      img.data[idx + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 7);
  return tex;
}

function buildFabricNormalMap() {
  const rng = mulberry32(19);
  const noise = Float32Array.from({ length: 16384 }, () => rng());
  const dome = (u) => Math.sqrt(Math.max(0, 1 - 4 * u * u));
  const weave = (x, y) => {
    const wx = ((x % 128) + 128) % 128;
    const wy = ((y % 128) + 128) % 128;
    const u = (wx / 128) * 8;
    const v = (wy / 128) * 8;
    const cu = Math.floor(u);
    const cv = Math.floor(v);
    const fu = u - cu - 0.5;
    const fv = v - cv - 0.5;
    const over = (cu + cv) % 2 === 0;
    const a = dome(fu) * (0.55 + 0.45 * Math.cos(fv * Math.PI * (over ? 1 : 0.6)));
    const b = dome(fv) * (0.55 + 0.45 * Math.cos(fu * Math.PI * (over ? 0.6 : 1)));
    return (over ? Math.max(a, b * 0.7) : Math.max(b, a * 0.7)) + noise[wy * 128 + wx] * 0.08;
  };
  const data = new Uint8Array(65536);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const gx = (weave(x - 1, y) - weave(x + 1, y)) * 1.6;
      const gy = (weave(x, y - 1) - weave(x, y + 1)) * 1.6;
      const len = Math.hypot(gx, gy, 1);
      const idx = (y * 128 + x) * 4;
      data[idx] = ((gx / len) * 0.5 + 0.5) * 255;
      data[idx + 1] = ((gy / len) * 0.5 + 0.5) * 255;
      data[idx + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, 128, 128);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function drawFitted(ctx, img, w, h, fit) {
  const scale = (fit === 'contain' ? Math.min : Math.max)(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function renderCardFace(canvas, img, color, fit, padding) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = rgbaStr(color);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (img) {
    const px = canvas.width * padding;
    const py = canvas.height * padding;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, canvas.width - px * 2, canvas.height - py * 2);
    ctx.clip();
    ctx.translate(px, py);
    drawFitted(ctx, img, canvas.width - px * 2, canvas.height - py * 2, fit);
    ctx.restore();
  }
}

function renderStrapTexture(canvas, img, color) {
  const h = img ? Math.max(64, Math.round((img.width / img.height) * 192)) : 384;
  canvas.width = 192;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return h / 192;
  ctx.fillStyle = rgbaStr(color);
  ctx.fillRect(0, 0, 192, h);
  if (img) {
    ctx.save();
    ctx.translate(192, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, 0, 0, h, 192);
    ctx.restore();
    return h / 192;
  }
  const stitch = luminance(color) > 0.5 ? [0, 0, 0] : [1, 1, 1];
  ctx.fillStyle = rgbaStr(stitch, 0.05);
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, 192, 1);
  ctx.fillStyle = rgbaStr(stitch, 0.2);
  for (let y = 0; y < h; y += 14) {
    ctx.fillRect(192 * 0.075, y, 2, 8);
    ctx.fillRect(192 * 0.925 - 2, y, 2, 8);
  }
  return h / 192;
}

// Physics state & helpers
function createPhysicsState() {
  const mkNodes = () => Array.from({ length: SEGMENTS + 1 }, () => new THREE.Vector3());
  return {
    nodes: mkNodes(),
    previous: mkNodes(),
    velocities: mkNodes(),
    lengths: new Float64Array(SEGMENTS),
    impulses: new Float64Array(SEGMENTS),
    rest: 1,
    anchor: new THREE.Vector3(),
    body: {
      position: new THREE.Vector3(),
      previous: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(),
      previousQuaternion: new THREE.Quaternion(),
      angular: new THREE.Vector3(),
      mass: 1,
      inverseInertia: new THREE.Vector3(1, 1, 1),
      hang: new THREE.Vector3(),
    },
    grab: null,
    turn: 0,
    twist: 0,
    twistRaw: 0,
    calm: 0,
  };
}

const TMP = {
  a: new THREE.Vector3(),
  b: new THREE.Vector3(),
  c: new THREE.Vector3(),
  d: new THREE.Vector3(),
  e: new THREE.Vector3(),
  f: new THREE.Vector3(),
  g: new THREE.Vector3(),
  pin: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  r: new THREE.Quaternion(),
};

function applyInverseInertiaWorld(body, v, out) {
  TMP.r.copy(body.quaternion).invert();
  out.copy(v).applyQuaternion(TMP.r);
  out.set(
    out.x * body.inverseInertia.x,
    out.y * body.inverseInertia.y,
    out.z * body.inverseInertia.z
  );
  return out.applyQuaternion(body.quaternion);
}

function integrateQuat(q, w) {
  const { x, y, z, w: qw } = q;
  q.x += 0.5 * (w.x * qw + w.y * z - w.z * y);
  q.y += 0.5 * (w.y * qw + w.z * x - w.x * z);
  q.z += 0.5 * (w.z * qw + w.x * y - w.y * x);
  q.w += 0.5 * (-w.x * x - w.y * y - w.z * z);
  q.normalize();
}

function pointEffectiveInvMass(body, r, dir) {
  const rxn = TMP.c.crossVectors(r, dir);
  return 1 / body.mass + rxn.dot(applyInverseInertiaWorld(body, rxn, TMP.d));
}

function applyBodyImpulse(body, r, impulse) {
  body.position.addScaledVector(impulse, 1 / body.mass);
  integrateQuat(
    body.quaternion,
    applyInverseInertiaWorld(body, TMP.e.crossVectors(r, impulse), TMP.f)
  );
}

function solveRopeSegment(sim, idx, dt, params) {
  const { nodes, body } = sim;
  const p0 = nodes[idx];
  const w0 = idx === 0 ? 0 : NODE_INV_MASS;
  const isEnd = idx === SEGMENTS - 1;
  const rLocal = TMP.g;
  let p1 = nodes[idx + 1];

  if (isEnd) {
    rLocal.copy(body.hang).applyQuaternion(body.quaternion);
    p1 = TMP.b.copy(body.position).add(rLocal);
  }

  const diff = TMP.a.subVectors(p1, p0);
  const dist = diff.length();
  const stretch = dist - sim.rest;
  if (stretch <= 0 || dist < 1e-9) return;

  const dir = diff.divideScalar(dist);
  const w1 = isEnd ? pointEffectiveInvMass(body, rLocal, dir) : NODE_INV_MASS;
  const vel = (dist - sim.lengths[idx]) / dt;
  const force =
    params.hold * Math.tanh((params.stiffness * stretch) / params.hold) +
    params.spring * stretch +
    params.bandDamping * Math.max(0, vel);
  const maxImp = force * dt * dt - sim.impulses[idx];
  if (maxImp <= 0) return;

  const imp = Math.min(stretch / (w0 + w1), maxImp);
  sim.impulses[idx] += imp;
  if (w0) p0.addScaledVector(dir, imp * w0);
  if (isEnd) applyBodyImpulse(body, rLocal, dir.multiplyScalar(-imp));
  else p1.addScaledVector(dir, -imp * w1);
}

function solveGrab(body, grab, target) {
  const r = TMP.g.copy(grab.local).applyQuaternion(body.quaternion);
  const err = TMP.a.copy(target).sub(body.position).sub(r);
  const dist = err.length();
  if (dist < 1e-9) return;
  const dir = err.divideScalar(dist);
  const imp = dist / pointEffectiveInvMass(body, r, dir);
  applyBodyImpulse(body, r, dir.multiplyScalar(imp));
}

function resetSim(sim, layout, withSwingIntro) {
  const { nodes, previous, velocities, body, anchor } = sim;
  nodes[0].copy(anchor);
  for (let i = 1; i <= SEGMENTS; i++) {
    nodes[i].copy(nodes[i - 1]);
    if (withSwingIntro) nodes[i].x += sim.rest;
    else nodes[i].y -= sim.rest;
  }
  body.quaternion.identity();
  if (withSwingIntro) {
    body.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  }
  body.hang.set(0, layout.hangY, 0);
  const hangWorld = TMP.a.copy(body.hang).applyQuaternion(body.quaternion);
  body.position.copy(nodes[SEGMENTS]).sub(hangWorld);
  body.previous.copy(body.position);
  body.previousQuaternion.copy(body.quaternion);
  body.velocity.set(0, 0, 0);
  body.angular.set(0, 0, 0);
  if (withSwingIntro) {
    body.velocity.set(-4.5, -1.5, 0);
    body.angular.z = -5.5;
  }
  for (let i = 0; i <= SEGMENTS; i++) {
    previous[i].copy(nodes[i]);
    velocities[i].set(0, 0, 0);
  }
  sim.lengths.fill(sim.rest);
  sim.turn = 0;
  sim.twist = 0;
  sim.twistRaw = 0;
  sim.calm = 0;
}

function configureBody(sim, layout, totalStrapLen) {
  sim.rest = totalStrapLen / SEGMENTS;
  const { width, height } = layout;
  const body = sim.body;
  const thickness = 0.032;
  body.mass = 1;
  body.inverseInertia.set(
    12 / (height * height + thickness * thickness),
    12 / (width * width + thickness * thickness),
    12 / (width * width + height * height)
  );
  body.hang.set(0, layout.hangY, 0);
}

function stepSim(sim, dt, params, elapsed) {
  const steps = Math.max(1, Math.ceil(dt / SUBSTEP - 1e-6));
  const h = dt / steps;
  const { nodes, previous, velocities, body } = sim;
  const windX = params.breeze * (Math.sin(elapsed * 0.53) * 0.7 + Math.sin(elapsed * 1.31 + 1.7) * 0.3) * 3;
  const windZ = params.breeze * Math.sin(elapsed * 0.37 + 0.6) * 2;
  const grab = sim.grab;
  const pin = TMP.pin;
  const nodeDrag = Math.exp(-params.nodeDrag * h);
  const linDrag = Math.exp(-params.linearDrag * h);
  const angDrag = Math.exp(-params.angularDrag * h);

  for (let s = 0; s < steps; s++) {
    for (let i = 1; i < SEGMENTS; i++) {
      const v = velocities[i];
      v.y -= params.gravity * h;
      v.x += windX * h;
      v.z += windZ * h;
      previous[i].copy(nodes[i]);
      nodes[i].addScaledVector(v, h);
    }

    body.previous.copy(body.position);
    body.previousQuaternion.copy(body.quaternion);
    const q = body.quaternion;

    if (grab) {
      const dq = TMP.q.copy(grab.rotation).multiply(TMP.r.copy(q).invert());
      if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
      const torque = TMP.a.set(dq.x, dq.y, dq.z).multiplyScalar(2 * params.grip);
      torque.addScaledVector(body.angular, -params.gripDamping);
      body.angular.addScaledVector(applyInverseInertiaWorld(body, torque, TMP.b), h);
    }

    const up = TMP.a.set(0, 1, 0).applyQuaternion(q);
    const refZ = TMP.b.set(-up.x * up.z, -up.y * up.z, 1 - up.z * up.z);
    if (refZ.lengthSq() > 0.001) {
      const fwd = TMP.d.set(0, 0, 1).applyQuaternion(q);
      const ang = Math.atan2(TMP.e.crossVectors(refZ, fwd).dot(up), refZ.dot(fwd));
      let delta = ang - sim.twistRaw;
      if (delta > Math.PI) delta -= Math.PI * 2;
      else if (delta < -Math.PI) delta += Math.PI * 2;
      sim.twist += delta;
      sim.twistRaw = ang;
    }

    if (!grab) {
      const spin = body.angular.dot(up);
      body.angular.addScaledVector(up, (params.twist * (sim.turn - sim.twist) - params.twistDamping * spin) * h);
    }

    body.velocity.y -= params.gravity * h;
    body.velocity.x += windX * 0.35 * h;
    body.velocity.z += windZ * 0.35 * h;
    body.position.addScaledVector(body.velocity, h);
    integrateQuat(body.quaternion, TMP.f.copy(body.angular).multiplyScalar(h));

    sim.impulses.fill(0);
    if (grab) pin.lerpVectors(grab.from, grab.target, (s + 1) / steps);

    for (let it = 0; it < SOLVER_ITERS; it++) {
      for (let i = 0; i < SEGMENTS; i++) solveRopeSegment(sim, i, h, params);
      if (grab) solveGrab(body, grab, pin);
    }

    for (let i = 1; i < SEGMENTS; i++) {
      const v = velocities[i].subVectors(nodes[i], previous[i]).divideScalar(h).multiplyScalar(nodeDrag);
      v.multiplyScalar(1 / (1 + params.nodeAir * v.length() * h));
    }

    body.velocity.subVectors(body.position, body.previous).divideScalar(h);
    const dq = TMP.q.copy(body.previousQuaternion).invert().premultiply(body.quaternion);
    body.angular.set(dq.x, dq.y, dq.z).multiplyScalar((2 / h) * (dq.w < 0 ? -1 : 1));

    const normal = TMP.a.set(0, 0, 1).applyQuaternion(body.quaternion);
    const vNorm = body.velocity.dot(normal);
    const vTan = TMP.b.copy(body.velocity).addScaledVector(normal, -vNorm);
    vTan.multiplyScalar(1 / (1 + params.air * vTan.length() * h));
    body.velocity
      .copy(vTan)
      .addScaledVector(normal, vNorm / (1 + params.broadside * Math.abs(vNorm) * h))
      .multiplyScalar(linDrag);
    body.angular.multiplyScalar(angDrag / (1 + params.spinAir * body.angular.length() * h));

    if (body.velocity.lengthSq() > 3600) body.velocity.setLength(60);
    if (body.angular.lengthSq() > 1600) body.angular.setLength(40);

    nodes[SEGMENTS].copy(body.hang).applyQuaternion(body.quaternion).add(body.position);
    for (let i = 0; i < SEGMENTS; i++) sim.lengths[i] = nodes[i].distanceTo(nodes[i + 1]);
  }

  if (grab) grab.from.copy(grab.target);

  let energy = body.velocity.lengthSq() + body.angular.lengthSq() * 0.3;
  for (let i = 1; i < SEGMENTS; i++) energy += velocities[i].lengthSq() * 0.05;
  sim.calm = energy < 2e-4 ? sim.calm + dt : 0;
}

export default function Lanyard({
  frontImage,
  backImage,
  imageFit = 'cover',
  imagePadding = 0,
  cardColor = '#ffffff',
  orientation = 'portrait',
  finish = 'glossy',
  cornerRadius = 0.3,
  size = 0.6,
  anchor = 'center',
  strapLength = 0.5,
  strapImage,
  strapColor = '#111111',
  strapWidth = 0.65,
  metal = 'silver',
  gravity = 1,
  damping = 0.5,
  elasticity = 0.5,
  breeze = 0.5,
  interactive = true,
  autoFlip = false,
  intro = true,
  className = '',
  style,
}) {
  const hostRef = useRef(null);
  const propsRef = useRef(null);
  const syncRef = useRef(null);

  propsRef.current = {
    frontImage,
    backImage,
    imageFit: imageFit === 'contain' ? 'contain' : 'cover',
    imagePadding: clamp(imagePadding, 0, 0.45),
    cardColor,
    orientation: orientation === 'landscape' ? 'landscape' : 'portrait',
    finish,
    cornerRadius,
    size,
    anchor,
    strapLength,
    strapImage,
    strapColor,
    strapWidth,
    metal,
    gravity,
    damping,
    elasticity,
    breeze,
    interactive,
    autoFlip,
    intro,
  };

  useEffect(() => {
    syncRef.current?.();
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;

    const canvas = renderer.domElement;
    canvas.className = 'lanyard-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    const envRT = buildStudioEnv(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 200);
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(-2.5, 4, 6);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.35);
    fillLight.position.set(3, -1, 4);
    scene.add(keyLight, fillLight);

    const imgCache = new Map();
    const loadedImgs = { front: null, back: null, strap: null };

    const frontCanvas = document.createElement('canvas');
    const backCanvas = document.createElement('canvas');
    const strapCanvas = document.createElement('canvas');
    const frontTex = makeCanvasTexture(frontCanvas, maxAniso);
    const backTex = makeCanvasTexture(backCanvas, maxAniso);
    const strapTex = makeCanvasTexture(strapCanvas, maxAniso);
    strapTex.wrapS = THREE.ClampToEdgeWrapping;
    strapTex.wrapT = THREE.RepeatWrapping;

    const cardNormal = buildCardNormalMap();
    const fabricNormal = buildFabricNormalMap();

    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      normalMap: cardNormal,
      normalScale: new THREE.Vector2(0.06, 0.06),
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      normalMap: cardNormal,
      normalScale: new THREE.Vector2(0.06, 0.06),
    });
    const bodyMat = new THREE.MeshPhysicalMaterial();
    const metalMat = new THREE.MeshStandardMaterial({ metalness: 1 });
    const strapMat = new THREE.MeshPhysicalMaterial({
      map: strapTex,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.68,
      sheen: 1,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0.32, 0.32, 0.34),
      side: THREE.DoubleSide,
    });

    const cardGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(undefined, bodyMat);
    const frontMesh = new THREE.Mesh(undefined, frontMat);
    const backMesh = new THREE.Mesh(undefined, backMat);
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(RING_RADIUS, RING_TUBE, 18, 72), metalMat);
    ringMesh.rotation.y = Math.PI / 2 - 0.7;
    cardGroup.add(bodyMesh, frontMesh, backMesh, ringMesh);
    rootGroup.add(cardGroup);

    const strapGeo = buildStrapGeometry(STRAP_SAMPLES);
    const strapMesh = new THREE.Mesh(strapGeo, strapMat);
    strapMesh.frustumCulled = false;
    rootGroup.add(strapMesh);

    const clipGroup = new THREE.Group();
    const clipPlate = new THREE.Mesh(buildClipGeometry(BASE_STRAP_WIDTH), metalMat);
    clipPlate.position.y = 0.107;
    const clipRing = new THREE.Mesh(new THREE.TorusGeometry(CLIP_RING_RADIUS, 0.0105, 14, 40), metalMat);
    clipGroup.add(clipPlate, clipRing);
    rootGroup.add(clipGroup);

    const sim = createPhysicsState();
    const curvePts = [];
    const extA = new THREE.Vector3();
    const extB = new THREE.Vector3();
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal');

    const viewport = { width: 1, height: 1 };
    let layout = computeCardLayout('portrait', 0.3);
    let cache = {};
    let curStrapW = BASE_STRAP_WIDTH;
    let strapAspect = 2;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let introStart = null;
    let introSlideX = 0;
    let nextAutoFlip = 6 + Math.random() * 6;
    let autoFlipping = false;
    let inView = true;
    let alive = true;
    let initialized = false;
    let hovering = false;
    let clickCandidate = null;
    let loadSeq = 0;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const redrawCardFaces = () => {
      const p = propsRef.current;
      const col = parseCssColor(p.cardColor, [1, 1, 1]);
      const w = TEX_WIDTH;
      const h = Math.round((TEX_WIDTH * layout.height) / layout.width);
      if (frontCanvas.width !== w || frontCanvas.height !== h) {
        frontCanvas.width = w;
        frontCanvas.height = h;
        backCanvas.width = w;
        backCanvas.height = h;
        frontTex.dispose();
        backTex.dispose();
      }
      renderCardFace(frontCanvas, loadedImgs.front, col, p.imageFit, p.imagePadding);
      renderCardFace(backCanvas, loadedImgs.back || loadedImgs.front, col, p.imageFit, p.imagePadding);
      frontTex.needsUpdate = true;
      backTex.needsUpdate = true;
      wake();
    };

    const redrawStrap = () => {
      const p = propsRef.current;
      strapAspect = renderStrapTexture(strapCanvas, loadedImgs.strap, parseCssColor(p.strapColor, [0.07, 0.07, 0.07]));
      fabricNormal.repeat.set(2, 2 * strapAspect);
      strapTex.dispose();
      strapTex.needsUpdate = true;
      wake();
    };

    const updateFraming = () => {
      const p = propsRef.current;
      const aspect = viewport.width / viewport.height;
      let visH = layout.height / clamp(p.size, 0.15, 0.9);
      const minW = layout.width / 0.72;
      if (visH * aspect < minW) visH = minW / aspect;
      const visW = visH * aspect;

      camera.aspect = aspect;
      camera.position.set(0, 0, visH / 2 / Math.tan((CAMERA_FOV * Math.PI) / 360));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      const anchorX = ((ANCHORS[p.anchor] ?? 0.5) - 0.5) * visW;
      if (!initialized && p.intro && !reducedMotion) {
        introSlideX = visW * 1.15;
        rootGroup.position.x = introSlideX;
      }
      const topY = visH / 2 + 0.05;
      const cardHangY = visH / 2 - visH * lerp(0.12, 0.42, clamp(p.strapLength, 0, 1)) + (layout.hangY - layout.height / 2);
      sim.anchor.set(anchorX, topY, 0);
      configureBody(sim, layout, topY - cardHangY);
      sim.nodes[0].copy(sim.anchor);
      sim.previous[0].copy(sim.anchor);
    };

    const syncProps = () => {
      const p = propsRef.current;
      if (p.intro && !cache.intro && !reducedMotion) {
        initialized = false;
        introStart = null;
      }
      const layoutKey = `${p.orientation}|${p.cornerRadius}`;
      if (layoutKey !== cache.layoutKey) {
        layout = computeCardLayout(p.orientation, p.cornerRadius);
        const geos = buildCardGeometries(layout);
        bodyMesh.geometry.dispose();
        frontMesh.geometry.dispose();
        backMesh.geometry.dispose();
        bodyMesh.geometry = geos.body;
        frontMesh.geometry = geos.face;
        backMesh.geometry = geos.face.clone();
        frontMesh.position.z = 0.0166;
        backMesh.rotation.y = Math.PI;
        backMesh.position.z = -0.0166;
        ringMesh.position.set(0, layout.ringY, 0);
        cache.framingKey = '';
      }
      const framingKey = `${layoutKey}|${p.size}|${p.anchor}|${p.strapLength}|${p.intro}|${viewport.width}|${viewport.height}`;
      if (framingKey !== cache.framingKey) {
        updateFraming();
        if (initialized) {
          if (layoutKey !== cache.layoutKey) resetSim(sim, layout, false);
        } else {
          resetSim(sim, layout, p.intro && !reducedMotion);
          initialized = true;
        }
      }
      const imgKey = `${p.frontImage}|${p.backImage}|${p.strapImage}`;
      if (imgKey !== cache.imgKey) {
        const seq = ++loadSeq;
        Promise.all([
          loadImage(imgCache, p.frontImage),
          loadImage(imgCache, p.backImage),
          loadImage(imgCache, p.strapImage),
        ]).then(([f, b, s]) => {
          if (alive && seq === loadSeq) {
            loadedImgs.front = f;
            loadedImgs.back = b;
            loadedImgs.strap = s;
            redrawCardFaces();
            redrawStrap();
          }
        });
      }
      const faceKey = `${layoutKey}|${p.cardColor}|${p.imageFit}|${p.imagePadding}`;
      if (faceKey !== cache.faceKey) redrawCardFaces();
      if (p.strapColor !== cache.strapColor) redrawStrap();

      const fin = FINISHES[p.finish] || FINISHES.glossy;
      const col = parseCssColor(p.cardColor, [1, 1, 1]);
      [frontMat, backMat].forEach((m) => {
        m.roughness = fin.roughness;
        m.metalness = fin.metalness;
        m.clearcoat = fin.clearcoat;
        m.clearcoatRoughness = fin.clearcoatRoughness;
        m.anisotropy = fin.anisotropy;
      });
      bodyMat.color.setRGB(col[0] * 0.92, col[1] * 0.92, col[2] * 0.92, THREE.SRGBColorSpace);
      bodyMat.roughness = Math.min(fin.roughness, 0.35);
      bodyMat.metalness = fin.metalness;
      bodyMat.clearcoat = 1;
      bodyMat.clearcoatRoughness = 0.08;

      const met = METALS[p.metal] || METALS.silver;
      metalMat.color.set(met.color);
      metalMat.roughness = met.roughness;

      curStrapW = BASE_STRAP_WIDTH * clamp(p.strapWidth, 0.4, 2);
      if (curStrapW !== cache.strapScale) {
        clipPlate.geometry.dispose();
        clipPlate.geometry = buildClipGeometry(curStrapW);
      }
      canvas.style.touchAction = p.interactive ? 'pan-y' : 'auto';
      cache = {
        layoutKey,
        framingKey,
        imgKey,
        faceKey,
        strapColor: p.strapColor,
        strapScale: curStrapW,
        intro: p.intro,
      };
      wake();
    };

    const sampledPts = Array.from({ length: STRAP_SAMPLES }, () => new THREE.Vector3());
    const sideVecs = Array.from({ length: STRAP_SAMPLES }, () => new THREE.Vector3());
    const profileCosSin = STRAP_PROFILE_ANGLES.map((a) => [Math.cos(a), Math.sin(a)]);
    const M = {
      tangent: new THREE.Vector3(),
      toCam: new THREE.Vector3(),
      basis: new THREE.Matrix4(),
      up: new THREE.Vector3(),
      across: new THREE.Vector3(),
      facing: new THREE.Vector3(),
      end: new THREE.Vector3(),
    };

    const updateStrapMesh = () => {
      const endPt = sim.nodes[SEGMENTS];
      const clipOffset = 0.236;
      let lastIdx = SEGMENTS - 1;
      while (lastIdx > 0 && sim.nodes[lastIdx].distanceTo(endPt) < clipOffset * 1.1) lastIdx--;
      const up = M.up.subVectors(sim.nodes[lastIdx], endPt);
      if (up.lengthSq() < 1e-8) up.set(0, 1, 0).applyQuaternion(sim.body.quaternion);
      up.normalize();

      extA.copy(endPt).addScaledVector(up, clipOffset);
      extB.copy(endPt).addScaledVector(up, 0.0885);

      curvePts.length = 0;
      for (let i = 0; i <= lastIdx; i++) curvePts.push(sim.nodes[i]);
      curvePts.push(extA, extB);
      curve.updateArcLengths();

      for (let i = 0; i < STRAP_SAMPLES; i++) {
        curve.getPointAt(i / (STRAP_SAMPLES - 1), sampledPts[i]);
      }

      const curveLen = curve.getLength();
      const twistEndT = 1 - extA.distanceTo(extB) / Math.max(curveLen, 0.001);
      const posAttr = strapGeo.getAttribute('position');
      const normAttr = strapGeo.getAttribute('normal');
      const uvAttr = strapGeo.getAttribute('uv');
      const cols = STRAP_U.length;
      const restLen = sim.rest * SEGMENTS;
      const uvScale = restLen / (curStrapW * strapAspect);
      const width = curStrapW / Math.max(1, curveLen / Math.max(restLen, 0.001)) ** 0.35;

      const { tangent, toCam, across, facing } = M;
      for (let i = 0; i < STRAP_SAMPLES; i++) {
        tangent.subVectors(
          sampledPts[Math.min(STRAP_SAMPLES - 1, i + 1)],
          sampledPts[Math.max(0, i - 1)]
        );
        if (tangent.lengthSq() < 1e-12) tangent.set(0, -1, 0);
        tangent.normalize();
        toCam.subVectors(camera.position, sampledPts[i]).normalize();

        const side = sideVecs[i].crossVectors(toCam, tangent);
        if (side.lengthSq() < 1e-10) side.copy(i > 0 ? sideVecs[i - 1] : TMP.a.set(1, 0, 0));
        side.normalize();
        if (i > 0 && side.dot(sideVecs[i - 1]) < 0) side.negate();

        const twistAngle = -sim.twist * Math.min(1, i / (STRAP_SAMPLES - 1) / twistEndT) ** 1.3;
        facing.crossVectors(tangent, side);
        across.copy(side).multiplyScalar(Math.cos(twistAngle)).addScaledVector(facing, Math.sin(twistAngle));
        facing.crossVectors(tangent, across);

        const pt = sampledPts[i];
        const vCoord = (1 - i / (STRAP_SAMPLES - 1)) * uvScale;
        for (let c = 0; c < cols; c++) {
          const idx = i * cols + c;
          const off = (STRAP_U[c] - 0.5) * width;
          const [cs, sn] = profileCosSin[c];
          posAttr.setXYZ(idx, pt.x + across.x * off, pt.y + across.y * off, pt.z + across.z * off);
          normAttr.setXYZ(
            idx,
            facing.x * cs + across.x * sn,
            facing.y * cs + across.y * sn,
            facing.z * cs + across.z * sn
          );
          uvAttr.setXY(idx, STRAP_U[c], vCoord);
        }
      }

      M.end.copy(across);
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;

      across.copy(M.end).addScaledVector(up, -M.end.dot(up)).normalize();
      facing.crossVectors(across, up).normalize();
      M.basis.makeBasis(across, up, facing);
      clipGroup.quaternion.setFromRotationMatrix(M.basis);
      clipGroup.position.copy(endPt);
    };

    const renderFrame = () => {
      cardGroup.position.copy(sim.body.position);
      cardGroup.quaternion.copy(sim.body.quaternion);
      updateStrapMesh();
      renderer.render(scene, camera);
    };

    const getSimParams = () => {
      const p = propsRef.current;
      const g = 40 * clamp(p.gravity, 0, 3);
      const base = Math.max(g, 20);
      const el = clamp(p.elasticity, 0, 1);
      const dm = clamp(p.damping, 0, 1);
      return {
        gravity: g,
        hold: base * lerp(2.2, 5.5, el),
        stiffness: base * 10 * SEGMENTS,
        spring: base * lerp(0.1, 0.4, el) * SEGMENTS,
        bandDamping: base * lerp(0.3, 0.08, el) * SEGMENTS,
        linearDrag: 0.25 * 16 ** dm,
        angularDrag: 0.5 * 12 ** dm,
        air: 0.15,
        broadside: 0.5,
        spinAir: 0.03,
        nodeDrag: 2,
        nodeAir: 0.2,
        twist: 30,
        twistDamping: 3,
        grip: 40,
        gripDamping: 6,
        breeze: reducedMotion ? 0 : clamp(p.breeze, 0, 1),
      };
    };

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const setRay = (ev) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
    };

    const pickCard = () => {
      cardGroup.updateMatrixWorld();
      return raycaster.intersectObjects([bodyMesh, frontMesh, backMesh], false)[0] || null;
    };

    const setCursor = (c) => {
      if (canvas.style.cursor !== c) canvas.style.cursor = c;
    };

    const flipCard = (hitPoint, impulse = FLIP_IMPULSE) => {
      const body = sim.body;
      const up = TMP.a.set(0, 1, 0).applyQuaternion(body.quaternion);
      let dir = sim.turn > 0 ? -1 : 1;
      if (sim.turn === 0) {
        const viewDir = TMP.c.subVectors(hitPoint, camera.position).normalize();
        dir = TMP.b.subVectors(hitPoint, body.position).cross(viewDir).dot(up) < 0 ? -1 : 1;
      }
      sim.turn = sim.turn === 0 ? Math.PI * dir : 0;
      body.angular.addScaledVector(up, impulse * dir);
    };

    const tick = (now) => {
      rafId = 0;
      if (!alive) return;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      if (introSlideX > 0) {
        if (introStart === null) introStart = now;
        const t = clamp((now - introStart) / 100, 0, 1);
        const eased = 1 - (1 - t) ** 3;
        rootGroup.position.x = introSlideX * (1 - eased);
        if (t === 1) introSlideX = 0;
      }

      const params = getSimParams();
      if (propsRef.current.autoFlip && !reducedMotion && !sim.grab) {
        if (autoFlipping && sim.twist * Math.sign(sim.turn) >= Math.PI * 0.85) {
          autoFlipping = false;
          flipCard(sim.body.position, 3.5);
          nextAutoFlip = elapsed + 8 + Math.random() * 12;
        } else if (!autoFlipping && sim.turn === 0 && elapsed >= nextAutoFlip) {
          flipCard(sim.body.position, 3.5);
          autoFlipping = sim.turn !== 0;
        }
      }

      stepSim(sim, dt, params, elapsed);
      const b = sim.body;
      if (!Number.isFinite(b.position.x + b.position.y + b.position.z + b.quaternion.w)) {
        sim.grab = null;
        resetSim(sim, layout, false);
      }

      renderFrame();

      const keepAutoFlip = propsRef.current.autoFlip && !reducedMotion;
      const asleep = sim.calm > 1.2 && !sim.grab && params.breeze === 0 && !keepAutoFlip;
      if (inView && !asleep) rafId = requestAnimationFrame(tick);
    };

    function wake() {
      if (!rafId && inView && alive) {
        sim.calm = 0;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    const onDown = (e) => {
      if (!propsRef.current.interactive || e.button > 0) return;
      setRay(e);
      const hit = pickCard();
      if (hit) {
        sim.grab = {
          local: hit.point.clone().sub(sim.body.position).applyQuaternion(sim.body.quaternion.clone().invert()),
          rotation: sim.body.quaternion.clone(),
          reach: hit.distance,
          from: hit.point.clone(),
          target: hit.point.clone(),
        };
        clickCandidate = { x: e.clientX, y: e.clientY, time: performance.now(), point: hit.point.clone() };
        canvas.setPointerCapture?.(e.pointerId);
        setCursor('grabbing');
        e.preventDefault();
        wake();
      }
    };

    const onMove = (e) => {
      if (!propsRef.current.interactive) return;
      setRay(e);
      if (sim.grab) {
        if (clickCandidate && Math.hypot(e.clientX - clickCandidate.x, e.clientY - clickCandidate.y) > 6) {
          clickCandidate = null;
        }
        raycaster.ray.at(sim.grab.reach, sim.grab.target);
        wake();
      } else if (e.pointerType !== 'touch') {
        hovering = !!pickCard();
        setCursor(hovering ? 'grab' : '');
      }
    };

    const onUp = (e) => {
      if (!sim.grab) return;
      sim.grab = null;
      if (clickCandidate && e.type === 'pointerup' && performance.now() - clickCandidate.time < 450) {
        flipCard(clickCandidate.point);
      }
      clickCandidate = null;
      canvas.releasePointerCapture?.(e.pointerId);
      setCursor(hovering && e.pointerType !== 'touch' ? 'grab' : '');
      wake();
    };

    const onTouchStart = (e) => {
      if (propsRef.current.interactive && e.touches.length === 1) {
        setRay(e.touches[0]);
        if (pickCard()) e.preventDefault();
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });

    const onResize = () => {
      viewport.width = Math.max(1, host.clientWidth);
      viewport.height = Math.max(1, host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(viewport.width, viewport.height, false);
      syncProps();
      renderFrame();
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) wake();
    });
    io.observe(host);

    const onVis = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener('visibilitychange', onVis);

    syncRef.current = syncProps;
    onResize();

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      syncRef.current = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('lostpointercapture', onUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      [bodyMesh, frontMesh, backMesh, ringMesh, clipPlate, clipRing, strapMesh].forEach((m) =>
        m.geometry?.dispose()
      );
      [frontMat, backMat, bodyMat, metalMat, strapMat].forEach((m) => m.dispose());
      [frontTex, backTex, strapTex, cardNormal, fabricNormal].forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, []);

  return <div ref={hostRef} className={`lanyard ${className}`.trim()} style={style} />;
}
