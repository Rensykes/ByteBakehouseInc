// The three guitars, modelled in millimetres from real-world proportions.
// Local axes: +y up the neck, +z out of the face, x = 0 on the string line, treble side on +x.
import * as THREE from 'three';
import Delaunator from 'delaunator';
import { Kit, canvasTexture, loft, rng } from './kit.js';
import { GUITARS } from './config.js';

const path = (start, ...curves) => {
  const s = new THREE.Shape();
  s.moveTo(...start);
  for (const c of curves) c.length === 2 ? s.lineTo(...c) : s.bezierCurveTo(...c);
  return s;
};
const mirrorPath = (start, ...curves) => {
  // Left half given bottom → top; the right half is its mirror image.
  const s = path(start, ...curves);
  const pts = [start, ...curves.map((c) => c.slice(-2))];
  for (let i = curves.length - 1; i >= 0; i--) {
    const c = curves[i], to = pts[i];
    c.length === 2 ? s.lineTo(-to[0], to[1]) : s.bezierCurveTo(-c[2], c[3], -c[0], c[1], -to[0], to[1]);
  }
  return s;
};

const OUTLINES = {
  tele: path([0, 0],
    [-96, 0, -160, 30, -160, 112], [-160, 182, -114, 188, -113, 242], [-112, 284, -145, 294, -145, 338],
    [-145, 378, -118, 401, -78, 400], [-56, 399, -46, 392, -29, 392], [29, 392], [31, 336],
    [32, 314, 44, 303, 60, 304], [84, 306, 80, 334, 92, 347], [104, 360, 124, 359, 136, 345], [148, 330, 148, 312, 142, 296],
    [134, 276, 114, 266, 114, 234], [114, 188, 160, 182, 160, 112], [160, 30, 96, 0, 0, 0]),
  lp: path([0, 0],
    [-104, 0, -165, 46, -165, 134], [-165, 218, -107, 240, -107, 284], [-107, 320, -118, 334, -118, 364],
    [-118, 410, -86, 438, -46, 438], [-36, 438, -30, 434, -28, 428], [28, 428], [30, 350],
    [31, 326, 40, 314, 54, 315], [76, 318, 70, 354, 84, 372], [92, 383, 104, 382, 110, 370], [120, 350, 118, 332, 113, 316],
    [109, 304, 107, 298, 107, 284], [107, 240, 165, 218, 165, 134], [165, 46, 104, 0, 0, 0]),
  es335: mirrorPath([0, 0],
    [-126, 0, -203, 52, -203, 150], [-203, 236, -130, 248, -130, 316], [-130, 352, -150, 364, -150, 406],
    [-150, 448, -130, 474, -102, 474], [-68, 474, -76, 438, -60, 420], [-50, 408, -36, 404, -29, 412]),
};

// ---------------------------------------------------------------- body meshing

function samplePolygon(shape, n) {
  const pts = shape.getSpacedPoints(n);
  pts.pop();
  if (THREE.ShapeUtils.area(pts) < 0) pts.reverse();
  return pts;
}

function insetPolygon(pts, r) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
    return new THREE.Vector2(p.x - (ty / l) * r, p.y + (tx / l) * r);
  });
}

/** Signed distance to the outline, positive inside. */
function distanceField(pts) {
  const n = pts.length;
  return (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = pts[i], b = pts[j];
      const ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y;
      const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      const dx = wx - ex * t, dy = wy - ey * t;
      d = Math.min(d, dx * dx + dy * dy);
      if (a.y > y !== b.y > y && x < (ex * (y - a.y)) / ey + a.x) inside = !inside;
    }
    return Math.sqrt(d) * (inside ? 1 : -1);
  };
}

function plate(ring, height, uv, flip) {
  const sdf = distanceField(ring);
  const xs = ring.map((p) => p.x), ys = ring.map((p) => p.y);
  const pts = ring.map((p) => [p.x, p.y, 0]);
  const step = 8;
  for (let y = Math.min(...ys); y < Math.max(...ys); y += step)
    for (let x = Math.min(...xs) + ((y / step) & 1 ? step / 2 : 0); x < Math.max(...xs); x += step) {
      const d = sdf(x, y);
      if (d > step * 0.55) pts.push([x, y, d]);
    }
  const tri = Delaunator.from(pts, (p) => p[0], (p) => p[1]).triangles;
  const idx = [];
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]];
    const cx = (pts[a][0] + pts[b][0] + pts[c][0]) / 3, cy = (pts[a][1] + pts[b][1] + pts[c][1]) / 3;
    if (sdf(cx, cy) <= 0) continue;
    const ccw = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]) > 0;
    ccw !== !!flip ? idx.push(a, b, c) : idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p[0], p[1], height(p[2])]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap((p) => uv(p[0], p[1])), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function band(rings, uv) {
  const n = rings[0].pts.length, pos = [], uvs = [], idx = [];
  rings.forEach(({ pts, z }) => pts.forEach((p) => { pos.push(p.x, p.y, z); uvs.push(...uv(p.x, p.y)); }));
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n);
      idx.push(a, b + n, b, a, a + n, b + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const lacquer = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 1.1, ...o });

const satin = (o) => lacquer({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.42, ...o });

