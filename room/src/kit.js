// A tiny modelling kit. Parts are added with a colour and a surface type, then
// merged into one mesh per surface so a room full of clutter costs a few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const SURFACES = {
  matte: std({ roughness: 0.92 }),
  satin: std({ roughness: 0.55 }),
  gloss: std({ roughness: 0.16, envMapIntensity: 1.2 }),
  metal: std({ roughness: 0.38, metalness: 0.9 }),
  chrome: std({ roughness: 0.17, metalness: 1, envMapIntensity: 2.7 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass: new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.06, transparent: true, opacity: 0.28, depthWrite: false,
    side: THREE.DoubleSide, envMapIntensity: 2,
  }),
};

const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));

export class Kit {
  constructor() {
    this.buckets = {};
    this.stack = [new THREE.Matrix4()];
  }

  /** Run fn with an extra transform applied to everything it adds. */
  at(pos, rot = [0, 0, 0], scale = 1, fn) {
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const m = new THREE.Matrix4().compose(V(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(s));
    this.stack.push(this.stack.at(-1).clone().multiply(m));
    fn();
    this.stack.pop();
  }

  add(geo, color, pos = [0, 0, 0], { mat = 'satin', rot = [0, 0, 0], scale = 1 } = {}) {
    const g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count;
    if (!g.index) g.setIndex([...Array(n).keys()]);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.morphAttributes = {};
    g.clearGroups();
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    g.applyMatrix4(new THREE.Matrix4().compose(V(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(s)));
    g.applyMatrix4(this.stack.at(-1));
    const c = new THREE.Color(color);
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    (this.buckets[mat] ??= []).push(g);
    return this;
  }

  box(w, h, d, color, pos, o = {}) {
    const r = o.r ?? Math.min(0.004, w / 3, h / 3, d / 3);
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 2, r) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, color, pos, o);
  }
  cyl(rt, rb, h, color, pos, o = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 20, 1, o.open ?? false), color, pos, o);
  }
  sph(r, color, pos, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg ?? 18, Math.round((o.seg ?? 18) * 0.7)), color, pos, o);
  }
  cone(r, h, color, pos, o = {}) {
    return this.add(new THREE.ConeGeometry(r, h, o.seg ?? 8), color, pos, o);
  }
  torus(r, t, color, pos, o = {}) {
    return this.add(new THREE.TorusGeometry(r, t, o.ts ?? 8, o.seg ?? 28, o.arc ?? Math.PI * 2), color, pos, o);
  }
  lathe(pts, color, pos, o = {}) {
    if (pts[0][1] > pts.at(-1)[1]) pts = [...pts].reverse(); // bottom → top keeps faces outward
    return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.seg ?? 28), color, pos, o);
  }
  tube(pts, r, color, o = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map(V));
    return this.add(new THREE.TubeGeometry(curve, o.seg ?? pts.length * 8, r, o.rs ?? 7), color, [0, 0, 0], o);
  }
  ext(shape, depth, color, pos, o = {}) {
    const b = o.bevel ?? 0;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(depth - b * 2, 1e-4), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b,
      bevelSegments: o.bs ?? 2, curveSegments: o.cs ?? 14,
    });
    g.translate(0, 0, b);
    return this.add(g, color, pos, o);
  }

  build({ shadow = true } = {}) {
    const group = new THREE.Group();
    for (const [mat, list] of Object.entries(this.buckets)) {
      const mesh = new THREE.Mesh(mergeGeometries(list), SURFACES[mat]);
      mesh.castShadow = shadow && mat !== 'glow' && mat !== 'glass';
      mesh.receiveShadow = mat !== 'glow';
      if (mat === 'glass') mesh.renderOrder = 2;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    this.buckets = {};
    return group;
  }
}

/** Skin a surface through superellipse cross-sections: {p:[x,y,z], w, h, n}. Sections run along z. */
export function loft(sections, { seg = 28, cap = true } = {}) {
  const pos = [], idx = [];
  sections.forEach(({ p, w, h, n = 2, flat = 0 }) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a), e = 2 / n;
      let y = Math.sign(s) * Math.abs(s) ** e * h;
      if (flat && y < 0) y *= 1 - flat;
      pos.push(p[0] + Math.sign(c) * Math.abs(c) ** e * w, p[1] + y, p[2]);
    }
  });
  const m = sections.length;
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i, b = j * seg + ((i + 1) % seg);
      idx.push(a, b, b + seg, a, b + seg, a + seg);
    }
  if (cap)
    [0, m - 1].forEach((j) => {
      const c = pos.length / 3;
      pos.push(...sections[j].p);
      for (let i = 0; i < seg; i++) {
        const a = j * seg + i, b = j * seg + ((i + 1) % seg);
        j === 0 ? idx.push(c, b, a) : idx.push(c, a, b);
      }
    });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function canvasTexture(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/** Deterministic random, so the room looks the same on every visit. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
