// The room: shell, furniture and clutter. Metres. TV wall is -z, door and saucer on -x, concrete ledge on +x.
import * as THREE from 'three';
import { Kit, canvasTexture, loft, rng } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { art, BOXES, SPRITES } from './art.js';
import { buildGuitars } from './guitars.js';

export const ROOM = { xl: -1.45, xr: 1.95, z0: -2.0, z1: 2.2, h: 2.75 };
/** Where the saucer hangs: the middle of its disc, on the left wall. */
export const UFO = { y: 2.4, z: 1.42 };
/** Opening in the right-hand wall, over the ledge. */
export const WINDOW = { z: 1.17, y: 1.6, w: 1.1, h: 1.2 };
export const TV = { w: 1.22, h: 0.686, pos: [0, 1.545, -1.9] };
export const LAPTOP = { w: 0.33, h: 0.206 };
export const LEDGE = { x: 1.47, h: 0.72 };
/** The sofa's chaise: its left edge and how far it reaches into the room. */
export const CHAISE = { x: 0.71, z: 0.22 };
export const TOWER = { x: -0.82, z: -1.86, y: 1.222 };
export const SPEAKERS = [[-0.24, 0.05], [0.84, -0.05]]; // [x, how far forward]
export const ASTRONAUT = [1.62, 0.72, -1.36];
const { xl: XL, xr: XR, z0: Z0, z1: Z1, h: H } = ROOM;
const PI = Math.PI;

const std = (o) => new THREE.MeshStandardMaterial(o);
const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o;
};

// ------------------------------------------------------------------ surfaces

function plaster() {
  return canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 2600; i++) {
      const v = 128 + (r() - 0.5) * 46, s = 4 + r() * 26;
      c.fillStyle = `rgba(${v},${v},${v},.16)`; c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (0.2 + r() * 0.5), r() * 3, 0, 7); c.fill();
    }
  }, { srgb: false, repeat: [2.4, 1.6] });
}

/** Whitewashed wood-effect planks, scuffed. */
function planks() {
  return canvasTexture(1024, 1024, (c, w, h) => {
    const r = rng(12); c.fillStyle = '#8d8478'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = -1; j < 2; j++) {
      const x = i * 256, y = j * 680 + (i % 2) * 340 + 20, t = 186 + r() * 22; c.save(); c.beginPath(); c.rect(x + 2, y + 2, 252, 676); c.clip(); c.fillStyle = `rgb(${t},${t - 8},${t - 22})`; c.fillRect(x, y, 256, 680);
      for (let q = 0; q < 90; q++) { const gx = x + r() * 256; c.strokeStyle = `rgba(${r() > 0.5 ? '120,106,90' : '232,226,212'},${0.05 + r() * 0.22})`; c.lineWidth = 0.6 + r() * 2.4; c.beginPath(); c.moveTo(gx, y); c.bezierCurveTo(gx + (r() - 0.5) * 26, y + 220, gx + (r() - 0.5) * 26, y + 440, gx + (r() - 0.5) * 14, y + 680); c.stroke(); }
      c.restore();
    }
    for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(70,58,48,${r() * 0.22})`; c.beginPath(); c.arc(r() * w, r() * h, 0.6 + r() * 2.4, 0, 7); c.fill(); }
  }, { repeat: [3.4, 4.2] });
}

function concrete() {
  return canvasTexture(256, 1024, (c, w, h) => {
    const r = rng(8); c.fillStyle = '#a89d8d'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const v = 130 + r() * 70; c.fillStyle = `rgba(${v},${v - 8},${v - 22},${r() * 0.3})`; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 22, 1 + r() * 12, r() * 3, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(60,50,42,.5)'; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.lineWidth = 1 + r() * 1.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 40; y += (r() - 0.3) * 40; c.lineTo(x, y); } c.stroke(); }
  });
}

function leather() {
  return canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#17151a'; c.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '70,66,74' : '0,0,0'},.12)`; c.beginPath(); c.arc(r() * w, r() * h, 4 + r() * 22, 0, 7); c.fill(); }
    for (let i = 0; i < 46; i++) { // years of cracks, foam showing through
      let x = r() * w, y = r() * h, a = r() * 7; c.strokeStyle = r() > 0.35 ? '#a58f6b' : '#5e5344'; c.lineWidth = 0.8 + r() * 2.2; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 5 + r() * 12; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 12; y += Math.sin(a) * 12; c.lineTo(x, y); } c.stroke();
    }
  });
}

function shell(root, mats) {
  const bump = (mats.bump = plaster()), w = XR - XL, xc = (XL + XR) / 2, d = Z1 - Z0, zc = (Z0 + Z1) / 2;
  mats.wall = std({ color: '#e6ddcd', roughness: 0.95, bumpMap: bump, bumpScale: 1.6 });
  const wall = (a, b, p, r, m = mats.wall) => { const o = mesh(new THREE.PlaneGeometry(a, b), m, p, r); o.castShadow = false; root.add(o); return o; };
  wall(w, H, [xc, H / 2, Z0], [0, 0, 0]); wall(w, H, [xc, H / 2, Z1], [0, PI, 0]); wall(d, H, [XL, H / 2, zc], [0, PI / 2, 0]); 
  // Right-hand wall, with the opening for the window. It blocks the moonlight everywhere else.
  const s = new THREE.Shape([[-d / 2, -H / 2], [d / 2, -H / 2], [d / 2, H / 2], [-d / 2, H / 2]].map((q) => new THREE.Vector2(...q))), a = WINDOW.z - zc - WINDOW.w / 2, b = WINDOW.y - H / 2 - WINDOW.h / 2;
  s.holes.push(new THREE.Path([[a, b], [a, b + WINDOW.h], [a + WINDOW.w, b + WINDOW.h], [a + WINDOW.w, b]].map((q) => new THREE.Vector2(...q))));
  const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / d + 0.5, uv.getY(i) / H + 0.5);
  root.add(mesh(g, mats.wall, [XR, H / 2, zc], [0, -PI / 2, 0]));
  wall(w, d, [xc, H, zc], [PI / 2, 0, 0], std({ color: '#ebe4d6', roughness: 0.96, bumpMap: bump, bumpScale: 2 }));
  wall(w, d, [xc, 0, zc], [-PI / 2, 0, 0], std({ map: planks(), roughness: 0.46, envMapIntensity: 0.6 }));
}

// ------------------------------------------------------------------ figures

function hairdo(k, style, r, color) {
  const seed = rng(style.length * 31 + Math.round(r * 9999));
  if (style === 'spikes' || style === 'bush') {
    k.sph(r * 1.02, color, [0, r * 0.18, -r * 0.12], { mat: 'satin', scale: [1.04, 0.96, 1] });
    const n = style === 'bush' ? 26 : 15;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, e = 0.15 + (i / n) * 1.35, l = r * (style === 'bush' ? 0.75 : 1.15) * (0.7 + seed() * 0.6);
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e) - 0.35).normalize();
      if (dir.z > 0.5 && dir.y < 0.6) continue;
      const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      k.cone(r * 0.34, l, color, dir.clone().multiplyScalar(r * 0.95 + l * 0.3).add(new THREE.Vector3(0, r * 0.12, 0)).toArray(), { rot: [q.x, q.y, q.z], seg: 5 });
    }
  } else if (style === 'cap') {
    k.sph(r * 1.05, color, [0, r * 0.22, -r * 0.08], { scale: [1.05, 0.9, 1.05] });
    k.cyl(r * 0.8, r * 0.8, r * 0.1, color, [0, r * 0.32, r * 0.72], { rot: [0.12, 0, 0] });
  } else if (style === 'hood') {
    k.sph(r * 1.16, color, [0, r * 0.1, -r * 0.24], { scale: [1.04, 1.1, 1] });
    k.cone(r * 0.6, r * 1.1, color, [0, r * 1.1, -r * 0.5], { rot: [-0.5, 0, 0], seg: 10 });
  } else if (style === 'bob') {
    k.sph(r * 1.08, color, [0, r * 0.14, -r * 0.16], { scale: [1.1, 1, 1] });
    k.box(r * 2.16, r * 1.1, r * 1.1, color, [0, -r * 0.2, -r * 0.42], { r: r * 0.3 });
  } else if (style === 'hat') {
    k.cyl(r * 1.75, r * 1.75, r * 0.1, color, [0, r * 0.55, 0], { seg: 24 });
    k.sph(r * 1.0, color, [0, r * 0.6, 0], { scale: [1, 0.75, 1] });
    k.cyl(r * 1.02, r * 1.02, r * 0.2, '#b8231c', [0, r * 0.72, 0], { seg: 24 });
  }
}

/** Big-headed vinyl collectible, about 9.5 cm tall. */
function pop(k, x, y, z, { skin = '#e2b48c', hair = '#2a1c14', style = 'spikes', body = '#2b3a67', legs = '#1b1b22', ry = 0, s = 1 }) {
  k.at([x, y, z], [0, ry, 0], s, () => {
    [-1, 1].forEach((i) => { k.box(0.014, 0.022, 0.016, legs, [i * 0.009, 0.011, 0], { r: 0.004 }); k.box(0.015, 0.008, 0.021, '#15120f', [i * 0.009, 0.004, 0.003], { r: 0.003 }); });
    k.box(0.032, 0.028, 0.02, body, [0, 0.034, 0], { r: 0.007 });
    [-1, 1].forEach((i) => k.box(0.009, 0.026, 0.011, body, [i * 0.02, 0.034, 0.002], { r: 0.004, rot: [0, 0, i * 0.24] }));
    k.at([0, 0.073, 0], [0, 0, 0], 1, () => {
      k.box(0.056, 0.048, 0.048, skin, [0, 0, 0], { r: 0.021, seg: 4 });
      [-1, 1].forEach((i) => k.sph(0.0062, '#0a0808', [i * 0.014, -0.004, 0.0225], { mat: 'gloss', scale: [1, 1, 0.4], seg: 12 }));
      hairdo(k, style, 0.027, hair);
    });
  });
}

/** Slimmer action figure with a pose. */
function hero(k, x, y, z, { h = 0.16, skin = '#e0ad84', hair = '#17120e', style = 'spikes', top = '#e8761c', pants = '#e8761c', boots = '#22489c', arms = [0.5, 0.5], ry = 0, stance = 0.16, mat = 'satin', cape }) {
  const u = h / 8;
  k.at([x, y, z], [0, ry, 0], u, () => {
    k.cyl(1.5, 1.6, 0.18, '#15120f', [0, 0.09, 0], { seg: 24, mat: 'gloss' });
    [-1, 1].forEach((i) => {
      k.cyl(0.42, 0.34, 3.2, pants, [i * (0.45 + stance), 2.1, 0], { rot: [0, 0, i * stance], seg: 10, mat });
      k.box(0.6, 0.6, 1.1, boots, [i * (0.55 + stance * 2.4), 0.5, 0.15], { r: 0.2, mat });
      const a = arms[i < 0 ? 0 : 1];
      k.at([i * 1.0, 5.75, 0], [-1.15 * a, 0, i * (0.16 + a * 0.42)], 1, () => {
        k.cyl(0.33, 0.27, 1.3, top, [0, -0.6, 0], { seg: 9, mat }); k.cyl(0.26, 0.22, 1.2, skin, [0, -1.6, 0.18], { rot: [-0.4, 0, 0], seg: 9, mat }); k.sph(0.3, skin, [0, -2.3, 0.45], { seg: 9, mat });
      });
    });
    k.box(1.75, 2.2, 0.95, top, [0, 4.85, 0], { r: 0.4, seg: 3, mat });
    k.box(1.3, 0.4, 0.9, boots, [0, 3.75, 0], { r: 0.15, mat });
    if (cape) k.box(2, 4.6, 0.16, cape, [0, 3.7, -0.75], { r: 0.07, rot: [0.14, 0, 0] });
    k.cyl(0.26, 0.3, 0.5, skin, [0, 6.05, 0], { seg: 10, mat });
    k.at([0, 6.75, 0.05], [0, 0, 0], 1, () => { k.sph(0.62, skin, [0, 0, 0], { scale: [0.92, 1.08, 0.96], mat }); hairdo(k, style, 0.6, hair); });
  });
}

function benchPlayer(k, x, y, z, hair, style) { // Shohoku, waiting to sub in
  k.at([x, y, z], [0, 0, 0], 1, () => {
    const red = '#c0211c', skin = '#dba67c';
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => k.cyl(0.0012, 0.0012, 0.03, '#d6d2c8', [a * 0.014, 0.015, b * 0.011], { mat: 'metal', seg: 6 }));
    k.box(0.032, 0.003, 0.028, '#e8e4da', [0, 0.031, 0]); k.box(0.032, 0.018, 0.003, '#e8e4da', [0, 0.056, -0.014]);
    k.box(0.024, 0.03, 0.014, red, [0, 0.049, -0.002], { r: 0.005 }); k.box(0.012, 0.008, 0.001, '#f2eee4', [0, 0.052, 0.0055], { r: 0 });
    [-1, 1].forEach((i) => { k.box(0.01, 0.01, 0.028, red, [i * 0.007, 0.037, 0.01], { r: 0.004 }); k.cyl(0.0042, 0.0036, 0.03, skin, [i * 0.008, 0.02, 0.024], { seg: 8 }); k.box(0.009, 0.007, 0.016, '#f2eee4', [i * 0.008, 0.004, 0.027], { r: 0.002 }); k.cyl(0.0036, 0.003, 0.026, skin, [i * 0.0145, 0.048, 0.008], { rot: [-0.7, 0, 0], seg: 8 }); });
    k.sph(0.0085, skin, [0, 0.074, 0]); k.at([0, 0.075, 0], [0, 0, 0], 1, () => hairdo(k, style, 0.0082, hair));
  });
}

/** The yellow electric mouse, after a year at the gym. */
function buffMouse(k, x, y, z, s = 1) {
  k.at([x, y, z], [0, -0.2, 0.06], s, () => {
    const c = '#f0c61c', o = { mat: 'satin' };
    [-1, 1].forEach((i) => { k.sph(0.017, c, [i * 0.016, 0.02, 0], { scale: [0.8, 1.35, 0.9], ...o }); k.sph(0.011, c, [i * 0.02, -0.004, 0.006], { scale: [0.9, 0.6, 1.5], ...o }); });
    k.sph(0.022, c, [0, 0.052, 0], { scale: [1.05, 1.1, 0.75], ...o }); [-1, 1].forEach((i) => { k.sph(0.017, c, [i * 0.014, 0.074, 0.007], { scale: [1.05, 0.8, 0.7], ...o }); k.sph(0.017, c, [i * 0.035, 0.084, 0], o); });
    // left arm flexed up, right arm out
    k.tube([[-0.04, 0.086, 0], [-0.066, 0.09, 0], [-0.075, 0.1, 0]], 0.0125, c, o); k.tube([[-0.075, 0.095, 0], [-0.078, 0.12, 0.004], [-0.066, 0.142, 0.006]], 0.0105, c, o); k.sph(0.0135, c, [-0.062, 0.148, 0.006], o); k.sph(0.012, c, [-0.057, 0.1, 0], o);
    k.tube([[0.04, 0.084, 0], [0.066, 0.076, 0.002], [0.09, 0.088, 0.006]], 0.0115, c, o); k.sph(0.013, c, [0.097, 0.094, 0.006], o);
    k.sph(0.02, c, [0, 0.108, 0.008], { scale: [1.08, 0.92, 1], ...o }); [-1, 1].forEach((i) => { k.cone(0.0056, 0.036, c, [i * 0.017, 0.137, 0], { rot: [0, 0, -i * 0.55], seg: 9 }); k.cone(0.0034, 0.013, '#15120f', [i * 0.0235, 0.149, 0], { rot: [0, 0, -i * 0.55], seg: 9 }); k.sph(0.0045, '#d3382c', [i * 0.0145, 0.102, 0.0215], { scale: [1, 1, 0.5] }); k.sph(0.0026, '#15120f', [i * 0.0078, 0.111, 0.0268], { mat: 'gloss' }); });
    const t = new THREE.Shape(); [[0, 0], [-0.012, 0.004], [-0.01, 0.02], [-0.03, 0.022], [-0.026, 0.04], [-0.056, 0.05], [-0.05, 0.02], [-0.036, 0.022], [-0.034, 0.004], [-0.018, 0.006]].forEach((p, i) => (i ? t.lineTo(...p) : t.moveTo(...p))); k.ext(t, 0.004, c, [-0.008, 0.026, -0.022]);
  });
}