function makeBody({ shape, thick, round, arch = 0, archWidth = 80, top, back, side, binding }) {
  const base = samplePolygon(shape, 300);
  const box = new THREE.Box2().setFromPoints(base);
  const size = box.getSize(new THREE.Vector2());
  const uv = (x, y) => [(x - box.min.x) / size.x, (y - box.min.y) / size.y];
  const h = thick / 2;
  const bulge = (d) => arch * (1 - (1 - Math.min(d / archWidth, 1)) ** 2.4);
  const group = new THREE.Group();
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };

  const steps = 5, topRings = [];
  for (let k = 0; k <= steps; k++) {
    const a = (k / steps) * Math.PI * 0.5;
    topRings.push({ pts: insetPolygon(base, round * (1 - Math.sin(a))), z: h - round * (1 - Math.cos(a)) });
  }
  const bottomRings = topRings.map((r) => ({ pts: r.pts, z: -r.z })).reverse();
  mesh(plate(topRings[0].pts, (d) => h + bulge(d), uv, false), top);
  mesh(plate(topRings[0].pts, (d) => -h - bulge(d) * 0.55, uv, true), back);
  if (binding) {
    const zb = h - binding;
    mesh(band([...topRings, { pts: base, z: zb }], uv), new THREE.MeshStandardMaterial({ color: '#efe0b6', roughness: 0.3 }));
    mesh(band([{ pts: base, z: zb }, ...bottomRings], uv), side);
  } else {
    mesh(band([...topRings, ...bottomRings], uv), side);
  }
  return { group, bulge: (x, y) => h + bulge(Math.max(0, distanceField(base)(x, y))), base, box, size };
}

/** Texture painted per pixel from distance-to-edge, used for sunbursts and f-holes. */
function bodyTexture(shape, paint, w = 512) {
  const pts = samplePolygon(shape, 160);
  const box = new THREE.Box2().setFromPoints(pts);
  const size = box.getSize(new THREE.Vector2());
  const hpx = Math.round((w * size.y) / size.x);
  const sdf = distanceField(pts);
  const g = 5, gw = Math.ceil(size.x / g) + 2, gh = Math.ceil(size.y / g) + 2;
  const grid = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = sdf(box.min.x + i * g, box.min.y + j * g);
  const dist = (x, y) => {
    const u = (x - box.min.x) / g, v = (y - box.min.y) / g, i = Math.min(gw - 2, u | 0), j = Math.min(gh - 2, v | 0), a = u - i, b = v - j;
    const k = j * gw + i;
    return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + gw] * (1 - a) + grid[k + gw + 1] * a) * b;
  };
  return canvasTexture(w, hpx, (ctx) => {
    const img = ctx.createImageData(w, hpx);
    for (let py = 0; py < hpx; py++)
      for (let px = 0; px < w; px++) {
        const x = box.min.x + (px / w) * size.x, y = box.max.y - (py / hpx) * size.y;
        const [r, gg, b] = paint(x, y, dist(x, y));
        const k = (py * w + px) * 4;
        img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  });
}

const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise2(seed) {
  const r = rng(seed), p = new Float32Array(4096).map(() => r());
  const at = (i, j) => p[((i * 73) ^ (j * 151)) & 4095];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

// ---------------------------------------------------------------- neck & strings

const fretY = (nut, scale, n) => nut - scale * (1 - 2 ** (-n / 12));

function neckBack(kit, { y0, y1, w0, w1, z, depth, color, mat = 'gloss' }) {
  // Lofted along the neck, then stood upright.
  const sec = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    sec.push({ p: [0, 0, y0 + (y1 - y0) * t], w: (w0 + (w1 - w0) * t) / 2, h: depth * (1 - 0.12 * t), n: 2.15 });
  }
  const g = loft(sec, { seg: 28 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), d = p.getY(i), y = p.getZ(i);
    p.setXYZ(i, x, y, z + Math.min(d, 0)); // flatten the front half
  }
  g.computeVertexNormals();
  g.setIndex([...g.index.array].reverse());
  g.computeVertexNormals();
  kit.add(g, color, [0, 0, 0], { mat });
}

function trapezoid(w0, y0, w1, y1) {
  return path([-w0 / 2, y0], [w0 / 2, y0], [w1 / 2, y1], [-w1 / 2, y1], [-w0 / 2, y0]);
}

function fretboard(kit, { nut, scale, frets, end, wNut, wEnd, z, thick, color, inlay, inlayColor, binding, marks = [3, 5, 7, 9, 12, 15, 17, 19, 21] }) {
  const width = (y) => wNut + ((nut - y) / (nut - end)) * (wEnd - wNut);
  if (binding) kit.ext(trapezoid(wEnd, end, wNut, nut), thick - 0.4, binding, [0, 0, z], { mat: 'satin' });
  const b = binding ? 3.2 : 0;
  kit.ext(trapezoid(wEnd - b, end + b / 2, wNut - b, nut), binding ? 0.8 : thick, color, [0, 0, z + (binding ? thick - 0.6 : 0)],
    { mat: 'satin', bevel: binding ? 0 : 0.6 });
  const zt = z + thick + 0.2;
  for (let i = 1; i <= frets; i++) {
    const y = fretY(nut, scale, i);
    kit.cyl(1.1, 1.1, width(y) - 1, '#d8d4c8', [0, y, zt], { rot: [0, 0, Math.PI / 2], mat: 'chrome', seg: 6 });
  }
  const mid = (i) => (fretY(nut, scale, i) + fretY(nut, scale, i - 1)) / 2;
  const gap = (i) => fretY(nut, scale, i - 1) - fretY(nut, scale, i);
  for (const i of marks) {
    if (i > frets) continue;
    const y = mid(i), w = width(y);
    if (inlay === 'dot') {
      (i === 12 ? [-w * 0.24, w * 0.24] : [0]).forEach((x) =>
        kit.cyl(3.1, 3.1, 0.5, inlayColor, [x, y, zt], { rot: [Math.PI / 2, 0, 0], seg: 16 }));
    } else if (inlay === 'trapezoid') {
      const hh = gap(i) * 0.36;
      kit.ext(trapezoid(w * 0.74, y - hh, w * 0.56, y + hh), 0.5, inlayColor, [0, 0, zt - 0.35], { mat: 'satin' });
    } else {
      kit.ext(trapezoid(w * 0.42, y - gap(i) * 0.3, w * 0.42, y + gap(i) * 0.3), 0.5, inlayColor, [0, 0, zt - 0.35], { mat: 'satin' });
    }
  }
  kit.box(wNut, 5, thick + 2.6, '#efe6cf', [0, nut + 2, z + thick / 2 + 0.6], { r: 0.8 });
  return width;
}

