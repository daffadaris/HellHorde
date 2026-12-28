// The small things that stand about on the big map: what lives there, and what hell left behind.
import { FLAT, hash, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, drum, block, cone, house, door, rock } from './paint.js';
import { flame, spire } from './scenery.js';

// ---------- the living land ----------

export function pine(g, x, y, r, snow) {
  const dark = '#1d3a2a';
  shadow(g, x + r * 0.3, y + 0.3, r, r * 0.38);
  cel(g, rect(x - r * 0.16, y - r * 0.6, r * 0.32, r * 0.7), '#6b452c', 0.4, 0.4, dark);
  for (const [up, w] of [[0.35, 1], [1.05, 0.8], [1.75, 0.56]]) {
    const [b, h] = [y - up * r, r * 1.15];
    cel(g, shape([x - w * r, b], [x, b - h], [x + w * r, b], [x + w * r * 0.4, b + r * 0.16], [x, b + r * 0.02], [x - w * r * 0.45, b + r * 0.18]), '#3f7f3a', r * 0.2, 0.5, dark);
    if (snow) ink(g, shape([x - w * r * 0.62, b - h * 0.36], [x, b - h], [x + w * r * 0.5, b - h * 0.5], [x + w * r * 0.2, b - h * 0.42], [x + w * r * 0.02, b - h * 0.26], [x - w * r * 0.26, b - h * 0.46]), '#f6fafa', 0);
  }
}
export function mill(g, x, y, turn) { // without `turn` it has no sails: on the big map js/life.js turns them
  shadow(g, x + 3, y + 1, 9, 3.6);
  drum(g, x, y, 5.6, 15, '#f3e4c2', { top: 4, deck: null, stones: 5 });
  door(g, x, y + 2, 3, 5, '#7a4526', null);
  cone(g, x, y - 15, 5.4, 6.6, '#c9573a');
  if (turn !== undefined) sails(g, x, y, turn);
}
export function sails(g, x, y, turn) {
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(x, y - 16);
    g.rotate(turn + (i * Math.PI) / 2);
    ink(g, rect(1.6, -0.2, 10.5, 3.6, 0.4), '#fff6df', 0.6);
    for (const u of [4.4, 7.2, 9.8]) line(g, [[u, 0], [u, 3.2]], 0.4, '#b98f5c');
    line(g, [[0, 0], [12.4, 0]], 1.3);
    g.restore();
  }
  ink(g, ellipse(x, y - 16, 1.4), '#ffc93c', 0.6);
}
export function sheep(g, x, y) {
  const s = hash(x, y) > 0.5 ? 1 : -1;
  shadow(g, x + 0.4, y + 0.3, 2.9, 1);
  for (const u of [-1.2, 1.2]) line(g, [[x + u, y - 1], [x + u, y + 0.3]], 0.9);
  ink(g, ellipse(x, y - 1.9, 2.7, 1.8), '#fff8e8', 0.6);
  ink(g, ellipse(x + s * 2.6, y - 2.3, 1.1, 1), '#4a3a34', 0.4);
}
export function pond(g, x, y, w, h, c) {
  const p = (k, dy = 0) => shape(...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; const r = 0.9 + hash(i, Math.round(x)) * 0.16; return [x + Math.cos(a) * w * r * k, y + dy + Math.sin(a) * h * r * k]; }));
  ink(g, p(1.12), c.lip, 0.8, c.rim);
  ink(g, p(1), c.deep, 1, c.rim);
  g.fillStyle = c.flow;
  g.fill(p(0.88, h * 0.1));
  for (const [u, v] of [[-0.4, -0.1], [0.2, 0.3], [0.35, -0.25]]) line(g, [[x + u * w, y + v * h], [x + (u + 0.22) * w, y + v * h]], 1, c.gleam);
}