function mouseFigure(k, x, y, z) {
  k.at([x, y, z], [0, -0.22, 0], 0.92, () => {
    const b = '#131114';
    [-1, 1].forEach((i) => { k.sph(0.028, '#e0a92c', [i * 0.024, 0.014, 0.012], { scale: [0.9, 0.55, 1.4] }); k.cyl(0.007, 0.007, 0.045, b, [i * 0.018, 0.04, 0]); k.sph(0.03, b, [i * 0.043, 0.222, -0.004], { scale: [1, 1, 0.4] }); k.cyl(0.007, 0.006, 0.06, b, [i * 0.045, 0.105, 0.008], { rot: [0, 0, i * 0.9] }); k.sph(0.014, '#f2eee4', [i * 0.07, 0.085, 0.01]); });
    k.sph(0.035, '#bf231d', [0, 0.078, 0], { scale: [1, 0.85, 0.9] }); k.sph(0.032, b, [0, 0.106, 0]);
    k.sph(0.048, b, [0, 0.176, 0]); k.sph(0.042, '#e8c4a0', [0, 0.166, 0.014], { scale: [1, 0.86, 0.9] }); k.sph(0.018, '#e8c4a0', [0, 0.158, 0.05]); k.sph(0.009, b, [0, 0.166, 0.067], { mat: 'gloss' });
    [-1, 1].forEach((i) => k.sph(0.006, b, [i * 0.012, 0.184, 0.049], { scale: [0.8, 1.7, 0.5], mat: 'gloss' }));
    // hand-painted horror finish: staring eye, too many teeth, a knife
    k.sph(0.0125, '#f4f0e6', [-0.015, 0.186, 0.043], { mat: 'gloss', scale: [1, 1.15, 0.6] }); k.sph(0.0125, '#e2a0a0', [0.015, 0.186, 0.043], { mat: 'gloss', scale: [1, 1.15, 0.6] }); [-1, 1].forEach((i) => k.sph(0.0034, b, [i * 0.013, 0.186, 0.0505], { mat: 'gloss' }));
    k.torus(0.026, 0.0062, '#7a1f1c', [0, 0.155, 0.046], { arc: PI, rot: [0.25, 0, PI], ts: 6 }); for (let i = 0; i < 9; i++) { const a = PI + 0.25 + (i / 8) * (PI - 0.5); k.box(0.0048, 0.006, 0.003, '#efe8d2', [Math.cos(a) * 0.026, 0.155 + Math.sin(a) * 0.026, 0.0525], { r: 0.0008, rot: [0, 0, a + PI / 2] }); }
    [-1, 1].forEach((i) => k.sph(0.0052, '#e8c02c', [i * 0.012, 0.082, 0.031], { scale: [0.8, 1.2, 0.5] }));
    k.at([-0.074, 0.09, 0.02], [0, 0, 0.35], 1, () => { k.cyl(0.005, 0.005, 0.03, '#3a2418', [0, 0.004, 0]); k.box(0.013, 0.062, 0.002, '#b9b5aa', [0.001, 0.05, 0], { mat: 'metal', r: 0.0008 }); });
  });
}

function darkHelmet(k, x, y, z, s) {
  k.at([x, y, z], [0, 0.35, 0], s, () => {
    const b = '#101013';
    k.sph(0.078, b, [0, 0.13, 0], { mat: 'gloss', scale: [1, 1.02, 1.08], seg: 28 });
    // flared neck guard, open at the face
    k.add(new THREE.CylinderGeometry(0.08, 0.122, 0.1, 30, 3, true, 0.75, PI * 2 - 1.5), b, [0, 0.082, -0.002], { mat: 'gloss' });
    k.add(new THREE.CylinderGeometry(0.119, 0.077, 0.1, 30, 3, true, PI + 0.75, PI * 2 - 1.5).rotateX(PI), '#08080a', [0, 0.082, -0.002]);
    k.box(0.1, 0.012, 0.05, b, [0, 0.142, 0.064], { mat: 'gloss', rot: [0.3, 0, 0] });
    k.box(0.086, 0.09, 0.07, '#1b1b1f', [0, 0.086, 0.046], { r: 0.02, mat: 'gloss', seg: 3 });
    [-1, 1].forEach((i) => { k.sph(0.02, '#3b1210', [i * 0.024, 0.117, 0.08], { mat: 'gloss', scale: [1.05, 0.72, 0.4], rot: [0, 0, i * 0.3] }); k.cyl(0.006, 0.006, 0.02, '#a9a9ad', [i * 0.028, 0.056, 0.082], { rot: [PI / 2, 0, 0], mat: 'metal' }); });
    const t = new THREE.Shape(); t.moveTo(0, 0.034); t.lineTo(0.025, 0); t.lineTo(-0.025, 0); t.closePath();
    k.ext(t, 0.012, '#4c4c52', [0, 0.062, 0.078], { mat: 'metal' });
    for (let i = -2; i <= 2; i++) k.box(0.003, 0.02 - Math.abs(i) * 0.004, 0.004, '#0c0c0e', [i * 0.007, 0.073 - Math.abs(i) * 0.002, 0.091], { r: 0 });
    k.cyl(0.03, 0.05, 0.05, '#1b1b1f', [0, 0.02, 0], { mat: 'satin' });
  });
}

// ------------------------------------------------------------------ wooden gears

function gear(r, teeth, spokes, t = 0.005) {
  const s = new THREE.Shape(), n = teeth * 4, tooth = 0.0075;
  for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, rr = i % 4 < 2 ? r : r - tooth; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(rr, 0); }
  const ri = r - tooth - 0.007, hub = Math.max(0.008, r * 0.16);
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * PI * 2 + 0.13, a1 = ((i + 1) / spokes) * PI * 2 - 0.13, h = new THREE.Path();
    h.absarc(0, 0, ri, a0, a1, false); h.absarc(0, 0, hub + 0.005, a1 - 0.12, a0 + 0.12, true); h.closePath(); s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -t / 2);
  return g;
}

function gearClock(root, live, x, y, z, s = 1) {
  const wood = std({ color: '#c99e62', roughness: 0.75 }), wood2 = std({ color: '#b5864b', roughness: 0.8 });
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = 0.12; g.scale.setScalar(s); root.add(g);
  const add = (r, teeth, sp, px, py, pz, speed, m = wood) => { const o = mesh(gear(r, teeth, sp), m, [px, py, pz]); o.userData.speed = speed; g.add(o); live.gears.push(o); };
  add(0.082, 40, 6, -0.02, 0.14, 0.03, 0.2); add(0.05, 24, 5, 0.075, 0.1, 0.018, -0.33, wood2); add(0.038, 18, 4, 0.05, 0.2, 0.04, -0.44, wood2);
  add(0.056, 26, 5, 0.012, 0.29, 0.02, 0.3); add(0.03, 14, 4, -0.06, 0.255, 0.04, -0.55, wood2); add(0.03, 14, 4, 0.05, 0.12, 0.05, 0.6); add(0.026, 12, 3, -0.075, 0.06, 0.05, -0.7, wood2);
  const k = new Kit();
  [-0.02, 0.062].forEach((zz) => { [-1, 1].forEach((i) => k.box(0.012, 0.36, 0.006, '#b98f55', [i * 0.05, 0.18, zz], { rot: [0, 0, i * 0.24], r: 0.002, mat: 'matte' })); k.box(0.2, 0.014, 0.006, '#b98f55', [0, 0.012, zz], { r: 0.002, mat: 'matte' }); k.box(0.12, 0.012, 0.006, '#b98f55', [0, 0.2, zz], { r: 0.002, mat: 'matte' }); });
  [-0.09, 0.09].forEach((xx) => k.box(0.014, 0.012, 0.1, '#a87d45', [xx, 0.006, 0.02], { r: 0.002, mat: 'matte' }));
  g.add(k.build());
}

// ------------------------------------------------------------------ the lighter carousel

function lighterTower(root, live, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); root.add(g); live.carousel = g;
  const k = new Kit(), yellow = '#e6b81c', tiers = 4, step = 0.112;
  k.cyl(0.016, 0.016, tiers * step + 0.02, yellow, [0, (tiers * step) / 2, 0], { mat: 'satin' });
  for (let t = 0; t < tiers; t++) { k.lathe([[0.012, 0], [0.09, 0], [0.095, 0.004], [0.095, 0.018], [0.09, 0.022], [0.012, 0.022]], yellow, [0, t * step, 0], { seg: 40, mat: 'satin' }); k.torus(0.078, 0.002, '#d8d2c4', [0, t * step + 0.055, 0], { rot: [PI / 2, 0, 0], mat: 'chrome', seg: 40 }); }
  // Top tray with a few spares, and the masked face on a stalk
  k.lathe([[0.012, 0], [0.078, 0], [0.082, 0.004], [0.082, 0.014], [0.076, 0.018], [0.012, 0.018]], yellow, [0, tiers * step, 0], { seg: 40 }); k.box(0.012, 0.13, 0.008, '#e08a1c', [0, tiers * step + 0.07, 0]);
  k.at([0, tiers * step + 0.165, 0], [0, 0.12, 0], 1, () => { k.cyl(0.056, 0.056, 0.008, '#17120e', [0, 0, 0], { rot: [PI / 2, 0, 0], seg: 40 }); }); const sign = mesh(new THREE.CircleGeometry(0.0545, 40), new THREE.MeshBasicMaterial({ map: art.diabolik(), color: '#c9c0b0' }), [Math.sin(0.12) * 0.0046, tiers * step + 0.165, Math.cos(0.12) * 0.0046], [0, 0.12, 0]); sign.castShadow = false; g.add(sign);
  g.add(k.build());
  const n = tiers * 36 + 9, body = new THREE.InstancedMesh(new RoundedBoxGeometry(0.0125, 0.062, 0.0085, 2, 0.003), std({ roughness: 0.3 }), n);
  const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0115, 0.013, 0.008), std({ color: '#d4d0c6', metalness: 1, roughness: 0.25 }), n);
  const r = rng(21), pal = ['#1b1b20', '#d3342a', '#e9e4d8', '#2a62b8', '#e8b41e', '#2f9a57', '#e0669a', '#6a3fa0', '#ec7a1d', '#2cb3c4', '#15151a', '#7d8a96'];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  let i = 0;
  for (let t = 0; t < tiers; t++) for (let j = 0; j < 36; j++, i++) {
    const inner = j >= 22, a = inner ? ((j - 22) / 14) * PI * 2 : (j / 22) * PI * 2, rad = inner ? 0.056 : 0.082, yy = t * step + 0.022 + 0.031 + (r() - 0.5) * 0.004;
    q.setFromAxisAngle(up, -a + PI / 2);
    body.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * rad, yy, Math.sin(a) * rad), q, new THREE.Vector3(1, 1, 1))); body.setColorAt(i, c.set(pal[(r() * pal.length) | 0]));
    cap.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * rad, yy + 0.037, Math.sin(a) * rad), q, new THREE.Vector3(1, 1, 1)));
  }
  for (let j = 0; j < 9; j++, i++) { const a = 0.4 + j * 0.42, yy = tiers * step + 0.05; q.setFromAxisAngle(up, -a + PI / 2); body.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * 0.062, yy, Math.sin(a) * 0.062), q, new THREE.Vector3(1, 1, 1))); body.setColorAt(i, c.set(pal[(r() * pal.length) | 0])); cap.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * 0.062, yy + 0.037, Math.sin(a) * 0.062), q, new THREE.Vector3(1, 1, 1))); }
  body.castShadow = cap.castShadow = true; body.receiveShadow = true; g.add(body, cap);
}

/** PET bottle with a two-colour label. */
function bottle(k, x, y, z, s, body, cap, label, l2) {
  k.at([x, y, z], [0, 0, 0], s, () => { k.lathe([[0, 0], [0.03, 0], [0.034, 0.006], [0.034, 0.05], [0.031, 0.06], [0.034, 0.07], [0.034, 0.15], [0.03, 0.17], [0.014, 0.205], [0.013, 0.225]], body, [0, 0, 0], { mat: 'glass' }); k.cyl(0.0155, 0.0155, 0.018, cap, [0, 0.228, 0], { mat: 'satin' }); k.cyl(0.0346, 0.0346, 0.07, label, [0, 0.115, 0], { mat: 'gloss', open: true, seg: 28 }); k.cyl(0.0349, 0.0349, 0.02, l2, [0, 0.1, 0], { mat: 'gloss', open: true, seg: 28 }); });
}

// ------------------------------------------------------------------ paper on walls
/** A sheet stuck to the wall. curl lifts a corner: [cornerX, cornerY, reach, height]. */
function sheet(tex, w, h, curl = [], rough = 0.62) {
  const g = new THREE.PlaneGeometry(w, h, 20, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = 0.003 + Math.sin(x * 9 + y * 6) * 0.0012;
    for (const [cx, cy, reach, lift] of curl) {
      const d = 1 - Math.hypot((x - (cx * w) / 2) / w, (y - (cy * h) / 2) / h) / reach;
      if (d > 0) { const e = d * d; z += e * lift; x -= cx * e * lift * 0.9; y -= cy * e * lift * 0.9; }
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return mesh(g, std({ map: tex, roughness: rough, side: THREE.DoubleSide }));
}

/** A printed face on the front of a box. */
const face = (root, tex, w, h, p, r = [0, 0, 0]) => { const o = mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.5 }), p, r); o.castShadow = false; root.add(o); return o; };