/** A string that can visibly vibrate. */
function stringMesh(a, b, radius, wound) {
  const len = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 40, true);
  const mat = new THREE.MeshStandardMaterial({ color: wound ? '#c9b48e' : '#e8e6e0', metalness: 1, roughness: 0.3 });
  const u = { uAmp: { value: 0 }, uPhase: { value: 0 }, uLen: { value: len } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uAmp, uPhase, uLen;')
      .replace('#include <begin_vertex>',
        `#include <begin_vertex>
         float k = position.y / uLen + 0.5;
         transformed.x += uAmp * sin(uPhase) * (sin(3.14159 * k) + 0.35 * sin(6.28318 * k + uPhase * 0.21));`);
  };
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.userData.u = u;
  return m;
}

const GAUGES = [0.62, 0.5, 0.4, 0.28, 0.24, 0.2];
const slots = (w) => [0, 1, 2, 3, 4, 5].map((i) => (i / 5 - 0.5) * w);

function stringSet(group, kit, { nut, bridge, zNut, zBridge, wNut = 35, wBridge = 52, posts, tail }) {
  const xn = slots(wNut), xb = slots(wBridge), strings = [];
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Vector3(xb[i], bridge, zBridge), b = new THREE.Vector3(xn[i], nut, zNut);
    const m = stringMesh(a, b, GAUGES[i] + 0.12, i < 3);
    group.add(m);
    strings.push(m);
    kit.tube([b, b.clone().lerp(posts[i], 0.5), posts[i]], GAUGES[i] + 0.12, '#d8d2c4', { mat: 'chrome', rs: 5, seg: 4 });
    if (tail) kit.tube([a, tail(i)], GAUGES[i] + 0.12, '#d8d2c4', { mat: 'chrome', rs: 5, seg: 2 });
  }
  return strings;
}

// ---------------------------------------------------------------- shared hardware

const BLACK = '#1d1c1f', CHROME = '#d6d2c8';

/** Uncovered humbucker: two black bobbins, a row of screws and a row of slugs. */
function humbucker(kit, x, y, z, ring) {
  const outer = path([-45.5, -22], [45.5, -22], [45.5, 22], [-45.5, 22], [-45.5, -22]);
  kit.ext(outer, 5, ring, [x, y, z], { bevel: 1.4, mat: 'gloss' });
  [-9.4, 9.4].forEach((dy) => {
    kit.box(68, 17.6, 9, '#0d0c0e', [x, y + dy, z + 5.5], { r: 2.6, mat: 'satin', seg: 3 });
    slots(50).forEach((dx) => {
      kit.cyl(2.4, 2.4, 0.9, '#cbc6ba', [x + dx, y + dy, z + 10.2], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 12 });
      if (dy > 0) kit.box(3.6, 0.7, 0.3, '#3a3835', [x + dx, y + dy, z + 10.7], { r: 0 });
    });
  });
  [-1, 1].forEach((s) => kit.cyl(1.8, 1.8, 1, '#8f8b82', [x + s * 41, y, z + 5], { rot: [Math.PI / 2, 0, 0], mat: 'metal', seg: 10 }));
}

function tuneOMatic(kit, y, z, tailY, c = BLACK) {
  const mat = c === BLACK ? 'gloss' : 'chrome';
  kit.box(88, 11, 7, c, [0, y, z + 10], { r: 2, mat, rot: [0, 0, 0.035] });
  slots(52).forEach((x, i) => kit.box(6.4, 8, 5, c === BLACK ? '#4a484c' : '#e8e4da', [x, y + (i - 2.5) * 0.5, z + 14.5], { r: 1, mat: 'metal' }));
  [-37, 37].forEach((x) => kit.cyl(6.5, 6.5, 3, c, [x, y + x * 0.035, z + 4.5], { rot: [Math.PI / 2, 0, 0], mat }));
  kit.at([0, tailY, z + 9], [0, 0, 0], 1, () => {
    kit.box(82, 14, 10, c, [0, 0, 0], { r: 4.6, mat, seg: 4 });
    [-41, 41].forEach((x) => { kit.cyl(8.5, 8.5, 10, c, [x, 0, 0], { rot: [Math.PI / 2, 0, 0], mat }); kit.box(9, 1.4, 1, '#5b5850', [x, 0, 5], { r: 0, mat: 'metal' }); });
  });
}

