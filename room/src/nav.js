// Getting around: fly to a stop, look by dragging, walk with keys or by tapping the floor.
import * as THREE from 'three';
import { ROOM, BLOCKS } from './room.js';

const EYE = 1.6, R = 0.2;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const E = new THREE.Euler(0, 0, 0, 'YXZ'), FWD = new THREE.Vector3(), V = new THREE.Vector3();

export class Nav {
  constructor(camera, dom, stops, on) {
    Object.assign(this, { camera, dom, stops, on });
    this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion();
    this.yaw = this.pitch = 0; this.vel = new THREE.Vector3(); this.keys = new Set(); this.stop = null; this.walkTo = null; this.fly = null;
    this.look = { x: 0, y: 0 }; this.lookNow = { x: 0, y: 0 };
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.#bind();
  }

  get mode() { return this.stop ? this.stops[this.stop].mode : 'free'; }

  go(id, { instant = false } = {}) {
    const from = this.stop; this.stop = id; this.walkTo = null; this.vel.set(0, 0, 0);
    const p = this.stops[id].pose();
    this.fly = { t: instant || this.reduced.matches ? 1 : 0, p0: this.pos.clone(), q0: this.quat.clone(), p1: p.pos, q1: p.quat, dur: Math.min(2.1, 0.9 + this.pos.distanceTo(p.pos) * 0.32) };
    this.on.depart?.(from, id);
  }

  /** Leave whatever we're looking at and stand up. */
  roam() {
    if (!this.stop) return;
    const from = this.stop; this.stop = null; this.fly = null; this.#decode();
    this.on.depart?.(from, null);
  }

  #decode() { E.setFromQuaternion(this.quat, 'YXZ'); this.yaw = E.y; this.pitch = THREE.MathUtils.clamp(E.x, -1.2, 1.2); }

  refit() { if (this.stop && !this.fly) { const p = this.stops[this.stop].pose(); this.pos.copy(p.pos); if (this.mode !== 'look') this.quat.copy(p.quat); this.on.arrive?.(this.stop); } }

  #bind() {
    const d = this.dom; let down = null, moved = 0;
    d.addEventListener('pointerdown', (e) => { if (e.button) return; down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = 0; try { d.setPointerCapture(e.pointerId); } catch {} this.on.down?.(e); });
    d.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { this.look.x = (e.clientX / innerWidth - 0.5) * 2; this.look.y = (e.clientY / innerHeight - 0.5) * 2; }
      if (down && e.pointerId === down.id) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
        if (this.mode === 'free' || this.mode === 'look') { if (!this.fly && moved > 5) { const k = (this.camera.fov * Math.PI) / 180 / innerHeight; this.yaw += dx * k; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k, -1.2, 1.2); this.on.drag?.(); } }
      }
      this.on.move?.(e, !!down);
    });
    const up = (e) => { if (down && e.pointerId === down.id) { if (moved < 7 && e.type === 'pointerup') this.on.click?.(e); down = null; this.on.up?.(e); } };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea, .scroll') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (this.on.key?.(e)) return;
      const k = map[e.code]; if (!k || this.mode === 'screen') return;
      e.preventDefault(); this.keys.add(k); this.walkTo = null; if (this.stop) this.roam();
    });
    addEventListener('keyup', (e) => this.keys.delete(map[e.code])); addEventListener('blur', () => this.keys.clear());
  }

  #blocked(x, z) { return BLOCKS.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R); }

  /** Walk target from a tap on the floor, or null when furniture is in the way. */
  floorHit(ray) {
    const o = ray.origin, d = ray.direction; if (d.y > -0.05) return null;
    const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    if (x < ROOM.xl + 0.05 || x > ROOM.xr - 0.05 || z < ROOM.z0 || z > ROOM.z1) return null;
    for (const [a, b, c, e, h] of BLOCKS) if (ray.intersectBox(new THREE.Box3(new THREE.Vector3(a, 0, c), new THREE.Vector3(b, h, e)), V) && V.distanceTo(o) < t) return null;
    return new THREE.Vector3(x, 0, z);
  }

  update(dt, real = dt) {
    const f = this.fly;
    if (f) {
      f.t = Math.min(1, f.t + Math.min(real, 0.3) / f.dur); const k = ease(f.t);
      this.pos.lerpVectors(f.p0, f.p1, k); this.quat.slerpQuaternions(f.q0, f.q1, k);
      if (f.t >= 1) { this.fly = null; this.#decode(); this.on.arrive?.(this.stop); }
    } else if (this.mode === 'free' || this.mode === 'look') {
      const want = V.set(0, 0, 0);
      if (!this.stop) {
        FWD.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); const K = this.keys;
        if (K.has('f')) want.add(FWD); if (K.has('b')) want.sub(FWD); if (K.has('r')) { want.x -= FWD.z; want.z += FWD.x; } if (K.has('l')) { want.x += FWD.z; want.z -= FWD.x; }
        if (this.walkTo) { want.set(this.walkTo.x - this.pos.x, 0, this.walkTo.z - this.pos.z); if (want.length() < 0.06) { this.walkTo = null; want.set(0, 0, 0); } else if (want.length() > 0.25) want.normalize(); else want.multiplyScalar(4); }
        if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(1.7);
        this.vel.lerp(want, 1 - Math.exp(-dt * 9));
        const nx = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, ROOM.xl + R, ROOM.xr - R), nz = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, ROOM.z0 + R, ROOM.z1 - R);
        const stuck = this.#blocked(this.pos.x, this.pos.z); // e.g. just got up from the sofa: let them out
        const ox = this.pos.x, oz = this.pos.z;
        if (stuck || !this.#blocked(nx, this.pos.z)) this.pos.x = nx; if (stuck || !this.#blocked(this.pos.x, nz)) this.pos.z = nz;
        if (this.walkTo && Math.hypot(this.pos.x - ox, this.pos.z - oz) < 0.12 * dt) { if ((this.jam = (this.jam || 0) + dt) > 0.35) { this.walkTo = null; this.jam = 0; } } else this.jam = 0;
        this.pos.y += (EYE - this.pos.y) * (1 - Math.exp(-dt * 5));
      }
      this.quat.setFromEuler(E.set(this.pitch, this.yaw, 0, 'YXZ'));
    }
    // A slight lean towards the pointer
    const amt = this.reduced.matches || this.mode === 'screen' ? 0 : this.mode === 'play' ? 0.35 : 1, s = 1 - Math.exp(-dt * 4);
    this.lookNow.x += (this.look.x * amt - this.lookNow.x) * s; this.lookNow.y += (this.look.y * amt - this.lookNow.y) * s;
    this.camera.position.copy(this.pos); this.camera.quaternion.copy(this.quat);
    this.camera.rotateY(-this.lookNow.x * 0.035); this.camera.rotateX(-this.lookNow.y * 0.022);
  }
}