function walls(root, live) {
  const put = (o, p, ry = 0, rz = 0) => { o.position.set(...p); o.rotation.set(0, ry, rz, 'YXZ'); root.add(o); return o; };
  const L = PI / 2, k = new Kit(), W = XL; // W: the left wall
  // TV wall
  put(sheet(art.grande(), 0.35, 0.5, [[-1, 1, 0.75, 0.16]]), [0.24, 2.4, Z0], 0, -0.02);
  put(sheet(art.deadpool(), 0.34, 0.48, [[-1, 1, 0.35, 0.05], [-1, -1, 0.3, 0.03]]), [0.61, 2.39, Z0], 0, -0.015);
  put(sheet(art.banner(), 0.84, 0.355), [1.29, 2.33, Z0], 0, -0.012);
  put(sheet(art.penny(), 0.56, 0.914, [[1, -1, 0.3, 0.05]]), [1.1, 1.55, Z0], 0, 0.02);
  k.box(0.035, 0.06, 0.05, '#8f8a80', [1.62, 2.0, Z0 + 0.025], { mat: 'metal' });
  put(sheet(art.map(), 0.33, 0.31), [-1.08, 0.99, Z0], 0, 0.008);
  // Framed print between the corner and the shelf
  k.at([-1.25, 1.83, Z0], [0, 0, 0.012], 1, () => { [[0, 0.325, 0.3, 0.014], [0, -0.325, 0.3, 0.014]].forEach(([x, y, w, h]) => k.box(w, h, 0.022, '#f1efe9', [x, y, 0.011])); [-1, 1].forEach((s) => k.box(0.014, 0.664, 0.022, '#f1efe9', [s * 0.143, 0, 0.011])); });
  put(new THREE.Mesh(new THREE.PlaneGeometry(0.275, 0.64), std({ map: art.fangs(), roughness: 0.25 })), [-1.25, 1.83, Z0 + 0.012], 0, 0.012).receiveShadow = true;

  // Left wall, from the corner towards the door: pennant, wanted poster, pixel beads
  k.at([W, 1.66, -1.2], [0, L, 0], 1, () => { k.box(0.4, 0.55, 0.022, '#15120f', [0, 0, 0.011], { r: 0.004 }); k.cyl(0.03, 0.03, 0.014, '#15120f', [0, 0.285, 0.008], { rot: [L, 0, 0] }); k.tube([[0.02, -0.27, 0.01], [0.015, -0.36, 0.012], [0.02, -0.43, 0.01]], 0.0025, '#141216'); });
  put(sheet(art.wanted(), 0.355, 0.49), [W + 0.021, 1.655, -1.2], L);
  const pen = new THREE.Shape(); pen.moveTo(-0.1, 0.16); pen.lineTo(0.1, 0.16); pen.lineTo(0, -0.2); pen.closePath();
  const pg = new THREE.ShapeGeometry(pen), pu = pg.attributes.uv, pp = pg.attributes.position;
  for (let i = 0; i < pu.count; i++) pu.setXY(i, pp.getX(i) / 0.2 + 0.5, (pp.getY(i) + 0.2) / 0.36);
  const PZ = -1.66, PY = 1.62; put(new THREE.Mesh(pg, std({ map: art.pennant(), roughness: 0.6, side: THREE.DoubleSide })), [W + 0.012, PY, PZ], L).castShadow = true;
  k.at([W + 0.013, PY, PZ], [0, L, 0], 1, () => {
    k.cyl(0.004, 0.004, 0.225, '#c79a2e', [0, 0.163, 0], { rot: [0, 0, L], mat: 'metal' }); k.tube([[-0.1, 0.16, 0], [0, 0.27, 0], [0.1, 0.16, 0]], 0.0018, '#c79a2e');
    const r = rng(4);
    [-1, 1].forEach((s) => { for (let i = 0; i < 34; i++) { const t = i / 33; k.cyl(0.0032, 0.0023, 0.02, r() > 0.4 ? '#d9a52a' : '#a87814', [s * 0.1 * (1 - t) + s * 0.005, 0.16 - 0.36 * t, 0.003], { rot: [r() * 0.4, 0, s * (0.9 + r() * 0.4)], seg: 5, mat: 'satin' }); } });
  });
  [[SPRITES.leaf, 1.275, -1.36, 0.1], [SPRITES.croc, 1.19, -1.47, -0.06]].forEach(([s, y, z, rz]) => k.at([W + 0.004, y, z], [0, L, 0], 1, () => k.at([0, 0, 0], [0, 0, rz], 0.0085, () => s.rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && k.cyl(0.52, 0.52, 0.6, s.pal[ch], [i - 6, 6 - j, 0], { rot: [L, 0, 0], seg: 8 }))))));
  // Little black security camera up in the corner
  k.cyl(0.026, 0.03, 0.02, '#17161a', [W + 0.01, 2.08, -1.76], { rot: [0, 0, L] }); k.sph(0.028, '#17161a', [W + 0.045, 2.08, -1.74], { mat: 'gloss' }); k.sph(0.011, '#3a4a66', [W + 0.068, 2.076, -1.728], { mat: 'gloss' });
  put(sheet(art.autograph(), 0.135, 0.25), [W, 1.86, -0.53], L, -0.03);

  // Conduit, junction box and switch, with a blue helper hanging off it
  const cz = -0.68, cream = '#e4dbc6';
  k.cyl(0.013, 0.013, 1.25, cream, [W + 0.02, 1.78, cz]); k.box(0.05, 0.13, 0.13, '#ddd2ba', [W + 0.026, 2.42, cz]); k.box(0.045, 0.13, 0.085, '#ddd2ba', [W + 0.024, 1.15, cz], { r: 0.008 }); k.box(0.008, 0.045, 0.022, '#f4efe2', [W + 0.05, 1.165, cz], { r: 0.002 }); k.box(0.045, 0.07, 0.075, '#ddd2ba', [W + 0.024, 1.04, cz], { r: 0.008 });
  k.at([W + 0.05, 2.42, cz - 0.11], [0.75, 0, 0], 1, () => k.box(0.05, 0.26, 0.07, '#2c2a2c', [0, 0, 0], { mat: 'metal' }));
  k.tube([[W + 0.04, 2.3, cz - 0.17], [W + 0.015, 2.0, cz - 0.19], [W + 0.014, 1.4, cz - 0.18], [W + 0.02, 0.6, cz - 0.15], [W + 0.02, 0.04, cz - 0.14]], 0.005, '#141216'); k.box(0.02, 0.075, 0.026, '#141216', [W + 0.024, 2.08, cz - 0.188]);
  helper(k, W + 0.06, 1.9, cz - 0.075);
  // Brooms leaning under the switch
  [['#8a3a24', -0.05, 0.06], ['#7a2f1f', 0.03, 0.02], ['#8a3a24', 0.09, -0.05]].forEach(([c, dz, lean]) => k.tube([[W + 0.05, 1.02, cz + dz * 0.5], [W + 0.1, 0.5, cz + dz + lean * 0.4], [W + 0.16, 0.02, cz + dz + lean]], 0.011, c, { rs: 10, mat: 'satin' })); k.box(0.07, 0.05, 0.26, '#2a4f8a', [W + 0.17, 0.035, cz + 0.05], { r: 0.012 }); k.box(0.05, 0.03, 0.25, '#d8d2c4', [W + 0.17, 0.012, cz + 0.05], { r: 0.003, mat: 'matte' });

  door(root, k, W);
  ufo(root, live, k, W);

  // Pipe round the top of the room, dropping behind the clock
  k.tube([[W + 0.03, 2.66, Z0 + 0.9], [W + 0.03, 2.66, Z0 + 0.2], [W + 0.045, 2.66, Z0 + 0.045], [W + 0.2, 2.66, Z0 + 0.03], [-0.6, 2.66, Z0 + 0.03], [-0.13, 2.66, Z0 + 0.03], [-0.07, 2.64, Z0 + 0.03], [-0.055, 2.57, Z0 + 0.03], [-0.055, 2.2, Z0 + 0.03], [-0.055, 1.8, Z0 + 0.03]], 0.017, '#e9e0cc', { seg: 120, rs: 12 });
  [-1.1, -0.45].forEach((x) => k.box(0.02, 0.05, 0.03, '#ddd3bd', [x, 2.66, Z0 + 0.02]));
  // Clock: real time
  const CX = -0.27; k.torus(0.148, 0.024, '#ece2c8', [CX, 2.38, Z0 + 0.022], { ts: 14, seg: 56, mat: 'satin' });
  root.add(mesh(new THREE.CircleGeometry(0.14, 48), std({ map: art.clock(), roughness: 0.5 }), [CX, 2.38, Z0 + 0.02]));
  const hand = (w, len, c, z) => { const g = new THREE.BoxGeometry(w, len, 0.002); g.translate(0, len * 0.4, 0); const o = mesh(g, std({ color: c, roughness: 0.5 }), [CX, 2.38, Z0 + z]); root.add(o); return o; };
  live.clock = { h: hand(0.007, 0.08, '#2a2926', 0.026), m: hand(0.005, 0.117, '#2a2926', 0.029), s: hand(0.002, 0.126, '#c8322a', 0.032) };
  // Switch plate, TV leads, shelf-light flex
  k.box(0.13, 0.095, 0.012, '#f0ebdf', [-0.07, 1.115, Z0 + 0.006]); [-0.035, 0, 0.035].forEach((x) => k.box(0.028, 0.05, 0.004, '#d8d2c4', [-0.07 + x, 1.115, Z0 + 0.013]));
  [[[0.3, 1.21], [0.27, 1.05], [0.34, 0.95], [0.28, 0.77]], [[0.36, 1.21], [0.37, 1.0], [0.4, 0.9], [0.39, 0.77]], [[0.36, 1.21], [0.44, 1.05], [0.52, 0.95], [0.4, 0.8]]].forEach((q) => k.tube(q.map(([x, y]) => [x, y, Z0 + 0.03]), 0.0038, '#141216'));
  k.tube([[-0.93, 2.04, Z0 + 0.012], [-0.75, 1.78, Z0 + 0.012], [-0.69, 1.6, Z0 + 0.012], [-0.68, 1.1, Z0 + 0.012], [-0.67, 0.5, Z0 + 0.012]], 0.003, '#efe8da'); k.box(0.03, 0.055, 0.02, '#efe8da', [-0.69, 1.56, Z0 + 0.012]);
  const zc = (Z0 + Z1) / 2, d = Z1 - Z0, xc = (XL + XR) / 2, w = XR - XL, sk = '#a59a8c';
  k.box(w, 0.07, 0.012, sk, [xc, 0.035, Z0 + 0.006]); k.box(w, 0.07, 0.012, sk, [xc, 0.035, Z1 - 0.006]); k.box(0.012, 0.07, 1.5, sk, [XL + 0.006, 0.035, Z0 + 0.75]);
  root.add(k.build());
}

/** Lanky blue plush clinging to the pipe. */
function helper(k, x, y, z) {
  k.at([x, y, z], [0, PI / 2, 0], 1, () => {
    const b = '#5f9fae', dark = '#1b2a30';
    k.sph(0.05, b, [0, 0.13, 0], { scale: [1, 1.1, 0.85], mat: 'matte' }); k.cyl(0.026, 0.032, 0.12, b, [0, 0.03, 0], { mat: 'matte' });
    [-1, 1].forEach((s) => { k.tube([[s * 0.012, 0.185, 0], [s * 0.016, 0.2, 0], [s * 0.008, 0.207, 0.004]], 0.004, '#c8743a', { rs: 5 }); k.sph(0.006, dark, [s * 0.017, 0.146, 0.041], { scale: [1, 1, 0.5], mat: 'gloss' }); });
    k.torus(0.022, 0.0028, dark, [0, 0.122, 0.038], { arc: PI, rot: [0.1, 0, PI], ts: 5 });
    k.tube([[0.02, 0.07, 0], [0.075, 0.05, 0.01], [0.068, -0.04, 0.012]], 0.012, b, { mat: 'matte' }); k.tube([[-0.02, 0.07, 0], [-0.08, 0.1, 0], [-0.12, 0.13, 0.01]], 0.012, b, { mat: 'matte' });
    k.tube([[0.012, -0.02, 0], [0.016, -0.12, 0.012], [0.03, -0.19, 0.01], [0.05, -0.2, 0.03]], 0.014, b, { mat: 'matte' }); k.tube([[-0.012, -0.02, 0], [-0.07, -0.03, 0.03], [-0.11, -0.05, 0.02]], 0.014, b, { mat: 'matte' });
  });
}

/** The grey iron door, set back into the wall. */
function door(root, k, W) {
  const zc = 0.1, w = 0.86, h = 2.06;
  k.at([W, 0, zc], [0, PI / 2, 0], 1, () => {
    const g = '#58534f', g2 = '#635e59';
    // Plaster reveal standing proud of the wall, then the leaf inside it
    [-1, 1].forEach((s) => k.box(0.07, h + 0.09, 0.07, '#cfc5b4', [s * (w / 2 + 0.035), (h + 0.09) / 2, 0.035], { mat: 'matte' })); k.box(w + 0.14, 0.09, 0.07, '#cfc5b4', [0, h + 0.045, 0.035], { mat: 'matte' });
    k.box(w, h, 0.02, g, [0, h / 2, 0.01], { r: 0 }); const bar = (bw, bh, x, y) => k.box(bw, bh, 0.028, g2, [x, y, 0.03], { r: 0.005 });
    [-1, 1].forEach((s) => bar(0.075, h, s * (w / 2 - 0.0375), h / 2)); bar(w, 0.08, 0, h - 0.04); bar(w, 0.17, 0, 1.0); bar(w, 0.12, 0, 0.06);
    // Sliding bolt and lock plate
    k.box(0.16, 0.13, 0.012, '#45413e', [-w / 2 + 0.09, 1.0, 0.05], { r: 0.003 }); k.cyl(0.011, 0.011, 0.17, '#a9a59b', [-w / 2 + 0.09, 1.085, 0.062], { rot: [0, 0, PI / 2], mat: 'metal' }); [-0.05, 0.05].forEach((x) => k.box(0.022, 0.045, 0.022, '#8f8a80', [-w / 2 + 0.09 + x, 1.085, 0.058], { mat: 'metal' })); k.box(0.045, 0.012, 0.012, '#c9c4b8', [-w / 2 + 0.14, 1.1, 0.075], { mat: 'metal' }); k.box(0.05, 0.022, 0.004, '#c3beb2', [-w / 2 + 0.055, 0.99, 0.058], { mat: 'metal' });
    // Stickers and the blue bottle-cap magnet
    k.box(0.085, 0.036, 0.002, '#efe6d2', [0.0, 1.56, 0.021], { r: 0, rot: [0, 0, -0.05] }); k.box(0.085, 0.008, 0.002, '#c0392b', [0.0, 1.552, 0.0225], { r: 0, rot: [0, 0, -0.05] }); k.box(0.042, 0.042, 0.002, '#1b1a1c', [0.0, 1.49, 0.021], { r: 0 }); [-1, 0, 1].forEach((s) => k.cone(0.007, 0.02, '#c79a45', [s * 0.012, 1.495, 0.0225], { seg: 4, scale: [1, 1, 0.1] }));
    [-1, 1].forEach((s) => k.sph(0.009, '#e2578c', [0.18 + s * 0.007, 1.385, 0.021], { scale: [1, 1, 0.2] })); k.cone(0.015, 0.02, '#e2578c', [0.18, 1.372, 0.021], { rot: [PI, 0, 0], scale: [1, 1, 0.15] }); k.box(0.024, 0.026, 0.002, '#e9e4d8', [0.172, 1.35, 0.0215], { r: 0 });
    k.cyl(0.036, 0.036, 0.016, '#1f56a0', [0.25, 1.2, 0.03], { rot: [PI / 2, 0, 0], mat: 'gloss', seg: 28 }); [0.008, -0.004, -0.016].forEach((y) => k.box(0.036, 0.005, 0.002, '#dfe8f2', [0.25, 1.2 + y, 0.0385], { r: 0 }));
    // Umbrella and a drawstring bag on the handle
    k.tube([[-0.22, 0.93, 0.07], [-0.24, 0.97, 0.075], [-0.27, 0.96, 0.075], [-0.27, 0.86, 0.075]], 0.009, '#121114', { mat: 'gloss' }); k.lathe([[0.004, -0.36], [0.018, -0.3], [0.034, -0.06], [0.02, 0], [0.006, 0.02]], '#1b1a1f', [-0.27, 0.87, 0.08], { mat: 'matte' });
    [-0.012, 0.012].forEach((x) => k.tube([[-0.23, 0.93, 0.07], [-0.22 + x, 0.75, 0.075], [-0.2, 0.62, 0.08]], 0.002, '#2f8a4a')); k.lathe([[0, 0], [0.075, 0.03], [0.07, 0.12], [0.03, 0.27], [0.012, 0.33], [0.024, 0.36]], '#121114', [-0.2, 0.28, 0.085], { mat: 'matte', scale: [1, 1, 0.6] });
  });
  // Strip light and its red flex over the door
  k.at([W + 0.05, 2.42, 0.02], [0, PI / 2, 0.0], 1, () => { k.box(0.92, 0.1, 0.05, '#8f897b', [0, 0, -0.012], { r: 0.024, seg: 3 }); k.add(new THREE.CapsuleGeometry(0.036, 0.84, 6, 16), '#e8e6da', [0, 0, 0.02], { rot: [0, 0, PI / 2], mat: 'glass' }); [-0.014, 0.014].forEach((y) => k.cyl(0.008, 0.008, 0.82, '#d9d6cb', [0, y, 0.018], { rot: [0, 0, PI / 2] })); });
  k.tube([[W + 0.05, 2.42, -0.42], [W + 0.046, 2.4, -0.48], [W + 0.04, 2.385, -0.55], [W + 0.04, 2.41, -0.63]], 0.0045, '#8a231f');
}

