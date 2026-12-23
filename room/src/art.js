// Wall art, drawn from scratch on canvas as a tribute to what hangs in the real room.
import { canvasTexture, rng } from './kit.js';

const BEBAS = '"Bebas Neue", Impact, sans-serif';
const MONO = '"JetBrains Mono", monospace';
const poly = (c, pts, fill, stroke, lw = 3) => {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
};
const disc = (c, x, y, r, fill, ry = r) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
const text = (c, s, x, y, font, fill, { align = 'center', stroke, lw = 6, sx = 1 } = {}) => {
  c.save(); c.translate(x, y); c.scale(sx, 1); c.font = font; c.textAlign = align; c.lineJoin = 'round';
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
};
const paper = (c, w, h, a = 0.05) => {
  const r = rng(w * 7 + h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * a})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
};

function fighter(c, x, y, s, { flip = 1, gi, under, armour }) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  const g = c.createRadialGradient(0, -30, 20, 0, -30, 190);
  g.addColorStop(0, 'rgba(120,215,255,.95)'); g.addColorStop(0.55, 'rgba(50,120,255,.4)'); g.addColorStop(1, 'rgba(40,80,255,0)');
  c.fillStyle = g; c.fillRect(-200, -240, 400, 460);
  // torso and arms
  poly(c, [[-78, 66], [-34, 40], [30, 40], [80, 62], [104, 130], [70, 240], [-70, 240], [-108, 136]], gi, '#14121e', 4);
  poly(c, [[-30, 42], [0, 104], [28, 42]], under, '#14121e', 3);
  if (armour) {
    poly(c, [[-74, 70], [-40, 52], [-30, 120], [-44, 180], [-80, 150]], '#ece6d2', '#14121e', 3);
    poly(c, [[74, 68], [38, 52], [28, 120], [42, 180], [82, 150]], '#ece6d2', '#14121e', 3);
    [130, 148, 166].forEach((yy) => poly(c, [[-34, yy], [32, yy], [32, yy + 10], [-34, yy + 10]], '#d8a63a'));
  }
  poly(c, [[-104, 120], [-60, 104], [-22, 146], [-8, 176], [-40, 194], [-92, 172]], '#d99b6c', '#14121e', 4);
  poly(c, [[-26, 150], [14, 142], [26, 166], [12, 190], [-22, 192]], '#e6ac7c', '#14121e', 4);
  // neck, face
  poly(c, [[-17, 14], [17, 14], [22, 52], [-22, 52]], '#c98a5e', '#14121e', 3);
  poly(c, [[-31, -34], [31, -34], [30, 0], [10, 26], [-6, 26], [-29, 2]], '#eab384', '#14121e', 4);
  poly(c, [[-26, -16], [-4, -9], [-4, -3], [-23, -7]], '#14121e'); poly(c, [[26, -16], [5, -9], [5, -3], [22, -7]], '#14121e');
  disc(c, -12, -4, 3.4, '#59d6ff'); disc(c, 13, -4, 3.4, '#59d6ff');
  c.strokeStyle = '#6b3a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 14); c.lineTo(9, 13); c.stroke();
  // hair
  const hair = armour
    ? [[-33, -20], [-46, -62], [-34, -56], [-40, -112], [-18, -84], [-8, -146], [8, -88], [30, -128], [28, -78], [48, -74], [33, -20], [16, -42], [0, -26], [-16, -42]]
    : [[-32, -14], [-66, -34], [-46, -46], [-88, -84], [-46, -78], [-62, -134], [-18, -96], [-2, -158], [16, -98], [58, -132], [44, -80], [86, -80], [46, -48], [62, -30], [32, -14], [24, -38], [8, -20], [-4, -42], [-20, -22]];
  poly(c, hair, '#49b8f0', '#0e2a5c', 5);
  poly(c, hair.map(([a, b]) => [a * 0.55 + 6, b * 0.62 - 24]), 'rgba(170,235,255,.65)');
  c.restore();
}

