// What the TV and laptop show when nobody is sitting in front of them.
import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { ROOM, TV, LAPTOP } from './room.js';
import { PROFILE } from './config.js';

export function makeTV() {
  const title = canvasTexture(1536, 864, (c, w, h) => {
    c.shadowColor = 'rgba(30,0,20,.75)'; c.shadowBlur = 34; c.fillStyle = '#fff4e4'; c.textAlign = 'left';
    c.font = '262px "Bebas Neue", Impact, sans-serif'; c.fillText('BYTEBAKEHOUSE', 92, 480);
    c.font = '700 58px "JetBrains Mono", monospace'; c.fillText(PROFILE.name, 98, 584);
    c.font = '500 44px "JetBrains Mono", monospace'; c.fillText('Creative builder, developer, songwriter', 98, 654);
    c.shadowBlur = 12; c.fillText('Creative builder, developer, songwriter', 98, 654); c.font = '700 58px "JetBrains Mono", monospace'; c.fillText(PROFILE.name, 98, 584);
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, title: { value: title }, dim: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 v; uniform float t, dim; uniform sampler2D title;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + 7.1; a *= .5; } return s; }
      float plume(vec2 p, float x, float w, float top){
        float wob = (fbm(vec2(p.y*3. - t*.5, x*9.)) - .5) * .16;
        float d = abs(p.x - x - wob*p.y) / (w * (1.25 - p.y*.55));
        float body = smoothstep(1., .1, d + fbm(vec2(p.x*9., p.y*6. - t*1.1)) * .75 - .15);
        return body * smoothstep(top, top*.35, p.y + (fbm(vec2(p.x*7., t*.4)) - .5)*.3);
      }
      void main(){
        vec2 p = v; float smoke = fbm(p*vec2(2.6, 2.) + vec2(t*.03, -t*.05));
        vec3 c = mix(vec3(.62,.045,.05), vec3(.13,.03,.2), smoothstep(.15, 1., p.y + (smoke-.5)*.7));
        c = mix(c, vec3(.05,.045,.26), smoothstep(.55, 1.25, p.y*.75 + p.x*.5));
        c += vec3(.5,.05,.05) * smoothstep(.75, .0, p.y) * smoke;
        float sea = smoothstep(.22, .0, p.y) * smoothstep(.42, .75, fbm(vec2(p.x*7. + t*.08, p.y*34. - t*.1)));
        float f = plume(p, .06, .13, 1.15) + plume(p, .87, .04, .5)*.7 + plume(p, .955, .07, .5) + sea*.9;
        c += vec3(1.15,.2,.03) * smoothstep(.0, .7, f) + vec3(.9,.6,.18) * smoothstep(.55, 1.25, f);
        c *= 1. - .45 * smoothstep(.62, .3, abs(p.x - .42)) * smoothstep(.3, .05, abs(p.y - .36));
        c = pow(c, vec3(2.1)) * 1.25;
        vec4 k = texture2D(title, v); c = mix(c, k.rgb * 1.05, k.a);
        c *= .93 + .07 * sin(v.y * 1400.);
        gl_FragColor = vec4(c * dim, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TV.w, TV.h), mat);
  m.position.set(...TV.pos);
  return m;
}

export function makeLaptop() {
  const tex = canvasTexture(1024, 640, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d2140'); g.addColorStop(1, '#0a1022'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(8,12,24,.85)'; for (let i = 0; i < 26; i++) { const x = i * 42 + ((i * 37) % 23), t = 90 + ((i * 53) % 170); c.fillRect(x, t, 9, h); c.beginPath(); c.moveTo(x + 4, t - 90); c.lineTo(x + 40, t + 190); c.lineTo(x - 32, t + 190); c.fill(); }
    c.fillStyle = '#0c1120'; c.beginPath(); c.roundRect(70, 56, w - 140, h - 130, 12); c.fill(); c.fillStyle = '#1b2338'; c.beginPath(); c.roundRect(70, 56, w - 140, 40, [12, 12, 0, 0]); c.fill();
    c.font = '500 25px "JetBrains Mono", monospace'; const G = '#7ee08a', K = '#7fd0ea', S = '#f0c878', D = '#7c88a6';
    const row = (y, ...p) => { let x = 100; p.forEach(([s, col]) => { c.fillStyle = col; c.fillText(s, x, y); x += c.measureText(s).width; }); };
    row(142, ['> ', G], ['whoami', '#eef2ff']); row(178, ['  ByteBakehouse Inc.', S]); row(226, ['> ', G], ['cat about.json', '#eef2ff']); row(262, ['  {', D]);
    row(298, ['    "name"', K], [': ', D], [`"${PROFILE.name}"`, S]); row(334, ['    "role"', K], [': ', D], ['["Creative Builder",', S]); row(370, ['             "Developer", "Songwriter"]', S]); row(406, ['    "location"', K], [': ', D], [`"${PROFILE.location}"`, S]); row(442, ['  }', D]); row(490, ['> ', G], ['_', '#eef2ff']);
    c.fillStyle = 'rgba(16,20,34,.92)'; c.fillRect(0, h - 36, w, 36); ['#e8b41e', '#3f9ae0', '#d3342a', '#2f9a57', '#c9c4b8', '#8b5cf0'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.roundRect(w / 2 - 110 + i * 38, h - 28, 20, 20, 5); c.fill(); });
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LAPTOP.w, LAPTOP.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.set(0, 0.12, 0.0004);
  return m;
}

/** What the astronaut throws on the ceiling: drifting nebula and pinprick stars. */
export function makeStars() {
  const w = ROOM.xr - ROOM.xl, d = ROOM.z1 - ROOM.z0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, on: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 v; uniform float t, on;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + 7.1; a *= .5; } return s; }
      void main(){
        float a = t * .02; vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
        float c = fbm(p * 1.1 + fbm(p * 1.7 + t * .03) * 1.6), k = fbm(p * .8 - 4.);
        vec3 col = mix(vec3(.03, .30, .20), vec3(.34, .07, .48), smoothstep(.35, .65, k)); col = mix(col, vec3(.05, .16, .55), smoothstep(.5, .8, fbm(p * .9 + 9.)));
        col *= smoothstep(.38, .82, c) * 1.5;
        vec2 g = p * 9., id = floor(g); vec2 o = vec2(h(id), h(id + 3.7)) * .7 + .15; float s = h(id + 9.1), q = length(fract(g) - o);
        col += vec3(.5, 1., .7) * step(.45, s) * smoothstep(.05 + .03 * s, .0, q) * (1.2 + .8 * sin(t * 1.4 + s * 40.));
        col *= smoothstep(2.5, .6, length(v)); gl_FragColor = vec4(col * on, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.position.set((ROOM.xl + ROOM.xr) / 2, ROOM.h - 0.004, (ROOM.z0 + ROOM.z1) / 2); m.rotation.x = Math.PI / 2; m.renderOrder = 3;
  return m;
}