/** LED-flex flying saucer over the sofa. Click it and it lights up. */
function ufo(root, live, k, W) {
  const g = new THREE.Group(); g.position.set(W + 0.028, UFO.y, UFO.z); g.rotation.y = PI / 2; root.add(g);
  const pal = { green: ['#a3a890', '#58ff8a'], orange: ['#b98a62', '#ff8a2e'], yellow: ['#c9ab7a', '#ffd23a'], red: ['#a86a5a', '#ff4a34'] };
  live.neon = Object.entries(pal).map(([, [off, on]]) => ({ mat: new THREE.MeshBasicMaterial({ toneMapped: false }), off: new THREE.Color(off).multiplyScalar(0.34), on: new THREE.Color(on).multiplyScalar(1.7) }));
  const M = Object.fromEntries(Object.keys(pal).map((n, i) => [n, live.neon[i].mat]));
  const tube = (pts, m, r = 0.0055, closed = false) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed, 'centripetal'); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, pts.length * 5, r, 7, closed), m)); };
  const oval = (cx, cy, rx, ry, n = 40) => [...Array(n)].map((_, i) => { const a = (i / n) * PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  tube(oval(0, 0, 0.56, 0.175), M.green, 0.0055, true); tube(oval(0, 0.028, 0.555, 0.17), M.green, 0.0055, true);
  tube([...Array(16)].map((_, i) => { const a = PI * (1 - i / 15); return [Math.cos(a) * 0.32, 0.17 + Math.sin(a) * 0.13]; }), M.orange);
  [[-0.4, 0.05, 'yellow'], [-0.02, 0.1, 'orange'], [0.36, 0.0, 'yellow'], [-0.3, -0.06, 'orange'], [0.25, -0.085, 'yellow']].forEach(([x, y, c]) => tube(oval(x, y, 0.036, 0.029, 16), M[c], 0.005, true));
  // The beam: two long outer rays joined over the top, four shorter ones between them
  tube([[-0.6, -1.5], [-0.42, -0.72], [-0.27, -0.09], [-0.235, -0.03], [-0.12, 0.005], [0, 0.012], [0.12, 0.0], [0.19, -0.03], [0.222, -0.09], [0.28, -0.85], [0.35, -1.72]], M.yellow);
  tube([[-0.205, -0.07], [-0.265, -0.31], [-0.325, -0.56]], M.red); tube([[-0.115, -0.2], [-0.15, -0.45], [-0.19, -0.74]], M.yellow); tube([[0.0, 0.0], [-0.04, -0.55], [-0.085, -1.14]], M.yellow); tube([[0.15, -0.08], [0.156, -0.5], [0.162, -0.95]], M.orange);
  // Clear acrylic backing traces the drips
  k.at([W + 0.02, UFO.y, UFO.z], [0, PI / 2, 0], 1, () => {
    const c = '#e6dfd2', o = { mat: 'glass', rs: 6 }; k.tube(oval(0, 0.012, 0.6, 0.215).concat([[0.6, 0.012]]).map(([x, y]) => [x, y, 0]), 0.004, c, { ...o, seg: 90 });
    k.tube([[-0.36, -0.2], [-0.5, -0.75], [-0.655, -1.42], [-0.665, -1.52], [-0.61, -1.57], [-0.55, -1.53], [-0.53, -1.44], [-0.44, -1.0], [-0.375, -0.66], [-0.32, -0.625], [-0.26, -0.62], [-0.245, -0.74], [-0.2, -0.8], [-0.14, -0.76], [-0.13, -0.86], [-0.15, -1.12], [-0.09, -1.21], [-0.025, -1.15], [0.0, -0.93], [0.03, -0.91], [0.1, -0.93], [0.16, -1.01], [0.22, -0.97], [0.245, -1.1], [0.285, -1.72], [0.35, -1.79], [0.415, -1.72], [0.36, -1.0], [0.3, -0.2]].map(([x, y]) => [x, y, 0]), 0.004, c, { ...o, seg: 240 });
    [[-0.4, 0.05], [0.36, 0.0], [-0.02, 0.1]].forEach(([x, y]) => k.tube([[x, y + 0.03, 0.008], [x * 0.7, 0.18, 0.012], [0, 0.29, 0.01]], 0.0016, '#d9d2c4', { rs: 4 }));
  });
  // Supply lead: a twisted red and black pair, clipped over the dome and across to the strip light by the door
  const run = new THREE.CatmullRomCurve3([[-0.36, 0.15], [-0.31, 0.235], [-0.17, 0.305], [0.02, 0.32], [0.18, 0.27], [0.36, 0.175], [0.52, 0.115], [0.7, 0.075], [0.86, 0.045], [0.96, 0.02]].map(([x, y]) => new THREE.Vector3(W + 0.045, UFO.y + y, UFO.z - x)), false, 'centripetal'), P = run.getSpacedPoints(170);
  [['#8a231f', 0], ['#17151a', PI]].forEach(([c, ph]) => k.tube(P.map((p, i) => { const a = i * 0.62 + ph; return [p.x + Math.cos(a) * 0.0034, p.y + Math.sin(a) * 0.0034, p.z]; }), 0.0032, c, { seg: 510, rs: 6 }));
  [0.03, 0.4, 0.68, 0.9].forEach((t) => { const p = run.getPointAt(t); k.box(0.036, 0.016, 0.012, '#ded6c6', [W + 0.036, p.y, p.z], { r: 0.003 }); });
  { const p = run.getPointAt(0.62); k.box(0.02, 0.022, 0.045, '#17151a', [W + 0.045, p.y, p.z], { r: 0.004, rot: [0.4, 0, 0] }); }
}

// ------------------------------------------------------------------ TV wall furniture

function tvWall(root, live) {
  const k = new Kit();
  k.box(TV.w + 0.03, TV.h + 0.034, 0.045, '#0c0b0e', [TV.pos[0], TV.pos[1] - 0.004, TV.pos[2] - 0.026], { r: 0.006, mat: 'satin' });
  k.box(0.4, 0.3, 0.06, '#0c0b0e', [0, TV.pos[1], Z0 + 0.03]);
  k.sph(0.0022, '#ff2a1c', [0, TV.pos[1] - TV.h / 2 - 0.012, TV.pos[2] - 0.003], { mat: 'glow' });
  // Two grey boards on steel brackets
  [[-0.525, 0.9], [0.4, 0.88]].forEach(([x, w]) => { k.box(w, 0.034, 0.25, '#6a625a', [x, 2.06, Z0 + 0.125], { r: 0.003 }); [-1, 1].forEach((s) => { k.box(0.03, 0.09, 0.012, '#a39e94', [x + s * (w / 2 - 0.02), 2.0, Z0 + 0.008], { mat: 'metal' }); k.box(0.022, 0.03, 0.245, '#a39e94', [x + s * (w / 2 - 0.012), 2.045, Z0 + 0.124], { mat: 'metal' }); }); });
  const y = 2.077, z = Z0 + 0.14;
  k.at([-0.81, y, Z0 + 0.1], [0, 0.07, 0], 1, () => k.box(0.28, 0.2, 0.07, '#121115', [0, 0.1, 0], { r: 0.002 })); const ps = face(root, art.console(), 0.276, 0.197, [-0.81 + 0.0025, y + 0.1, Z0 + 0.1355], [0, 0.07, 0]); ps.receiveShadow = false;
  pop(k, -0.6, y, z + 0.03, { hair: '#d9662a', style: 'bob', body: '#c9782a', s: 0.85 }); pop(k, -0.55, y, z - 0.03, { hair: '#e0b020', body: '#cf2a20', s: 0.8 });
  pop(k, -0.46, y, z, { hair: '#aeb4c8', style: 'cap', body: '#8088a0', skin: '#aeb4c8' }); pop(k, -0.375, y, z + 0.02, { hair: '#2a1a10', style: 'cap', body: '#7a4a2a' });
  pop(k, -0.27, y, z, { hair: '#5f7a34', style: 'spikes', body: '#5b3b22', skin: '#8a7048', s: 0.9 }); hero(k, -0.2, y, z + 0.02, { h: 0.2, hair: '#121014', style: 'spikes', top: '#1b1a20', pants: '#1b1a20', boots: '#2a2930', skin: '#d8d4c6', cape: '#121014', arms: [0.9, 1.2] });
  hero(k, -0.05, y, z, { h: 0.21, hair: '#1b2a2c', style: 'bush', top: '#8a96a4', pants: '#1f2430', boots: '#2a2a30', arms: [0.6, 0.6], stance: 0.24 });
  hero(k, 0.1, y, z - 0.03, { h: 0.18, hair: '#17120e', style: 'hood', top: '#1b1a20', pants: '#1b1a20', skin: '#e9e4d8', arms: [0.8, 0.8] }); hero(k, 0.12, y, z + 0.05, { h: 0.12, top: '#c9743a', pants: '#c9743a', boots: '#8a4a20', hair: '#c9743a', style: 'hood', skin: '#d98a4a', arms: [1.4, 1.3], stance: 0.3 });
  k.box(0.17, 0.19, 0.09, '#0b0a0d', [0.28, y + 0.095, z - 0.05], { r: 0.002, mat: 'satin' }); face(root, BOXES.deathnote(), 0.166, 0.186, [0.28, y + 0.095, z - 0.0045]); hero(k, 0.27, y, z + 0.055, { h: 0.115, top: '#ece8de', pants: '#3a4a6a', boots: '#d8a888', hair: '#17120e', arms: [1.5, 1.5], skin: '#e8dccb', stance: 0.3 });
  pop(k, 0.42, y, z, { hair: '#cfc4b0', style: 'cap', body: '#1b1b20', skin: '#e6c8ac', s: 1.1 }); hero(k, 0.54, y, z, { h: 0.19, hair: '#d9687a', style: 'bob', top: '#c23a56', pants: '#2a2a34', boots: '#c23a56', arms: [1.3, 1.2] });
  hero(k, 0.68, y, z + 0.02, { h: 0.12, top: '#d9a62c', pants: '#d9a62c', boots: '#a87814', hair: '#f0cc4a', mat: 'metal', skin: '#e0b040' }); hero(k, 0.75, y, z, { h: 0.18, top: '#2c2e2a', pants: '#26262c', boots: '#121014', hair: '#121014', arms: [1.4, 0.5], cape: '#23251f' }); hero(k, 0.81, y, z + 0.02, { h: 0.12, top: '#b8743a', pants: '#7a4a20', boots: '#4a2a12', hair: '#2a1a10', style: 'bob' });
  live.ledMat = new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false });
  root.add(Object.assign(mesh(new THREE.BoxGeometry(1.8, 0.008, 0.01), live.ledMat, [-0.06, y + 0.004, Z0 + 0.012]), { castShadow: false }));

  // Thin white shelves under the TV
  const s1 = 1.035, s2 = 0.855, sz = Z0 + 0.09; k.box(0.88, 0.012, 0.16, '#e6e0d4', [-0.19, s1 - 0.006, Z0 + 0.08], { r: 0.002 }); k.box(0.86, 0.012, 0.16, '#e6e0d4', [-0.17, s2 - 0.006, Z0 + 0.08], { r: 0.002 }); k.box(0.78, 0.18, 0.006, '#e6e0d4', [-0.16, (s1 + s2) / 2, Z0 + 0.004], { r: 0 });
  k.box(0.2, 0.022, 0.11, '#101014', [-0.5, s1 + 0.012, sz], { r: 0.005 }); [[-0.595, 0.07], [-0.54, -0.03], [-0.41, -0.05]].forEach(([x, a]) => k.box(0.012, 0.14, 0.007, '#101014', [x, s1 + 0.085, sz - 0.04], { rot: [0, 0, a] })); [0, 1, 2].forEach((i) => k.sph(0.0018, '#58e08a', [-0.53 + i * 0.02, s1 + 0.014, sz + 0.0555], { mat: 'glow', seg: 6 }));
  k.box(0.052, 0.075, 0.003, '#efe9dc', [-0.36, s1 + 0.04, sz + 0.05], { rot: [-0.15, 0.15, 0] }); k.box(0.042, 0.045, 0.004, '#b83c5e', [-0.36, s1 + 0.046, sz + 0.051], { rot: [-0.15, 0.15, 0] });
  darkHelmet(k, -0.27, s1, sz, 0.76);
  [['#17120e', 'bush'], ['#17120e', 'spikes'], ['#c8322a', 'spikes'], ['#4a2c18', 'bob']].forEach(([h, s], i) => benchPlayer(k, -0.13 + i * 0.055 + (i > 1 ? 0.018 : 0), s1, sz + 0.02, h, s)); benchPlayer(k, 0.165, s1, sz - 0.012, '#c8322a', 'spikes');
  buffMouse(k, 0.165, s1 + 0.045, sz + 0.03, 0.76);
  k.sph(0.026, '#b9b5aa', [-0.47, s2 + 0.022, sz], { mat: 'chrome', scale: [1.2, 0.8, 1] }); k.box(0.1, 0.034, 0.07, '#d8d3c4', [-0.36, s2 + 0.017, sz], { r: 0.012, seg: 3 }); k.box(0.1, 0.012, 0.07, '#8fc7b8', [-0.36, s2 + 0.04, sz], { r: 0.005 });
  k.box(0.095, 0.115, 0.03, '#b8201c', [0.0, s2 + 0.058, sz - 0.03], { rot: [-0.06, 0, 0] }); face(root, BOXES.tin(), 0.093, 0.112, [0.0, s2 + 0.058, sz - 0.0135], [-0.06, 0, 0]); k.box(0.07, 0.05, 0.04, '#8a2320', [-0.09, s2 + 0.025, sz], { rot: [0, 0.3, 0] }); k.box(0.18, 0.05, 0.1, '#eeeae0', [0.13, s2 + 0.025, sz + 0.01], { r: 0.003 }); for (let i = 0; i < 7; i++) k.box(0.011, 0.011, 0.001, '#4a484c', [0.07 + i * 0.02, s2 + 0.022, sz + 0.0605], { r: 0 });

  // The low black unit: four by two, open at the back
  const x0 = -0.7, W = 1.66, D = 0.38, HH = 0.76, cz = Z0 + 0.03 + D / 2, cols = 4, cw = W / cols, wood = '#1b191d', xc = x0 + W / 2;
  k.box(W, 0.045, D, wood, [xc, HH - 0.0225, cz], { r: 0.003 }); k.box(W, 0.045, D, wood, [xc, 0.045, cz], { r: 0.003 }); k.box(W - 0.04, 0.018, D - 0.01, wood, [xc, 0.395, cz]); for (let i = 0; i <= cols; i++) k.box(i % cols ? 0.018 : 0.045, HH - 0.06, D - 0.006, wood, [x0 + i * cw + (i === 0 ? 0.0225 : i === cols ? -0.0225 : 0), HH / 2, cz]);
  const C = (i) => x0 + (i + 0.5) * cw, up = 0.405, lo = 0.068, f = cz + 0.08;
  // Top row
  hero(k, C(0) - 0.12, up, cz, { h: 0.19, top: '#26262c', pants: '#3a3a42', boots: '#1b1a20', hair: '#17161a', style: 'hood', cape: '#17161a', arms: [1.1, 0.4] }); hero(k, C(0), up, f, { h: 0.16, top: '#5a5f68', pants: '#26262c', boots: '#1b1a20', hair: '#9aa0a8', arms: [0.4, 1.3], mat: 'metal' }); hero(k, C(0) + 0.12, up, cz + 0.02, { h: 0.23, top: '#ece8de', pants: '#ece8de', boots: '#8a3a5a', hair: '#e6dce6', style: 'bush', arms: [1.3, 0.6], cape: '#c9a8b8' });
  pop(k, C(1) - 0.08, up, f, { hair: '#1f1712', style: 'bush', body: '#4a2f1f', skin: '#a8744a', s: 1.75 }); [-1, 1].forEach((s) => k.tube([[C(1) - 0.08 + s * 0.05, up + 0.14, f - 0.01], [C(1) - 0.08 + s * 0.095, up + 0.15, f], [C(1) - 0.08 + s * 0.1, up + 0.205, f + 0.01]], 0.011, '#e9dfc4', { rs: 8 }));
  hero(k, C(1) + 0.1, up, cz + 0.05, { h: 0.27, top: '#d9a176', skin: '#d9a176', pants: '#17161c', boots: '#17161c', hair: '#17120e', arms: [0.5, 1.4], stance: 0.3 });
  hero(k, C(2) - 0.1, up, cz + 0.04, { h: 0.24, top: '#efe9dc', skin: '#d9a176', pants: '#6b4a2c', boots: '#1b1a20', hair: '#a8281e', cape: '#17161c', arms: [0.3, 0.5] }); mech(k, C(2) + 0.1, up, cz + 0.06);
  hero(k, C(3) - 0.13, up, cz - 0.02, { h: 0.28, top: '#ece9e2', pants: '#dfe3ea', boots: '#17161c', hair: '#b8c8d4', style: 'bush', arms: [1.2, 0.2], cape: '#ece9e2' });
  k.lathe([[0.02, 0], [0.034, 0.004], [0.052, 0.04], [0.05, 0.04], [0.03, 0.01], [0, 0.01]], '#f0ece2', [C(3), up, f], { mat: 'gloss' }); for (let i = 0; i < 7; i++) k.sph(0.014, '#f4f1ea', [C(3) + Math.cos(i * 2.4) * 0.022, up + 0.045 + (i % 3) * 0.008, f + Math.sin(i * 2.4) * 0.02], { mat: 'matte' }); k.at([C(3), up + 0.1, f - 0.035], [-0.5, 0, 0], 1, () => { k.sph(0.056, '#131114', [0, 0, 0], { mat: 'gloss', scale: [1, 0.85, 0.7] }); [-1, 1].forEach((s) => { const t = new THREE.Shape(); t.moveTo(s * 0.006, -0.014); t.lineTo(s * 0.05, 0.018); t.quadraticCurveTo(s * 0.046, -0.026, s * 0.02, -0.024); t.closePath(); k.ext(t, 0.003, '#f4f1ea', [0, 0.006, 0.037], { mat: 'gloss' }); }); });
  k.box(0.09, 0.07, 0.07, '#e0b41c', [C(3) + 0.13, up + 0.035, cz], { r: 0.003 }); k.box(0.05, 0.071, 0.071, '#c8201d', [C(3) + 0.112, up + 0.035, cz], { r: 0.003 }); hero(k, C(3) + 0.13, up + 0.07, cz, { h: 0.15, top: '#b3261f', pants: '#b3261f', boots: '#8a1f1a', hair: '#c9602a', style: 'bob', arms: [1.2, 0.8] });
  [[0.1, 0.075, '#17161a', '#ff3a24'], [-0.09, 0.08, '#d9782a', '#17120e']].forEach(([dx, dz, c, e]) => { k.sph(0.024, c === '#d9782a' ? '#17161a' : c, [C(3) + dx, up + 0.02, cz + dz], { scale: [1, 0.85, 1.25] }); k.sph(0.017, c, [C(3) + dx, up + 0.05, cz + dz + 0.012]); [-1, 1].forEach((s) => k.sph(0.0035, e, [C(3) + dx + s * 0.007, up + 0.054, cz + dz + 0.027])); });
  // Bottom row
  [[-0.13, 0, '#1b1b20'], [-0.03, 0.06, '#2a2a34'], [0.08, 0, '#1b1b20']].forEach(([dx, dz, c], i) => pop(k, C(0) + dx, lo, cz + dz, { hair: ['#17120e', '#3a3a42', '#6b3a22'][i], style: ['hat', 'hood', 'spikes'][i], body: c, s: 1.4 })); k.tube([[C(0) - 0.16, lo + 0.005, f + 0.05], [C(0) - 0.05, lo + 0.08, f + 0.08], [C(0) + 0.05, lo + 0.12, f + 0.07], [C(0) + 0.12, lo + 0.06, f + 0.08], [C(0) + 0.06, lo + 0.005, f + 0.09]], 0.004, '#efe9dc');
  [0, 1].forEach((j) => { k.box(0.13, 0.155, 0.12, '#d9d5ca', [C(1) - 0.1, lo + 0.078 + j * 0.156, cz + 0.05], { r: 0.002 }); face(root, BOXES.space(), 0.128, 0.153, [C(1) - 0.1, lo + 0.078 + j * 0.156, cz + 0.1105]); }); pop(k, C(1) + 0.03, lo, f, { hair: '#c0211c', style: 'cap', body: '#c0211c', skin: '#8a7048', s: 1.3 }); pop(k, C(1) + 0.13, lo, f, { hair: '#17120e', style: 'spikes', body: '#ece8de', s: 1.2 }); hero(k, C(1) + 0.06, lo, cz - 0.06, { h: 0.24, top: '#26262c', pants: '#26262c', hair: '#17120e', style: 'bush' });
  let by = lo; [['stripes', 0.3, 0.062, '#e9dcc0'], ['burrito', 0.29, 0.075, '#ecd9a0'], ['harmonies', 0.28, 0.066, '#17505c'], ['akai', 0.27, 0.084, '#b3152a']].forEach(([n, w, h, c], i) => { const x = C(2) - 0.045 + (i % 2) * 0.006; k.box(w, h, 0.24, c, [x, by + h / 2, cz + 0.05], { r: 0.002 }); face(root, BOXES[n](), w - 0.003, h - 0.003, [x, by + h / 2, cz + 0.1705]); by += h; });
  [['clue', 0.17, -0.02, '#e9c81c'], ['munchkin', 0.135, 0.12, '#d8b26a']].forEach(([n, dx, a, c]) => k.at([C(2) + dx, lo + 0.14, cz + 0.04], [0, 0, a], 1, () => { k.box(0.034, 0.27, 0.22, c, [0, 0, 0], { r: 0.002 }); const q = face(root, BOXES[n](), 0.032, 0.266, [C(2) + dx, lo + 0.14, cz + 0.1505], [0, 0, a]); q.receiveShadow = true; }));
  k.box(0.3, 0.17, 0.22, '#8f959c', [C(3) + 0.02, lo + 0.085, cz - 0.03], { r: 0.012 }); k.add(crumple(0.07, 8), '#2c3f6b', [C(3) - 0.05, lo + 0.19, cz - 0.02], { mat: 'matte', scale: [1.4, 0.7, 1] }); k.add(crumple(0.05, 4), '#c9b04a', [C(3) + 0.08, lo + 0.18, cz], { mat: 'matte' });

  // On top of it
  const t = HH; k.lathe([[0, 0], [0.066, 0], [0.07, 0.004], [0.066, 0.036], [0.06, 0.042], [0.054, 0.036], [0.054, 0.012], [0, 0.012]], '#d8481c', [-0.58, t, cz + 0.08], { mat: 'satin' });
  k.lathe([[0, 0], [0.028, 0], [0.03, 0.004], [0.03, 0.2], [0.022, 0.215], [0.014, 0.218], [0.014, 0.24], [0, 0.24]], '#e9b8a8', [-0.4, t, cz + 0.04], { mat: 'gloss' }); k.cyl(0.0305, 0.0305, 0.06, '#efe6d2', [-0.4, t + 0.14, cz + 0.04], { seg: 28 }); k.cyl(0.0306, 0.0306, 0.016, '#c8483a', [-0.4, t + 0.15, cz + 0.04], { seg: 28 });
  k.at([0.33, t, cz + 0.06], [0, 0.2, 0], 1, () => { k.cyl(0.1, 0.075, 0.012, '#e9e4d8', [0, 0.006, 0], { seg: 36 }); k.add(crumple(0.075, 5), '#ece6dc', [0, 0.035, 0], { scale: [1.3, 0.5, 1], mat: 'satin' }); });
  const coil = [...Array(90)].map((_, i) => { const a = i / 89, x = 0.44 + a * 0.24, q = i * 0.9; return [x, t + 0.016 + Math.cos(q) * 0.011 + Math.sin(a * PI) * 0.02, cz + 0.11 + Math.sin(a * 5) * 0.02 + Math.sin(q) * 0.011]; }); k.tube(coil, 0.0035, '#131216', { seg: 420, rs: 5 }); k.box(0.085, 0.03, 0.06, '#c0211c', [0.55, t + 0.015, cz + 0.02], { rot: [0, 0.1, 0], mat: 'satin' });
  k.lathe([[0, 0], [0.036, 0], [0.038, 0.006], [0.038, 0.1], [0.014, 0.13], [0.013, 0.145], [0, 0.145]], '#e6e9e2', [0.24, t, cz - 0.1], { mat: 'gloss' }); k.tube([[0.24, t + 0.145, cz - 0.1], [0.24, t + 0.175, cz - 0.1], [0.255, t + 0.178, cz - 0.07]], 0.005, '#f2f0ea');
  k.at([0.7, t, cz + 0.07], [0, 0.25, 0], 1, () => { k.box(0.1, 0.006, 0.12, '#141317', [0, 0.003, 0]); [-1, 1].forEach((s) => k.box(0.005, 0.075, 0.12, '#141317', [s * 0.048, 0.037, 0])); k.box(0.1, 0.045, 0.005, '#141317', [0, 0.022, 0.058]); k.box(0.1, 0.1, 0.005, '#141317', [0, 0.05, -0.058]); for (let i = 0; i < 5; i++) k.box(0.086, 0.07, 0.003, i % 2 ? '#c9a878' : '#b8905c', [0, 0.042, 0.04 - i * 0.012], { r: 0.001, rot: [-0.1, 0, 0] }); });
  // Speakers; the right one hides behind the mouse and carries the tram
  live.cones = [];
  SPEAKERS.forEach(([x, dz]) => {
    const zf = cz + 0.105 + dz; k.box(0.17, 0.25, 0.2, '#121115', [x, t + 0.125, cz + dz], { r: 0.005, mat: 'satin' });
    [[0.085, 0.052], [0.195, 0.025]].forEach(([dy, rad]) => {
      k.torus(rad, 0.006, '#2b2a30', [x, t + dy, zf - 0.004], { mat: 'satin' });
      const c = new Kit(); c.lathe([[0, -0.006], [rad * 0.3, -0.004], [rad * 0.34, -0.014], [rad * 0.86, -0.001], [rad * 0.95, 0.004], [rad, 0]], '#2e2c33', [0, 0, 0], { rot: [PI / 2, 0, 0], mat: 'satin' }); c.sph(rad * 0.3, '#46434c', [0, 0, -0.008], { scale: [1, 1, 0.5], mat: 'gloss' });
      const g = c.build(); g.position.set(x, t + dy, zf - 0.002); g.userData.z = zf - 0.002; g.children.forEach((m) => { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; }); root.add(g); live.cones.push(g);
    });
    k.sph(0.002, '#5ab8ff', [x + 0.065, t + 0.018, zf - 0.004], { mat: 'glow', seg: 8 });
  });
  // Grey critter with leaf ears on the left speaker
  k.at([SPEAKERS[0][0] - 0.02, t + 0.25, cz + 0.03], [0, 0.2, 0], 1, () => { k.sph(0.018, '#9a9ea0', [0, 0.016, 0]); k.sph(0.022, '#a8acae', [0, 0.044, 0.004]); [-1, 1].forEach((s) => { const q = new THREE.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(0.02, 0.012, 0.05, 0.004); q.quadraticCurveTo(0.03, -0.018, 0, 0); k.ext(q, 0.004, '#3fae52', [s * 0.016, 0.054, 0], { rot: [0, s < 0 ? PI : 0, s * 0.5] }); k.sph(0.003, '#17120e', [s * 0.008, 0.047, 0.024], { mat: 'gloss' }); }); });
  mouseFigure(k, SPEAKERS[1][0] + 0.005, t, cz + 0.125);
  k.box(0.21, 0.055, 0.2, '#efece4', [SPEAKERS[1][0], t + 0.278, cz - 0.03], { r: 0.003 }); tram(k, SPEAKERS[1][0] + 0.005, t + 0.306, cz - 0.03);
  root.add(k.build());
}