function topHatKnob(kit, x, y, z, color, cap) {
  kit.lathe([[0, 12], [7.4, 12], [8.4, 11], [9.2, 5], [11.6, 2.6], [12.4, 0], [0, 0]], color, [x, y, z], { rot: [Math.PI / 2, 0, 0], mat: 'gloss', seg: 24 });
  kit.cyl(6.4, 6.4, 0.6, cap, [x, y, z + 12.2], { rot: [Math.PI / 2, 0, 0], mat: 'metal' });
}

/** Black speed knob with its ring of white numbers. */
function speedKnob(kit, x, y, z) {
  kit.lathe([[0, 13], [8.6, 13], [9.4, 12], [10.6, 1], [10.8, 0], [0, 0]], '#0e0d0f', [x, y, z], { rot: [Math.PI / 2, 0, 0], mat: 'gloss', seg: 28 });
  for (let i = 0; i < 11; i++) { const a = -0.6 + (i / 11) * Math.PI * 2; kit.box(1.5, 2.6, 0.4, '#efece4', [x + Math.cos(a) * 7, y + Math.sin(a) * 7, z + 13.1], { r: 0, rot: [0, 0, a - Math.PI / 2] }); }
}

function toggle(kit, x, y, z, plate, tip, metal = '#cfcabd') {
  if (plate) kit.cyl(17, 17, 1.4, plate, [x, y, z + 0.8], { rot: [Math.PI / 2, 0, 0], seg: 32 });
  kit.cyl(6, 6, 4, metal, [x, y, z + 2.5], { rot: [Math.PI / 2, 0, 0], mat: 'metal', seg: 6 });
  kit.at([x, y, z + 4], [Math.PI / 2 - 0.3, 0, 0], 1, () => {
    kit.cyl(1.7, 1.7, 12, '#cfcabd', [0, 5, 0], { mat: 'chrome', seg: 10 });
    kit.lathe([[0, 21], [3, 20], [4, 16], [2.6, 9], [0, 9]], tip, [0, 0, 0], { mat: 'gloss', seg: 14 });
  });
}

const HEADS = {
  Gibson: path([-21.5, 0], [-22, 16, -37, 22, -38, 40], [-43, 164],
    [-43.5, 172, -40, 174, -35, 173], [-24, 171, -14, 178, -8, 187], [-5, 191, -2, 188, 0, 184],
    [2, 188, 5, 191, 8, 187], [14, 178, 24, 171, 35, 173], [40, 174, 43.5, 172, 43, 164], [38, 40], [37, 22, 22, 16, 21.5, 0], [-21.5, 0]),
  Epiphone: path([-21.5, 0], [-23, 22, -30, 32, -42, 42], [-41, 60, -37, 84, -37, 112], [-37, 134, -40, 150, -42, 164],
    [-34, 174, -22, 180, -11, 184], [-7, 186, -4, 189, 0, 189], [4, 189, 7, 186, 11, 184], [22, 180, 34, 174, 42, 164],
    [40, 150, 37, 134, 37, 112], [37, 84, 41, 60, 42, 42], [30, 32, 23, 22, 21.5, 0], [-21.5, 0]),
};

