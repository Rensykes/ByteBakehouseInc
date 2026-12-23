// Plucked strings, synthesised. Each guitar gets its own pick attack, damping and amp voicing.
const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63];
const TONE = {
  tele: { bright: 0.92, decay: 0.9955, pick: 0.09, drive: 1.6, low: 220, cut: 5600, mid: 2600, midGain: 6, level: 0.5 },
  lp: { bright: 0.62, decay: 0.9972, pick: 0.16, drive: 9, low: 90, cut: 3400, mid: 750, midGain: 5, level: 0.3 },
  es335: { bright: 0.45, decay: 0.9962, pick: 0.21, drive: 1.4, low: 80, cut: 2900, mid: 380, midGain: 5, level: 0.62 },
};
export const CHORDS = {
  Em: [0, 2, 2, 0, 0, 0], G: [3, 2, 0, 0, 0, 3], C: [null, 3, 2, 0, 1, 0], D: [null, null, 0, 2, 3, 2], Am: [null, 0, 2, 2, 1, 0], F: [1, 3, 3, 2, 1, 1],
};

export class GuitarAudio {
  constructor() { this.muted = false; this.cache = {}; this.voices = {}; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.chains = Object.fromEntries(Object.entries(TONE).map(([id, t]) => [id, this.#chain(t)]));
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.03); }

  #chain(t) {
    const c = this.ctx, input = c.createGain(), shape = c.createWaveShaper(), hp = c.createBiquadFilter(), mid = c.createBiquadFilter(), lp = c.createBiquadFilter(), out = c.createGain();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 511.5 - 1) * t.drive; curve[i] = Math.tanh(x) / Math.tanh(t.drive); }
    shape.curve = curve; shape.oversample = '2x';
    hp.type = 'highpass'; hp.frequency.value = t.low; mid.type = 'peaking'; mid.frequency.value = t.mid; mid.gain.value = t.midGain; mid.Q.value = 0.8; lp.type = 'lowpass'; lp.frequency.value = t.cut; out.gain.value = t.level;
    input.connect(hp); hp.connect(shape); shape.connect(mid); mid.connect(lp); lp.connect(out); out.connect(this.master);
    // a small, soft room
    const len = c.sampleRate * 0.9, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    const verb = c.createConvolver(), wet = c.createGain(); verb.buffer = ir; wet.gain.value = 0.2; out.connect(verb); verb.connect(wet); wet.connect(this.master);
    return input;
  }

  /** Karplus-Strong with a fractional delay line and pick-position comb. */
  #string(id, s) {
    const key = id + s;
    if (this.cache[key]) return this.cache[key];
    const t = TONE[id], sr = this.ctx.sampleRate, n = Math.floor(sr * 3.6), buf = this.ctx.createBuffer(1, n, sr), out = buf.getChannelData(0);
    const period = sr / OPEN[s] - 0.5, N = Math.floor(period), frac = period - N, line = new Float32Array(N + 1);
    let lp = 0;
    for (let i = 0; i <= N; i++) { lp += t.bright * ((Math.random() * 2 - 1) - lp); line[i] = lp; }
    const comb = Math.max(1, Math.floor(N * t.pick)), src = line.slice();
    for (let i = 0; i <= N; i++) line[i] = src[i] - 0.85 * src[(i + N + 1 - comb) % (N + 1)];
    let p = 0, prev = 0, max = 0;
    const damp = t.decay ** (1 + s * 0.12);
    for (let i = 0; i < n; i++) {
      const a = line[p], b = line[(p + 1) % (N + 1)], v = a * (1 - frac) + b * frac;
      const y = damp * (0.5 * v + 0.5 * prev); prev = v; line[p] = y; out[i] = v; p = (p + 1) % (N + 1); max = Math.max(max, Math.abs(v));
    }
    for (let i = 0; i < n; i++) out[i] *= (0.8 / max) * Math.min(1, i / 40) * Math.min(1, (n - i) / 4000);
    return (this.cache[key] = buf);
  }

  pluck(id, s, fret = 0, vel = 0.8, delay = 0) {
    if (!this.ctx || fret === null) return false;
    const c = this.ctx, t = c.currentTime + delay, src = c.createBufferSource(), g = c.createGain();
    src.buffer = this.#string(id, s); src.playbackRate.value = 2 ** (fret / 12); g.gain.value = vel * 0.5; src.connect(g); g.connect(this.chains[id]); src.start(t);
    const old = this.voices[s]; if (old) { old.g.gain.setTargetAtTime(0, t, 0.018); old.src.stop(t + 0.15); }
    this.voices[s] = { src, g };
    return true;
  }
}