/** White and blue model-kit robot with black wings. */
function mech(k, x, y, z) {
  k.at([x, y, z], [0, -0.3, 0], 1, () => {
    const w = '#e9e6df', b = '#2c4a9a', r = '#c0302a', g = '#5a5c64';
    [-1, 1].forEach((s) => { k.box(0.03, 0.06, 0.032, w, [s * 0.026, 0.045, 0.004], { rot: [0, 0, s * 0.16], r: 0.004 }); k.box(0.034, 0.016, 0.055, r, [s * 0.034, 0.009, 0.01], { r: 0.004 }); k.box(0.022, 0.05, 0.026, g, [s * 0.018, 0.092, 0], { rot: [0, 0, s * 0.12] }); k.box(0.036, 0.034, 0.038, w, [s * 0.056, 0.156, 0], { rot: [0, 0, s * -0.2], r: 0.004 }); k.box(0.018, 0.07, 0.022, w, [s * 0.07, 0.112, 0.012], { rot: [-0.4, 0, s * 0.2] });
      const q = new THREE.Shape(); [[0, 0], [0.09, 0.07], [0.12, 0.03], [0.1, 0.02], [0.105, -0.02], [0.08, -0.005], [0.075, -0.05], [0.05, -0.02], [0.03, -0.04]].forEach((p, i) => (i ? q.lineTo(...p) : q.moveTo(...p))); k.ext(q, 0.004, '#17161c', [s * 0.012, 0.16, -0.03], { rot: [0, s < 0 ? PI + 0.3 : -0.3, 0] }); });
    k.box(0.06, 0.05, 0.045, b, [0, 0.146, 0], { r: 0.006 }); k.box(0.03, 0.02, 0.01, '#e0b41c', [0, 0.158, 0.024], { r: 0.002 }); k.box(0.036, 0.022, 0.034, r, [0, 0.114, 0]); k.box(0.026, 0.028, 0.028, w, [0, 0.188, 0.002], { r: 0.006 }); [-1, 1].forEach((s) => k.box(0.004, 0.034, 0.002, '#e0b41c', [s * 0.012, 0.213, 0.014], { rot: [0, 0, -s * 0.6], r: 0 })); k.box(0.018, 0.005, 0.002, '#58ff9a', [0, 0.19, 0.0165], { r: 0, mat: 'glow' });
  });
}

