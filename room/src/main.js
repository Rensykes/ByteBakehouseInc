import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/yellowtail/latin-400.css';
import './style.css';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { N8AOPass } from 'n8ao';
import { buildRoom, ROOM, TV, LAPTOP, LEDGE, TOWER, SPEAKERS, ASTRONAUT, GUITAR_SPOT, WINDOW, UFO } from './room.js';
import { makeTV, makeLaptop, makeStars } from './screens.js';
import { Nav } from './nav.js';
import { GuitarAudio, CHORDS } from './audio.js';
import { GUITARS, LEDS } from './config.js';
import { $, setupTV, setupTerminal, tapeButton } from './ui.js';

const canvas = $('#room');
const touch = matchMedia('(pointer: coarse)').matches;
const narrow = () => innerWidth < 760 || innerWidth < innerHeight;

function flatFallback() { // no WebGL: show the same content as a page
  document.body.classList.add('flat'); $('#tv').hidden = $('#term').hidden = false; setupTV({ onMusic() {} }); setupTerminal({ places: {}, go() {}, lights() {}, ufo() {}, stars() {}, strum: () => false });
}

async function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: touch, powerPreference: 'high-performance' }); } catch { return flatFallback(); }
  await Promise.all(['262px "Bebas Neue"', '64px Yellowtail', '700 20px "JetBrains Mono"', '500 20px "JetBrains Mono"'].map((f) => document.fonts.load(f))).catch(() => {});
  await new Promise((r) => setTimeout(r, 30)); // let the loader paint

  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0709');
  const camera = new THREE.PerspectiveCamera(58, 1, 0.03, 20);
  const { root, live } = buildRoom(); scene.add(root);
  const tvMesh = makeTV(); scene.add(tvMesh);
  const lapMesh = makeLaptop(); live.laptop.add(lapMesh);
  const stars = makeStars(); scene.add(stars);

  // -------------------------------------------------------------- lighting
  const shadowed = (l, size, near, far, bias = -0.0006) => { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = bias; l.shadow.normalBias = 0.012; l.shadow.radius = 4; scene.add(l); if (l.target) scene.add(l.target); return l; };
  scene.add(new THREE.HemisphereLight('#ffd9b0', '#3a2c38', 0.27));
  const strip = new THREE.RectAreaLight('#ffc37a', 17, 1.8, 0.05); strip.position.set(-0.06, 2.1, ROOM.z0 + 0.05); strip.lookAt(-0.06, 3, ROOM.z0 + 0.16); scene.add(strip);
  const bounce = shadowed(new THREE.SpotLight('#ffc890', 9.5, 0, 1.25, 1, 1.6), 2048, 0.2, 6); bounce.position.set(0.1, 2.7, -0.7); bounce.target.position.set(0.05, 0, 0.1);
  const tvGlow = shadowed(new THREE.SpotLight('#ff5a4a', 9, 0, 1.2, 1, 1.7), 1024, 0.1, 6); tvGlow.position.set(0, 1.5, -1.86); tvGlow.target.position.set(0, 0.95, 1.4);
  const wallWash = shadowed(new THREE.SpotLight('#ffdcae', 5.2, 0, 0.66, 0.8, 1.5), 2048, 0.3, 5, -0.0004); wallWash.position.set(0.1, 2.6, 0.1); wallWash.target.position.set(ROOM.xr, 1.2, -0.25);
  const nook = shadowed(new THREE.SpotLight('#ffd9ae', 3.4, 0, 0.5, 0.9, 1.5), 1024, 0.3, 4, -0.0004); nook.position.set(0.75, 2.45, 0.1); nook.target.position.set(1.2, 0.5, -1.55);
  const lamp = shadowed(new THREE.PointLight('#ffc02e', 0.6, 2.4, 1.7), 512, 0.05, 3); lamp.position.set(-0.76, 1.93, ROOM.z0 + 0.1);
  const moon = shadowed(new THREE.SpotLight('#86aaff', 9, 0, 0.5, 0.3, 1.7), 1024, 0.8, 7); moon.position.set(ROOM.xr + 1.65, WINDOW.y + 1.35, WINDOW.z + 0.75); moon.target.position.set(ROOM.xr, WINDOW.y, WINDOW.z);
  const cornerFill = new THREE.PointLight('#ffc690', 0.5, 2.2, 1.6); cornerFill.position.set(-1.0, 2.1, -1.1); scene.add(cornerFill);
  [GUITAR_SPOT.tele.z, GUITAR_SPOT.lp.z].forEach((z) => { const s = new THREE.SpotLight('#ffdcb0', 0.5, 1.8, 0.75, 0.8, 1.6); s.position.set(ROOM.xr - 0.27, 2.32, z); s.target.position.set(ROOM.xr - 0.1, 1.1, z); scene.add(s, s.target); });
  const lapGlow = new THREE.PointLight('#5f8fe0', 0.35, 1.5, 2); lapGlow.position.set(-0.17, 0.62, 0.22); scene.add(lapGlow);
  const ufoGreen = new THREE.PointLight('#5dff92', 0, 3, 1.5), ufoAmber = new THREE.PointLight('#ff9a3c', 0, 2.8, 1.5); ufoGreen.position.set(ROOM.xl + 0.3, UFO.y + 0.02, UFO.z); ufoAmber.position.set(ROOM.xl + 0.3, UFO.y - 0.75, UFO.z); const starLight = new THREE.PointLight('#7a6cff', 0, 4, 1.4); starLight.position.set(0.3, 2.45, 0); scene.add(ufoGreen, ufoAmber, starLight);

  // The room lights itself: capture it once and use that for reflections
  const pmrem = new THREE.PMREMGenerator(renderer); let env;
  const capture = () => { scene.environment = null; const e = pmrem.fromScene(scene, 0.015, 0.05, 12, { size: 256, position: new THREE.Vector3(0.4, 1.5, 0.35) }); scene.environment = e.texture; scene.environmentIntensity = 0.75; env?.dispose(); env = e; };
  const bake = () => { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; };

  // -------------------------------------------------------------- post
  let composer, ao, bloom;
  if (!touch) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
    ao = new N8AOPass(scene, camera, 4, 4); Object.assign(ao.configuration, { aoRadius: 0.22, distanceFalloff: 0.6, intensity: 2.6, gammaCorrection: false, halfRes: true, depthAwareUpsampling: true }); ao.configuration.color = new THREE.Color('#0c0408'); ao.beautyRenderTarget && (ao.beautyRenderTarget.samples = 4);
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.22, 0.5, 1);
    composer.addPass(ao); composer.addPass(bloom); composer.addPass(new OutputPass());
  }

  // -------------------------------------------------------------- stops
  const Q = (from, to) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from, to, new THREE.Vector3(0, 1, 0)));
  const v3 = (...a) => new THREE.Vector3(...a);
  const halfTan = () => { const v = Math.tan((camera.fov * Math.PI) / 360); return { v, h: v * camera.aspect }; };
  /** Square on to a flat thing so it fills the given part of the view. */
  const frame = (object, w, h, { fw, fh, up = 0, dx = 0, max = 9 }) => {
    const { v, h: hh } = halfTan(), q = object.getWorldQuaternion(new THREE.Quaternion()), c = object.getWorldPosition(v3());
    const d = Math.min(max, Math.max(w / (2 * hh * fw), h / (2 * v * fh)));
    return { pos: c.add(v3(dx, -up * d * v, d).applyQuaternion(q)), quat: q, d };
  };
  const screenPose = (m, s) => () => (narrow() ? frame(m, s.w, s.h, { fw: 0.94, fh: 0.36, up: 0.6 }) : frame(m, s.w, s.h, { fw: 0.94, fh: 1 - 164 / innerHeight }));
  const stand = (p, t) => () => { const a = v3(...p); return { pos: a, quat: Q(a, v3(...t)) }; };
  const guitarPose = (id) => () => {
    const g = live.guitars[id], m = g.userData.guitar, y = narrow() ? 0.5 : 0.34, o = new THREE.Object3D(); o.position.copy(g.localToWorld(v3(0, y, 0.03))); o.quaternion.copy(g.quaternion); o.updateMatrixWorld();
    const p = frame(o, m.width / 1000 + 0.06, narrow() ? 1.08 : 0.72, narrow() ? { fw: 0.94, fh: 0.76, up: 0.13 } : { fw: 0.96, fh: 0.86, up: 0.08 }); return p;
  };
  const wallPose = () => (narrow() ? stand([-1.25, 1.5, 1.95], [1.15, 1.12, -0.21])() : stand([-0.95, 1.46, 0.92], [1.8, 1.16, -0.36])());
  const stops = {
    sofa: { label: 'Sofa', mode: 'look', pose: () => (narrow() ? stand([0.02, 1.16, 1.62], [0, 1.24, -2])() : stand([0.02, 1.12, 1.5], [0, 1.28, -2])()) },
    tv: { label: 'TV', mode: 'screen', pose: screenPose(tvMesh, TV) },
    laptop: { label: 'Laptop', mode: 'screen', pose: screenPose(lapMesh, LAPTOP) },
    guitars: { label: 'Guitars', mode: 'look', pose: wallPose },
    shelf: { label: 'Shelf', mode: 'look', pose: () => (narrow() ? stand([-0.86, 1.56, -0.62], [-1.06, 1.5, -2])() : stand([-0.86, 1.5, -0.82], [-1.05, 1.47, -2])()) },
    ufo: { label: 'UFO', mode: 'look', pose: () => (narrow() ? stand([1.6, 1.5, 1.25], [-1.45, 1.55, 1.4])() : stand([1.2, 1.5, 0.75], [-1.45, 1.52, 0.95])()) },
    ...Object.fromEntries(Object.keys(GUITARS).map((id) => [id, { label: GUITARS[id].name, mode: 'play', guitar: id, pose: guitarPose(id) }])),
  };
  const PLACES = Object.fromEntries(['sofa', 'tv', 'laptop', 'guitars', 'shelf', 'ufo'].map((k) => [k, stops[k]]));

  // -------------------------------------------------------------- interface
  const audio = new GuitarAudio(), hud = $('#hud'), tools = { led: $('#led'), sound: $('#sound') }, tv = $('#tv'), term = $('#term'), cursor = $('#cursor'), hint = $('#hint'), chordBar = $('#chords');
  let playing = false, chord = 'G', led = 'warm', hintTimer;
  const say = (t, ms = 5200) => { hint.textContent = t; hint.classList.remove('gone'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.add('gone'), ms); };

  const tvUI = setupTV({ onMusic: (on) => (playing = on) });
  const strumAll = (id, name = chord) => { const c = CHORDS[name]; if (!c) return false; audio.unlock(); c.forEach((f, s) => pluck(id, s, f, 0.75, s * 0.022)); return true; };
  const termUI = setupTerminal({ places: { ...PLACES, telecaster: stops.tele, lespaul: stops.lp, es335: stops.es335 }, go: (p) => nav.go({ telecaster: 'tele', lespaul: 'lp' }[p] || p), lights: (m) => setLed(m), ufo: () => setNeon(!neon), stars: () => setStars(!starry), strum: (n) => { const k = Object.keys(CHORDS).find((x) => x.toLowerCase() === n.toLowerCase()); return k ? strumAll('tele', k) : false; } });

  const navButtons = Object.entries(PLACES).map(([id, s]) => { const b = tapeButton(s.label, () => { audio.unlock(); if (id !== nav.stop) nav.go(id); }); b.dataset.stop = id; return b; }); hud.append(...navButtons);
  chordBar.append(...Object.keys(CHORDS).map((n) => { const b = tapeButton(n, () => { chord = n; mark(); strumAll(stops[nav.stop].guitar); }); b.dataset.chord = n; return b; }));
  const mark = () => {
    const here = stops[nav.stop]?.guitar ? 'guitars' : nav.stop; navButtons.forEach((b) => (b.dataset.stop === here ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current')));
    chordBar.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.chord === chord); b.setAttribute('aria-pressed', b.dataset.chord === chord); });
    tools.led.textContent = LEDS[led].label; tools.led.style.setProperty('--led', LEDS[led].color); tools.led.setAttribute('aria-label', `Shelf lights: ${LEDS[led].label}. Change colour`);
    tools.sound.textContent = audio.muted ? 'Sound off' : 'Sound on'; tools.sound.setAttribute('aria-pressed', !audio.muted);
  };
  const ledColor = new THREE.Color(LEDS[led].color), ledTarget = ledColor.clone(); let ledFade = 0;
  let neon = true, starry = false, neonNow = 1, starNow = 0, recapture = 0;
  const setNeon = (on) => { neon = on; recapture = 0.9; }, setStars = (on) => { starry = on; recapture = 1.2; };
  const applyNeon = () => { live.neon.forEach((n) => n.mat.color.copy(n.off).lerp(n.on, neonNow)); ufoGreen.intensity = 0.62 * neonNow; ufoAmber.intensity = 0.72 * neonNow; };
  const applyStars = () => { stars.visible = starNow > 0.004; stars.material.uniforms.on.value = starNow; starLight.intensity = 0.55 * starNow; live.lens.material.color.setRGB(0.14 + starNow * 0.9, 0.11 + starNow * 2.2, 0.1 + starNow * 1.6); };
  function setLed(m) { led = m; ledTarget.set(LEDS[m].color); ledFade = 1; mark(); }
  tools.led.onclick = () => { const k = Object.keys(LEDS); setLed(k[(k.indexOf(led) + 1) % k.length]); };
  tools.sound.onclick = () => { audio.unlock(); audio.setMuted(!audio.muted); mark(); };

  /** Lay an HTML panel over the 3D screen it belongs to. */
  const place = (panel, m, s) => {
    let r;
    if (narrow()) { const top = innerHeight * 0.4; r = [0, top, innerWidth, innerHeight - top - 62]; }
    else {
      camera.position.copy(nav.pos); camera.quaternion.copy(nav.quat); camera.updateMatrixWorld();
      const p = [[-1, 1], [1, -1]].map(([a, b]) => m.localToWorld(v3((a * s.w) / 2, (b * s.h) / 2, 0)).project(camera)).map((q) => [((q.x + 1) / 2) * innerWidth, ((1 - q.y) / 2) * innerHeight]);
      r = [p[0][0], p[0][1], p[1][0] - p[0][0], p[1][1] - p[0][1]];
    }
    ['left', 'top', 'width', 'height'].forEach((k, i) => (panel.style[k] = `${r[i]}px`)); panel.hidden = false; requestAnimationFrame(() => panel.classList.add('show'));
  };
  const hidePanels = () => [tv, term].forEach((p) => { if (p.hidden) return; if (p.contains(document.activeElement)) canvas.focus({ preventScroll: true }); p.classList.remove('show'); setTimeout(() => { if (!p.classList.contains('show')) p.hidden = true; }, 260); });

  let tvDim = 1;
  const nav = new Nav(camera, canvas, stops, {
    depart(from, to) {
      hidePanels(); cursor.classList.remove('show'); hint.classList.add('gone'); chordBar.hidden = true; hint.classList.remove('high'); tvDim = to === 'tv' ? 0.35 : 1; mark();
      const up = to === 'sofa'; if (from === 'sofa' && !up) setTimeout(() => { if (nav.stop !== 'sofa') feet(false); }, 260);
      history.replaceState(null, '', to ? `#${to}` : location.pathname + location.search);
      if (to === null) say('WASD or arrow keys to walk. Drag to look.', 3600);
    },
    arrive(id) {
      feet(id === 'sofa');
      if (id === 'tv') place(tv, tvMesh, TV); if (id === 'laptop') { place(term, lapMesh, LAPTOP); setTimeout(termUI.focus, 60); }
      if (id === 'guitars') say(touch ? 'Tap a guitar to pick it up.' : 'Click a guitar to pick it up.');
      if (id === 'ufo') say(touch ? 'Tap the saucer to switch it.' : 'Click the saucer to switch it.');
      if (stops[id]?.mode === 'play') { chordBar.hidden = false; hint.classList.add('high'); hint.classList.add('gone'); say(`${stops[id].label}. ${touch ? 'Swipe' : 'Move'} across the strings.`, 4200); }
      mark();
    },
    click: (e) => act(e), move: (e, down) => hover(e, down), drag: () => { hint.classList.add('gone'); canvas.classList.add('dragging'); }, down: (e) => { audio.unlock(); lastX = null; if (nav.mode === 'play') strum(e); }, up: () => { canvas.classList.remove('dragging'); if (touch) lastX = null; },
    key(e) {
      if (e.key === 'Escape') { const g = stops[nav.stop]?.guitar; nav.go(g ? 'guitars' : 'sofa'); return true; }
      if (nav.mode === 'play') {
        const order = Object.keys(GUITARS), i = order.indexOf(stops[nav.stop].guitar), n = Number(e.key);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); nav.go(order[(i + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length]); return true; }
        if (n >= 1 && n <= 6) { chord = Object.keys(CHORDS)[n - 1]; mark(); strumAll(order[i]); return true; }
        if (e.key === ' ') { e.preventDefault(); strumAll(order[i]); return true; }
      }
      return false;
    },
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.mode === 'screen' && e.target.closest('input, .scroll')) nav.go('sofa'); });
  const feet = (up) => { live.feetUp.visible = up; live.feetDown.visible = !up; };

  // -------------------------------------------------------------- picking
  const hot = [], hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hotspot = (w, h, d, p, label, run, when = () => true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat); m.position.set(...p); m.userData = { label, run, when }; scene.add(m); hot.push(m); return m; };
  hotspot(TV.w + 0.04, TV.h + 0.04, 0.08, TV.pos, 'Turn on the TV', () => nav.go('tv'));
  hotspot(0.38, 0.26, 0.3, [-0.17, 0.56, 0.1], 'Open the laptop', () => nav.go('laptop'));
  SPEAKERS.forEach(([x, dz]) => hotspot(0.2, 0.31, 0.24, [x, 0.9, -1.78 + dz], 'Play my music', () => { tvUI.show('music'); nav.go('tv'); }));
  for (const id of Object.keys(GUITARS)) { const g = live.guitars[id], m = hotspot(id === 'es335' ? 0.42 : 0.34, 1.0, 0.14, [0, 0.49, 0.02], GUITARS[id].name, () => nav.go(id), () => stops[nav.stop]?.guitar !== id); g.add(m); }
  let spin = 0; hotspot(0.21, 0.66, 0.21, [TOWER.x, TOWER.y + 0.33, TOWER.z], 'Spin the lighters', () => { spin += 7; });
  hotspot(1.84, 0.05, 0.27, [-0.06, 2.06, ROOM.z0 + 0.13], 'Change the lights', () => tools.led.click());
  hotspot(0.05, 2.0, 1.2, [ROOM.xl + 0.03, UFO.y - 0.7, UFO.z], 'Switch the saucer', () => setNeon(!neon));
  hotspot(0.16, 0.3, 0.16, [ASTRONAUT[0], LEDGE.h + 0.14, ASTRONAUT[2]], 'Switch the stars', () => setStars(!starry));
  hotspot(0.5, 0.42, 0.24, [-1.19, 1.42, ROOM.z0 + 0.14], 'Look at the shelf', () => nav.go('shelf'), () => nav.stop !== 'shelf');

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), solids = []; root.traverse((o) => { if (o.isMesh) solids.push(o); });
  const cast = (e) => { ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(ndc, camera); return ray; };
  const pick = (e) => { cast(e); return ray.intersectObjects(hot, false).find((h) => h.object.userData.when())?.object; };

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.125, 40), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006; scene.add(ring);
  let ringOn = 0;

  function hover(e, down) {
    if (nav.fly || nav.mode === 'screen') { canvas.classList.remove('point', 'pick'); return cursor.classList.remove('show'); }
    if (nav.mode === 'play') { canvas.classList.add('pick'); canvas.classList.remove('point'); if (e.pointerType === 'mouse' || down) strum(e); return cursor.classList.remove('show'); }
    canvas.classList.remove('pick'); if (e.pointerType !== 'mouse') return;
    const h = down ? null : pick(e), f = !h && !down ? nav.floorHit(ray.ray) : null; canvas.classList.toggle('point', !!h || !!f); cursor.classList.toggle('show', !!h); ringOn = f ? 1 : 0; if (f) ring.position.set(f.x, 0.006, f.z);
    if (h) { cursor.textContent = h.userData.label; const w = cursor.offsetWidth; cursor.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - w - 10)}px, ${e.clientY + 18}px) rotate(-1.2deg)`; }
  }
  function act(e) {
    if (nav.fly) return;
    if (nav.mode === 'play') { const h = pick(e); if (h && stops[nav.stop]) h.userData.run(); return; }
    const h = pick(e); if (h) { cursor.classList.remove('show'); return h.userData.run(); }
    const f = nav.floorHit(ray.ray); if (f) { nav.roam(); nav.walkTo = f; ring.position.set(f.x, 0.006, f.z); ringOn = 1; setTimeout(() => (ringOn = 0), 900); }
  }
  canvas.addEventListener('pointerleave', () => { cursor.classList.remove('show'); ringOn = 0; });

  // -------------------------------------------------------------- strings
  let lastX = null; const plane = new THREE.Plane(), P = v3(), N = v3();
  const fretAt = (m, y) => { if (y <= m.fretEnd) return null; const n = -12 * Math.log2(1 - (m.nut - y) / m.scale); return Math.max(0, Math.min(m.frets, Math.ceil(n))); };
  function pluck(id, s, fret, vel, delay = 0) {
    if (fret === null || fret === undefined) return; audio.pluck(id, s, fret, vel, delay);
    const u = live.guitars[id].userData.guitar.strings[s].userData.u; setTimeout(() => (u.uAmp.value = 2.4 * vel * (1.15 - s * 0.09)), delay * 1000);
  }
  function strum(e) {
    const id = stops[nav.stop]?.guitar; if (!id || nav.fly) return; const g = live.guitars[id], m = g.userData.guitar; cast(e);
    plane.setFromNormalAndCoplanarPoint(N.set(0, 0, 1).applyQuaternion(g.quaternion), g.localToWorld(P.set(0, 0, m.stringZ / 1000))); if (!ray.ray.intersectPlane(plane, P)) return;
    g.worldToLocal(P).multiplyScalar(1000); const now = performance.now();
    if (P.y < m.bridge - 6 || P.y > m.nut) { lastX = null; return; }
    const w = m.wBridge + ((P.y - m.bridge) / (m.nut - m.bridge)) * (m.wNut - m.wBridge), x = P.x / w; // strings sit at -0.5 … 0.5
    if (lastX !== null) {
      const a = lastX.x, dt = Math.max(1, now - lastX.t), speed = Math.min(1, 0.45 + Math.abs(x - a) / dt * 22), f = fretAt(m, P.y), dir = Math.sign(x - a);
      for (let k = 0; k < 6; k++) { const s = dir > 0 ? k : 5 - k, sx = s / 5 - 0.5; if ((a - sx) * (x - sx) < 0) pluck(id, s, f === null ? CHORDS[chord][s] : f, speed, Math.abs((sx - a) / (x - a)) * Math.min(dt, 60) * 0.001); }
    }
    lastX = { x, t: now };
  }

  // -------------------------------------------------------------- frame loop
  let ratio = Math.min(devicePixelRatio, touch ? 2 : 1.75);
  const resize = () => {
    camera.aspect = innerWidth / innerHeight; camera.fov = narrow() ? 66 : 56; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
    if (composer) { composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); } nav.refit();
  };
  addEventListener('resize', resize);

  const glowA = new THREE.Color('#ff5236'), glowB = new THREE.Color('#d8486a'); let last = performance.now(), time = 0, slow = 0, frames = 0, beat = 0;
  const tick = (now) => {
    requestAnimationFrame(tick); const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; time += dt;
    nav.update(dt, raw);
    const u = tvMesh.material.uniforms; u.t.value = time; u.dim.value += (tvDim - u.dim.value) * (1 - Math.exp(-dt * 5));
    const fl = 0.5 + 0.5 * Math.sin(time * 2.1 + Math.sin(time * 3.7)); tvGlow.color.lerpColors(glowA, glowB, fl); tvGlow.intensity = (8 + fl * 2.2) * (0.35 + 0.65 * u.dim.value);
    live.gears.forEach((g) => (g.rotation.z += g.userData.speed * dt));
    spin *= Math.exp(-dt * 0.9); live.carousel.rotation.y += (0.05 + spin) * dt; lamp.intensity = 0.55 + Math.min(spin, 6) * 0.12;
    const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60, tau = Math.PI * 2; live.clock.s.rotation.z = (-s / 60) * tau; live.clock.m.rotation.z = (-m / 60) * tau; live.clock.h.rotation.z = (-h / 12) * tau;
    beat += ((playing ? 1 : 0) - beat) * (1 - Math.exp(-dt * 6)); live.cones.forEach((c, i) => (c.position.z = c.userData.z + beat * 0.005 * Math.sin(time * (i % 2 ? 41 : 25)) * (0.6 + 0.4 * Math.sin(time * 7))));
    for (const g of Object.values(live.guitars)) g.userData.guitar.strings.forEach((st, i) => { const q = st.userData.u; if (q.uAmp.value > 0.002) { q.uAmp.value *= Math.exp(-dt * (2.1 + i * 0.35)); q.uPhase.value += dt * (95 + i * 17); } });
    ring.material.opacity += ((ringOn && nav.mode !== 'screen' && nav.mode !== 'play' ? 0.65 : 0) - ring.material.opacity) * (1 - Math.exp(-dt * 12)); ring.visible = ring.material.opacity > 0.01;
    if (ledFade > 0) { ledFade -= dt; const k = 1 - Math.exp(-dt * 6); ledColor.lerp(ledTarget, ledFade <= 0 ? 1 : k); applyLed(); if (ledFade <= 0) capture(); }
    if (Math.abs(neonNow - neon) > 0.002) { neonNow += (neon - neonNow) * (1 - Math.exp(-dt * 7)); applyNeon(); }
    if (Math.abs(starNow - starry) > 0.002) { starNow += (starry - starNow) * (1 - Math.exp(-dt * 3)); applyStars(); }
    if (stars.visible) stars.material.uniforms.t.value = time;
    if (recapture > 0 && (recapture -= dt) <= 0) capture();
    composer ? composer.render(dt) : renderer.render(scene, camera);
    // Drop resolution before dropping frames
    if (++frames > 40 && raw < 0.2) { slow += raw > 0.024 ? 1 : -0.6; slow = Math.max(0, slow); if (slow > 45 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); slow = 0; frames = 0; resize(); } }
  };
  const white = new THREE.Color('#fff');
  function applyLed() { strip.color.copy(ledColor); bounce.color.copy(ledColor).lerp(white, 0.22); live.ledMat.color.copy(ledColor).lerp(white, 0.35).multiplyScalar(1.15); }

  applyLed(); applyNeon(); applyStars(); feet(true); resize(); mark(); scene.updateMatrixWorld(true);
  const wanted = location.hash.slice(1); nav.go(stops[wanted] ? wanted : 'sofa', { instant: true });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (stops[id] && id !== nav.stop) nav.go(id); });
  bake(); capture(); requestAnimationFrame(tick);
  requestAnimationFrame(() => requestAnimationFrame(() => { $('#loader').classList.add('off'); if (nav.stop === 'sofa') say(touch ? 'Drag to look around. Tap things, or tap the floor to walk.' : 'Drag to look around. Click things, or walk with WASD.', 9000); }));
  if (import.meta.env.DEV) window.__room = { composer, nav, scene, camera, renderer, live, audio, stops, strumAll, setNeon, setStars, hot, get ratio() { return ratio; } };
}
start();
