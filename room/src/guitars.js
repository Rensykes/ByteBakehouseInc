// The three guitars, measured from photos of the real ones: every camera was solved from the fret
// spacing, then outlines and hardware were read back in millimetres.
// Working frame: y = 0 on the scale line and up the neck, z = 0 on top of the frets, x = 0 on the
// string line with the treble side on +x. Bodies sit on their own plane, tilted by the neck angle.
import * as THREE from 'three';
import Delaunator from 'delaunator';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, canvasTexture, loft, rng } from './kit.js';
import { GUITARS } from './config.js';
import { BODY } from './guitar-shapes.js';

const PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = [PI / 2, 0, 0]; // stands a cylinder or lathe on the face

// ---------------------------------------------------------------- outlines

/** A shape from runs of points: each run is one smooth curve, corners stay sharp where runs meet. */
function outline(...runs) {
  const s = new THREE.Shape();
  s.moveTo(...runs[0][0]);
  runs.forEach((run, i) => {
    const pts = (i ? run : run.slice(1)).map((p) => V2(...p));
    pts.length < 2 ? pts.forEach((p) => s.lineTo(p.x, p.y)) : s.splineThru(pts);
  });
  s.closePath();
  return s;
}
const poly = (...pts) => outline(...pts.map((p) => [p]));
/** Right half given bottom → top; the left half is its mirror image. */
const mirrored = (...runs) => {
  const whole = runs.map((r, i) => (i ? [runs[i - 1].at(-1), ...r] : r)); // every run with the corner it starts from
  return outline(...[...whole, ...whole.map((r) => r.map(([x, y]) => [-x, y]).reverse()).reverse()].map((r, i) => (i ? r.slice(1) : r)));
};
function pill(w, h, r = Math.min(w, h) / 2) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, -b, r, -PI / 2, 0); s.absarc(a, b, r, 0, PI / 2); s.absarc(-a, b, r, PI / 2, PI); s.absarc(-a, -b, r, PI, PI * 1.5);
  s.closePath();
  return s;
}

/** Closed smooth ring through a flat list of traced points, counter-clockwise. */
function traced(flat, n = 320) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push(V3(flat[i], flat[i + 1], 0));
  const ring = new THREE.CatmullRomCurve3(pts, true, 'centripetal').getSpacedPoints(n).slice(0, -1).map((p) => V2(p.x, p.y));
  return THREE.ShapeUtils.area(ring) < 0 ? ring.reverse() : ring;
}
function sampled(shape, n) {
  const pts = shape.getSpacedPoints(n);
  pts.pop();
  return THREE.ShapeUtils.area(pts) < 0 ? pts.reverse() : pts;
}
function inset(pts, r) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
    return V2(p.x - (ty / l) * r, p.y + (tx / l) * r);
  });
}
const shrunk = (shape, r, n = 360) => new THREE.Shape(inset(sampled(shape, n), r));

/** Signed distance to the outline, positive inside. */
function distanceField(pts) {
  const n = pts.length;
  return (x, y) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = pts[i], b = pts[j];
      const ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y;
      const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));
      const dx = wx - ex * t, dy = wy - ey * t;
      d = Math.min(d, dx * dx + dy * dy);
      if (a.y > y !== b.y > y && x < (ex * (y - a.y)) / ey + a.x) inside = !inside;
    }
    return Math.sqrt(d) * (inside ? 1 : -1);
  };
}

// ---------------------------------------------------------------- bodies

function plate(ring, height, uv, flip, step = 8) {
  const sdf = distanceField(ring);
  const xs = ring.map((p) => p.x), ys = ring.map((p) => p.y);
  const pts = ring.map((p) => [p.x, p.y, 0]);
  for (let y = Math.min(...ys), j = 0; y < Math.max(...ys); y += step, j++)
    for (let x = Math.min(...xs) + (j & 1 ? step / 2 : 0); x < Math.max(...xs); x += step) {
      const d = sdf(x, y);
      if (d > step * 0.55) pts.push([x, y, d]);
    }
  const tri = Delaunator.from(pts, (p) => p[0], (p) => p[1]).triangles;
  const idx = [];
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]];
    if (Math.max(a, b, c) < ring.length && sdf((pts[a][0] + pts[b][0] + pts[c][0]) / 3, (pts[a][1] + pts[b][1] + pts[c][1]) / 3) <= 0) continue;
    const ccw = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]) > 0;
    ccw !== !!flip ? idx.push(a, b, c) : idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p[0], p[1], height(p[2], p[0], p[1])]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap((p) => uv(p[0], p[1])), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function band(rings, uv = () => [0, 0]) {
  const n = rings[0].pts.length, pos = [], uvs = [], idx = [];
  // Unwrapped by arc length and depth, so a tiled finish does not smear down the sides
  const run = [0], w = n + 1;
  for (let i = 1; i <= n; i++) run.push(run[i - 1] + rings[0].pts[i - 1].distanceTo(rings[0].pts[i % n]));
  rings.forEach(({ pts, z }) => run.forEach((s, i) => { const p = pts[i % n]; pos.push(p.x, p.y, z); uvs.push(...uv(s, z)); }));
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1; idx.push(a, b + w, b, a, a + w, b + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const lacquer = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 1.1, ...o });
const satin = (o) => lacquer({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.42, ...o });

/** Front edge on z = 0, back at -thick; `arch(d, x, y)` lifts the top by the distance from the edge. */
function makeBody({ ring, thick, round, back: roundBack = round, arch = () => 0, top, under, side, binding, group }) {
  const box = new THREE.Box2().setFromPoints(ring), size = box.getSize(V2());
  const uv = (x, y) => [(x - box.min.x) / size.x, (y - box.min.y) / size.y];
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  const curve = (r, z, s) => [0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 5) * PI * 0.5; return { pts: inset(ring, r * (1 - Math.sin(a))), z: z - s * r * (1 - Math.cos(a)) }; });
  const front = curve(round, 0, 1), rear = curve(roundBack, -thick, -1).reverse(), rim = inset(ring, round + (binding?.top ?? 0));
  mesh(plate(rim, arch, uv, false), top);
  mesh(plate(rear.at(-1).pts, () => -thick, uv, true, 24), under);
  if (binding) {
    const edge = { pts: ring, z: -binding.side };
    mesh(band([{ pts: rim, z: 0 }, ...front, edge], uv), satin({ color: binding.color }));
    mesh(band([edge, ...rear], uv), side);
  } else mesh(band([...front, ...rear], uv), side);
  const sdf = distanceField(ring);
  return { box, size, z: (x, y) => arch(Math.max(0, sdf(x, y)), x, y) };
}