/** Wooden kit model of a yellow Lisbon tram. */
function tram(k, x, y, z) {
  k.at([x, y, z], [0, -0.12, 0], 1, () => {
    const w = '#c9a06a', yl = '#dca01c'; k.box(0.2, 0.004, 0.06, '#4a3a2a', [0, 0.002, 0]); [-0.018, 0.018].forEach((d) => k.box(0.2, 0.004, 0.003, '#8a8378', [0, 0.006, d], { mat: 'metal' }));
    [-0.04, 0.04].forEach((d) => [-1, 1].forEach((s) => k.cyl(0.011, 0.011, 0.004, '#3a2c20', [d, 0.018, s * 0.02], { rot: [PI / 2, 0, 0] }))); k.box(0.15, 0.03, 0.05, yl, [0, 0.038, 0], { r: 0.003 }); k.box(0.17, 0.008, 0.052, '#8a6a42', [0, 0.024, 0]);
    k.box(0.144, 0.03, 0.04, '#6a5238', [0, 0.066, 0], { r: 0 }); for (let i = 0; i < 8; i++) [-1, 1].forEach((s) => k.box(0.005, 0.032, 0.004, w, [-0.07 + i * 0.02, 0.068, s * 0.0235], { r: 0.0005 })); for (let i = 0; i < 7; i++) k.box(0.013, 0.02, 0.001, '#e8ddb8', [-0.06 + i * 0.02, 0.066, 0.0208], { r: 0 });
    [-1, 1].forEach((s) => k.box(0.004, 0.05, 0.046, w, [s * 0.074, 0.06, 0])); k.box(0.165, 0.007, 0.056, w, [0, 0.087, 0], { r: 0.002 }); k.box(0.12, 0.009, 0.034, '#dcbf8c', [0, 0.095, 0], { r: 0.003 }); k.tube([[0.0, 0.1, 0], [0.03, 0.12, 0], [0.065, 0.142, 0]], 0.0016, '#4a3a2a');
    k.sph(0.022, '#b0582a', [-0.108, 0.026, 0.012], { mat: 'satin' }); k.sph(0.013, '#e9d2b0', [-0.108, 0.03, 0.028]);
  });
}

function corner(root, live) {
  const k = new Kit(), y = 1.22, zc = Z0 + 0.13, x1 = -0.7;
  k.box(x1 - XL, 0.034, 0.25, '#a39d92', [(XL + x1) / 2, y - 0.017, Z0 + 0.125], { r: 0.003, mat: 'satin' }); [XL + 0.06, x1 - 0.02].forEach((x) => { k.box(0.04, 0.12, 0.012, '#b4aea3', [x, y - 0.005, Z0 + 0.008], { mat: 'metal' }); k.box(0.03, 0.03, 0.24, '#b4aea3', [x, y - 0.03, Z0 + 0.124], { mat: 'metal' }); });
  // Trooper with a raised arm, then a little wooden sign
  hero(k, XL + 0.08, y, zc + 0.03, { h: 0.27, top: '#17161a', pants: '#17161a', boots: '#0c0b0e', hair: '#17161a', style: 'hood', skin: '#26252a', arms: [0.2, 2.6], mat: 'gloss', ry: 0.4 });
  k.box(0.13, 0.05, 0.012, '#c9a06a', [-1.24, y + 0.022, zc + 0.05], { rot: [-0.95, 0, 0.04], mat: 'matte' }); k.box(0.08, 0.02, 0.002, '#3a2c20', [-1.24, y + 0.027, zc + 0.056], { rot: [-0.95, 0, 0.04], r: 0 });
  // Lightsaber hilt standing on its pommel
  k.at([-0.965, y, zc + 0.02], [0, 0, 0], 1, () => { k.cyl(0.016, 0.017, 0.12, '#17161a', [0, 0.06, 0], { mat: 'satin' }); for (let i = 0; i < 6; i++) k.box(0.005, 0.1, 0.004, '#2c2a30', [Math.cos(i) * 0.017, 0.06, Math.sin(i) * 0.017]); k.cyl(0.0175, 0.0175, 0.13, '#cfcbc0', [0, 0.185, 0], { mat: 'chrome' }); k.cyl(0.0195, 0.0195, 0.014, '#8f8a80', [0, 0.128, 0], { mat: 'metal' }); k.box(0.012, 0.028, 0.012, '#c79a45', [0, 0.17, 0.018], { mat: 'metal' }); k.lathe([[0.013, 0], [0.0175, 0], [0.018, 0.02], [0.013, 0.036]], '#cfcbc0', [0, 0.25, 0], { mat: 'chrome' }); });
  root.add(k.build());
  gearClock(root, live, -1.1, y, zc - 0.03, 0.92);
  lighterTower(root, live, TOWER.x, y + 0.002, TOWER.z);
}

function armchair(root) {
  const g = new THREE.Group(); g.position.set(-0.94, 0, -1.24); g.rotation.y = 0.5; root.add(g);
  const m = std({ map: leather(), roughness: 0.42, envMapIntensity: 0.9 });
  const part = (w, h, d, p, r = [0, 0, 0], rad = 0.07) => g.add(mesh(new RoundedBoxGeometry(w, h, d, 5, rad), m, p, r));
  part(0.74, 0.29, 0.72, [0, 0.145, 0], [0, 0, 0], 0.035); // solid base, straight down to the floor
  part(0.7, 0.19, 0.66, [0, 0.37, 0.025], [-0.04, 0, 0]); part(0.68, 0.46, 0.18, [0, 0.64, -0.265], [-0.2, 0, 0]); part(0.66, 0.25, 0.2, [0, 0.89, -0.335], [-0.26, 0, 0], 0.085);
}

// ------------------------------------------------------------------ table, bed, legs

function shoe(k, canvas) {
  // Low-top skate shoe. Toe points to -z.
  const S = (z, w, h, y) => ({ p: [0, y, z], w, h, n: 2.3 });
  k.add(loft([S(-0.142, 0.012, 0.012, 0.018), S(-0.136, 0.03, 0.016, 0.018), S(-0.11, 0.045, 0.018, 0.018), S(-0.06, 0.051, 0.018, 0.018), S(0, 0.043, 0.018, 0.018), S(0.07, 0.038, 0.018, 0.018), S(0.115, 0.036, 0.018, 0.018), S(0.134, 0.022, 0.016, 0.018), S(0.138, 0.008, 0.01, 0.018)], { seg: 30 }), '#ece6d8', [0, 0, 0], { mat: 'matte' });
  k.add(loft([S(-0.13, 0.014, 0.012, 0.034), S(-0.118, 0.034, 0.024, 0.034), S(-0.085, 0.045, 0.034, 0.036), S(-0.045, 0.046, 0.042, 0.038), S(-0.005, 0.041, 0.054, 0.04), S(0.035, 0.037, 0.066, 0.042), S(0.08, 0.035, 0.07, 0.042), S(0.115, 0.03, 0.07, 0.042), S(0.128, 0.014, 0.06, 0.044)], { seg: 30 }), canvas, [0, 0, 0], { mat: 'matte' });
  k.add(new THREE.TorusGeometry(1, 0.03, 6, 40), '#2b1a1c', [0, 0.0265, 0], { rot: [PI / 2, 0, 0], scale: [0.0505, 0.137, 0.05] });
  k.sph(0.03, '#17120e', [0, 0.106, 0.07], { scale: [0.9, 0.3, 1.5] });
  for (let i = 0; i < 5; i++) k.tube([[-0.024, 0.07 + i * 0.0075, -0.052 + i * 0.019], [0, 0.081 + i * 0.0085, -0.055 + i * 0.019], [0.024, 0.07 + i * 0.0075, -0.052 + i * 0.019]], 0.0034, '#ece6d8', { rs: 6 });
}

function table(root, live) {
  const k = new Kit(), t = 0.44, zc = 0.12;
  k.box(1.24, 0.05, 0.62, '#17151a', [0, t - 0.025, zc], { r: 0.003, mat: 'satin' }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(0.05, t - 0.05, 0.05, '#17151a', [a * 0.595, (t - 0.05) / 2, zc + b * 0.285], { mat: 'satin' }));
  // Laptop
  const lx = -0.17, lz = 0.1; k.box(0.36, 0.014, 0.245, '#232228', [lx, t + 0.009, lz + 0.05], { r: 0.005, mat: 'satin' });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) k.box(0.0185, 0.003, 0.015, '#111015', [lx - 0.143 + c * 0.022, t + 0.0172, lz - 0.028 + r * 0.0185], { r: 0.0012, seg: 1 }); k.box(0.1, 0.0015, 0.06, '#1a191e', [lx, t + 0.0165, lz + 0.128], { r: 0.0006 });
  live.laptop = new THREE.Group(); live.laptop.position.set(lx, t + 0.02, lz - 0.072); live.laptop.rotation.x = -0.26; root.add(live.laptop);
  const lid = new Kit(); lid.box(0.36, 0.236, 0.007, '#232228', [0, 0.118, -0.004], { r: 0.003, mat: 'satin' }); live.laptop.add(lid.build());
  // Lemon tea, water bottle, controller, foil, paper bag
  bottle(k, -0.52, t, 0.02, 1, '#c98a3a', '#e6c81c', '#e9ecd8', '#7ab51c'); bottle(k, 0.53, t, 0.0, 1.32, '#e8f0f2', '#e98a9c', '#f2e4e6', '#d9566e');
  k.at([0.12, t + 0.012, 0.34], [0, 0.5, 0], 1, () => { const c = '#17161a'; k.box(0.1, 0.03, 0.062, c, [0, 0.012, 0], { r: 0.014, seg: 4 }); [-1, 1].forEach((s) => { k.sph(0.026, c, [s * 0.052, 0.008, 0.022], { scale: [0.85, 0.72, 1.7], rot: [0, s * 0.35, 0] }); k.cyl(0.0085, 0.007, 0.012, '#26252a', [s * 0.03, 0.032, s < 0 ? -0.008 : 0.012]); }); [['#e8b41e', 0, -1], ['#3fa046', 0, 1], ['#d3342a', 1, 0], ['#2a62b8', -1, 0]].forEach(([col, a, b]) => k.sph(0.0038, col, [0.036 + a * 0.008, 0.028, -0.01 + b * 0.008], { mat: 'gloss', seg: 10 })); k.sph(0.006, '#e8e4da', [0, 0.027, -0.016], { scale: [1, 0.4, 1], mat: 'gloss' }); });
  k.at([-0.46, t + 0.028, 0.29], [0.1, 0.4, 0.2], 1, () => k.add(crumple(0.035, 6), '#d9d7d0', [0, 0, 0], { mat: 'metal', scale: [1.4, 0.7, 1.1] })); k.add(crumple(0.05, 3), '#b08a5c', [0.4, t + 0.022, -0.09], { mat: 'matte', scale: [1.7, 0.45, 1.1], rot: [0, 0.4, 0] });
  k.at([-0.44, t + 0.009, 0.16], [0, 0.7, PI / 2], 1, () => { k.box(0.0145, 0.062, 0.01, '#2a62b8', [0, 0, 0], { r: 0.003, mat: 'gloss' }); k.box(0.012, 0.013, 0.009, '#d4d0c6', [0, 0.037, 0], { mat: 'chrome' }); });
  root.add(k.build());

  // Feet up on the table: your view from the sofa
  const up = new Kit(), canvas = '#7a2226';
  [[0.2, -0.16, 0.12, 0], [0.315, 0.14, -0.1, 0.035]].forEach(([x, ry, rz, dz]) => up.at([x, t + 0.15, 0.33 - dz], [1.2, 0, 0], 1, () => up.at([0, 0, 0], [0, ry, rz], 1.04, () => shoe(up, canvas))));
  [[0.2, 0.12], [0.315, 0.36]].forEach(([x, kx]) => up.tube([[x, t + 0.1, 0.43], [x, t + 0.12, 0.56], [(x + kx) / 2, t + 0.17, 0.85], [kx, t + 0.17, 1.15], [kx, t + 0.1, 1.6]], 0.062, '#232a3d', { rs: 14, seg: 28, mat: 'matte' }));
  live.feetUp = up.build(); root.add(live.feetUp);
  const down = new Kit(); down.at([-0.66, 0.002, 1.02], [0, 0.5, 0], 1, () => shoe(down, canvas)); down.at([-0.52, 0.002, 1.0], [0, 0.14, 0], 1, () => shoe(down, canvas)); live.feetDown = down.build(); live.feetDown.visible = false; root.add(live.feetDown);
}

function crumple(r, seed) {
  const g = new THREE.IcosahedronGeometry(r, 6), p = g.attributes.position, v = new THREE.Vector3();
  const h = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + seed) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.34 * h(Math.round(v.x * 900), Math.round(v.y * 900), Math.round(v.z * 900))); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

function linen() {
  return canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); const r = rng(31);
    for (let i = 0; i < 256; i += 2) { const a = 90 + r() * 80, b = 90 + r() * 80; c.fillStyle = `rgba(${a},${a},${a},.5)`; c.fillRect(i, 0, 1, h); c.fillStyle = `rgba(${b},${b},${b},.5)`; c.fillRect(0, i, w, 1); }
  }, { srgb: false, repeat: [3, 2] });
}

/** A stuffed cushion: plump middle, thin seam, corners that stick out a little. Faces -z and +z. */
function pillow(w, h, t, seed) {
  const N = 40, P = [], U = [], I = [], half = w / h, bend = (u) => Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35); // more points near the seam
  const seam = (u, v) => { const q = 1 - 0.045 * (u * u * v * v) ** 3; return [(w / 2) * u * (1 - 0.035 * (1 - v * v)) * q, (h / 2) * v * (1 - 0.045 * (1 - u * u)) * q]; };
  for (const side of [1, -1]) {
    const base = P.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = bend((i / N) * 2 - 1), v = bend((j / N) * 2 - 1), eu = 1 - u * u, ev = 1 - v * v, fill = (Math.max(0, eu) * Math.max(0, ev)) ** 0.36;
      const crease = 0.07 * Math.sin((u * half + v) * 5 + seed) * Math.sin((u * half - v) * 4.2 + seed * 2.3) + 0.16 * Math.sin(Math.atan2(v, u) * 14 + seed) * (u * u * v * v) ** 0.5;
      const [x, y] = seam(u, v); P.push(x, y, side * t * fill * (1 + crease)); U.push(i / N, j / N);
      if (i < N && j < N) { const a = base + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; side > 0 ? I.push(a, b, d, a, d, c) : I.push(a, d, b, a, c, d); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const edge = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) { const a = (j / 12) * 2 - 1; edge.push(new THREE.Vector3(...[seam(a, -1), seam(1, a), seam(-a, 1), seam(-1, -a)][i], 0)); }
  return [g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true, 'catmullrom', 0.3), 120, 0.0048, 6, true)];
}