export const art = {
  // Framed charcoal print: a fanged face hanging upside down over snowy peaks
  fangs: () => canvasTexture(420, 860, (c, w, h) => {
    c.fillStyle = '#eceae4'; c.fillRect(0, 0, w, h);
    const x0 = 26, y0 = 34, W = w - 52, HH = h - 104; c.save(); c.beginPath(); c.rect(x0, y0, W, HH); c.clip();
    const g = c.createLinearGradient(0, y0, 0, y0 + HH); g.addColorStop(0, '#77777c'); g.addColorStop(0.3, '#2c2c31'); g.addColorStop(1, '#3a3a40'); c.fillStyle = g; c.fillRect(x0, y0, W, HH);
    const r = rng(19), m = w / 2;
    for (let i = 0; i < 260; i++) { const a = r() * 7, d = 60 + r() * 220; c.strokeStyle = `rgba(${r() > 0.5 ? '200,200,205' : '10,10,12'},${r() * 0.16})`; c.lineWidth = 1 + r() * 5; c.beginPath(); c.moveTo(m + Math.cos(a) * d * 0.5, 230 + Math.sin(a) * d); c.quadraticCurveTo(m + Math.cos(a + 0.4) * d, 230 + Math.sin(a + 0.4) * d * 1.3, m + Math.cos(a + 0.7) * d * 0.7, 230 + Math.sin(a + 0.7) * d * 1.5); c.stroke(); }
    c.save(); c.translate(m, 262); // y grows downwards, so the face hangs upside down
    poly(c, [[-92, 60], [-150, 128], [-98, 120], [-78, 150], [0, 176], [78, 150], [98, 120], [150, 128], [92, 60], [84, -40], [44, -124], [0, -150], [-44, -124], [-84, -40]], '#55555b', '#17171a', 5);
    poly(c, [[-70, 96], [0, 122], [70, 96], [52, 70], [0, 84], [-52, 70]], '#a5a5ab');
    [-1, 1].forEach((k) => { poly(c, [[k * 14, 44], [k * 72, 72], [k * 66, 40], [k * 28, 26]], '#0c0c0e'); disc(c, k * 44, 48, 7, '#f4f4f4', 5); poly(c, [[k * 6, 60], [k * 80, 96], [k * 84, 84], [k * 12, 44]], '#1c1c20'); poly(c, [[k * 4, 14], [k * 30, 0], [k * 24, -14], [k * 4, -8]], '#8d8d94', '#1c1c20', 3); });
    poly(c, [[-60, -34], [0, -18], [60, -34], [46, -104], [0, -122], [-46, -104]], '#09090b', '#a0a0a6', 4);
    for (let i = -3; i <= 3; i++) { const l = Math.abs(i) === 2 ? 44 : 20; poly(c, [[i * 15 - 7, -30 + Math.abs(i) * -1], [i * 15 + 7, -30], [i * 15, -30 - l]], '#f1f1ee'); poly(c, [[i * 13 - 6, -108], [i * 13 + 6, -108], [i * 13, -108 + (Math.abs(i) === 2 ? 34 : 15)]], '#dededa'); }
    c.restore();
    poly(c, [[x0, h - 70], [x0, 716], [70, 690], [112, 706], [160, 640], [196, 676], [232, 634], [270, 690], [318, 660], [360, 712], [w, 690], [w, h - 70]], '#e6e6e4', '#9a9aa0', 3);
    for (let i = 0; i < 34; i++) { const bx = x0 + r() * W, by = 480 + r() * 220, k = 4 + r() * 9; if (Math.abs(bx - m) < 70 && by < 600) continue; c.strokeStyle = '#f0f0ee'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx - k, by - k * 0.5); c.quadraticCurveTo(bx - k * 0.4, by - k * 0.7, bx, by); c.quadraticCurveTo(bx + k * 0.4, by - k * 0.7, bx + k, by - k * 0.5); c.stroke(); }
    c.restore(); c.strokeStyle = '#77777c'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, h - 34); c.bezierCurveTo(70, h - 62, 90, h - 14, 130, h - 40); c.stroke();
  }),

  diabolik: () => canvasTexture(256, 256, (c, w) => {
    c.fillStyle = '#141012'; c.fillRect(0, 0, w, w); disc(c, 128, 128, 118, '#241a1c');
    text(c, 'DIABOLIK', 128, 92, `50px ${BEBAS}`, '#d5392c', { sx: 1.08 });
    [-1, 1].forEach((k) => { poly(c, [[128 + k * 12, 156], [128 + k * 34, 126], [128 + k * 92, 112], [128 + k * 84, 150], [128 + k * 44, 170]], '#e5d2b4'); disc(c, 128 + k * 50, 144, 12, '#1a1214', 13); poly(c, [[128 + k * 8, 146], [128 + k * 100, 98], [128 + k * 96, 116], [128 + k * 14, 160]], '#0c090a'); });
    text(c, 'CLIPPER', 128, 218, `26px ${BEBAS}`, '#e6b81c');
  }),

  wanted: () => canvasTexture(420, 580, (c, w, h) => {
    c.fillStyle = '#e8bfa6'; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 120, w / 2, h / 2, 400); g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(120,60,40,.28)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const k = '#4a2a17';
    text(c, 'WANTED', w / 2, 84, `96px ${BEBAS}`, k, { sx: 1.42 });
    c.fillStyle = '#26181a'; c.fillRect(38, 102, w - 76, 256);
    // Gear 5: white flame hair and the biggest laugh on the sea
    c.save(); c.beginPath(); c.rect(38, 102, w - 76, 256); c.clip();
    const swirl = (x, y, r0, dir) => { disc(c, x, y, r0, '#fbf6ef'); c.strokeStyle = '#3a2224'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = dir * t * 9, q = r0 * (1 - t * 0.85); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); };
    [[60, 170, 44, 1], [96, 120, 40, -1], [160, 112, 44, 1], [250, 110, 46, -1], [322, 126, 42, 1], [362, 184, 42, -1], [64, 256, 38, -1], [366, 268, 40, 1], [90, 326, 40, 1], [340, 336, 42, -1]].forEach((q) => swirl(...q));
    disc(c, 212, 240, 104, '#eab49a', 112); c.strokeStyle = k; c.lineWidth = 5; c.stroke();
    poly(c, [[112, 200], [128, 136], [160, 168], [180, 122], [208, 164], [240, 120], [262, 166], [300, 138], [314, 204], [280, 176], [212, 184], [146, 176]], '#fbf6ef', k, 4);
    [[166, 1], [258, -1]].forEach(([x, d]) => { disc(c, x, 214, 25, '#fff', 22); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(x, 214, 13, 0, 7); c.stroke(); disc(c, x + d * 3, 214, 4.5, '#c8322a'); c.lineWidth = 6; c.beginPath(); c.moveTo(x - 28, 190 - d * 6); c.quadraticCurveTo(x, 170, x + 28, 190 + d * 6); c.stroke(); c.lineWidth = 5; });
    c.beginPath(); c.moveTo(124, 248); c.quadraticCurveTo(212, 268, 300, 248); c.quadraticCurveTo(292, 350, 212, 350); c.quadraticCurveTo(132, 350, 124, 248); c.fillStyle = '#4a1218'; c.fill(); c.stroke();
    poly(c, [[128, 251], [212, 264], [296, 251], [290, 274], [212, 286], [134, 274]], '#fffaf2', k, 3); disc(c, 212, 334, 44, '#c9545a', 20);
    c.restore(); c.strokeStyle = k; c.lineWidth = 5; c.strokeRect(38, 102, w - 76, 256);
    text(c, 'DEAD OR ALIVE', w / 2, 404, `44px ${BEBAS}`, k, { sx: 1.34 });
    text(c, 'MONKEY D. LUFFY', w / 2, 464, `62px ${BEBAS}`, k, { sx: 1.05 });
    text(c, '฿ 3,000,000,000 -', w / 2, 516, `52px ${BEBAS}`, k, { sx: 1.05 });
    text(c, 'MARINE', w - 36, 556, `34px ${BEBAS}`, k, { align: 'right' });
    c.fillStyle = 'rgba(74,42,23,.55)'; for (let i = 0; i < 4; i++) c.fillRect(38, 532 + i * 8, 190 - i * 14, 3);
    paper(c, w, h, 0.08);
  }),

  pennant: () => canvasTexture(256, 400, (c, w, h) => {
    c.fillStyle = '#f4efe6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8201d'; [[196, 14], [218, 8], [236, 14]].forEach(([y, t]) => c.fillRect(0, y, w, t));
    text(c, 'BARI', w / 2, 40, `38px ${BEBAS}`, '#c8201d', { sx: 1.3 });
    text(c, '100', w / 2, 122, `92px ${BEBAS}`, '#c8201d', { sx: 1.15 });
    rooster(c, w / 2, 158, 0.42, '#17120e', '#c8201d');
    text(c, 'ANNI', w / 2, 284, `40px ${BEBAS}`, '#c8201d', { sx: 1.2 });
  }),

  console: () => canvasTexture(560, 400, (c, w, h) => {
    c.fillStyle = '#0d0d10'; c.fillRect(0, 0, w, h);
    c.save(); c.translate(270, 150); c.rotate(-0.16);
    c.fillStyle = '#b9b9bd'; c.beginPath(); c.roundRect(-190, -88, 380, 180, 12); c.fill();
    c.fillStyle = '#9d9da2'; c.fillRect(-190, 52, 380, 40);
    disc(c, 0, -12, 96, '#a9a9ae', 74); disc(c, 0, -12, 82, '#c6c6ca', 62); disc(c, 0, -12, 16, '#8d8d92', 12);
    disc(c, -142, 20, 22, '#d3d3d6', 16); disc(c, 142, 20, 22, '#d3d3d6', 16);
    c.fillStyle = '#6c6c72'; c.fillRect(-150, 66, 92, 12); c.fillRect(58, 66, 92, 12); c.restore();
    c.save(); c.translate(388, 264); c.rotate(0.1); c.fillStyle = '#d3d3d6';
    c.beginPath(); c.roundRect(-104, -44, 208, 66, 32); c.fill(); disc(c, -76, 26, 28, '#d3d3d6', 48); disc(c, 76, 26, 28, '#d3d3d6', 48);
    c.fillStyle = '#4c4c52'; c.fillRect(-86, -18, 40, 12); c.fillRect(-72, -32, 12, 40);
    [[66, -32, '#62b893'], [84, -14, '#d9605c'], [66, 4, '#7d9cd4'], [48, -14, '#d38cc0']].forEach(([x, y, f]) => disc(c, x, y, 8, f)); c.restore();
    text(c, 'PlayStation', 26, 366, `700 46px ${MONO}`, '#f2f2f2', { align: 'left' });
    text(c, 'SONY', 26, 316, `700 20px ${MONO}`, '#bdbdc4', { align: 'left' });
    paper(c, w, h);
  }),

  grande: () => canvasTexture(420, 600, (c, w, h) => {
    c.fillStyle = '#eee9de'; c.fillRect(0, 0, w, h);
    text(c, 'ANCORA PIÙ GRANDE', w / 2, 74, `56px ${BEBAS}`, '#17120e');
    // a chunky extruded "2"
    const two = [[74, 220], [130, 132], [290, 118], [356, 196], [352, 300], [230, 398], [352, 392], [340, 500], [70, 512], [66, 410], [236, 274], [236, 226], [176, 230], [166, 266], [82, 270]];
    for (let i = 18; i > 0; i--) poly(c, two.map(([x, y]) => [x + i, y + i * 0.8]), i > 14 ? '#17120e' : '#3b3e44');
    poly(c, two, '#c4231d', '#4a0a08', 5);
    paper(c, w, h);
  }),

  deadpool: () => canvasTexture(440, 620, (c, w, h) => {
    c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h);
    text(c, 'QUESTA VOLTA NON VIENE DA SOLO', w / 2, 52, `35px ${BEBAS}`, '#17120e');
    text(c, 'DEADPOOL 2', w / 2, 140, `108px ${BEBAS}`, '#c01f1c', { sx: 1.02 });
    const bust = (x, y, s, skin, top, f) => { c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-84, 330], [-92, 120], [-40, 82], [40, 82], [92, 120], [84, 330]], top, '#100c0c', 3); poly(c, [[-18, 48], [18, 48], [22, 92], [-22, 92]], skin); disc(c, 0, 20, 40, skin, 50); f(); c.restore(); };
    bust(112, 300, 1, '#8a5638', '#241d20', () => { const r = rng(8); for (let i = 0; i < 90; i++) { const a = r() * 7, d = 44 + r() * 38; disc(c, Math.cos(a) * d, 4 + Math.sin(a) * d * 0.95, 12 + r() * 9, '#17100e'); } disc(c, 0, 26, 34, '#8a5638', 42); disc(c, -13, 20, 5, '#fff', 3); disc(c, 13, 20, 5, '#fff', 3); });
    bust(334, 296, 1, '#d0a07c', '#2a2b30', () => { poly(c, [[-42, 6], [-44, -24], [-24, -46], [26, -48], [44, -24], [42, 6], [30, -14], [-30, -14]], '#a8a39a'); disc(c, -14, 18, 5, '#ffb52e', 4); disc(c, 14, 18, 4, '#17120e', 3); c.fillStyle = '#9b7a62'; c.fillRect(-16, 44, 32, 3); });
    bust(222, 336, 1.06, '#b81f1c', '#a81b18', () => { [[-17, 16, 0.3], [17, 16, -0.3]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); disc(c, 0, 0, 14, '#120c0c', 21); disc(c, 0, 2, 6, '#fff', 5); c.restore(); }); poly(c, [[-92, 120], [-40, 84], [-20, 330], [-70, 330]], '#1a1213'); poly(c, [[92, 120], [40, 84], [20, 330], [70, 330]], '#1a1213'); });
    paper(c, w, h);
  }),

  banner: () => canvasTexture(900, 380, (c, w, h) => {
    c.fillStyle = '#0f0d10'; c.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let row = 0; row < 11; row++) for (let i = 0; i < 90; i++) { // the packed curva
      const y = 150 + row * 20; disc(c, r() * w, y + r() * 12, 5 + r() * 3, r() > 0.62 ? `rgba(200,36,32,${0.3 + r() * 0.4})` : `rgba(210,205,200,${0.08 + r() * 0.2})`);
    }
    for (let i = 0; i < 6; i++) { const x = 90 + i * 145; poly(c, [[x, 226], [x + 84, 216], [x + 84, 252], [x, 262]], i % 2 ? '#d8d2c8' : '#b01c1a', '#0f0d10', 3); }
    text(c, 'SEGUACI DELLA NORD', w / 2, 100, `100px ${BEBAS}`, '#d42622', { stroke: '#f3ede2', lw: 9 });
    rooster(c, 64, 70, 0.4, '#d42622', '#f3ede2'); rooster(c, w - 64, 70, 0.4, '#d42622', '#f3ede2', -1);
  }),

  penny: () => canvasTexture(760, 1240, (c, w, h) => {
    c.fillStyle = '#0c0d0c'; c.fillRect(0, 0, w, h);
    const r = rng(41), g = c.createLinearGradient(0, 0, w * 0.7, 0); g.addColorStop(0, '#5c7a44'); g.addColorStop(1, '#10140f'); c.fillStyle = g; c.fillRect(0, 0, w, 178);
    [[440, 60], [880, 54]].forEach(([y, hh]) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#54723f'); q.addColorStop(0.5, '#141a12'); q.addColorStop(1, '#4b6a38'); c.fillStyle = q; c.fillRect(0, y, w, hh); });
    // four strips of film, one figure per frame
    const shirts = [['#26365e', '#26365e', '#26365e', '#c9962c'], ['#4b4f63', '#4b4f63', '#d6668a', '#3c5a78'], ['#b3261f', '#b3261f', '#8a4a3a', '#b3261f'], ['#4f9a3a', '#4f9a3a', '#c9584e', '#4f9a3a']], hair = ['#3a2417', '#3a2417', '#3a2417', '#8a5a2c'];
    shirts.forEach((row, j) => {
      const y = 178 + j * 222 + (j > 1 ? 24 : 0); c.save(); c.translate(0, y); c.rotate(0.008); c.fillStyle = '#080908'; c.fillRect(-10, 0, w + 20, 206);
      c.fillStyle = '#7f9468'; for (let x = 6; x < w; x += 30) { c.fillRect(x, 7, 15, 11); c.fillRect(x, 188, 15, 11); }
      row.forEach((shirt, i) => {
        const x = 8 + i * 188; c.save(); c.beginPath(); c.rect(x, 26, 178, 154); c.clip();
        const b = c.createLinearGradient(x, 0, x + 178, 0); b.addColorStop(0, '#6b4a2e'); b.addColorStop(0.45, '#3a2a1f'); b.addColorStop(1, '#8a6a44'); c.fillStyle = b; c.fillRect(x, 26, 178, 154); c.fillStyle = 'rgba(20,12,8,.55)'; c.fillRect(x + 112, 26, 40, 154);
        const px = x + 62 + (i % 3) * 14, girl = (j === 1 || j === 3) && i === 2; poly(c, [[px - 28, 190], [px - 26, 104], [px - 10, 92], [px + 12, 92], [px + 28, 106], [px + 28, 190]], shirt);
        poly(c, [[px + 14, 104], [px + 62, 92 + r() * 24], [px + 64, 106 + r() * 20], [px + 20, 130]], shirt); disc(c, px + 66, 100, 7, '#d9a582');
        disc(c, px + 2, 70, 16, '#d9a582', 20); disc(c, px, 57, 18, girl ? '#d9b36a' : hair[i], 14); if (girl) { c.fillStyle = '#d9b36a'; c.fillRect(px - 18, 56, 10, 52); c.fillRect(px + 12, 56, 9, 52); }
        if (j === 2 && !girl) { disc(c, px + 2, 62, 19, '#b3261f', 20); disc(c, px + 5, 74, 11, '#d9a582', 9); }
        c.restore();
      }); c.restore();
    });
    c.fillStyle = '#0a0b0c'; c.fillRect(250, 352, 306, 548); c.strokeStyle = '#ece7da'; c.lineWidth = 6; c.strokeRect(250, 352, 306, 548);
    c.font = `44px ${BEBAS}`; c.textAlign = 'left'; [['THE BIG ', '#ece7da'], ['BANG', '#d23a2c'], [' THEORY', '#ece7da']].reduce((x, [t, f]) => { c.fillStyle = f; c.fillText(t, x, 422); return x + c.measureText(t).width; }, 286);
    [560, 714, 868].forEach((y) => text(c, 'PENNY!', 403, y, `154px ${BEBAS}`, '#ece7da', { sx: 0.8 }));
    c.save(); c.translate(34, 66); c.rotate(-0.1); text(c, 'ALLA', 0, 0, '54px Yellowtail', '#0b0d0a', { align: 'left' }); text(c, 'CANTINA!!!', 0, 52, '54px Yellowtail', '#0b0d0a', { align: 'left' }); c.restore();
    paper(c, w, h);
  }),

  // Old map, folded a hundred times, on the wall behind the armchair
  map: () => canvasTexture(640, 600, (c, w, h) => {
    c.fillStyle = '#1b2622'; c.fillRect(0, 0, w, h); const r = rng(52);
    [['#4a4a30', 26, 46], ['#6b5a38', 18, 30], ['#354a34', 24, 34]].forEach(([f, n, s]) => { for (let i = 0; i < n; i++) { const x = 60 + r() * (w - 120), y = 90 + r() * (h - 160); c.globalAlpha = 0.6; for (let k = 0; k < 7; k++) disc(c, x + (r() - 0.5) * 80, y + (r() - 0.5) * 60, 8 + r() * s, f, 6 + r() * s * 0.7); } }); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(150,190,190,.5)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { let x = r() * w, y = 80; c.beginPath(); c.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 60; y += 24; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 44; i++) { const x = 40 + r() * (w - 80), y = 60 + r() * (h - 100); poly(c, [[x - 8, y + 6], [x, y - 9], [x + 8, y + 6]], '#8a7a56', '#1b1a14', 2); }
    c.strokeStyle = '#c79a45'; c.lineWidth = 3; c.beginPath(); c.arc(76, 74, 34, 0, 7); c.stroke(); for (let i = 0; i < 16; i++) { const a = (i / 8) * Math.PI; c.beginPath(); c.moveTo(76 + Math.cos(a) * 20, 74 + Math.sin(a) * 20); c.lineTo(76 + Math.cos(a) * (i % 2 ? 40 : 54), 74 + Math.sin(a) * (i % 2 ? 40 : 54)); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.4)'; [w / 3, (2 * w) / 3].forEach((v) => { c.beginPath(); c.moveTo(v, 0); c.lineTo(v, h); c.stroke(); }); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.strokeStyle = '#6b5a38'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); paper(c, w, h, 0.09);
  }),

  autograph: () => canvasTexture(240, 440, (c, w, h) => {
    c.fillStyle = '#efe8dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b5344a'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
    c.save(); c.translate(150, h / 2); c.rotate(-Math.PI / 2); text(c, 'GIORGIO', 0, 0, `100px ${BEBAS}`, '#b5344a', { sx: 1.05 }); text(c, 'VANNI', 0, 72, `84px ${BEBAS}`, '#b5344a', { sx: 1.4 }); text(c, 'Alla cantina', -60, -96, '48px Yellowtail', '#1b1a22'); c.strokeStyle = '#1b1a22'; c.lineWidth = 5; c.beginPath(); c.moveTo(60, -84); c.bezierCurveTo(90, -150, 110, -60, 130, -100); c.bezierCurveTo(140, -130, 160, -70, 186, -112); c.stroke(); c.restore(); paper(c, w, h);
  }),

  // Pale green cover with a yellow flower border along the edge
  sheet: () => canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#b4bd92'; c.fillRect(0, 0, w, h); c.lineWidth = 3;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * 128, y = j * 120 + 40; c.strokeStyle = 'rgba(236,238,206,.55)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x, y, 46 - k * 13, 52 - k * 14, 0, 0, 7); c.stroke(); } for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; disc(c, x + Math.cos(a) * 56, y + Math.sin(a) * 60, 6, 'rgba(236,238,206,.5)', 10); } }
    c.fillStyle = '#d8cf96'; c.fillRect(0, 800, w, 108); c.fillStyle = '#8f9a74'; [788, 908].forEach((y) => c.fillRect(0, y, w, 10)); c.fillStyle = '#ddd29a'; [760, 936].forEach((y) => c.fillRect(0, y, w, 8));
    for (let i = 0; i < 13; i++) { const x = 40 + i * 79, y = 854 + (i & 1 ? 14 : -14); c.strokeStyle = '#7b8456'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 40, 854); c.quadraticCurveTo(x, y + 40, x + 40, 854); c.stroke(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; disc(c, x + Math.cos(a) * 15, y + Math.sin(a) * 15, 11, '#dcb23c'); } disc(c, x, y, 8, '#a8741f'); }
  }, { repeat: [1.6, 1] }),

  stars: () => canvasTexture(256, 512, (c, w, h) => { // the big moving box
    c.fillStyle = '#c2a27a'; c.fillRect(0, 0, w, h); const r = rng(33);
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 8, p = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + r() * 0.05, q = k % 2 ? s * 0.45 : s; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(c, p, 'rgba(214,180,128,.9)'); }
    c.fillStyle = '#2c4f8a'; c.fillRect(0, 150, w, 7); paper(c, w, h, 0.09);
  }),

  clock: () => canvasTexture(512, 512, (c, w) => {
    disc(c, w / 2, w / 2, 256, '#f3efe2');
    for (let i = 1; i <= 12; i++) { const a = (i / 6) * Math.PI; text(c, String(i), w / 2 + Math.sin(a) * 196, w / 2 - Math.cos(a) * 196 + 17, `500 50px ${MONO}`, '#3b3a36'); }
    for (let i = 0; i < 60; i++) { const a = (i / 30) * Math.PI; c.strokeStyle = '#6b6860'; c.lineWidth = i % 5 ? 2 : 5; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * 238, w / 2 - Math.cos(a) * 238); c.lineTo(w / 2 + Math.sin(a) * 248, w / 2 - Math.cos(a) * 248); c.stroke(); }
  }),
};