/** Texture painted per pixel from distance-to-edge, with an optional vector pass in millimetres on top. */
function bodyTexture(ring, paint, w = 512, over) {
  const box = new THREE.Box2().setFromPoints(ring), size = box.getSize(V2());
  const hpx = Math.round((w * size.y) / size.x), sdf = paint && distanceField(ring);
  const g = 5, gw = Math.ceil(size.x / g) + 2, gh = Math.ceil(size.y / g) + 2, grid = new Float32Array(gw * gh);
  if (paint) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = sdf(box.min.x + i * g, box.min.y + j * g);
  const dist = (x, y) => {
    const u = (x - box.min.x) / g, v = (y - box.min.y) / g, i = Math.min(gw - 2, u | 0), j = Math.min(gh - 2, v | 0), a = u - i, b = v - j;
    const k = j * gw + i;
    return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + gw] * (1 - a) + grid[k + gw + 1] * a) * b;
  };
  return canvasTexture(w, hpx, (ctx) => {
    if (paint) {
      const img = ctx.createImageData(w, hpx);
      for (let py = 0; py < hpx; py++)
        for (let px = 0; px < w; px++) {
          const x = box.min.x + (px / w) * size.x, y = box.max.y - (py / hpx) * size.y, c = paint(x, y, dist(x, y)), k = (py * w + px) * 4;
          img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    }
    if (over) { const s = w / size.x; ctx.setTransform(s, 0, 0, -s, -box.min.x * s, box.max.y * s); over(ctx, box); }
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

const fretY = (scale, n) => scale * 2 ** (-n / 12), FRET = 1;

/** A strip across the neck that follows the fingerboard radius: sections run up the neck as [y, width, x = 0]. */
function radiused(sections, R, z0, z1, cols = 10) {
  const pos = [], uv = [], idx = [], quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  const put = (x, y, z) => { pos.push(x, y, z); uv.push(x / 64 + 0.5, y / 480); return pos.length / 3 - 1; };
  const at = ([y, w, o = 0], j) => { const x = o + (j / cols - 0.5) * w; return [x, y, z1 - (x * x) / (2 * R)]; };
  const rows = sections.map((s) => Array.from({ length: cols + 1 }, (_, j) => put(...at(s, j))));
  rows.slice(1).forEach((r, i) => { for (let j = 0; j < cols; j++) quad(rows[i][j], rows[i][j + 1], r[j + 1], r[j]); });
  for (const j of [0, cols]) {
    const wall = sections.map((s) => { const p = at(s, j); return [put(p[0], p[1], z0), put(...p)]; });
    wall.slice(1).forEach((b, i) => { const a = wall[i]; j ? quad(a[0], b[0], b[1], a[1]) : quad(b[0], a[0], a[1], b[1]); });
  }
  for (const s of [sections[0], sections.at(-1)]) {
    const end = Array.from({ length: cols + 1 }, (_, j) => { const p = at(s, j); return [put(p[0], p[1], z0), put(...p)]; });
    end.slice(1).forEach((b, i) => { const a = end[i]; s === sections[0] ? quad(a[0], b[0], b[1], a[1]) : quad(b[0], a[0], a[1], b[1]); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rosewood: long pores and streaks running up the neck. */
function rosewood(color, seed, contrast = 1) {
  const c0 = hex(color), r = rng(seed), css = (c, a) => `rgba(${c.map((v) => Math.round(Math.min(255, Math.max(0, v)))).join(',')},${a})`;
  return canvasTexture(256, 1024, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const k = r() - 0.5; c.fillStyle = css(mix(c0, k > 0 ? c0.map((v) => v * 1.7 + 14) : c0.map((v) => v * 0.45), 1), Math.abs(k) * 0.5 * contrast); c.fillRect(r() * w, 0, 2 + r() * 12, h); }
    for (let i = 0; i < 2600; i++) { const dark = r() < 0.72; c.fillStyle = css(c0.map((v) => v * (dark ? 0.32 : 1.6)), (0.12 + r() * 0.4) * contrast); c.fillRect(r() * w, r() * h - 40, 0.8 + r() * 1.3, 14 + r() * 100); }
  });
}

/** `end` is the body end of the board; `corner` rounds it. */
function fretboard(kit, group, { scale, frets, end, wNut, wEnd, R, wood, thick = 6, corner = 0, binding, inlay, nutColor, marks = [3, 5, 7, 9, 12, 15, 17, 19, 21] }) {
  const width = (y) => wNut + ((scale - y) / (scale - end)) * (wEnd - wNut), z = -FRET, rows = [];
  for (let k = 0; k < (corner ? 6 : 0); k++) { const t = k / 6, y = end + corner * (1 - Math.cos(t * PI / 2)); rows.push([y, width(y) - 2 * corner * (1 - Math.sin(t * PI / 2))]); }
  rows.push([end + corner, width(end + corner)], [scale, wNut]);
  const m = new THREE.Mesh(radiused(rows.map(([y, w]) => [y, w - (binding ? 3 : 0)]), R, z - thick, z + (binding ? 0.08 : 0)), satin({ map: wood, roughness: 0.62, clearcoat: 0.12 }));
  m.castShadow = m.receiveShadow = true;
  group.add(m);
  if (binding) kit.add(radiused(rows, R, z - thick, z), binding, [0, 0, 0], { mat: 'satin' });
  for (let i = 1; i <= frets; i++) {
    const y = fretY(scale, i), w = width(y) - 0.8;
    kit.tube([-1, -0.5, 0, 0.5, 1].map((s) => [(s * w) / 2, y, z - 0.08 - (s * s * w * w) / (8 * R)]), 1.08, '#cfcabd', { mat: 'chrome', rs: 8, seg: 8 });
  }
  const mid = (i) => (fretY(scale, i) + fretY(scale, i - 1)) / 2, gap = (i) => fretY(scale, i - 1) - fretY(scale, i);
  for (const i of marks) inlay(i, mid(i), width(mid(i)), gap(i), (y0, w0, y1, w1, color, x = 0) => kit.add(radiused([[y0, w0, x], [y1, w1, x]], R, z - 0.3, z + 0.16, 6), color, [0, 0, 0], { mat: 'satin' }));
  kit.add(radiused([[scale, wNut + 0.4], [scale + 4.4, wNut + 0.4]], R, z - thick, 1.1), nutColor, [0, 0, 0], { mat: 'satin' });
}

/** Rounded back of the neck, deepening into a heel near the body. */
function neckBack(kit, { y0, scale, w0, w1, color, mat = 'gloss', board = 6, depth = 16, round = 2.2, heel = 0, heelAt = 0, heelLen = 46 }) {
  const sec = [], z = -FRET - board + 0.05;
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, y = y0 + (scale + 5 - y0) * t, k = heel ? 1 - smooth(heelAt, heelAt + heelLen, y) : 0;
    sec.push({ p: [0, 0, y], w: (w0 + (w1 - w0) * t) / 2 - 0.05, h: depth * (1 - 0.14 * t) + heel * k, n: round + k * 2 });
  }
  const g = loft(sec, { seg: 32 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getZ(i), z + Math.min(p.getY(i), 0)); // stand it up, flatten the front half
  g.setIndex([...g.index.array].reverse());
  g.computeVertexNormals();
  kit.add(g, color, [0, 0, 0], { mat });
}

/** A string that can visibly vibrate. */
function stringMesh(a, b, radius, wound) {
  const len = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 40, true);
  const mat = new THREE.MeshStandardMaterial({ color: wound ? '#cfc3aa' : '#e8e6e0', metalness: 1, roughness: 0.3 });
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
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
  m.userData.u = u;
  return m;
}

const GAUGES = [0.58, 0.46, 0.35, 0.26, 0.22, 0.2];
const slots = (w) => [0, 1, 2, 3, 4, 5].map((i) => (i / 5 - 0.5) * w);

/** `saddle(i, x)` and `tail(i, x)` return the points a string runs over behind the scale length. */
function stringSet(group, kit, { scale, R, wNut, wBridge, saddle, tail, posts }) {
  const xn = slots(wNut), xb = slots(wBridge);
  return xn.map((x, i) => {
    const a = saddle(i, xb[i]), b = V3(x, scale + 1, 0.9 - (x * x) / (2 * R)), p = posts[i], r = GAUGES[i], line = { mat: 'chrome', rs: 5, seg: 1 };
    const m = stringMesh(a, b, r, i < 3), path = [a, ...tail(i, xb[i])];
    group.add(m);
    kit.tube([b, V3(x, scale + 5, b.z - 0.7)], r, '#d8d2c4', line); kit.tube([V3(x, scale + 5, b.z - 0.7), p], r, '#d8d2c4', line);
    path.slice(1).forEach((q, j) => kit.tube([path[j], q], r, '#d8d2c4', line));
    return m;
  });
}

// ---------------------------------------------------------------- shared hardware

const BLACK = '#151417', CHROME = '#cdd1d7', PLATE = '#d3dae2';

const screw = (kit, x, y, z, r, color = CHROME, slot = '#4a463e') => {
  kit.sph(r, color, [x, y, z - r * 0.35], { scale: [1, 1, 0.62], mat: 'chrome', seg: 12 });
  [0.6, 0.6 + PI / 2].forEach((a) => kit.box(r * 1.15, r * 0.24, 0.3, slot, [x, y, z + r * 0.25], { r: 0, rot: [0, 0, a] }));
};

/** Open-coil humbucker. z = 0 is the top of its ring, which reaches down into the body. */
function humbucker(kit, y, { spacing, poleZ = 3, drop = 14 }) {
  kit.at([0, y, 0], [0, 0, 0], 1, () => {
    const ring = pill(91, 44, 2.5); ring.holes.push(pill(71, 38, 5));
    kit.ext(ring, drop, '#0e0d0f', [0, 0, -drop], { mat: 'gloss', bevel: 0.8, cs: 6 });
    kit.ext(pill(71, 38, 5), 2, '#060607', [0, 0, -5], { mat: 'matte', cs: 6 });
    [-1, 1].forEach((s) => {
      const c = outline([[-34.5, 0.4]], [[34.5, 0.4]], [[34.5, 12]], [[33.4, 15.4], [30.6, 17.6], [27, 18.4]], [[-27, 18.4]], [[-30.6, 17.6], [-33.4, 15.4], [-34.5, 12]]);
      kit.at([0, 0, 0], [0, 0, s < 0 ? PI : 0], 1, () => kit.ext(c, 6, '#0a090b', [0, 0, poleZ - 6.6], { mat: 'satin', bevel: 0.7, cs: 3 }));
      slots(spacing).forEach((x) => {
        kit.sph(2.5, '#e9e6de', [x, s * 9, poleZ - 0.7], { scale: [1, 1, 0.5], mat: 'metal', seg: 14 });
        if (s < 0) kit.box(4, 0.8, 0.5, '#2f2d2a', [x, s * 9, poleZ + 0.35], { r: 0, rot: [0, 0, x] });
      });
    });
    [-1, 1].forEach((s) => { [[41.5, 18.8], [41.5, -18.8], [40, 0]].forEach(([x, dy], j) => screw(kit, s * x, dy, 0.7, j < 2 ? 1.9 : 1.7)); });
  });
}

/** Tune-o-matic plus stop bar, both slanted the way the photos show them. */
function tuneOMatic(kit, { y, slant, z, spacing, saddleColor = '#77736b' }) {
  kit.at([0, y, z], [0, 0, slant], 1, () => {
    kit.ext(pill(91, 12.5, 5), 8.5, BLACK, [0, 0, -12.4], { mat: 'gloss', bevel: 1, cs: 5 });
    [-1, 1].forEach((s) => {
      kit.cyl(6.2, 6.2, 2.4, BLACK, [s * 37, 0, -14.6], { rot: UP, mat: 'gloss' }); kit.cyl(3, 3, 14, BLACK, [s * 37, 0, -19], { rot: UP, mat: 'gloss', seg: 14 });
      kit.cyl(3.1, 3.1, 0.6, '#8d897f', [s * 37, 0, -3.6], { rot: UP, mat: 'chrome', seg: 16 });
    });
    slots(spacing).forEach((x, i) => {
      const dy = (i % 3) - 1;
      kit.box(6.8, 5.4, 4.4, saddleColor, [x, dy, -2.1], { r: 1, mat: 'metal' }); kit.cyl(0.9, 0.9, 9, '#a8a49a', [x, dy * 0.5 - 2, -4], { mat: 'metal', seg: 8 });
      kit.cyl(1.9, 1.9, 1.4, '#a8a49a', [x, -6.6, -4], { mat: 'chrome', seg: 10 });
    });
  });
}
function stopBar(kit, { y, z, slant = 0, stud = 41 }) {
  kit.at([0, y, z], [0, 0, slant], 1, () => {
    kit.box(stud * 1.85, 14, 10, BLACK, [0, 0, -5], { r: 4.8, mat: 'gloss', seg: 4 });
    [-1, 1].forEach((s) => {
      kit.cyl(8, 8, 9, BLACK, [s * stud, 0, -5], { rot: UP, mat: 'gloss', seg: 24 }); kit.cyl(5.6, 5.8, 3, BLACK, [s * stud, 0, 0.4], { rot: UP, mat: 'gloss', seg: 24 });
      kit.torus(5, 0.5, '#8d897f', [s * stud, 0, 1.7], { mat: 'chrome', seg: 24, ts: 6 }); kit.box(9.4, 1.6, 0.4, '#5c5952', [s * stud, 0, 1.85], { r: 0, mat: 'metal', rot: [0, 0, 0.5 * s] });
      kit.cyl(4, 4, 14, BLACK, [s * stud, 0, -14], { rot: UP, mat: 'gloss', seg: 16 });
    });
  });
}

/** Top-hat knobs: turned body plus one merged skirt mesh that carries the printed numbers. */
function topHats(kit, group, at, { r = 13.3, h = 14, body, cap, skirt, ink, pointer, mat = 'gloss' }) {
  const tex = canvasTexture(1024, 64, (c, w) => {
    c.fillStyle = skirt; c.fillRect(0, 0, w, 64); c.fillStyle = ink; c.textAlign = 'center'; c.font = '700 46px "JetBrains Mono"';
    for (let i = 0; i <= 10; i++) { const u = ((i + 0.7) / 12.4) * w; c.save(); c.translate(u, 48); c.scale(1.3, 1); c.fillText(String(i), 0, 0); c.restore(); if (pointer) c.fillRect(u - 3, 0, 6, 10); }
  });
  const rings = at.map(([x, y, z, turn = 0]) => {
    const g = new THREE.LatheGeometry([V2(r, 2.2), V2(r * 0.64, 4.6)], 48);
    g.rotateY(turn).rotateX(PI / 2).translate(x, y, z);
    kit.lathe([[0, h], [r * 0.4, h], [r * 0.46, h - 0.5], [r * 0.54, 7], [r * 0.64, 4.6]], body, [x, y, z], { rot: UP, mat, seg: 36 });
    kit.lathe([[r, 2.2], [r, 0.4], [r * 0.9, 0]], body, [x, y, z], { rot: UP, mat, seg: 36 });
    kit.cyl(r * 0.33, r * 0.33, 0.4, cap, [x, y, z + h], { rot: UP, mat: 'metal', seg: 24 });
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(rings), lacquer({ map: tex, roughness: 0.45, clearcoat: 0.4 }));
  m.castShadow = m.receiveShadow = true;
  group.add(m);
}

function decal(group, w, h, pos, rot, px, draw, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lacquer({ transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTexture(px, Math.round((px * h) / w), draw), ...o }));
  m.position.set(...pos); m.rotation.set(0, 0, rot);
  group.add(m);
  return m;
}

/** Headstock: `fn` runs in a frame at the nut whose z = 0 is the tilted face, y measured along it. */
function headstock(kit, group, scale, tilt, fn) {
  const g = new THREE.Group(); g.position.set(0, scale, -2); g.rotation.x = -tilt; group.add(g); g.updateMatrix();
  kit.at([0, scale, -2], [-tilt, 0, 0], 1, () => fn(g));
  return (list) => list.map((p) => p.clone().applyMatrix4(g.matrix));
}
function facePlate(g, shape, r, tex, mat) {
  const face = new THREE.ShapeGeometry(shrunk(shape, r, 300)), p = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 90 + 0.5, p.getY(i) / 192);
  const m = new THREE.Mesh(face, mat({ map: tex })); m.position.z = 0.06; m.receiveShadow = true; g.add(m);
}

/** Mount a body-plane frame (neck angle phi, front edge at depth oz) in both the kit and the scene graph. */
function onBody(kit, group, phi, oz, fn) {
  const g = new THREE.Group(); g.position.z = oz; g.rotation.x = phi; group.add(g);
  kit.at([0, 0, oz], [phi, 0, 0], 1, () => fn(g));
}

/** Bake the parts and move from the working frame to the public one: y = 0 at the bottom of the body. */
function finish(group, kit, { bridge, zf, scale, top, fretEnd, zString, ...meta }) {
  group.add(kit.build());
  group.scale.setScalar(0.001); group.position.set(0, bridge / 1000, zf / 1000);
  const root = new THREE.Group(); root.add(group);
  root.userData.guitar = { ...meta, scale, bridge, nut: bridge + scale, top: bridge + top, fretEnd: bridge + fretEnd, stringZ: zf + zString };
  return root;
}

// ---------------------------------------------------------------- Telecaster

function telecaster() {
  const cfg = GUITARS.tele, kit = new Kit(), group = new THREE.Group(), scale = 648, R = 184, OZ = -9.5, T = 45;
  const ring = traced(BODY.tele), r = rng(4), base = hex(cfg.finish);
  // Metallic lacquer: tiny flakes that catch the light, tiled
  const flake = canvasTexture(256, 256, (c) => {
    const img = c.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const k = r(), p = mix(base, k > 0.5 ? hex(cfg.flake) : hex(cfg.shade), k > 0.97 ? 0.4 : Math.abs(k - 0.5) * 0.4); img.data.set([...p, 255], i * 4); }
    c.putImageData(img, 0, 0);
  }, { repeat: [6, 7.7] });
  const paint = lacquer({ map: flake, metalness: 0.45, roughness: 0.36, clearcoatRoughness: 0.05, envMapIntensity: 1.4 });

  onBody(kit, group, 0, OZ, (g) => {
    makeBody({ ring, thick: T, round: 3.2, top: paint, under: paint, side: paint, group: g });
    // Floor of the neck pocket, running out under the heel
    const floor = new THREE.Group(); floor.position.z = -15.4; g.add(floor);
    makeBody({ ring: sampled(outline([[-29, 160]], [[29.4, 160]], [[29.4, 248]], [[27.6, 254], [23, 255.6]], [[-22, 255.6]], [[-26.4, 254], [-29, 248.6]]), 90), thick: T - 15.4, round: 1.6, top: paint, under: paint, side: paint, group: floor });

    // Three-ply guard: cream, a black line, cream, each ply bevelled back a little further
    const guard = outline([[-28.5, 224.5], [-44, 216.5], [-54, 203], [-63, 188], [-69, 173], [-74, 157], [-78, 141], [-79.6, 122], [-80, 103], [-79, 83], [-76.2, 63]], [[-75, 58.6], [-73, 57]],
      [[-41, 57]], [[-41, 62], [-39.8, 65.4], [-37, 66.6]], [[38, 66.6]], [[41, 65.4], [42.2, 62]], [[42.2, 57]], [[76.5, 57]], [[78, 59.5], [81, 64], [85.4, 67.2], [92, 68.2], [99, 66], [103.4, 63], [106, 58]], [[118.4, 56]], [[119.6, 57.4]],
      [[115.8, 69], [112, 81], [109, 96], [109, 115], [114, 135], [121.4, 153], [128.6, 170], [133.8, 188], [135.4, 206], [133, 224], [128.4, 238], [121.6, 246], [114, 244.6], [107.6, 239], [104, 229], [101, 219], [97, 209], [92, 199.4], [84, 190.4], [75, 183.8], [63, 179], [48, 178.8], [36, 184], [28.5, 187]],
      [[26.4, 187]], [[26.4, 197]], [[-26.4, 197]]);
    kit.ext(guard, 0.7, cfg.guard, [0, 0, 0], { mat: 'gloss', cs: 3 });
    kit.ext(shrunk(guard, 0.9, 520), 0.8, cfg.ply, [0, 0, 0.7], { mat: 'gloss' });
    kit.ext(shrunk(guard, 1.7, 520), 0.8, cfg.guard, [0, 0, 1.5], { mat: 'gloss' });
    [[118, 233], [120, 164], [115, 59.8], [60.4, 60.9], [38.5, 174], [-34.6, 215.4], [-71.6, 143], [-71.6, 63.4]].forEach(([x, y]) => {
      kit.cyl(3, 3, 0.16, '#5a5348', [x, y, 2.32], { rot: UP, mat: 'satin', seg: 20 }); kit.cyl(2.2, 2.2, 0.2, '#8d867a', [x, y, 2.4], { rot: UP, mat: 'metal', seg: 16 });
      [0.5, 0.5 + PI / 2].forEach((a) => kit.box(2.6, 0.6, 0.1, '#26221c', [x, y, 2.5], { r: 0, rot: [0, 0, a] }));
    });

    // Neck pickup under its chrome cover
    kit.ext(pill(66, 15.4), 6, CHROME, [0, 158.5, 0], { mat: 'chrome', bevel: 1.5, bs: 4, cs: 12 });

    // Ashtray bridge: folded plate, slanted pickup, three steel barrels
    const plateShape = outline([[-37.5, 64.5]], [[-37.5, -18]], [[-36.2, -21.1], [-33.1, -22.4]], [[33.1, -22.4]], [[36.2, -21.1], [37.5, -18]], [[37.5, 64.5]]);
    kit.ext(plateShape, 1.3, PLATE, [0, 0, 0], { mat: 'chrome', cs: 4 });
    const wall = outline([[-19, 0]], [[-19, 9.4]], [[56.4, 9.4]], [[58.6, 8.4], [61.6, 5], [64.5, 1.6]], [[64.5, 0]]), upright = [PI / 2, PI / 2, 0];
    [-37.5, 36.1].forEach((x) => kit.ext(wall, 1.4, PLATE, [x, 0, 0], { rot: upright, mat: 'chrome', bevel: 0.3, cs: 4 }));
    kit.box(67, 1.4, 9.4, PLATE, [0, -21.7, 4.7], { r: 0.4, mat: 'chrome' });
    [-1, 1].forEach((s) => kit.at([s * 33.1, -18, 0], [0, 0, 0], 1, () => { const q = new THREE.Shape(); q.absarc(0, 0, 4.4, s > 0 ? -PI / 2 : PI, s > 0 ? 0 : PI * 1.5, false); q.absarc(0, 0, 3, s > 0 ? 0 : PI * 1.5, s > 0 ? -PI / 2 : PI, true); kit.ext(q, 9.4, PLATE, [0, 0, 0], { mat: 'chrome', cs: 6 }); }));
    kit.at([0, 42.7, 0], [0, 0, -0.3], 1, () => {
      kit.ext(pill(74, 24, 10), 0.3, '#070607', [0, 0.6, 1.15], { mat: 'matte', cs: 8 });
      kit.ext(pill(70, 19.8, 8.4), 5.6, '#1b1a1c', [0, 0, 0.8], { mat: 'satin', bevel: 0.6, cs: 8 });
      slots(55).forEach((x) => { kit.cyl(2.6, 2.6, 0.7, '#77736b', [x, 0, 6.6], { rot: UP, mat: 'metal', seg: 18 }); });
    });
    [[1, 56.7], [15.9, 21], [-26.4, 34.3]].forEach(([x, y]) => screw(kit, x, y, 3, 2.7, '#d9cfa8'));
    decal(g, 25, 7, [0, 12, 1.45], 0, 256, (c, w, h) => { c.fillStyle = 'rgba(238,232,216,.8)'; c.font = '66px Yellowtail'; c.textAlign = 'center'; c.fillText('Fender', w / 2, h * 0.76); }, { metalness: 0.6, roughness: 0.4 });
    [-28, -9.5, 9.5, 28].forEach((x) => screw(kit, x, -16, 2.6, 2.5));
    [[-19, -5.5, -0.02], [0, -5.3, 0.03], [18.3, -2.3, -0.03]].forEach(([x, y, a]) => kit.at([x, y, 7.2], [0, 0, a], 1, () => {
      kit.cyl(3.15, 3.15, 17.5, '#c9c5bb', [0, 0, 0], { rot: [0, 0, PI / 2], mat: 'chrome', seg: 20 });
      [-6.6, 6.6].forEach((dx) => { kit.cyl(1.2, 1.2, 9, '#8d897f', [dx, 0, -1], { rot: UP, mat: 'metal', seg: 10 }); kit.cyl(1.7, 1.7, 0.3, '#57534b', [dx, 0, 3.1], { rot: UP, mat: 'metal', seg: 12 }); });
      const back = -16.2 - y; kit.cyl(1.35, 1.35, 11 - back, '#cbb79a', [0, (11 + back) / 2, -1.6], { mat: 'chrome', seg: 10 }); kit.sph(2.5, CHROME, [0, back - 5.6, -1.6], { scale: [1, 0.6, 1], mat: 'chrome', seg: 12 });
      const coil = []; for (let i = 0; i <= 84; i++) { const t = i / 84, q = t * PI * 18; coil.push([Math.cos(q) * 2.2, back - 3 + t * (-3.4 - back + 3), -1.6 + Math.sin(q) * 2.2]); } kit.tube(coil, 0.46, '#d8d4ca', { mat: 'chrome', rs: 5, seg: 168 });
    }));

    // Control plate: two knurled knobs and the bare 3-way lever
    kit.ext(pill(31.7, 161.5), 1.4, PLATE, [91.2, -12.7, 0], { bevel: 0.35, mat: 'chrome', cs: 16 });
    [64.5, 55.6, 13.4, -88.9].forEach((y) => screw(kit, 91.2, y, 2.7, 2.7, '#ddd6bd'));
    [-4.2, -70].forEach((y) => {
      const k = new THREE.CylinderGeometry(8.6, 8.6, 15, 48, 11, true), p = k.attributes.position;
      for (let i = 0; i < p.count; i++) { const c = i % 49, j = (i / 49) | 0; if ((c % 48 + j) & 1 && j && j < 11) { p.setX(i, p.getX(i) * 0.95); p.setZ(i, p.getZ(i) * 0.95); } }
      const knurl = k.toNonIndexed(); knurl.computeVertexNormals(); kit.add(knurl, '#d2cec4', [91.2, y, 11], { rot: UP, mat: 'chrome' });
      kit.lathe([[0, 20.2], [6.6, 20.4], [7.8, 19.9], [8.6, 18.5]], PLATE, [91.2, y, 0], { rot: UP, mat: 'chrome', seg: 36 }); kit.cyl(8.2, 8.2, 0.4, '#8d897f', [91.2, y, 3.4], { rot: UP, mat: 'metal', seg: 32 }); kit.cyl(4, 4, 2.4, '#8d897f', [91.2, y, 2.2], { rot: UP, mat: 'metal' });
    });
    kit.ext(pill(2, 26), 0.1, '#0b0a09', [91.2, 34, 1.42], { mat: 'matte' });
    kit.ext(outline([[-2.9, 0]], [[-2.5, 8]], [[-3, 9.4]], [[-2.5, 16.6]], [[2.5, 16.6]], [[2.6, 10]], [[2.1, 8.6]], [[2.9, 0]]), 1.5, '#b9b4a6', [90.4, 34, 0], { rot: upright, mat: 'metal', bevel: 0.2, cs: 3 });

    // Strap buttons and side jack
    const button = (p, rot) => kit.at(p, rot, 1, () => kit.lathe([[0, 10], [5.4, 10], [6.6, 9], [6.2, 8], [3, 6], [3, 2.6], [5.4, 0]], CHROME, [0, 0, 0], { mat: 'chrome', seg: 24 }));
    button([-81, 256.4, -22], [0, 0, 0.05]); button([0, -154.8, -22], [0, 0, PI]);
    kit.at([146, -98, -22], [0, 0, -PI / 2 - 0.62], 1, () => { kit.cyl(11, 11, 1.6, CHROME, [0, 0.4, 0], { mat: 'chrome', seg: 32 }); kit.cyl(5, 5, 2, '#0b0a09', [0, 0.8, 0], { mat: 'matte' }); });
  });

  // Neck: amber maple under a streaky rosewood board that overhangs the guard
  neckBack(kit, { y0: 191, scale, w0: 55, w1: 42, color: cfg.neck, board: 4.2, depth: 16.4, heel: 4.8, heelAt: 262, heelLen: 40 });
  fretboard(kit, group, { scale, frets: 21, end: 179.5, wNut: 42, wEnd: 55.6, R, thick: 4.2, corner: 7, wood: rosewood(cfg.board, 8, 1), nutColor: '#e9dfc4',
    inlay: (i, y, w) => (i === 12 ? [-w * 0.24, w * 0.24] : [0]).forEach((x) => kit.cyl(3.1, 3.1, 0.4, cfg.dots, [x, y, -FRET - 0.08 - (x * x) / (2 * R)], { rot: UP, seg: 24 })) });

  // Six in line. This end is cropped out of the photo, so it follows the standard pattern.
  const hz = -7, posts = [];
  const head = outline([[-21, 0], [-21.6, 8], [-25.6, 14.5], [-31.4, 20], [-33.6, 27], [-31.4, 34], [-29.4, 42]], [[-6.4, 170], [-3, 181.4], [4.4, 188.6], [15, 191.4], [28, 190.2], [38.6, 184], [44.2, 174], [44.4, 163], [40, 154.6], [35.6, 146], [34.4, 132], [36.4, 112], [39.4, 88], [40.4, 64], [38.8, 44], [34.4, 30], [27.4, 19.6], [22, 9], [21, 0]]);
  kit.ext(head, 14, cfg.neck, [0, scale + 4, hz - 14], { bevel: 1.4, mat: 'gloss', cs: 4 });
  kit.ext(poly([0, -1], [6, -1], [0, 11]), 41.4, cfg.neck, [-20.7, scale + 4, hz], { rot: [PI / 2, PI / 2, 0], mat: 'gloss' }); // ramp up to the nut
  for (let i = 0; i < 6; i++) {
    const x = -18 + i * 4.6, y = scale + 40 + i * 25.2;
    posts.push(V3(x + 3, y, hz + 6.4));
    kit.cyl(5.2, 5.2, 1.4, CHROME, [x, y, hz + 0.7], { rot: UP, mat: 'chrome' }); kit.cyl(3.15, 3.15, 12, CHROME, [x, y, hz + 5.6], { rot: UP, mat: 'chrome', seg: 18 }); kit.box(6, 1.3, 0.4, '#2a2622', [x, y, hz + 11.6], { r: 0, rot: [0, 0, 1.2] });
    kit.box(17, 23, 9, '#cfcabd', [x - 1, y, hz - 19], { r: 3, mat: 'chrome', seg: 3 }); kit.cyl(2.2, 2.2, 19, '#cfcabd', [x - 17, y, hz - 19], { rot: [0, 0, PI / 2], mat: 'chrome', seg: 12 });
    kit.sph(1, '#d8d4ca', [x - 30, y, hz - 19], { scale: [7.4, 9.2, 3.2], mat: 'chrome', seg: 20 });
  }
  decal(group, 92, 30, [15, scale + 106, hz + 0.1], PI / 2 - 0.11, 384, (c) => { c.fillStyle = '#17120d'; c.font = '92px Yellowtail'; c.fillText('Fender', 6, 80); c.font = '700 21px "JetBrains Mono"'; c.fillText('TELECASTER', 214, 104); });
  kit.cyl(5, 5, 1.6, CHROME, [21, scale + 66, hz + 0.8], { rot: UP, mat: 'chrome', seg: 20 }); kit.box(10, 3, 1, CHROME, [21, scale + 66, hz + 2.2], { r: 0.4, mat: 'chrome' });

  const strings = stringSet(group, kit, { scale, R, wNut: 35, wBridge: 54, posts, saddle: (i, x) => V3(x, [-5.5, -5.5, -5.3, -5.3, -2.3, -2.3][i], OZ + 10.9 - (x * x) / (3 * R)), tail: (i, x) => [V3(x, -13, OZ + 1.4)] });
  return finish(group, kit, { id: 'tele', strings, bridge: 156, zf: 32, scale, frets: 21, top: 195, width: 321, zString: 1.6, fretEnd: 179.5, wNut: 35, wBridge: 54 });
}

// ---------------------------------------------------------------- Les Paul

function lesPaul() {
  const cfg = GUITARS.lp, kit = new Kit(), group = new THREE.Group(), scale = 628, R = 305;
  const ring = traced(BODY.lp), dark = hex(cfg.finish), grain = hex(cfg.grain), n1 = noise2(11), n2 = noise2(23);
  // See-through black: the brown wood only shows low on the body, with two knots under the tailpiece
  const topTex = bodyTexture(ring, (x, y, d) => {
    const warp = n2(x * 0.011, y * 0.016) * 40 + n2(x * 0.004 + 7, y * 0.03) * 20;
    const lines = Math.sin((y + warp) * 0.19) * n1(x * 0.012 + 4, y * 0.05), fine = n1(x * 0.025, y * 0.5), t = 0.62 + 0.24 * lines + 0.4 * (fine - 0.5) + 0.3 * (n1(x * 0.05, y * 0.012 + 9) - 0.5);
    return mix(dark, grain, Math.max(0, t) * smooth(1, 34, d) * (0.1 + 0.9 * smooth(34, -66, y + 0.12 * Math.abs(x + 20))));
  }, 900, (c) => {
    c.lineCap = 'round'; c.filter = 'blur(1.2px)';
    const stroke = (pts, w, a) => { c.beginPath(); new THREE.CatmullRomCurve3(pts.map((p) => V3(...p, 0))).getPoints(80).forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.lineWidth = w; c.strokeStyle = `rgba(6,5,4,${a})`; c.stroke(); };
    stroke([[-83, -121], [-66, -114], [-50, -112], [-23, -115], [-17, -126], [-19, -140], [-36, -156], [-54, -150], [-72, -137], [-83, -121]], 1.8, 0.55); stroke([[-90, -118], [-66, -108], [-46, -107], [-18, -109], [-9, -124], [-14, -146], [-30, -162]], 1.2, 0.28);
    stroke([[-30, -128], [-34, -136], [-30, -144], [-24, -138], [-30, -130]], 3.4, 0.7); stroke([[-36, -156], [-30, -164], [-20, -170], [-26, -178]], 3, 0.6); stroke([[60, -172], [84, -152], [100, -128], [108, -104]], 1.8, 0.5); stroke([[-110, -92], [-60, -84], [0, -90], [60, -80]], 1, 0.35);
  });
  const paint = lacquer({ color: cfg.finish, clearcoatRoughness: 0.05 });
  // Carved top, flattening out where the neck comes in
  const arch = (d, x, y) => 11.5 * smooth(0, 96, d) ** 0.8 * (1 - 0.42 * smooth(96, 200, y));
  onBody(kit, group, (4.2 * PI) / 180, -27, (g) => {
    const body = makeBody({ ring, thick: 47, round: 2.4, back: 5, arch, group: g, top: lacquer({ map: topTex, roughness: 0.24, clearcoatRoughness: 0.05 }), under: paint, side: paint });
    topHats(kit, g, [[121.8, -27, 0], [76.1, -53.4, 0.5], [118.5, -84.9, 0.2], [74, -112.8, -0.2]].map(([x, y, t]) => [x, y, body.z(x, y) - 0.4, t]), { body: '#0c0b0d', cap: '#151417', skirt: '#0a090b', ink: '#f6f3ea' });
    const tz = body.z(-73.3, 186);
    kit.cyl(7.6, 7.6, 1.6, BLACK, [-73.3, 186, tz + 0.6], { rot: UP, mat: 'gloss', seg: 28 }); kit.cyl(5.4, 5.4, 4, '#4b484c', [-73.3, 186, tz + 2.6], { rot: UP, mat: 'chrome', seg: 18 });
    kit.at([-73.3, 186, tz + 4], [PI / 2 - 0.24, 0, 0], 1, () => { kit.cyl(1.7, 1.7, 10, '#4b484c', [0, 4, 0], { mat: 'chrome', seg: 10 }); kit.lathe([[0, 20], [2.6, 19.2], [3.6, 15.4], [2.4, 8.6], [0, 8.4]], '#0e0d0f', [0, 0, 0], { mat: 'gloss', seg: 18 }); });
    const button = (p, rot) => kit.at(p, rot, 1, () => kit.lathe([[0, 11], [5.6, 11], [6.8, 9.8], [6.2, 8.6], [3, 6.4], [3, 2.8], [5.6, 0]], BLACK, [0, 0, 0], { mat: 'gloss', seg: 24 }));
    button([-60, 241.6, -24], [0, 0, 0.42]); button([0, -194, -24], [0, 0, PI]);
    kit.at([140, -112, -24], [0, 0, -PI / 2 - 0.62], 1, () => { kit.box(34, 1.8, 34, BLACK, [0, 0, 0], { r: 0.8, mat: 'gloss' }); kit.cyl(6, 6, 1, CHROME, [0, 1.2, 0], { mat: 'chrome' }); kit.cyl(3.4, 3.4, 1.2, '#050505', [0, 1.3, 0], { mat: 'matte' }); });
  });

  // Pickups, bridge and tailpiece follow the strings
  kit.at([0, 0, -3.5], [0, 0, 0], 1, () => { humbucker(kit, 142, { spacing: 50.6, poleZ: 3.2, drop: 13 }); });
  kit.at([0, 0, -3.5], [0, 0, 0], 1, () => { humbucker(kit, 37.5, { spacing: 53.4, poleZ: 4.3, drop: 16 }); });
  tuneOMatic(kit, { y: -5.6, slant: 0.19, z: 4.1, spacing: 51.5 });
  stopBar(kit, { y: -42, z: -2, slant: 0.02 });
  // Pearloid guard on its bracket
  const guard = outline([[29.2, 187.4]], [[41, 179.5], [53.7, 171]], [[58, 167], [60.7, 162]], [[109.4, 37]], [[111, 29], [107.6, 21.6], [100.6, 18.5]], [[46.4, 21.3]], [[46.4, 61.4]], [[30.8, 61.4]], [[30.4, 119.4]], [[46.4, 119.4]], [[46.4, 164.6]], [[29.4, 164.6]]);
  const pearl = noise2(71), pc = hex(cfg.guard), gr = sampled(guard, 260), gb = new THREE.Box2().setFromPoints(gr), gs = gb.getSize(V2());
  const guardTex = bodyTexture(gr, (x, y) => { const a = pearl(x * 0.13 + pearl(x * 0.05, y * 0.05) * 5, y * 0.13), b = pearl(x * 0.09 + 30, y * 0.16); return mix(mix(pc, [255, 254, 240], smooth(0.4, 0.95, a) * 0.8), hex(cfg.pearl), smooth(0.45, 0.95, b) * 0.6); }, 256);
  const gg = new THREE.ShapeGeometry(shrunk(guard, 0.5)), gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gg.attributes.uv.setXY(i, (gp.getX(i) - gb.min.x) / gs.x, (gp.getY(i) - gb.min.y) / gs.y);
  const pearloid = new THREE.Mesh(gg, lacquer({ map: guardTex, roughness: 0.25 })); pearloid.position.z = -3.95; pearloid.receiveShadow = true; group.add(pearloid);
  kit.ext(guard, 2.4, cfg.guard, [0, 0, -6.4], { mat: 'gloss', bevel: 0.4, cs: 4 });
  [[35.3, 173], [80.2, 46]].forEach(([x, y]) => { kit.cyl(2.5, 2.5, 0.3, '#3b352b', [x, y, -3.9], { rot: UP, mat: 'metal', seg: 18 }); kit.box(3.4, 0.7, 0.1, '#0f0d0a', [x, y, -3.7], { r: 0, rot: [0, 0, 0.7] }); });

  neckBack(kit, { y0: 190, scale, w0: 56, w1: 43, color: cfg.neck, depth: 14.5, heel: 22, heelAt: 206, heelLen: 40 });
  fretboard(kit, group, { scale, frets: 22, end: 166, wNut: 43, wEnd: 56.4, R, wood: rosewood(cfg.board, 21, 0.9), nutColor: '#141315',
    // Crowns, widest towards the nut
    inlay: (i, y, w, gap, patch) => { const h = gap * (0.5 - 0.1 * smooth(3, 9, i)), a = w * 0.56; patch(y - h / 2, a - h * 0.58, y + h / 2, a, cfg.inlay); } });

  const S = mirrored([[21.5, 0], [21.6, 5], [22.2, 13], [24.4, 22], [28.8, 30.4], [34.2, 37.5], [39, 43.7]], [[37.4, 55.6], [35, 69.5], [34, 84], [33.5, 101.5], [34, 121], [35.3, 138], [37.5, 153], [39.2, 165.5]], [[35.5, 172.4], [28, 178.8], [20, 183.4], [11, 186.2], [4.6, 187.6], [0, 189.2]]);
  let raw = [];
  const place = headstock(kit, group, scale, (14 * PI) / 180, (g) => {
    kit.ext(S, 14.5, cfg.neck, [0, 0, -14.5], { mat: 'gloss', bevel: 0.8, cs: 4 });
    facePlate(g, S, 0.7, canvasTexture(768, 1638, (c, w, h) => {
      const X = (x) => (x / 90 + 0.5) * w, Y = (y) => h - (y / 192) * h, k = w / 90; c.fillStyle = cfg.head; c.fillRect(0, 0, w, h);
      const q = rng(17); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(190,200,210,${q() * 0.03})`; c.fillRect(q() * w, q() * h, 2, 20 + q() * 90); }
      c.textAlign = 'center'; c.fillStyle = '#e9e7dc'; c.save(); c.translate(X(1.4), Y(167.4)); c.rotate(-0.19); c.font = `${15.4 * k}px Yellowtail`; const m = c.measureText('Epiphone').width; c.scale((50 * k) / m, 1); c.fillText('Epiphone', 0, 4 * k); c.restore();
      c.save(); c.translate(X(0.4), Y(110)); c.rotate(-PI / 2 - 0.25); c.globalAlpha = 0.6; c.strokeStyle = '#a9adb0'; c.lineWidth = 0.5 * k; c.font = `${17 * k}px Yellowtail`; const l = c.measureText('Les Paul').width; c.scale((62 * k) / l, 1); c.strokeText('Les Paul', 0, 4 * k); c.restore();
    }), (o) => satin({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, ...o }));
    const bell = mirrored([[13.2, 6.6], [13, 14], [11.9, 28], [10, 42], [6.6, 51.4], [0, 56.4]]);
    kit.ext(bell, 1.8, '#0d0d0f', [0, 0, 0], { cs: 4 }); kit.ext(shrunk(bell, 0.7, 120), 0.9, cfg.cover, [0, 0, 1.3], { mat: 'gloss' }); [[-9, 11.7], [9, 11.7], [0, 52.3]].forEach(([x, y]) => screw(kit, x, y, 2.9, 1.5));
    decal(g, 34, 13, [0.4, 29, 2.3], PI / 2 - 0.12, 256, (c, w, h) => { c.fillStyle = 'rgba(122,104,60,.85)'; c.font = '78px Yellowtail'; c.textAlign = 'center'; c.fillText('Studio', w / 2, h * 0.7); });
    for (const s of [-1, 1]) [[22.4, 76, 47.2], [20.5, 110.7, 46.9], [20.5, 146.5, 46.6]].forEach(([x, y, bx]) => {
      kit.cyl(6.6, 6.6, 1.8, CHROME, [s * x, y, 0.9], { rot: UP, mat: 'chrome', seg: 6 }); kit.cyl(5.2, 5.2, 1, CHROME, [s * x, y, 2.2], { rot: UP, mat: 'chrome', seg: 24 }); kit.cyl(3.1, 3.1, 9, CHROME, [s * x, y, 6], { rot: UP, mat: 'chrome', seg: 18 });
      kit.box(15, 21, 10, CHROME, [s * (x + 2), y + 4, -19], { r: 3.4, mat: 'chrome', seg: 3 }); kit.cyl(2.3, 2.3, bx - x - 6, CHROME, [s * (bx + x + 2) / 2, y + 7.5, -19], { rot: [0, 0, PI / 2], mat: 'chrome', seg: 12 });
      kit.box(12.4, 17.6, 6.4, CHROME, [s * bx, y + 7.5, -19], { r: 3.1, mat: 'chrome', seg: 4 });
      raw.push(V3(s * (x - 2.6), y, 5));
    });
  });
  const p = place(raw), posts = [p[0], p[1], p[2], p[5], p[4], p[3]];
  const strings = stringSet(group, kit, { scale, R, wNut: 35.4, wBridge: 51.5, posts, saddle: (i, x) => V3(x, -5.6 + x * 0.19 + (i % 3) - 1, 4.4 - (x * x) / (2 * R)), tail: (i, x) => [V3(x, -36, -4)] });
  return finish(group, kit, { id: 'lp', strings, bridge: 194, zf: 47, scale, frets: 22, top: 190, width: 332, zString: 3.2, fretEnd: 166, wNut: 35.4, wBridge: 51.5 });
}

// ---------------------------------------------------------------- ES-335

function es335() {
  const cfg = GUITARS.es335, kit = new Kit(), group = new THREE.Group(), scale = 628, R = 305, phi = (4.81 * PI) / 180;
  const ring = traced(BODY.es335), n1 = noise2(31);
  // f-hole: upper eye turned in, long body with two nicks, lower eye turned out
  const fhole = outline([[86.4, 30.6], [82.6, 28.4], [77, 28.2], [71.6, 31.6], [70.4, 37.4], [73, 43], [79, 45.2], [85.4, 43.2], [90, 38], [93, 29], [98, 18], [106, 3], [114, -11], [118.6, -20]], [[121.6, -22]], [[119.8, -25], [118.4, -38], [118.8, -54], [122, -70], [128, -80], [135, -82.6], [143, -80.4], [150.4, -81.4], [155.4, -87], [155.6, -94.6], [150.4, -101], [141.4, -102.2], [131.6, -98], [123, -89], [115.4, -76], [109, -60], [104, -46], [101.6, -38]], [[98, -35]], [[101, -31], [100.6, -20], [97, -4], [92, 14]]);
  const cream = cfg.binding, eff = sampled(fhole, 220), effs = [eff, eff.map((p) => V2(4.5 - p.x, p.y - 3)).reverse()];
  const holes = (c, fn) => effs.forEach((pts) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y))); p.closePath(); fn(c, p); });
  const topTex = bodyTexture(ring, null, 1400, (c, box) => {
    const y0 = box.min.y, h = box.max.y - y0, col = (f, x0, x1) => { c.fillStyle = f; c.fillRect(x0, y0, x1 - x0, h); if (x0 !== -x1) c.fillRect(-x1, y0, x1 - x0, h); };
    col(cfg.finish, box.min.x, -box.min.x);
    for (let y = y0; y < box.max.y; y += 9) for (let x = box.min.x; x < box.max.x; x += 9) { c.fillStyle = `rgba(96,124,136,${0.09 * n1(x * 0.03, y * 0.03)})`; c.fillRect(x, y, 9, 9); }
    col(cfg.stripe, 38.3, 46.7); col(cfg.pin, 30.2, 38.3); col(cfg.stripe, -30.2, 30.2);
    holes(c, (q, p) => { q.globalCompositeOperation = 'destination-out'; q.fill(p); q.globalCompositeOperation = 'source-over'; });
  });
  const arch = (d, x, y) => 14 * smooth(0, 118, d) ** 0.8 * (1 - 0.52 * smooth(60, 200, y));
  const blue = satin({ color: cfg.finish });
  onBody(kit, group, phi, -24.87, (g) => {
    const body = makeBody({ ring, thick: 44, round: 0.7, back: 2, arch, group: g, binding: { top: 0.9, side: 1.7, color: cream }, top: satin({ map: topTex, alphaTest: 0.5 }), under: blue, side: blue });
    // The f-holes are really cut: bare edges as thick as the top, and a dark chamber behind them
    const edge = new THREE.MeshStandardMaterial({ color: cfg.edge, roughness: 0.8, side: THREE.DoubleSide }), skin = 3.4;
    for (const pts of effs) {
      const e = band([{ pts, z: 0 }, { pts, z: -skin }]), p = e.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + body.z(p.getX(i), p.getY(i)) + 0.05);
      e.computeVertexNormals(); g.add(new THREE.Mesh(e, edge));
    }
    const chamber = new THREE.Mesh(plate(inset(ring, 2), (d) => -2 - 38 * smooth(0, 18, d), () => [0, 0], false, 22), new THREE.MeshStandardMaterial({ color: cfg.inside, roughness: 0.95 }));
    chamber.receiveShadow = true; g.add(chamber);

    kit.at([0, 144.1, 11.4], [0, 0, 0], 1, () => humbucker(kit, 0, { spacing: 50.4, poleZ: 2.6, drop: 10 }));
    kit.at([0, 44.1, 19.4], [0, 0, 0], 1, () => humbucker(kit, 0, { spacing: 52, poleZ: 3.6, drop: 12 }));
    tuneOMatic(kit, { y: 0.8, slant: 0.15, z: 29.6, spacing: 51.5, saddleColor: '#8d8574' });
    stopBar(kit, { y: -32, z: 25, slant: 0.03, stud: 43.5 });
    topHats(kit, g, [[97.7, -99.3, 0.3], [149, -62.6, -0.2], [107.4, -149.2, 0], [157, -128.3, 0.6]].map(([x, y, t]) => [x, y, body.z(x, y) - 0.2, t]), { r: 13, h: 13, body: cfg.knobs, cap: '#e0ad74', skirt: cfg.skirt, ink: '#5a3614', pointer: true, mat: 'metal' });
    const at = (x, y, fn) => kit.at([x, y, body.z(x, y)], [0, 0, 0], 1, fn);
    at(86.8, -55.4, () => {
      kit.cyl(6.4, 6.4, 1.2, '#cfc6ae', [0, 0, 0.5], { rot: UP, mat: 'chrome', seg: 28 }); kit.cyl(5, 5, 2.4, '#b9b09a', [0, 0, 2], { rot: UP, mat: 'chrome', seg: 6 });
      kit.cyl(1.7, 1.7, 11, '#cfc6ae', [0, 0, 7], { rot: UP, mat: 'chrome', seg: 12 }); kit.lathe([[0, 21], [2.4, 20.4], [3.5, 17], [2.5, 10], [0, 9.8]], '#0e0d0f', [0, 0, 0], { rot: UP, mat: 'gloss', seg: 18 });
    });
    at(-77.4, -196, () => kit.sph(3.4, cfg.finish, [0, 0, 0.4], { scale: [1, 1, 0.8], mat: 'satin' }));
    at(132.3, -106.1, () => { kit.cyl(3.6, 3.6, 1, '#b9b09a', [0, 0, 0.4], { rot: UP, mat: 'metal' }); kit.cyl(1.7, 1.7, 2.4, '#8d8574', [0, 0, 1.4], { rot: UP, mat: 'metal', seg: 12 }); });
    at(90.9, -194.6, () => { kit.cyl(8.4, 8.4, 1, '#cfc6ae', [0, 0, 0.6], { rot: UP, mat: 'chrome', seg: 28 }); kit.cyl(6.8, 6.8, 2.4, '#b9b09a', [0, 0, 2], { rot: UP, mat: 'chrome', seg: 6 }); kit.cyl(3.4, 3.4, 0.4, '#050505', [0, 0, 3.3], { rot: UP, mat: 'matte' }); });
    const button = (p, rot) => kit.at(p, rot, 1, () => kit.lathe([[0, 11], [5.6, 11], [6.8, 9.8], [6.2, 8.6], [3, 6.4], [3, 2.8], [5.6, 0]], BLACK, [0, 0, 0], { mat: 'gloss', seg: 24 }));
    button([0, -253, -22], [0, 0, PI]);
  });

  neckBack(kit, { y0: 184, scale, w0: 56, w1: 43, color: cfg.finish, mat: 'satin', depth: 13.6, round: 2.05, heel: 30, heelAt: 204, heelLen: 42 });
  fretboard(kit, group, { scale, frets: 22, end: 166, wNut: 43, wEnd: 56.4, R, wood: rosewood(cfg.board, 33, 0.9), binding: cream, nutColor: cream, marks: [1, 3, 5, 7, 9, 12, 15, 17, 19, 21],
    inlay: (i, y, w, gap, patch) => patch(y - gap * 0.34, w * 0.5, y + gap * 0.34, w * 0.5, cfg.inlay) });

  const S = mirrored([[21.5, 0], [23.6, 8], [28, 26], [32.6, 35], [39, 45]], [[40.6, 60], [41.6, 80], [41.4, 120], [40, 166]], [[23.5, 170]], [[10.5, 172.5]], [[0, 168]]);
  let raw = [];
  const place = headstock(kit, group, scale, (14 * PI) / 180, (g) => {
    kit.ext(S, 15, cfg.finish, [0, 0, -15], { mat: 'satin', bevel: 0.6, cs: 4 });
    facePlate(g, S, 0.8, canvasTexture(384, 819, (c, w, h) => {
      c.fillStyle = cfg.head; c.fillRect(0, 0, w, h); const q = rng(17);
      for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${q() < 0.5 ? '150,136,120' : '0,0,0'},${q() * 0.08})`; c.fillRect(q() * w, q() * h, 1 + q(), 8 + q() * 46); }
      for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(170,156,138,${q() * 0.05})`; c.beginPath(); c.ellipse(q() * w, q() * h * 0.9, 20 + q() * 50, 30 + q() * 90, q() * 3, 0, 7); c.fill(); }
    }), (o) => satin({ roughness: 0.55, clearcoat: 0.25, ...o }));
    const bell = mirrored([[11, 5], [10.6, 16], [8.4, 30], [5, 38.6], [0, 42]]);
    kit.ext(bell, 1.6, '#08080a', [0, 0, 0], { mat: 'gloss', bevel: 0.4, cs: 4 }); [[0, 9], [0, 37]].forEach(([x, y]) => screw(kit, x, y, 1.9, 1.4, '#77736b'));
    for (const s of [-1, 1]) [[27.6, 67.7], [27.6, 102.8], [27.6, 136.5]].forEach(([x, y]) => {
      kit.cyl(5.8, 5.8, 1.6, BLACK, [s * x, y, 0.8], { rot: UP, mat: 'gloss', seg: 24 }); kit.cyl(3, 3, 9.4, BLACK, [s * x, y, 5], { rot: UP, mat: 'gloss', seg: 18 });
      kit.sph(1, BLACK, [s * (x + 5), y + 6, -25], { scale: [9.4, 9.4, 8], mat: 'gloss', seg: 22 }); kit.cyl(2.2, 2.2, 14, BLACK, [s * 42, y + 6.7, -21], { rot: [0, 0, PI / 2], mat: 'gloss', seg: 12 }); kit.sph(1, BLACK, [s * 51, y + 6.7, -21], { scale: [5.4, 9, 6], mat: 'gloss', seg: 22 });
      raw.push(V3(s * (x - 2.6), y, 6));
    });
  });
  const p = place(raw), posts = [p[0], p[1], p[2], p[5], p[4], p[3]], c = Math.cos(phi), n = Math.sin(phi), B = (x, y, z) => V3(x, y * c - z * n, -24.87 + y * n + z * c);
  const strings = stringSet(group, kit, { scale, R, wNut: 35.4, wBridge: 51.5, posts, saddle: (i, x) => B(x, 0.8 + x * 0.15 + (i % 3) - 1, 29.9 - (x * x) / (2 * R)), tail: (i, x) => [B(x, -26, 22)] });
  return finish(group, kit, { id: 'es335', strings, bridge: 254, zf: 66, scale, frets: 22, top: 174, width: 425, zString: 4, fretEnd: 166, wNut: 35.4, wBridge: 51.5 });
}

export const buildGuitars = () => ({ tele: telecaster(), lp: lesPaul(), es335: es335() });