function sofa(root) {
  // L-shaped: the long part along the back wall, the chaise running down beside the ledge
  const k = new Kit(), { x: CX, z: CZ } = CHAISE, x0 = XL + 0.015, x1 = LEDGE.x - 0.012, F = 1.25, up = '#7d7265', dk = '#6a6056', o = { mat: 'matte', seg: 4 };
  const block = (a, b, y0, y1, c, d, col, r) => k.box(b - a, y1 - y0, d - c, col, [(a + b) / 2, (y0 + y1) / 2, (c + d) / 2], { ...o, r });
  block(x0 + 0.03, x1, 0, 0.05, F + 0.04, Z1 - 0.03, '#1d1a19', 0.004); block(CX + 0.04, x1, 0, 0.05, CZ + 0.04, F + 0.1, '#1d1a19', 0.004);
  block(x0, x1, 0.04, 0.27, F, Z1 - 0.01, up, 0.025); block(CX, x1, 0.04, 0.27, CZ, F + 0.12, up, 0.025);
  const arm = x0 + 0.13, mid = (arm + CX) / 2; block(arm, mid - 0.002, 0.255, 0.44, F - 0.005, Z1 - 0.1, up, 0.045); block(mid + 0.002, CX - 0.002, 0.255, 0.44, F - 0.005, Z1 - 0.1, up, 0.045); block(CX + 0.002, x1, 0.255, 0.44, CZ - 0.005, Z1 - 0.1, up, 0.045);
  block(x0, arm, 0.04, 0.6, F, Z1 - 0.01, dk, 0.04); block(x0, x1, 0.2, 0.76, Z1 - 0.13, Z1 - 0.008, dk, 0.04);
  // Taupe bolster against the wall under the saucer
  k.at([arm + 0.125, 0.57, 1.66], [PI / 2, 0, 0], 1, () => {
    const pts = [[0.004, -0.43], [0.05, -0.436], [0.092, -0.43], [0.116, -0.41], [0.123, -0.37]]; for (let i = -6; i <= 6; i++) pts.push([0.122 + 0.003 * Math.sin(i * 2.1), i * 0.055]); pts.push([0.123, 0.37], [0.116, 0.41], [0.092, 0.43], [0.05, 0.436], [0.004, 0.43]);
    k.lathe(pts, '#8a7f73', [0, 0, 0], { mat: 'matte' }); [-1, 1].forEach((e) => { k.torus(0.112, 0.0045, '#6f655a', [0, e * 0.414, 0], { rot: [PI / 2, 0, 0] }); k.sph(0.016, '#6f655a', [0, e * 0.436, 0], { scale: [1, 0.45, 1] }); });
  });
  // The patterned throw, one piece on each part, hanging over the open edges
  const cover = std({ map: art.sheet(), roughness: 0.95, side: THREE.DoubleSide });
  const drape = (a, b, front, left, nx, nz) => {
    const HANG = 0.19, len = Z1 - 0.1 - front, wide = b - a, sx = left ? HANG : 0, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const X = a - sx + (p.getX(i) + 0.5) * (wide + sx), Z = front - HANG + (p.getY(i) + 0.5) * (len + HANG), side = left && Z < F - 0.02;
      const ox = side ? Math.max(0, a - X) : 0, oz = Math.max(0, front - Z), over = Math.min(HANG, Math.hypot(ox, oz)), x = Math.max(X, a), z = Math.max(Z, front);
      const wave = Math.sin(x * 7 + Math.sin(z * 9) * 1.6) * 0.007 + Math.sin(x * 17 - z * 11) * 0.004 + Math.sin(z * 23 + x * 5) * 0.003, fold = over / HANG * 0.012 * (1 + Math.sin((ox > oz ? z : x) * 24 + Math.sin(x * 9 + z * 7)));
      const tuck = left ? 0 : Math.max(0, x - (b - 0.02)) * 0.2; p.setXYZ(i, x - (ox > 0 ? 0.008 + fold : 0), 0.459 + wave - over * 0.97 - tuck, z - (oz > 0 ? 0.008 + fold : 0));
      const t = (Z - front + HANG) / 1.24; uv.setXY(i, X * 0.62 / 1.6, t > 0.98 ? 1.96 - t : t);
    }
    g.computeVertexNormals(); root.add(mesh(g, cover));
  };
  drape(arm + 0.01, CX + 0.012, F - 0.012, false, 90, 60); drape(CX - 0.012, x1, CZ - 0.012, true, 50, 100);
  // Three big back cushions against the wall, two small ones leaning on them
  const weave = linen(), cloth = (color, trim) => [std({ color, roughness: 1, bumpMap: weave, bumpScale: 1.4 }), std({ color: trim, roughness: 0.9 })], taupe = cloth('#a39a8a', '#6f6659');
  const put = (w, h, t, x, back, [lean, ry, rz], m, seed, side) => { // side: against the ledge instead of the back
    const [body, piping] = pillow(w, h, t, seed), o = mesh(body, m[0], [0, 0, 0], [lean, ry, rz]); o.add(mesh(piping, m[1])); o.rotation.order = 'YXZ'; o.updateMatrixWorld();
    const b = new THREE.Box3().setFromObject(o, true); o.position.set(side ? back - b.max.x : x, 0.45 - b.min.y, side ? x : back - b.max.z); root.add(o);
  };
  [-0.645, 0.16, 0.965].forEach((x, i) => put(0.8, 0.46, 0.125, x, Z1 - 0.125, [0.2, 0, [0.012, -0.015, 0.01][i]], taupe, i + 1));
  put(0.42, 0.42, 0.11, -0.5, Z1 - 0.34, [0.42, 0.16, 0.07], cloth('#6e2a2a', '#3f1618'), 5); put(0.4, 0.4, 0.11, 0.44, Z1 - 0.34, [0.44, -0.2, -0.09], cloth('#a98f45', '#6f5a28'), 6);
  put(0.6, 0.4, 0.11, 1.02, LEDGE.x - 0.004, [0.2, PI / 2, 0.02], taupe, 8, true);
  // Navy fleece blanket, dropped in a heap
  const heap = new THREE.SphereGeometry(1, 90, 60), hp = heap.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { v.fromBufferAttribute(hp, i); const f = 1 + 0.09 * Math.sin(v.x * 6 + Math.sin(v.y * 7) * 2) + 0.07 * Math.sin(v.z * 9 - v.x * 5 + v.y * 4) + 0.035 * Math.sin(v.y * 19 + v.x * 13); hp.setXYZ(i, v.x * f * 0.3, Math.max(v.y, -0.3) * f * 0.17, v.z * f * 0.27); }
  heap.computeVertexNormals(); root.add(mesh(heap, std({ color: '#1f2f5c', roughness: 1 }), [x1 - 0.3, 0.495, 0.48]));
  // Headphones
  k.at([0.96, 0.5, 1.2], [-1.25, 0, 0.4], 1, () => { k.torus(0.082, 0.009, '#17161a', [0, 0.03, 0], { arc: PI, mat: 'satin' }); k.torus(0.082, 0.004, '#b8201c', [0, 0.03, 0.01], { arc: PI, mat: 'gloss' }); [-1, 1].forEach((s) => { k.cyl(0.04, 0.04, 0.034, '#17161a', [s * 0.08, 0.005, 0], { rot: [0, 0, PI / 2], mat: 'satin' }); k.torus(0.03, 0.012, '#26252a', [s * 0.062, 0.005, 0], { rot: [0, PI / 2, 0], mat: 'matte' }); k.cyl(0.026, 0.026, 0.004, '#b8201c', [s * 0.099, 0.005, 0], { rot: [0, 0, PI / 2], mat: 'gloss' }); }); });
  root.add(k.build());
}

// ------------------------------------------------------------------ the right-hand corner

/** Where each guitar lives: the 335 on its floor stand, the other two on the wall over the ledge. */
export const GUITAR_SPOT = {
  tele: { z: -0.37, hang: 1.9 },
  lp: { z: 0.12, hang: 1.9 },
  es335: { pos: [1.2, 0.085, -1.44], ry: -0.2, lean: -0.2 },
};

function rightCorner(root, live) {
  const k = new Kit(), { x: LX, h: LH } = LEDGE, depth = XR - LX, zl = Z1 - Z0; live.guitars = buildGuitars();
  // Rough concrete ledge along the wall
  const g = new THREE.BoxGeometry(depth, LH, zl, 14, 14, 90), p = g.attributes.position, r = rng(71), n = {};
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), edge = x < -depth / 2 + 0.02 && y > LH / 2 - 0.02, key = `${y.toFixed(2)},${z.toFixed(2)}`; const q = (n[key] ??= r()); if (edge) p.setXYZ(i, x + q * 0.02, y - q * 0.016, z); else if (x < -depth / 2 + 0.01) p.setX(i, x + q * 0.005); }
  g.computeVertexNormals();
  const plain = std({ color: '#d9d0c1', roughness: 0.97, bumpMap: live.mats0.bump, bumpScale: 2 }), top = std({ map: concrete(), roughness: 0.96 });
  root.add(mesh(g, [plain, plain, top, plain, plain, plain], [LX + depth / 2, LH / 2, (Z0 + Z1) / 2]));
  // Moving box with stars on it, the bat box, and one more on the slant
  const bx = XR - 0.21, bz = Z0 + 0.24, star = std({ map: art.stars(), roughness: 0.95 }); const carton = mesh(new RoundedBoxGeometry(0.38, 0.86, 0.42, 2, 0.006), star, [bx, LH + 0.43, bz], [0, 0.06, 0]); root.add(carton);
  k.at([bx - 0.02, LH + 0.86, bz + 0.02], [0, 0.22, 0], 1, () => k.box(0.34, 0.1, 0.24, '#121116', [0, 0.05, 0], { r: 0.003 })); face(root, BOXES.bat(), 0.33, 0.096, [bx - 0.02 + Math.sin(0.22) * 0.121, LH + 0.91, bz + 0.02 + Math.cos(0.22) * 0.121], [0, 0.22, 0]); k.box(0.2, 0.28, 0.05, '#17161b', [bx - 0.14, LH + 1.0, bz - 0.12], { rot: [0, 0.2, -0.6], r: 0.003 });
  // Black drawer unit on castors
  const dz = -0.86; k.at([XR - 0.2, LH, dz], [0, -PI / 2, 0], 1, () => {
    const bl = '#17151a', wh = '#ece8dd'; k.box(0.36, 0.02, 0.36, bl, [0, 0.06, 0]); k.box(0.36, 0.02, 0.36, bl, [0, 0.72, 0]); [-1, 1].forEach((s) => k.box(0.02, 0.67, 0.36, bl, [s * 0.17, 0.39, 0])); k.box(0.34, 0.66, 0.01, bl, [0, 0.39, -0.17]);
    let y = 0.075; [0.21, 0.16, 0.125, 0.1].forEach((h) => { k.box(0.312, h - 0.008, 0.33, wh, [0, y + h / 2, 0.012], { r: 0.003 }); y += h + 0.012; }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { k.cyl(0.022, 0.022, 0.016, '#0c0b0e', [a * 0.15, 0.022, b * 0.14], { rot: [0, 0, PI / 2], mat: 'gloss' }); k.box(0.02, 0.03, 0.02, '#8f8a80', [a * 0.15, 0.045, b * 0.14], { mat: 'metal' }); });
    k.cyl(0.036, 0.036, 0.002, '#20231f', [0.04, 0.38, 0.178], { rot: [PI / 2, 0, 0], seg: 28, scale: [0.85, 1, 1.15] }); k.torus(0.031, 0.002, '#8fae5a', [0.04, 0.38, 0.1795], { scale: [0.85, 1.15, 0.5] }); k.sph(0.013, '#d8d2c4', [0.04, 0.385, 0.179], { scale: [1, 1.2, 0.15] });
    k.at([-0.02, 0.86, 0.02], [-0.25, 0, 0], 1, () => { k.cyl(0.13, 0.13, 0.014, '#b9b7ac', [0, 0, 0], { rot: [PI / 2, 0, 0], seg: 40 }); k.torus(0.13, 0.009, '#d3d0c5', [0, 0, 0.004]); k.torus(0.095, 0.003, '#8f9790', [0, 0, 0.009]); });
  });
  // Astronaut projector: click for stars on the ceiling
  const [ax, , az] = ASTRONAUT; k.at([ax, LH, az], [0, -1.1, 0], 1, () => {
    const w = '#f1efe9', gr = '#b9bcc2'; k.cyl(0.05, 0.055, 0.012, '#8f949c', [0, 0.006, 0], { seg: 28 }); [-1, 1].forEach((s) => { k.cyl(0.02, 0.018, 0.08, w, [s * 0.022, 0.05, 0]); k.sph(0.024, w, [s * 0.024, 0.02, 0.01], { scale: [0.9, 0.6, 1.4] }); k.torus(0.019, 0.003, gr, [s * 0.022, 0.056, 0], { rot: [PI / 2, 0, 0] }); k.tube([[s * 0.036, 0.145, 0], [s * 0.066, 0.11, 0.012], [s * 0.058, 0.078, 0.03]], 0.014, w); k.sph(0.015, gr, [s * 0.057, 0.074, 0.034]); });
    k.sph(0.044, w, [0, 0.12, 0], { scale: [1, 1.15, 0.9] }); k.box(0.05, 0.07, 0.03, w, [0, 0.13, -0.045], { r: 0.008 }); k.box(0.03, 0.02, 0.008, '#4a72b0', [0, 0.128, 0.04], { r: 0.003 }); k.sph(0.055, w, [0, 0.205, 0], { mat: 'gloss' }); k.sph(0.047, '#17130f', [0, 0.207, 0.015], { mat: 'gloss', scale: [1, 0.86, 1] }); [-1, 1].forEach((s) => k.cyl(0.013, 0.013, 0.012, gr, [s * 0.055, 0.205, 0], { rot: [0, 0, PI / 2] }));
  });
  live.lens = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 10), new THREE.MeshBasicMaterial({ color: '#241c18' })); live.lens.position.set(ax - 0.054, LH + 0.215, az + 0.028); root.add(live.lens);

  // Tele and Les Paul on padded hangers, one slim lamp above
  for (const id of ['tele', 'lp']) {
    const o = live.guitars[id], { z, hang } = GUITAR_SPOT[id]; o.position.set(XR - 0.085, hang - o.userData.guitar.nut / 1000 - 0.03, z); o.rotation.y = -PI / 2; root.add(o);
    k.at([XR, hang, z], [0, -PI / 2, 0], 1, () => { k.box(0.07, 0.1, 0.018, '#17161a', [0, 0.03, 0.01], { r: 0.008 }); k.cyl(0.006, 0.006, 0.06, '#17161a', [0, 0.02, 0.045], { rot: [PI / 2, 0, 0], mat: 'metal' }); [-1, 1].forEach((s) => { k.tube([[0, 0.02, 0.07], [s * 0.026, 0.004, 0.076], [s * 0.032, -0.014, 0.096], [s * 0.032, -0.016, 0.124]], 0.0065, '#17161a', { mat: 'matte' }); k.sph(0.0068, '#17161a', [s * 0.032, -0.016, 0.124], { mat: 'matte' }); }); });
  }
  k.box(0.03, 0.022, 0.96, '#17161a', [XR - 0.23, 2.36, -0.12], { r: 0.004 }); k.box(0.02, 0.004, 0.92, '#ffe6bd', [XR - 0.232, 2.348, -0.12], { r: 0, mat: 'glow' }); [-0.5, 0.26].forEach((z) => k.tube([[XR, 2.31, z], [XR - 0.08, 2.37, z], [XR - 0.23, 2.367, z]], 0.006, '#17161a', { mat: 'metal' }));

  // The 335 on its tubular stand, beside the shelf
  const e = live.guitars.es335, S = GUITAR_SPOT.es335; e.position.set(...S.pos); e.rotation.set(S.lean, S.ry, 0, 'YXZ'); root.add(e);
  k.at([S.pos[0], 0, S.pos[2]], [0, S.ry, 0], 1, () => {
    const t = '#121114', o = { mat: 'satin', rs: 9 }; k.tube([[0, 0.42, -0.095], [0, 0.2, -0.078], [0, 0.07, -0.05]], 0.012, t, o); k.tube([[-0.2, 0.012, 0.11], [-0.1, 0.045, 0], [0, 0.07, -0.05], [0.1, 0.045, 0], [0.2, 0.012, 0.11]], 0.011, t, o); k.tube([[0, 0.2, -0.078], [0, 0.1, -0.18], [0, 0.012, -0.3]], 0.011, t, o);
    [-1, 1].forEach((s) => { k.tube([[s * 0.03, 0.07, -0.05], [s * 0.082, 0.083, -0.02], [s * 0.09, 0.086, 0.026], [s * 0.09, 0.116, 0.044]], 0.01, t, o); k.sph(0.0102, t, [s * 0.09, 0.116, 0.044], { mat: 'satin' }); k.sph(0.016, '#0c0b0e', [s * 0.2, 0.014, 0.11]); }); k.tube([[-0.07, 0.42, -0.08], [0, 0.42, -0.082], [0.07, 0.42, -0.08]], 0.012, '#26252a', { ...o, mat: 'matte' });
  });
  // Its lead: plugged into the top, then wandering off under the shelf
  e.updateMatrixWorld(true); const plug = (y, z) => e.localToWorld(new THREE.Vector3(0.0909, y, z));
  k.tube([plug(0.0594, 0.034), plug(0.0565, 0.068)], 0.0062, '#121114', { rs: 12, seg: 1 });
  k.tube([plug(0.0565, 0.066), plug(0.052, 0.088), plug(0.012, 0.11), [S.pos[0] + 0.17, 0.02, S.pos[2] + 0.2], [S.pos[0] + 0.05, 0.006, S.pos[2] + 0.32], [S.pos[0] - 0.2, 0.006, S.pos[2] + 0.26], [S.pos[0] - 0.1, 0.007, S.pos[2] + 0.44], [S.pos[0] - 0.42, 0.006, S.pos[2] + 0.4], [S.pos[0] - 0.6, 0.006, S.pos[2] + 0.1], [0.5, 0.006, Z0 + 0.3]], 0.0045, '#17161a', { seg: 90 });
  // Broom handle in the corner behind it
  k.cyl(0.011, 0.011, 1.35, '#c9c5ba', [1.36, 0.68, Z0 + 0.12], { rot: [-0.08, 0, -0.12], mat: 'metal' });

  // Microphone on a boom arm clamped to the shelf, in front of the poster
  const a = [0.93, 0.76, Z0 + 0.1], el = [0.98, 1.2, Z0 + 0.14], hd = [1.2, 1.42, Z0 + 0.22], bl = '#17161a';
  k.box(0.05, 0.05, 0.05, bl, [a[0], a[1], a[2]]); [-0.012, 0.012].forEach((d) => { k.tube([[a[0], a[1] + 0.02, a[2] + d], [el[0], el[1], el[2] + d]].flatMap((q, i, l) => (i ? [q] : [q, l[0].map((v, j) => (v + l[1][j]) / 2)])), 0.0055, bl, { mat: 'satin' }); k.tube([[el[0], el[1], el[2] + d], [(el[0] + hd[0]) / 2, (el[1] + hd[1]) / 2, (el[2] + hd[2]) / 2 + d], [hd[0], hd[1], hd[2] + d]], 0.0055, bl, { mat: 'satin' }); }); k.cyl(0.016, 0.016, 0.04, bl, el, { rot: [PI / 2, 0, 0] });
  k.at([1.22, 1.45, Z0 + 0.23], [0, -0.1, 0], 1, () => { k.cyl(0.024, 0.024, 0.075, '#26252a', [0, 0, 0], { mat: 'metal' }); k.cyl(0.0245, 0.0245, 0.065, '#3a383e', [0, 0.07, 0], { mat: 'metal', seg: 28 }); k.sph(0.0245, '#3a383e', [0, 0.1, 0], { mat: 'metal', scale: [1, 0.6, 1] }); k.cyl(0.011, 0.011, 0.05, '#c9c5ba', [0, -0.06, 0], { mat: 'chrome' }); [0.03, -0.03].forEach((y) => k.torus(0.043, 0.005, bl, [0, y, 0], { rot: [PI / 2, 0, 0] })); for (let i = 0; i < 6; i++) { const q = (i / 6) * PI * 2; k.cyl(0.0022, 0.0022, 0.06, bl, [Math.cos(q) * 0.04, 0, Math.sin(q) * 0.04]); } });
  k.at([1.37, 1.44, Z0 + 0.32], [0, -0.15, 0], 1, () => { k.torus(0.075, 0.005, bl, [0, 0, 0]); k.cyl(0.074, 0.074, 0.003, '#1d1b20', [0, 0, 0], { rot: [PI / 2, 0, 0], seg: 36, mat: 'matte' }); }); k.tube([[1.37, 1.365, Z0 + 0.32], [1.36, 1.28, Z0 + 0.3], [1.27, 1.27, Z0 + 0.25], [1.2, 1.36, Z0 + 0.22]], 0.004, bl);
  k.tube([[1.22, 1.37, Z0 + 0.23], [1.225, 1.2, Z0 + 0.15], [1.23, 0.9, Z0 + 0.06], [1.22, 0.62, Z0 + 0.05], [1.16, 0.5, Z0 + 0.06], [1.05, 0.42, Z0 + 0.06], [1.0, 0.1, Z0 + 0.06]], 0.0035, bl, { seg: 60 });
  root.add(k.build());
}