/** The rooster, emblem of Bari. */
function rooster(c, x, y, s, body, accent, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  poly(c, [[-20, 60], [-58, 40], [-70, -6], [-96, 6], [-88, -40], [-60, -62], [-40, -30], [-10, -24], [8, -58], [26, -84], [50, -82], [56, -62], [46, -30], [44, 10], [22, 46], [10, 60], [14, 96], [-4, 96], [-6, 62]], body);
  poly(c, [[26, -84], [22, -108], [34, -98], [40, -114], [48, -98], [60, -104], [52, -80]], accent);
  poly(c, [[54, -74], [78, -64], [54, -58]], accent); disc(c, 44, -70, 4, accent);
  c.restore();
}

export const SPRITES = {
  // Two little pixel-bead monsters by the armchair
  leaf: { pal: { g: '#3fa046', d: '#1f5a2a', p: '#e8577e', w: '#f4f1e6', k: '#15120f', y: '#e8d44a' }, rows: [
    '...ddddd....', '..dgggggd...', '.dgygggygd..', '.dgkgggkgd..', '.dgggggggd..', '..dgppggd...', '...dgggd.dd.', '..dgpppgdgd.', '.dggpppggd..', '.dgdpppdgd..', '..ddgggdd...', '...dgdgd....', '..dggdggd...'] },
  croc: { pal: { b: '#3f78c8', d: '#1c3560', r: '#c8332c', w: '#f4f1e6', k: '#15120f', y: '#e8c43c' }, rows: [
    '...ddd.r....', '..dbbbdr....', '.dbwkbbdr...', 'dbbkkbbbd...', 'dbbbbbbbdr..', 'dwwbbbbd.r..', '.ddbyybbdr..', '..dbyyybbd..', '.dbbyyybdbd.', '..ddbbbbd.d.', '..dbbdbbd...', '..ddd.ddd...'] },
};