function threeASideHead(kit, group, nut, zNut, { brand, wood, face: veneer, metal, buttons, model, cover, woodMat = 'gloss' }) {
  const shape = HEADS[brand] || HEADS.Gibson, ep = brand === 'Epiphone';
  const tilt = -0.27, black = metal === BLACK, mat = black ? 'gloss' : 'chrome';
  const pivot = new THREE.Matrix4().makeRotationX(tilt).setPosition(0, nut + 3, zNut - 2);
  const posts = [], X = (j) => (ep ? 27 : 28 + j * 1.6);
  kit.at([0, nut + 3, zNut - 2], [tilt, 0, 0], 1, () => {
    kit.ext(shape, 14, wood, [0, 0, -15.5], { bevel: 1, mat: woodMat });
    [-1, 1].forEach((s) => [58, 98, 138].forEach((y, j) => {
      const x = s * X(j);
      kit.cyl(6, 6, 1.6, metal, [x, y, 0.6], { rot: [Math.PI / 2, 0, 0], mat });
      kit.cyl(3, 3, 9, metal, [x, y, 4.5], { rot: [Math.PI / 2, 0, 0], mat, seg: 14 });
      kit.box(13, 15, 9, metal, [s * (X(j) + 2), y, -20], { r: 3, mat });
      kit.cyl(2, 2, 16, metal, [s * (46 + j * 1.6), y, -19], { rot: [0, 0, Math.PI / 2], mat, seg: 8 });
      kit.sph(1, buttons, [s * (58 + j * 1.6), y, -19], { scale: [8.4, 7.4, 4], mat });
    }));
  });
  const tex = canvasTexture(384, 768, (c, w, h) => {
    c.fillStyle = veneer; c.fillRect(0, 0, w, h);
    const r = rng(17); // fine open grain in the black veneer
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(190,180,165,${r() * (ep ? 0.02 : 0.09)})`; c.fillRect(r() * w, r() * h, 1 + r(), 8 + r() * 46); }
    const PX = (x) => (x / 90 + 0.5) * w, Y = (y) => h - (y / 192) * h;
    c.textAlign = 'center'; c.fillStyle = '#efe9da';
    if (ep) {
      c.save(); c.translate(PX(0), Y(154)); c.rotate(-0.07); c.scale(0.94, 1); c.font = '78px Yellowtail'; c.fillText('Epiphone', 0, 0); c.restore();
      c.save(); c.translate(PX(2), Y(96)); c.rotate(-Math.PI / 2 + 0.2); c.globalAlpha = 0.5; c.font = '58px Yellowtail'; c.fillText('Les Paul', 0, 12); c.restore();
    } else {
      c.globalAlpha = 0.72; c.save(); c.translate(PX(0), Y(152)); c.rotate(-0.12); c.font = '88px Yellowtail'; c.fillText(brand, 0, 0); c.restore(); c.globalAlpha = 1;
    }
    // Truss rod cover
    c.fillStyle = cover; c.strokeStyle = ep ? '#b7af9c' : '#4b484a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(PX(-13), Y(5)); c.quadraticCurveTo(PX(-13), Y(34), PX(-6), Y(46)); c.quadraticCurveTo(PX(0), Y(54), PX(6), Y(46)); c.quadraticCurveTo(PX(13), Y(34), PX(13), Y(5)); c.closePath(); c.fill(); c.stroke();
    if (model) { c.save(); c.translate(PX(1.6), Y(25)); c.rotate(-Math.PI / 2 + 0.12); c.fillStyle = '#3b3833'; c.font = '32px Yellowtail'; c.fillText(model, 0, 6); c.restore(); }
  });
  const face = new THREE.ShapeGeometry(shape, 14);
  const p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 90 + 0.5, p.getY(i) / 192);
  const m = new THREE.Mesh(face, lacquer({ map: tex, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
  m.scale.set(0.975, 0.985, 1);
  m.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1, -1.2).premultiply(pivot));
  m.receiveShadow = true;
  group.add(m);
  for (const [s, y, j] of [[-1, 58, 0], [-1, 98, 1], [-1, 138, 2], [1, 138, 2], [1, 98, 1], [1, 58, 0]])
    posts.push(new THREE.Vector3(s * X(j) * 0.9, y, 5).applyMatrix4(pivot));
  return { posts, pivot };
}

function finish(group, kit, meta) {
  group.add(kit.build());
  const root = new THREE.Group();
  group.scale.setScalar(0.001);
  root.add(group);
  root.userData.guitar = meta;
  return root;
}

// ---------------------------------------------------------------- Telecaster

function telecaster() {
  const cfg = GUITARS.tele, shape = OUTLINES.tele, kit = new Kit(), group = new THREE.Group();
  const base = hex(cfg.finish), r = rng(4);
  // Metallic lacquer: tiny flakes that catch the light
  const flake = bodyTexture(shape, () => { const k = r(); return mix(base, k > 0.5 ? [70, 176, 214] : [4, 48, 78], k > 0.93 ? 0.6 : Math.abs(k - 0.5) * 0.36); }, 640);
  const paint = lacquer({ map: flake, metalness: 0.42, roughness: 0.38, clearcoatRoughness: 0.06, envMapIntensity: 1.5 });
  const T = 45, h = T / 2;
  group.add(makeBody({ shape, thick: T, round: 3.4, top: paint, back: paint, side: paint }).group);

  // Pickguard
  const guard = path([-29, 384], [-60, 389], [-104, 386, -130, 372, -128, 338], [-126, 298, -99, 284, -99, 240],
    [-99, 212, -92, 200, -76, 190], [-62, 182, -50, 180, -44, 172], [44, 172], [46, 186, 60, 192, 76, 196], [94, 202, 98, 220, 98, 236], [98, 262, 104, 274, 112, 288],
    [98, 296, 80, 290, 64, 290], [42, 290, 24, 300, 22, 322], [-29, 322], [-29, 384]);
  // Three-ply: cream, a black line, cream
  kit.ext(guard, 0.9, cfg.guard, [0, 0, h - 0.1], { mat: 'satin' });
  kit.ext(guard, 0.8, cfg.ply, [0, 0, h + 0.8], { mat: 'satin' });
  const upper = new THREE.Shape(insetPolygon(samplePolygon(guard, 260), 1.5));
  kit.ext(upper, 1, cfg.guard, [0, 0, h + 1.5], { mat: 'gloss' });
  [[-60, 380], [-119, 340], [-92, 232], [-52, 184], [88, 232], [54, 188], [92, 284], [-90, 292]].forEach(([x, y]) =>
    kit.cyl(2.3, 2.3, 1, '#dcd8ce', [x, y, h + 2.4], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 12 }));

  // Neck pickup, bridge plate with slanted pickup, three brass barrels
  kit.box(38 + 32, 19, 8, '#dedad0', [0, 262, h + 4], { r: 3.6, mat: 'chrome', seg: 3 });
  kit.box(84, 2, 102, '#d2cec4', [0, 118, h + 1.2], { r: 0.8, rot: [Math.PI / 2, 0, 0], mat: 'chrome' });
  kit.box(2, 100, 8, '#d2cec4', [-41, 118, h + 5], { r: 0.8, mat: 'chrome' });
  kit.box(2, 100, 8, '#d2cec4', [41, 118, h + 5], { r: 0.8, mat: 'chrome' });
  kit.box(82, 2, 8, '#d2cec4', [0, 68, h + 5], { r: 0.8, mat: 'chrome' });
  kit.at([0, 148, h + 5], [0, 0, -0.22], 1, () => {
    kit.box(72, 21, 7, '#121110', [0, 0, 0], { r: 3, mat: 'satin', seg: 3 });
    slots(50).forEach((x) => kit.cyl(2.5, 2.5, 1.4, '#b9b5aa', [x, 0, 3.8], { rot: [Math.PI / 2, 0, 0], mat: 'metal', seg: 12 }));
  });
  [-19.5, 0, 19.5].forEach((x) => {
    kit.cyl(4.4, 4.4, 18, '#cfcbc0', [x, 100, h + 8], { rot: [0, 0, Math.PI / 2], mat: 'chrome', seg: 16 });
    kit.cyl(1.1, 1.1, 28, '#b9b5aa', [x, 84, h + 7], { mat: 'metal', seg: 8 });
    for (let i = 0; i < 9; i++) kit.torus(2.3, 0.5, '#c9c5ba', [x, 72 + i * 2.6, h + 7], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 12, ts: 5 });
  });

  // Control plate: two knurled knobs and the 3-way switch
  kit.at([106, 122, h + 1.2], [0, 0, 0.06], 1, () => {
    const p = new THREE.Shape(); p.absarc(0, 63, 16.5, 0, Math.PI); p.absarc(0, -63, 16.5, Math.PI, Math.PI * 2);
    kit.ext(p, 1.8, '#d2cec4', [0, 0, -1], { bevel: 0.5, mat: 'chrome' });
    [-46, -8].forEach((y) => {
      kit.cyl(8.6, 9.2, 15, '#cfcbc0', [0, y, 9], { rot: [Math.PI / 2, 0, 0], mat: 'metal', seg: 24 });
      kit.lathe([[0, 3], [5, 2.4], [8.4, 0]], '#e2ded4', [0, y, 16.4], { rot: [Math.PI / 2, 0, 0], mat: 'chrome' });
    });
    kit.box(3, 30, 1, '#14110e', [0, 40, 1], { r: 0 });
    kit.box(2, 3, 10, '#b9b5aa', [0, 36, 5], { r: 0.5, mat: 'metal' });
    kit.lathe([[0, 12], [4, 11], [5.4, 6], [4, 0], [0, 0]], '#15120f', [0, 36, 8], { rot: [Math.PI / 2, 0, 0], mat: 'gloss', seg: 16 });
  });
  kit.cyl(8, 8, 3, '#cfcabd', [150, 70, 0], { rot: [0, 0, Math.PI / 2], mat: 'chrome' });

  // Neck
  const scale = 648, bridge = 101, nut = bridge + scale, z = h + 3, thick = 5;
  const maple = cfg.neck, board = cfg.board;
  neckBack(kit, { y0: 322, y1: nut + 6, w0: 56, w1: 42.5, z: z + 0.5, depth: 19, color: maple });
  fretboard(kit, { nut, scale, frets: 21, end: 288, wNut: 42.5, wEnd: 56, z, thick, color: board, inlay: 'dot', inlayColor: '#ece4cf' });

  // Headstock: six in line
  const head = path([-21.2, 0], [-21.5, 12, -30, 14, -34, 25], [-36, 33, -32, 38, -30, 46], [-6, 168],
    [-4, 180, 2, 188, 14, 191], [32, 195, 45, 186, 46, 171], [47, 157, 36, 151, 35, 136], [33, 108, 42, 78, 39, 52],
    [37, 38, 32, 33, 29, 26], [25, 16, 21.5, 12, 21.2, 0], [-21.2, 0]);
  const hz = z - 5;
  kit.ext(head, 14, maple, [0, nut + 4, hz - 10], { bevel: 1.2, mat: 'gloss' });
  const posts = [];
  for (let i = 0; i < 6; i++) {
    const x = -19.5 + i * 5, y = nut + 40 + i * 24.5;
    posts.push(new THREE.Vector3(x + 2.6, y, hz + 9));
    kit.cyl(5, 5, 1.6, '#d6d2c8', [x, y, hz + 4.6], { rot: [Math.PI / 2, 0, 0], mat: 'chrome' });
    kit.cyl(3.1, 3.1, 11, '#d6d2c8', [x, y, hz + 9], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 14 });
    kit.cyl(2, 2, 22, '#cfcabd', [x - 20, y, hz - 14], { rot: [0, 0, Math.PI / 2], mat: 'chrome', seg: 8 });
    kit.box(17, 15, 11, '#cfcabd', [x, y, hz - 14], { r: 3, mat: 'chrome' });
    kit.sph(1, '#d8d4ca', [x - 35, y, hz - 14], { scale: [8, 6.8, 3.6], mat: 'chrome' });
  }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(92, 30), lacquer({
    transparent: true, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasTexture(384, 124, (c) => {
      c.fillStyle = '#17120d'; c.font = '92px Yellowtail'; c.fillText('Fender', 6, 80);
      c.font = '700 21px "JetBrains Mono"'; c.fillText('TELECASTER', 214, 104);
    }),
  }));
  logo.position.set(17, nut + 104, hz + 4.7);
  logo.rotation.z = Math.PI / 2 - 0.1;
  group.add(logo);
  kit.cyl(5, 5, 2, '#d6d2c8', [19, nut + 48, hz + 4.6], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 16 });

  const zN = z + thick + 1.6, zB = h + 14.5;
  const strings = stringSet(group, kit, { nut, bridge, zNut: zN, zBridge: zB, posts, wNut: 34, wBridge: 53, tail: (i) => new THREE.Vector3(slots(53)[i], 74, h + 3) });
  return finish(group, kit, { id: 'tele', strings, nut, bridge, scale, frets: 21, top: nut + 195, width: 320, stringZ: zB, fretEnd: 288, wNut: 34, wBridge: 53 });
}

// ---------------------------------------------------------------- Les Paul

function lesPaul() {
  const cfg = GUITARS.lp, shape = OUTLINES.lp, kit = new Kit(), group = new THREE.Group();
  const dark = hex(cfg.finish), grain = hex(cfg.grain), n1 = noise2(11), n2 = noise2(23);
  // See-through black over figured wood: the grain only shows where light gets in, low on the body
  const topTex = bodyTexture(shape, (x, y, d) => {
    const warp = n2(x * 0.011, y * 0.016) * 46 + n2(x * 0.004 + 7, y * 0.03) * 22;
    const lines = 0.5 + 0.5 * Math.sin((y + warp) * 0.42), fine = n1(x * 0.045, y * 0.85);
    const knot = Math.exp(-(((x + 20) / 34) ** 2) - ((y - 44) / 17) ** 2);
    const rings = 0.5 + 0.5 * Math.sin(Math.hypot((x + 20) / 1.9, y - 44) * 0.62);
    let t = 0.24 + 0.34 * lines * fine + 0.3 * fine * fine;
    t = t * (1 - knot) + knot * (0.16 + 0.5 * rings);
    return mix(dark, grain, t * smooth(4, 62, d) * (0.3 + 0.7 * smooth(300, 90, y)));
  }, 768);
  const T = 50, h = T / 2;
  const body = makeBody({
    shape, thick: T, round: 3, arch: 12, archWidth: 96,
    top: lacquer({ map: topTex, roughness: 0.24, clearcoatRoughness: 0.05 }), back: lacquer({ color: cfg.finish }), side: lacquer({ color: cfg.finish, clearcoatRoughness: 0.05 }),
  });
  group.add(body.group);
  const top = h + 11.4;

  humbucker(kit, 0, 299, top - 1.5, '#0f0e10');
  humbucker(kit, 0, 196, top - 1.5, '#0f0e10');
  tuneOMatic(kit, 154, top - 2, 112);
  const zAt = (x, y) => body.bulge(x, y) - 0.6;
  [[82, 126], [118, 92], [66, 74], [104, 44]].forEach(([x, y]) => speedKnob(kit, x, y, zAt(x, y)));
  toggle(kit, -80, 372, zAt(-80, 372), null, '#0f0e10', BLACK);
  const guard = path([31, 350], [31, 323], [47, 323], [47, 275], [31, 275], [31, 220], [47, 220], [47, 176], [58, 168, 82, 166, 92, 176], [101, 186, 100, 204, 95, 222], [87, 256, 70, 300, 56, 328], [48, 344, 40, 352, 31, 350]);
  const pearl = noise2(71), pc = hex(cfg.guard);
  const guardTex = bodyTexture(guard, (x, y) => mix(mix(pc, [255, 252, 240], pearl(x * 0.16, y * 0.13)), [186, 172, 140], 0.5 * pearl(x * 0.09 + 30, y * 0.2) ** 2), 256);
  const gb = new THREE.Box2().setFromPoints(samplePolygon(guard, 160)), gs = gb.getSize(new THREE.Vector2());
  const gg = new THREE.ShapeGeometry(guard, 14), gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gg.attributes.uv.setXY(i, (gp.getX(i) - gb.min.x) / gs.x, (gp.getY(i) - gb.min.y) / gs.y);
  const pearloid = new THREE.Mesh(gg, lacquer({ map: guardTex, roughness: 0.25 })); pearloid.position.z = top + 6.45; pearloid.receiveShadow = true; group.add(pearloid);
  kit.ext(guard, 2.4, cfg.guard, [0, 0, top + 4], { mat: 'gloss' });
  kit.cyl(2.2, 2.2, 1, '#dcd8ce', [80, 196, top + 6.8], { rot: [Math.PI / 2, 0, 0], mat: 'chrome', seg: 12 });
  kit.cyl(6, 6, 9, BLACK, [-105, 411, 0], { rot: [0, 0, 0.85], mat: 'chrome' });
  kit.cyl(6, 6, 9, BLACK, [0, -4, 0], { mat: 'chrome' });

  const scale = 628, bridge = 154, nut = bridge + scale, z = h + 8, thick = 6;
  neckBack(kit, { y0: 340, y1: nut + 4, w0: 57, w1: 43, z: z + 0.5, depth: 21, color: cfg.neck });
  fretboard(kit, { nut, scale, frets: 22, end: 325, wNut: 43, wEnd: 57, z, thick, color: cfg.board, inlay: 'trapezoid', inlayColor: '#e6e6dc' });
  const zN = z + thick + 1.6, zB = top + 15.2;
  const { posts } = threeASideHead(kit, group, nut, zN - 3, { brand: cfg.brand, model: 'Studio', wood: '#17161a', face: '#26262b', metal: CHROME, buttons: CHROME, cover: '#ece7d8' });
  const strings = stringSet(group, kit, { nut, bridge, zNut: zN, zBridge: zB, posts, tail: (i) => new THREE.Vector3(slots(52)[i], 117, top + 7) });
  return finish(group, kit, { id: 'lp', strings, nut, bridge, scale, frets: 22, top: nut + 190, width: 330, stringZ: zB, fretEnd: 325, wNut: 35, wBridge: 52 });
}

// ---------------------------------------------------------------- ES-335

function es335() {
  const cfg = GUITARS.es335, shape = OUTLINES.es335, kit = new Kit(), group = new THREE.Group();
  const paint = hex(cfg.finish), stripe = hex(cfg.stripe), n1 = noise2(31);
  // f-hole: an S-curve with round ends
  const fh = (x, y) => {
    const t = (y - 206) / 74, ax = Math.abs(x);
    if (Math.abs(t) > 1.35) return 99;
    const cx = 112 + 9 * Math.sin(t * 2.1) * (1 - 0.1 * t);
    const lineD = Math.abs(t) <= 1 ? Math.abs(ax - cx) - (4.6 - Math.abs(t) * 2.4) : 99;
    const e1 = Math.hypot(ax - (cx + -7), y - (206 + 66)) - 7.6, e2 = Math.hypot(ax - (cx + 7), y - (206 - 66)) - 8.6;
    const notch = Math.max(Math.abs(y - 206) - 1.3, Math.abs(ax - cx) - 9);
    return Math.min(lineD, e1, e2, notch);
  };
  // Satin blue with a wide black centre stripe and a pinstripe either side
  const topTex = bodyTexture(shape, (x, y) => {
    const ax = Math.abs(x);
    let c = mix(paint, [40, 74, 90], 0.22 * n1(x * 0.02, y * 0.02));
    const band = Math.max(1 - smooth(24.4, 25.4, ax), smooth(28.4, 29.4, ax) * (1 - smooth(32, 33, ax)));
    c = mix(c, stripe, band);
    const f = fh(x, y);
    if (f < 3.4) c = f < 0 ? [5, 7, 10] : f < 1.8 ? mix([5, 7, 10], [196, 186, 158], smooth(0, 1, f)) : mix([196, 186, 158], c, smooth(1.8, 3, f));
    return c;
  }, 820);
  const T = 41, h = T / 2;
  const body = makeBody({
    shape, thick: T, round: 1.6, arch: 13, archWidth: 100, binding: 6,
    top: satin({ map: topTex }), back: satin({ color: cfg.finish }), side: satin({ color: cfg.finish }),
  });
  group.add(body.group);
  const top = h + 12.4;

  humbucker(kit, 0, 339, top - 1.5, '#0f0e10');
  humbucker(kit, 0, 242, top - 1.5, '#0f0e10');
  tuneOMatic(kit, 194, top - 2, 150);
  const zAt = (x, y) => body.bulge(x, y) - 0.6;
  [[88, 104], [126, 112], [84, 62], [122, 70]].forEach(([x, y]) => topHatKnob(kit, x, y, zAt(x, y), cfg.knobs, '#d08a4a'));
  toggle(kit, 62, 132, zAt(62, 132), null, '#0f0e10', BLACK);
  kit.cyl(8, 8, 2, BLACK, [150, 62, zAt(150, 62) + 0.8], { rot: [Math.PI / 2, 0, 0], mat: 'chrome' });
  kit.cyl(6, 6, 9, BLACK, [0, -4, 0], { mat: 'chrome' });

  const scale = 628, bridge = 194, nut = bridge + scale, z = h + 9, thick = 6;
  neckBack(kit, { y0: 396, y1: nut + 4, w0: 57, w1: 43, z: z + 0.5, depth: 21, color: cfg.finish, mat: 'satin' });
  fretboard(kit, { nut, scale, frets: 22, end: 365, wNut: 43, wEnd: 57, z, thick, color: cfg.board, inlay: 'block', inlayColor: '#d8d6c8', binding: '#e6dcb8', marks: [1, 3, 5, 7, 9, 12, 15, 17, 19, 21] });
  const zN = z + thick + 1.6, zB = top + 15.2;
  const { posts } = threeASideHead(kit, group, nut, zN - 3, { brand: cfg.brand, wood: cfg.finish, woodMat: 'satin', face: '#121214', metal: BLACK, buttons: BLACK, cover: '#0c0c0e' });
  // Blue capo, parked on the headstock so open chords ring true
  kit.at([0, nut + 25, zN - 9], [-0.27, 0, 0.05], 1, () => {
    kit.box(82, 9, 6, cfg.capo, [4, 0, 9], { r: 2, mat: 'gloss' }); kit.box(60, 7, 3, '#17171a', [0, 0, 5], { r: 1, mat: 'matte' });
    kit.box(7, 9, 34, cfg.capo, [42, 0, -6], { r: 2, mat: 'gloss' }); kit.box(48, 8, 5, cfg.capo, [20, 0, -21], { r: 2, mat: 'gloss' }); kit.cyl(4, 4, 12, '#c9c5ba', [30, 0, -27], { rot: [Math.PI / 2, 0, 0], mat: 'chrome' });
  });
  const strings = stringSet(group, kit, { nut, bridge, zNut: zN, zBridge: zB, posts, tail: (i) => new THREE.Vector3(slots(52)[i], 155, top + 7) });
  return finish(group, kit, { id: 'es335', strings, nut, bridge, scale, frets: 22, top: nut + 190, width: 406, stringZ: zB, fretEnd: 365, wNut: 35, wBridge: 52 });
}

export const buildGuitars = () => ({ tele: telecaster(), lp: lesPaul(), es335: es335() });