// ------------------------------------------------------------------ the window

/** Blue hour over the rooftops, the sea behind them. */
function outside() {
  return canvasTexture(2048, 1229, (c, w, h) => {
    const r = rng(77), hz = h * 0.56, sky = c.createLinearGradient(0, 0, 0, hz);
    [[0, '#070d22'], [0.45, '#13244f'], [0.75, '#33538a'], [0.92, '#8a86a0'], [1, '#d09a7c']].forEach(([o, q]) => sky.addColorStop(o, q)); c.fillStyle = sky; c.fillRect(0, 0, w, hz);
    for (let i = 0; i < 260; i++) { const y = r() * hz * 0.8; c.fillStyle = `rgba(235,240,255,${(1 - y / hz) * r()})`; c.beginPath(); c.arc(r() * w, y, 0.6 + r() * 1.1, 0, 7); c.fill(); }
    const mx = w * 0.545, my = h * 0.425, halo = c.createRadialGradient(mx, my, 8, mx, my, 130); halo.addColorStop(0, 'rgba(230,236,255,.5)'); halo.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = halo; c.fillRect(mx - 130, my - 130, 260, 260);
    c.fillStyle = '#f4f1e4'; c.beginPath(); c.arc(mx, my, 23, 0, 7); c.fill(); c.fillStyle = 'rgba(160,165,180,.4)'; [[-7, -5, 6], [6, 3, 5], [-3, 9, 4]].forEach(([a, b, q]) => { c.beginPath(); c.arc(mx + a, my + b, q, 0, 7); c.fill(); });
    const sea = c.createLinearGradient(0, hz, 0, h * 0.64); sea.addColorStop(0, '#6d7696'); sea.addColorStop(1, '#16264a'); c.fillStyle = sea; c.fillRect(0, hz, w, h - hz);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(244,238,220,${0.1 + r() * 0.35})`; const y = hz + 2 + r() * 60, s = 6 + r() * 30; c.fillRect(mx - s / 2 + (r() - 0.5) * 26, y, s, 1.6); }
    for (let i = 0; i < 26; i++) { c.fillStyle = '#ffd79a'; c.fillRect(r() * w, hz - 1, 2.5, 2.5); }
    // Flat roofs in three rows, nearer ones darker and bigger
    [[0.6, 46, '#2b3350', 0.5], [0.645, 84, '#1c2239', 0.8], [0.72, 150, '#10131f', 1.2]].forEach(([top, bw, col, k], row) => {
      for (let x = -40; x < w;) {
        const q = bw * (0.7 + r() * 1.1), y = h * (top - r() * 0.05), W = 7 * k + 2, HH = 11 * k + 2; c.fillStyle = col; c.fillRect(x, y, q + 1, h - y); c.fillStyle = 'rgba(150,170,215,.22)'; c.fillRect(x, y, q, 2);
        for (let a = x + W; a < x + q - W * 1.6; a += W * 2.3) for (let b = y + HH; b < h; b += HH * 2.1) if (r() > 0.74) { c.fillStyle = ['#ffcf82', '#ffb45e', '#ffe6b8', '#a9c6e8'][Math.floor(r() * 4)]; c.globalAlpha = 0.45 + r() * 0.5; c.fillRect(a, b, W, HH); c.globalAlpha = 1; }
        if (r() > 0.45) { const a = x + q * (0.2 + r() * 0.6), t = 12 + 20 * k; c.strokeStyle = col; c.lineWidth = 1.4 + k; c.beginPath(); c.moveTo(a, y); c.lineTo(a, y - t); [0.95, 0.75, 0.55].forEach((f, n) => { c.moveTo(a - (9 - n * 2) * k, y - t * f); c.lineTo(a + (9 - n * 2) * k, y - t * f); }); c.stroke(); }
        if (row === 1 && r() > 0.7) { c.fillStyle = col; c.fillRect(x + q * 0.5, y - 20, 26, 20); }
        x += q;
      }
      if (row === 0) { const x = w * 0.455, y = h * 0.505; c.fillStyle = col; c.fillRect(x, y, 34, 200); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 17, y - 26); c.lineTo(x + 38, y); c.fill(); c.fillStyle = '#ffcf82'; [16, 46].forEach((d) => { c.beginPath(); c.arc(x + 17, y + d, 6, PI, 0); c.fill(); c.fillRect(x + 11, y + d, 12, 12); }); }
    });
  });
}

function windowUnit(root) {
  const { w, h, y, z } = WINDOW, k = new Kit(), wh = '#e9e5db', pl = '#ddd4c4', o = { mat: 'satin', r: 0.006 };
  const view = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.2), new THREE.MeshBasicMaterial({ map: outside() })); view.position.set(XR + 1.3, y, z); view.rotation.y = -PI / 2; root.add(view);
  // Local frame: x runs along the wall, +z points into the room
  k.at([XR, y, z], [0, -PI / 2, 0], 1, () => {
    [-1, 1].forEach((s) => { k.box(0.05, h + 0.1, 0.24, pl, [s * (w / 2 + 0.025), 0, -0.122], { r: 0 }); k.box(w, 0.05, 0.24, pl, [0, s * (h / 2 + 0.025), -0.122], { r: 0 }); });
    k.box(w + 0.1, 0.03, 0.3, '#cfc9bd', [0, -h / 2 + 0.012, -0.09], { mat: 'satin', r: 0.006 });
    // Fixed frame, then two casements meeting in the middle
    const zf = -0.14, bot = -h / 2 + 0.027, H2 = h / 2 - bot, yc = (h / 2 + bot) / 2; [-1, 1].forEach((s) => k.box(0.045, H2, 0.06, wh, [s * (w / 2 - 0.0225), yc, zf], o)); k.box(w, 0.045, 0.06, wh, [0, h / 2 - 0.0225, zf], o); k.box(w, 0.04, 0.06, wh, [0, bot + 0.02, zf], o);
    const cw = w / 2 - 0.045, ch = H2 - 0.085, cy = yc - 0.0025; [-1, 1].forEach((s) => { const cx = s * (cw / 2); [-1, 1].forEach((e) => { k.box(0.048, ch, 0.05, wh, [cx + e * (cw / 2 - 0.024), cy, zf + 0.022], o); k.box(cw, 0.048, 0.05, wh, [cx, cy + e * (ch / 2 - 0.024), zf + 0.022], o); }); [-0.38, 0.38].forEach((d) => k.cyl(0.007, 0.007, 0.06, '#b9b4a8', [s * (w / 2 - 0.044), cy + d, zf + 0.045], { mat: 'metal' })); });
    k.box(0.04, ch, 0.014, wh, [0, cy, zf + 0.052], o); k.box(0.026, 0.075, 0.01, '#c9c5ba', [0, cy - 0.06, zf + 0.063], { mat: 'chrome', r: 0.004 }); k.tube([[0, cy - 0.06, zf + 0.066], [0, cy - 0.06, zf + 0.096], [0, cy - 0.075, zf + 0.1], [0, cy - 0.165, zf + 0.1]], 0.0075, '#c9c5ba', { mat: 'chrome' });
    // Roller shutter, a little way down, with its box and pull strap
    for (let i = 0; i < 5; i++) k.box(w - 0.02, 0.046, 0.013, '#a8987c', [0, h / 2 - 0.02 - i * 0.05, -0.215], { r: 0.005, mat: 'matte' }); k.box(w - 0.02, 0.022, 0.02, '#8d7f66', [0, h / 2 - 0.258, -0.215], { r: 0.004, mat: 'satin' });
    k.box(w + 0.14, 0.23, 0.07, wh, [0, h / 2 + 0.135, 0.036], { mat: 'satin', r: 0.008 }); k.box(w + 0.02, 0.15, 0.006, '#f2eee5', [0, h / 2 + 0.135, 0.073], { mat: 'satin', r: 0.003 });
    const sx = -(w / 2 + 0.045); k.box(0.02, 0.98, 0.002, '#9a8f7c', [sx, h / 2 - 0.47, 0.012], { r: 0, mat: 'matte' }); k.box(0.05, 0.17, 0.012, wh, [sx, -h / 2 + 0.16, 0.007], o); k.box(0.024, 0.012, 0.004, '#2a2622', [sx, -h / 2 + 0.215, 0.014], { r: 0 });
  });
  root.add(k.build());
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), std({ color: '#0b1220', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, envMapIntensity: 1.4, depthWrite: false })); glass.position.set(XR + 0.125, y, z); glass.rotation.y = -PI / 2; root.add(glass);
}

// ------------------------------------------------------------------ assembly

export function buildRoom() {
  const root = new THREE.Group(), live = { gears: [], cones: [] }, mats = {};
  shell(root, mats); live.mats0 = mats; walls(root, live); tvWall(root, live); corner(root, live); armchair(root); table(root, live); sofa(root); rightCorner(root, live); windowUnit(root);
  live.mats = mats;
  return { root, live };
}

// Things you can't walk through: [minX, maxX, minZ, maxZ, height]
export const BLOCKS = [
  [-0.72, 0.98, Z0, -1.58, 0.76], [-0.62, 0.62, -0.19, 0.43, 0.44], [XL, LEDGE.x, 1.24, Z1, 0.46], [CHAISE.x, LEDGE.x, CHAISE.z, 1.24, 0.46], [XL, -0.5, Z0, -0.8, 0.9],
  [LEDGE.x, XR, Z0, Z1, LEDGE.h], [0.96, LEDGE.x, Z0, -1.22, 0.7], [XL, XL + 0.22, -0.84, -0.5, 1],
];