export function mesa(g, x, y, w, h, burnt) { // a table of red rock, in layers
  const [rock1, rock2, top] = burnt ? ['#574850', '#463a43', '#6f6064'] : ['#c97845', '#a85a32', '#f0c98a'];
  const j = (k) => (hash(k, Math.round(x)) - 0.5) * w * 0.12;
  shadow(g, x + w * 0.16, y + 2, w * 1.2, w * 0.24);
  const [left, right] = [[[-1, 0], [-0.84, 0.3], [-0.72, 0.36], [-0.66, 1]], [[0.62, 1], [0.7, 0.42], [0.86, 0.34], [1, 0]]].map((side) => side.map(([u, v], i) => [x + u * w + j(i + u * 9), y - v * h]));
  const body = shape(...left, ...right, [x + w * 0.5, y + w * 0.16], [x - w * 0.4, y + w * 0.14]);
  ink(g, body, rock2, 1, '#3a1d14');
  g.save(); g.clip(body);
  g.fillStyle = rock1; g.fill(shape([x - w, y + 9], [x - w, y - h], [x + w * 0.16, y - h], [x + w * 0.06, y - h * 0.4], [x + w * 0.22, y + 9]));
  for (const v of [0.3, 0.55, 0.78]) line(g, [[x - w, y - h * v], [x - w * 0.3, y - h * v + 1.6], [x + w * 0.4, y - h * v], [x + w, y - h * v + 1]], h * 0.06, burnt ? '#3a2f38' : '#e09a5c');
  for (let i = 0; i < 5; i++) { const u = x + (i / 4 - 0.5) * w * 1.2 + j(i + 30); line(g, [[u, y - h * (0.5 + hash(i, 6) * 0.4)], [u + 1, y - h * hash(6, i) * 0.4]], 1, burnt ? '#2b2129' : '#7a3c22'); }
  g.restore();
  ink(g, shape(left[3], [x - w * 0.5, y - h - w * 0.16], [x + w * 0.42, y - h - w * 0.18], right[0], [x + w * 0.1, y - h + w * 0.07]), top, 0.9, '#3a1d14');
}
export function vines(g, x, y, n, burnt) { // one row of a vineyard
  shadow(g, x + 1, y + 0.8, n * 3.2, 1.4);
  line(g, [[x - n * 3, y - 4], [x + n * 3, y - 4]], 0.6, '#6b4a2c');
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 5.6;
    if (burnt) { line(g, [[u, y], [u - 0.8, y - 3], [u + 1.6, y - 5]], 1.1, '#1d151b'); continue; }
    cel(g, shape([u - 2.8, y - 1], [u - 3.2, y - 5.4, u - 0.4, y - 6], [u + 2.6, y - 6.2, u + 3, y - 1.4], [u, y + 0.6, u - 2.8, y - 1]), i % 2 ? '#5f8a3a' : '#74a045', 0.8, 0.5, '#2c4218');
    if (hash(u, y) > 0.4) for (const [dx, dy] of [[-0.8, 0], [0.7, 0.2], [0, 1.2]]) ink(g, ellipse(u + dx, y - 3 + dy, 0.8), '#7a3f96', 0.2);
  }
}

// ---------- the sea ----------

export function boat(g, x, y, flip = 1, sail = '#fff1d6') {
  g.save();
  g.translate(x, y);
  g.scale(flip, 1);
  ink(g, ellipse(0, 2.4, 15, 3.4), '#a9e0e6', 0);
  cel(g, shape([-12, -3], [-9, 4, -3, 4], [5, 4.4], [11, 3, 13, -4.6], [2, -1.6, -12, -3]), '#9a6236', 1.4, 0.8);
  line(g, [[0, -2], [0, -21]], 2);
  cel(g, shape([1, -20], [12, -14, 9, -5], [5, -6.4, 1, -5]), sail, 1.3, 0.7);
  cel(g, shape([-1, -17], [-8, -10, -9, -5], [-1, -5.4]), sail, 1, 0.7);
  ink(g, shape([0, -24], [6, -22.6], [0, -20.6]), '#e8452e', 0.5);
  g.restore();
}
export function seaRock(g, x, y, k) {
  ink(g, ellipse(x, y + 0.6, k * 1.9, k * 0.8), '#b5e6ea', 0);
  rock(g, x, y, k, '#8f8a86', k * 1.5);
}
export function serpent(g, x, y) { // three humps and a head
  for (const [dx, r] of [[26, 5], [13, 7], [-2, 8]]) {
    ink(g, ellipse(x + dx, y + 1, r + 4, 2.6), '#a9e0e6', 0);
    cel(g, shape([x + dx - r, y], [x + dx - r, y - r * 1.5, x + dx, y - r * 1.5], [x + dx + r, y - r * 1.5, x + dx + r, y], [x + dx + r - 3.4, y], [x + dx + r - 4, y - r * 0.8, x + dx, y - r * 0.8], [x + dx - r + 4, y - r * 0.8, x + dx - r + 3.4, y]), '#2f8a8c', 1.4, 0.8);
    for (const u of [-0.5, 0, 0.5]) ink(g, shape([x + dx + u * r - 1.3, y - r * 1.16 + Math.abs(u) * 2.4], [x + dx + u * r + 0.4, y - r * 1.16 - 3.4], [x + dx + u * r + 1.5, y - r * 1.16 + Math.abs(u) * 2.4]), '#ffc93c', 0.4);
  }
  ink(g, ellipse(x - 18, y + 1, 7, 2.4), '#a9e0e6', 0);
  cel(g, shape([x - 14.5, y], [x - 13, y - 9, x - 16, y - 14], [x - 21, y - 18, x - 29, y - 13], [x - 30, y - 10, x - 27, y - 9.6], [x - 21, y - 9, x - 20.6, y]), '#2f8a8c', 1.4, 0.8);
  ink(g, ellipse(x - 21, y - 13.4, 1.3), '#ffe27a', 0.5);
}
export function nets(g, x, y) { // hung out to dry
  for (const u of [-9, 0, 9]) line(g, [[x + u, y], [x + u, y - 9]], 1.7);
  for (const u of [-9, 0]) {
    ink(g, shape([x + u, y - 8.4], [x + u + 9, y - 8.4], [x + u + 7.6, y - 2.4], [x + u + 4.5, y - 0.6, x + u + 1.4, y - 2.4]), '#d9c49a', 0.6);
    for (const k of [2.6, 4.5, 6.4]) line(g, [[x + u + k, y - 8], [x + u + k, y - 2]], 0.4, '#8a6a48');
    for (const k of [6.4, 4.4]) line(g, [[x + u + 1, y - k], [x + u + 8, y - k]], 0.4, '#8a6a48');
  }
}

