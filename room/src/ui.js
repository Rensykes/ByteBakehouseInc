// The TV, the laptop terminal and the label-maker controls.
import { ABOUT, LINKS, PROFILE, SPOTIFY_URI, STORY, LEDS } from './config.js';

export const $ = (s, r = document) => r.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/** Pretty-print JSON as coloured DOM nodes. */
function jsonNodes(value) {
  const out = document.createDocumentFragment(), re = /("(?:[^"\\]|\\.)*")(\s*:)?|([^"]+)/g; let m;
  const src = JSON.stringify(value, null, 2);
  while ((m = re.exec(src))) { if (m[1]) { out.append(el('span', { className: m[2] ? 'k' : 's', textContent: m[1] })); if (m[2]) out.append(m[2]); } else out.append(m[3]); }
  return out;
}

export function setupTV({ onMusic }) {
  const tv = $('#tv'), tabs = [...tv.querySelectorAll('[role=tab]')], story = $('.story', tv);
  $('.json', tv).append(jsonNodes(ABOUT));
  let typing;
  $('.prettify', tv).addEventListener('click', () => {
    clearInterval(typing); $('.about', tv).classList.add('read'); story.replaceChildren(); story.scrollTop = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return story.append(...STORY.map((t) => el('p', { textContent: t })));
    let p = 0, i = 0, node = el('p'); story.append(node); story.setAttribute('aria-live', 'off');
    typing = setInterval(() => { i += 9; node.textContent = STORY[p].slice(0, i); if (i >= STORY[p].length) { if (++p === STORY.length) return clearInterval(typing); i = 0; node = el('p'); story.append(node); } }, 16);
  });
  $('.links', tv).append(...LINKS.map((l) => el('a', { href: l.url, target: '_blank', rel: 'noreferrer' }, el('b', { textContent: l.label }), el('span', { textContent: l.handle }))));

  const show = (name, focus) => {
    tabs.forEach((t) => { const on = t.id === `tab-${name}`; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(`#${t.getAttribute('aria-controls')}`).hidden = !on; if (on && focus) t.focus(); });
    if (name === 'music') spotify(onMusic);
  };
  tabs.forEach((t, i) => { t.addEventListener('click', () => show(t.id.slice(4))); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); show(tabs[(i + d + tabs.length) % tabs.length].id.slice(4), true); } }); });
  return { show };
}

let spotifyLoaded = false;
function spotify(onMusic) { // third-party script only loads once someone asks for music
  if (spotifyLoaded) return; spotifyLoaded = true;
  const status = $('.music .status');
  window.onSpotifyIframeApiReady = (api) => api.createController($('#spotify'), { uri: SPOTIFY_URI, width: '100%', height: '100%' }, (c) => {
    c.addListener('ready', () => (status.textContent = 'Press play and watch the speakers.'));
    c.addListener('playback_update', (e) => { const d = e?.data || {}, on = !d.isPaused && d.duration > 0; onMusic(on); if (d.duration) status.textContent = on ? 'Broadcasting legendary anthems.' : 'Transmission paused.'; });
  });
  const s = el('script', { src: 'https://open.spotify.com/embed/iframe-api/v1', async: true });
  s.onerror = () => { spotifyLoaded = false; s.remove(); status.replaceChildren("Spotify didn't load. ", el('a', { href: `https://open.spotify.com/artist/${SPOTIFY_URI.split(':')[2]}`, target: '_blank', rel: 'noreferrer', textContent: 'Open the artist page', style: 'color:var(--gold)' })); };
  document.body.append(s);
}

export function setupTerminal(api) {
  const box = $('#term'), out = $('.out', box), input = $('#cmd'), history = []; let at = 0;
  const line = (...n) => out.append(el('div', {}, ...n)), c = (cls, t) => el('span', { className: cls, textContent: t });
  const places = Object.keys(api.places);
  const cmds = {
    help: () => [['whoami', 'who lives here'], ['cat about.json', 'the full profile'], ['cat story.txt', 'the readable version'], ['open <link>', LINKS.map((l) => l.id).join(', ')], ['goto <place>', places.join(', ')], ['lights <mood>', Object.keys(LEDS).join(', ')], ['strum <chord>', 'Em, G, C, D, Am, F'], ['ufo', 'flick the saucer on or off'], ['stars', 'wake up the astronaut'], ['clear', 'wipe the screen']].forEach(([a, b]) => line(c('g', a.padEnd(17)), c('d', b))),
    whoami: () => { line(c('s', 'ByteBakehouse Inc.')); line(c('d', `${PROFILE.name}, ${PROFILE.role.join(', ').toLowerCase()}. ${PROFILE.location}.`)); },
    ls: () => line('about.json  story.txt'),
    cat: (f) => { if (f === 'about.json') line(jsonNodes(PROFILE)); else if (f === 'story.txt') STORY.forEach((p, i) => { if (i) line('\u00a0'); line(p); }); else line(c('d', f ? `cat: ${f}: no such file. Try "ls".` : 'cat: which file? Try "ls".')); },
    open: (id) => { const l = LINKS.find((x) => x.id === id); if (!l) return line(c('d', `open what? ${LINKS.map((x) => x.id).join(', ')}`)); const a = el('a', { href: l.url, target: '_blank', rel: 'noreferrer', textContent: l.url }); line('Opening ', a); window.open(l.url, '_blank', 'noopener'); },
    ufo: () => { api.ufo(); line(c('d', 'click.')); }, stars: () => { api.stars(); line(c('d', 'Look up.')); },
    goto: (p) => (api.places[p] ? api.go(p) : line(c('d', `goto where? ${places.join(', ')}`))),
    lights: (m) => (LEDS[m] ? (api.lights(m), line(`Lights: ${LEDS[m].label.toLowerCase()}.`)) : line(c('d', `lights: ${Object.keys(LEDS).join(' or ')}`))),
    strum: (ch = 'G') => (api.strum(ch) ? line(`Strummed ${ch} on the Telecaster.`) : line(c('d', 'strum: Em, G, C, D, Am or F'))),
    sudo: () => line('Nice try. The Architect of Reality already has root.'),
    clear: () => out.replaceChildren(), exit: () => api.go('sofa'),
  };
  const run = (raw) => {
    const s = raw.trim(); line(c('g', '> '), s); if (!s) return;
    history.push(s); at = history.length; const [name, ...args] = s.split(/\s+/), fn = Object.hasOwn(cmds, name.toLowerCase()) && cmds[name.toLowerCase()];
    const first = out.lastElementChild; fn ? fn(...args) : line(c('d', `${name}: command not found. Type "help".`));
    if (out.contains(first)) out.scrollTop = Math.max(0, first.offsetTop - out.offsetTop - 4);
  };
  $('form', box).addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1))); input.value = history[at] || ''; } });
  box.addEventListener('click', (e) => { if (!e.target.closest('button, a') && !getSelection().toString() && matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); });
  $('.quick', box).append(...['help', 'cat about.json', 'cat story.txt', 'goto guitars'].map((t) => el('button', { type: 'button', textContent: t, onclick: () => run(t) })));
  run('whoami'); line(c('d', 'Type "help" for what this thing can do.'));
  return { focus: () => matchMedia('(pointer: fine)').matches && input.focus({ preventScroll: true }) };
}

export function tapeButton(text, onclick) { return el('button', { className: 'tape', type: 'button', textContent: text, onclick }); }