/** Printed fronts for the boxes in the shelves. Each entry: [width, height, draw]. */
const boxArt = (w, h, draw) => () => canvasTexture(w, h, (c) => { draw(c, w, h); paper(c, w, h, 0.04); });
export const BOXES = {
  akai: boxArt(520, 170, (c, w, h) => { c.fillStyle = '#b3152a'; c.fillRect(0, 0, w, h); text(c, 'AKAI', 24, 92, `700 74px ${MONO}`, '#f6efe8', { align: 'left', sx: 0.95 }); text(c, 'PROFESSIONAL', 26, 126, `700 23px ${MONO}`, '#f6efe8', { align: 'left' }); text(c, 'MPK', 246, 112, `96px ${BEBAS}`, '#2a0a10', { align: 'left', sx: 1.1 }); text(c, 'mini', 388, 110, `500 48px ${MONO}`, '#f6efe8', { align: 'left' }); }),
  harmonies: boxArt(520, 130, (c, w, h) => { [['#1f6f6e', 0], ['#2c8f86', 130], ['#17505c', 260], ['#3f7f4a', 390]].forEach(([f, x]) => poly(c, [[x, 0], [x + 190, 0], [x + 130, h], [x - 60, h]], f)); c.fillStyle = '#17505c'; text(c, 'HARMONIES', w - 24, 84, `62px ${BEBAS}`, '#f0ead8', { align: 'right' }); }),
  burrito: boxArt(520, 140, (c, w, h) => { c.fillStyle = '#ecd9a0'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7f8e'; c.fillRect(16, 22, 100, 96); text(c, 'THROW THROW', 140, 58, `46px ${BEBAS}`, '#b8372a', { align: 'left' }); text(c, 'BURRITO', 140, 116, `64px ${BEBAS}`, '#33251c', { align: 'left', sx: 1.1 }); disc(c, w - 56, 74, 22, '#c99a5a', 40); disc(c, w - 62, 66, 3, '#17120e'); disc(c, w - 50, 66, 3, '#17120e'); }),
  stripes: boxArt(520, 130, (c, w, h) => ['#e9dcc0', '#7fae5a', '#e08a5c', '#c94f3c', '#f0e6cf', '#d98a94', '#a9402f', '#e8a24a', '#efe4c8', '#8db56a'].forEach((f, i) => { c.fillStyle = f; c.fillRect(i * 52, 0, 52, h); })),
  munchkin: boxArt(130, 480, (c, w, h) => { c.fillStyle = '#d8b26a'; c.fillRect(0, 0, w, h); c.save(); c.translate(90, h / 2); c.rotate(-Math.PI / 2); text(c, 'MUNCHKIN', 0, 0, `96px ${BEBAS}`, '#5a1c12', { sx: 1.1 }); c.restore(); }),
  clue: boxArt(130, 480, (c, w, h) => { c.fillStyle = '#e9c81c'; c.fillRect(0, 0, w, h); c.save(); c.translate(90, h / 2); c.rotate(-Math.PI / 2); text(c, 'CLUEDO', 0, 0, `96px ${BEBAS}`, '#17120e', { sx: 1.2 }); c.restore(); }),
  space: boxArt(200, 260, (c, w, h) => { c.fillStyle = '#d9d5ca'; c.fillRect(0, 0, w, h); c.fillStyle = '#17161a'; c.fillRect(14, 14, w - 28, 46); text(c, 'STAR WARS', w / 2, 50, `36px ${BEBAS}`, '#f4e9c8'); const g = c.createLinearGradient(0, 70, 0, h); g.addColorStop(0, '#7f95a0'); g.addColorStop(1, '#4a555c'); c.fillStyle = g; c.fillRect(24, 72, w - 48, h - 96); disc(c, w / 2, 130, 40, '#e0b48c', 34); disc(c, w / 2 - 16, 134, 6, '#0c0a0a'); disc(c, w / 2 + 16, 134, 6, '#0c0a0a'); c.fillStyle = '#6b4f36'; c.fillRect(w / 2 - 24, 168, 48, 60); }),
  tin: boxArt(200, 240, (c, w, h) => { c.fillStyle = '#b8201c'; c.fillRect(0, 0, w, h); text(c, 'POKÉMON', w / 2, 74, `52px ${BEBAS}`, '#f0c818', { stroke: '#1c3a7a', lw: 7 }); disc(c, w / 2, 156, 46, '#f2eee4'); c.fillStyle = '#d3342a'; c.beginPath(); c.arc(w / 2, 156, 46, Math.PI, 0); c.fill(); c.fillStyle = '#17120e'; c.fillRect(w / 2 - 46, 151, 92, 10); disc(c, w / 2, 156, 14, '#17120e'); disc(c, w / 2, 156, 9, '#f2eee4'); }),
  bat: boxArt(480, 150, (c, w, h) => { c.fillStyle = '#121116'; c.fillRect(0, 0, w, h); disc(c, 84, 72, 54, '#e6b81c', 32); poly(c, [[84, 90], [70, 78], [56, 86], [44, 66], [62, 58], [70, 66], [78, 66], [80, 54], [84, 62], [88, 54], [90, 66], [98, 66], [106, 58], [124, 66], [112, 86], [98, 78]], '#121116'); text(c, 'BATMAN', 160, 100, `92px ${BEBAS}`, '#e9e4d8', { align: 'left', sx: 1.15 }); }),
  deathnote: boxArt(260, 300, (c, w, h) => { c.fillStyle = '#0b0a0d'; c.fillRect(0, 0, w, h); text(c, 'DEATH NOTE', w / 2, 130, `52px ${BEBAS}`, '#dcd8cc', { sx: 1.05 }); }),
};