// ---------- hell's side ----------

export function pool(g, x, y, w, h) { // lava in a hole in the crust
  const p = (k, dy = 0) => shape(...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r = 0.86 + hash(i, Math.round(x + y)) * 0.26; return [x + Math.cos(a) * w * r * k, y + dy + Math.sin(a) * h * r * k]; }));
  glow(g, x, y, w * 2, '255,120,30', 0.35);
  ink(g, p(1.2), '#443a43', 0.9, '#1a1219');
  ink(g, p(1), '#a82816', 0.9, '#1a1219');
  g.fillStyle = '#ee5a1f';
  g.fill(p(0.92, h * 0.12));
  g.fillStyle = '#ffa02e';
  g.fill(p(0.55, h * 0.18));
  for (const [u, v, r] of [[-0.3, 0, 1.5], [0.36, 0.3, 1.1], [0.1, -0.2, 0.9]]) ink(g, ellipse(x + u * w, y + v * h, r, r * 0.7), '#ffe27a', 0.4, '#c5361a');
}
export function pillar(g, x, y, h) { // smoke, from the foot up
  for (let i = 5; i >= 0; i--) {
    const t = i / 5;
    const [px, py, r] = [x + Math.sin(t * 3 + x) * 3 + t * 8, y - h * t, 2.6 + t * 5];
    ink(g, ellipse(px, py, r, r * 0.86), i % 2 ? '#3f343e' : '#4a3e49', 0.6, '#241a22');
    g.fillStyle = '#5f505d';
    g.fill(ellipse(px - r * 0.25, py - r * 0.3, r * 0.6, r * 0.4));
  }
}
export function vent(g, x, y) { // a small cone with a burning mouth
  glow(g, x, y - 6, 13, '255,120,30', 0.4);
  cel(g, shape([x - 8, y], [x - 3.6, y - 3, x - 2.8, y - 8], [x + 2.8, y - 8], [x + 3.6, y - 3, x + 8, y], [x, y + 3.4, x - 8, y]), '#4d424e', 1.2, 0.8, '#1a1219');
  line(g, [[x + 0.6, y - 7], [x + 1.6, y - 3.6], [x + 0.8, y - 0.6]], 1.3, '#ee5a1f');
  ink(g, ellipse(x, y - 8, 2.8, 1.2), '#ffb02e', 0.6, '#1a1219');
}
export function tent(g, x, y, s = 1) { // of hides, with horns on the poles
  shadow(g, x + 1.6, y + 0.6, 10, 3.4);
  for (const k of [-1, 1]) line(g, [[x + k * 1.4, y - 11], [x + k * 3.4, y - 16]], 1.7, '#1a1219');
  for (const k of [-1, 1]) line(g, [[x + k * 1.4, y - 11], [x + k * 3.4, y - 16]], 0.7, '#cdbfae');
  cel(g, shape([x - 9, y], [x - 3, y - 5, x, y - 13], [x + 3, y - 5, x + 9, y], [x, y + 3, x - 9, y]), s % 2 ? '#8a2f28' : '#6e3a30', 1.6, 0.8, '#1a1219');
  ink(g, shape([x - 2.8, y + 1.2], [x, y - 7], [x + 2.8, y + 1.2]), '#1f1219', 0.5, '#1a1219');
}
export function gate(g, x, y) { // the kind the horde walks out of
  shadow(g, x + 2, y + 1, 13, 4);
  glow(g, x, y - 9, 22, '255,90,40', 0.45);
  ink(g, shape([x - 6, y + 1], [x - 7.4, y - 16, x, y - 17], [x + 7.4, y - 16, x + 6, y + 1]), '#c5361a', 0.8, '#1a1219');
  ink(g, shape([x - 3.4, y + 1], [x - 4, y - 11, x, y - 12], [x + 4, y - 11, x + 3.4, y + 1]), '#ffa02e', 0);
  for (const s of [-1, 1]) cel(g, shape([x + s * 5.6, y + 1.6], [x + s * 6, y - 9, x + s * 4.4, y - 15], [x + s * 8, y - 21, x + s * 4.6, y - 25], [x + s * 13.6, y - 20, x + s * 11, y - 11], [x + s * 10.6, y - 4, x + s * 11.4, y + 1.6]), '#4d424e', 1.3, 0.8, '#1a1219');
}
export function skulls(g, x, y) {
  shadow(g, x + 1, y + 1, 7, 2.4);
  for (const [dx, dy, r] of [[-3.4, 0, 2.3], [3.2, 0.2, 2.2], [0, -2.6, 2.5]]) {
    ink(g, shape([x + dx - r, y + dy - r * 0.6], [x + dx - r, y + dy - r * 1.7, x + dx, y + dy - r * 1.7], [x + dx + r, y + dy - r * 1.7, x + dx + r, y + dy - r * 0.6], [x + dx + r * 0.5, y + dy], [x + dx + r * 0.5, y + dy + r * 0.5], [x + dx - r * 0.5, y + dy + r * 0.5], [x + dx - r * 0.5, y + dy]), '#d8cbb8', 0.6, '#1a1219');
    for (const s of [-1, 1]) ink(g, ellipse(x + dx + s * r * 0.42, y + dy - r * 0.6, r * 0.27), '#2b1a14', 0);
  }
}
export function stake(g, x, y) { // hell's colors on a crooked pole
  line(g, [[x, y], [x + 1, y - 9], [x - 0.6, y - 19]], 2.2, '#1a1219');
  line(g, [[x, y], [x + 1, y - 9], [x - 0.6, y - 19]], 1, '#8a6a58');
  cel(g, shape([x, y - 18], [x + 9, y - 17], [x + 7, y - 13], [x + 9.4, y - 8.6], [x + 5, y - 10], [x + 0.8, y - 8.4]), '#c5361a', 1, 0.7, '#1a1219');
}
export function ruin(g, x, y) { // what is left of a farm
  shadow(g, x + 1, y + 0.6, 10, 3.4);
  cel(g, shape([x - 8, y], [x - 8, y - 8], [x - 5.6, y - 6.4], [x - 4, y - 9.6], [x - 1.4, y - 5], [x + 1.4, y - 5.6], [x + 3.4, y - 3], [x + 7.6, y - 4.4], [x + 7.6, y]), '#6d6065', 1.1, 0.7, '#1a1219');
  ink(g, rect(x - 5.6, y - 4.6, 2.6, 2.8, 0.4), '#ff8b2b', 0.4, '#1a1219');
  for (const [a, b] of [[[-1, -5], [6, -12]], [[3, -3], [8, -9]]]) line(g, [[x + a[0], y + a[1]], [x + b[0], y + b[1]]], 1.5, '#1d151b');
  flame(g, x + 3.6, y - 3, 1.1);
}
export function chasm(g, pts) { // a split in the ground with fire below
  const side = (s) => pts.map(([x, y, w]) => [x, y + s * w]);
  const body = shape(...side(-1), ...side(1).reverse());
  ink(g, body, '#8a2316', 1.6, '#1a1219');
  g.save();
  g.clip(body);
  g.translate(0, 2.6);
  g.fillStyle = '#ee5a1f';
  g.fill(body);
  g.translate(0, 1.8);
  g.fillStyle = '#ffb02e';
  g.fill(body);
  g.restore();
  line(g, side(1), 0.9, '#8b8189');
}
export function crater(g, x, y, w, h, burnt) { // the fire mountain; asleep it holds a lake
  const stone = burnt ? '#4d424e' : '#9a8f96';
  const j = (k) => (hash(k, 77) - 0.5) * 5;
  shadow(g, x + w * 0.1, y + w * 0.1, w * 1.1, w * 0.16);
  const left = [[-1, 0], [-0.8, 0.16], [-0.66, 0.34], [-0.48, 0.55], [-0.36, 0.8], [-0.3, 1]].map(([u, v], i) => [x + u * w + j(i), y - v * h]);
  const right = [[0.3, 1], [0.37, 0.78], [0.5, 0.56], [0.68, 0.32], [0.84, 0.15], [1, 0]].map(([u, v], i) => [x + u * w + j(i + 9), y - v * h]);
  const feet = [[0.6, 0.12], [0.3, 0.05], [0, 0.15], [-0.35, 0.05], [-0.7, 0.12]].map(([u, v]) => [x + u * w, y + v * w]);
  ink(g, shape(...left, ...right, ...feet), darker(stone, 0.4), 1, '#2b1a24');
  ink(g, shape(...left, [x + w * 0.04, y - h * 0.98], [x + w * 0.12, y - h * 0.7], [x - w * 0.02, y - h * 0.42], [x + w * 0.12, y], ...feet.slice(2)), stone, 0);
  ink(g, shape(left[0], left[1], left[2], left[3], left[4], left[5], [x - w * 0.24, y - h * 0.7], [x - w * 0.42, y - h * 0.36], [x - w * 0.6, y]), lighter(stone, 0.24), 0);
  for (const [u, v, s] of [[-0.3, 0.5, -1], [-0.5, 0.24, -1], [0.32, 0.5, 1], [0.56, 0.24, 1], [0.24, 0.2, 1]]) ink(g, shape([x + u * w, y - (v + 0.16) * h], [x + (u + s * 0.03) * w, y - v * h], [x + (u + s * 0.12) * w, y - (v - 0.16) * h], [x + (u - s * 0.02) * w, y - (v - 0.04) * h]), darker(stone, 0.7), 0);
  if (burnt) for (const way of [[[-0.1, 0.98], [-0.14, 0.7], [-0.02, 0.46], [-0.12, 0.2], [-0.02, -0.08]], [[0.16, 0.96], [0.24, 0.66], [0.2, 0.44], [0.36, 0.2]]]) {
    const p = way.map(([u, v]) => [x + u * w, y - v * h]);
    line(g, p, 7, '#1a1219'); line(g, p, 5, '#c5361a'); line(g, p, 3, '#ff8b2b'); line(g, p, 1, '#ffe27a');
  }
  if (burnt) glow(g, x, y - h * 1.06, w * 0.7, '255,120,30', 0.4);
  if (!burnt) for (const [u, v, k] of [[-0.24, 0.92, 1], [-0.12, 0.96, 1.4], [0.02, 0.96, 1], [0.14, 0.95, 1.5], [0.25, 0.9, 1]]) ink(g, shape([x + (u - 0.07) * w, y - v * h], [x + u * w, y - (v - 0.26 * k) * h], [x + (u + 0.07) * w, y - v * h]), u > 0 ? '#d9d5dc' : '#fdfaf0', 0);
  const rim = Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * Math.PI * 2; return [x + Math.cos(a) * w * (0.3 + hash(i, 78) * 0.05), y - h + Math.sin(a) * w * 0.1 - hash(78, i) * 6 * (Math.sin(a) < 0.3)]; });
  ink(g, shape(...rim), burnt ? darker(stone, 0.55) : '#fdfaf0', 1, '#2b1a24');
  ink(g, ellipse(x, y - h + 1, w * 0.23, w * 0.06), burnt ? '#ffb02e' : '#5bbdd2', 0.7, burnt ? '#c5361a' : '#2b1a24');
}
export function crags(g, x, y, k, color) { // broken rock at the foot of the mountains
  for (const [dx, dy, r] of [[-6, -1, 3.4], [5, -1.6, 4], [0, 1, 2.8]]) rock(g, x + dx * k, y + dy * k, r * k, color, r * k * 1.7);
}
export function tower(g, x, y, burnt) { // a watchtower on the hills
  if (burnt) return spire(g, x, y, 24);
  shadow(g, x + 2, y + 0.8, 6, 2.4);
  drum(g, x, y, 4, 15, '#d8bd90', { top: 3.6, stones: 5 });
  block(g, x, y - 14, 10, 3, 1.6, '#c9a878');
  cone(g, x, y - 18, 5.6, 7, '#4a78b8');
}
