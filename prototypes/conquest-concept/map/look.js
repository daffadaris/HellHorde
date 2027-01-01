// PROTOTYPE - NOT FOR PRODUCTION
// One look for everything in Conquest, seen from straight above: the brushes of units.js, towers.js, forms.js and painter.js.
// Nothing shows a side. How high a thing stands is told by its shadow, which always falls to the lower right, and by what it covers.
// Light comes from the top left. So things are turned point by point, never with g.rotate, or their light would turn with them.
import { limb, part } from '../../../js/craft.js';
import { INK, darker, ellipse, hash, ink, lighter, line, shape } from '../../../js/paint.js';

/** The stone of the kingdom, warm like the land around it: walls, outposts, bridges and the seat of the town heart. */
export const STONE = { wall: '#c6b692', pale: '#dfd2b0', dark: '#a8966f' };
/** Burnt earth under a gate of hell, and its rim. Under everything else the earth is part of the map, so that it ends at a river or a wall. */
export const SCORCHED = ['#4b3d45', '#1a1015'];
/** A soldier is the measure of everything: about 9 map units from shoulder to shoulder. A house is three times as wide, a tower four times. */
export const DARK = 'rgba(28,12,20,.3)';
const [EAST, SOUTH] = [0.62, 0.5]; // where the shadow of something 1 high ends

/** A round patch of bare earth. */
export const ground = (g, rx, ry, [color, rim], width = 0.9) => { g.fillStyle = rim; g.fill(ellipse(0, 0, rx + width, ry + width)); g.fillStyle = color; g.fill(ellipse(0, 0, rx, ry)); g.fillStyle = lighter(color, 0.16); g.fill(ellipse(-rx * 0.05, -ry * 0.07, rx * 0.86, ry * 0.8)); };

// ---------- turning ----------
/** Turns points about x, y by `a` and makes them `k` times as large. A point with four numbers is a curve, as in `shape`. */
export const turner = (x, y, a, k = 1) => { const [c, s] = [Math.cos(a) * k, Math.sin(a) * k]; return (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push(x + p[i] * c - p[i + 1] * s, y + p[i] * s + p[i + 1] * c); return o; }; };
/** A brush that looks along angle `a` from x, y: ahead is +x, the right hand +y. */
export function brush(g, a, k = 1, x = 0, y = 0) {
  const t = turner(x, y, a, k);
  return {
    t,
    solid: (pts, color, o = {}) => part(g, pts.map(t), color, { edge: 0.34, dark: 0.3, ...o, w: (o.w ?? 0.5) * k }),
    rod: (pts, w, color) => { line(g, pts.map(t), (w + 0.9) * k); line(g, pts.map(t), w * k, color); },
    mark: (pts, w, color = INK) => line(g, pts.map(t), w * k, color),
    arm: (pts, w, color) => limb(g, pts.map(t), (q) => (typeof w === 'function' ? w(q) : w) * k, color, { w: 0.5 * k, edge: 0.3 * k, grain: 0.3 * k }),
    flat: (pts, color, w = 0.3) => ink(g, shape(...pts.map(t)), color, w * k),
    dot: (u, v, r, color, w = 0.3) => { const [p, q] = t([u, v]); ink(g, ellipse(p, q, r * k), color, w * k); },
  };
}
/** How bright a slope is that falls towards nx, ny. */
export const toward = (color, nx, ny, k = 1) => { const d = -(nx * 0.62 + ny * 0.78) * k; return d > 0 ? lighter(color, Math.min(0.5, d * 0.3)) : darker(color, Math.min(0.6, -d * 0.44)); };

// ---------- shadows ----------
/** The shadow of something with the outline `pts`, `h` high: the outline drawn out to the lower right, as one piece. */
export function cast(g, pts, h, color = DARK) {
  const ends = pts.map((q) => q.slice(-2)); const [dx, dy] = [EAST * h, SOUTH * h]; const p = new Path2D();
  const add = (poly) => { const turn = poly.reduce((sum, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return sum + x * v - u * y; }, 0); p.addPath(shape(...(turn < 0 ? poly.slice().reverse() : poly))); }; // all wound alike, or they would cut holes in each other
  add(ends); add(ends.map(([x, y]) => [x + dx, y + dy]));
  ends.forEach(([x, y], i) => { const [u, v] = ends[(i + 1) % ends.length]; add([[x, y], [u, v], [u + dx, v + dy], [x + dx, y + dy]]); });
  g.fillStyle = color; g.fill(p);
}
/** The same for something round. */
export const castRound = (g, x, y, r, h, color = DARK) => { g.lineCap = 'round'; g.lineWidth = r * 2; g.strokeStyle = color; g.beginPath(); g.moveTo(x, y); g.lineTo(x + h * EAST, y + h * SOUTH + 0.01); g.stroke(); g.lineCap = 'butt'; };

// ---------- round and square tops ----------
/** Points of a circle, so that `part` can light it. */
export const disc = (x, y, r, n = 30) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);
export const round = (g, x, y, r, color, o) => part(g, disc(x, y, r), color, { w: 0.9, edge: 0.7, dark: 0.28, ...o });
/** Blocks of stone on the rim of a round top, `deep` from outside to inside. */
export function merlons(g, x, y, r, n, color, deep = 3, from = 0) {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * 6.2832; const d = (0.64 * Math.PI) / n;
    const at = (t, q) => [x + Math.cos(t) * q, y + Math.sin(t) * q];
    part(g, [at(a - d, r - deep), at(a - d, r), at(a, r + 0.25), at(a + d, r), at(a + d, r - deep)], hash(i, Math.round(r * 7)) > 0.6 ? darker(color, 0.1) : color, { w: 0.55, edge: 0.4 });
  }
}
/** The floor of a round top: boards, a little lower than its rim, so the rim throws its shadow on them. */
export function boards(g, x, y, r, color, wide = 2.7) {
  round(g, x, y, r, darker(color, 0.42), { w: 0.6 });
  g.save(); g.clip(ellipse(x, y, r));
  g.fillStyle = color; g.fill(ellipse(x + 1.3, y + 1.1, r));
  for (let u = -r, i = 0; u < r; u += wide, i++) { if (hash(i, 5) > 0.55) { g.fillStyle = hash(i, 9) > 0.5 ? 'rgba(255,230,180,.16)' : 'rgba(40,16,20,.14)'; g.fillRect(x + u, y - r, wide, r * 2); } line(g, [[x + u, y - r], [x + u, y + r]], 0.4, darker(color, 0.45)); }
  g.restore();
}
/** Flagstones inside a circle. */
export function flags(g, x, y, r, color, size = 4) {
  round(g, x, y, r, darker(color, 0.45), { w: 0.6 });
  for (let q = r, n = 0; q > 0.5; q -= size, n++) { const m = Math.max(1, Math.round((q * 6.28) / (size * 1.5))); const inner = Math.max(0, q - size + 0.45); for (let i = 0; i < m; i++) { const [a, b] = [((i + (n % 2) * 0.5) / m) * 6.2832 + 0.05 / (q / r), ((i + 1 + (n % 2) * 0.5) / m) * 6.2832 - 0.05 / (q / r)]; const c = [color, lighter(color, 0.16), darker(color, 0.1)][Math.floor(hash(i + n * 9, Math.round(r)) * 3)]; g.fillStyle = c; const p = new Path2D(); p.arc(x, y, q - 0.3, a, b); p.arc(x, y, inner, b, a, true); p.closePath(); g.fill(p); } }
}
/** A roof with its ridge along `a`, `w` by `h` from the middle to its sides, of tiles or straw. `hip` is how far the ends slope in. */
export function roof(g, x, y, w, h, a, color, { hip = 0, high = 11, rows = 4, straw = false, bare = false } = {}) {
  const t = turner(x, y, a); const [c, s] = [Math.cos(a), Math.sin(a)];
  const all = [[-w, -h], [w, -h], [w, h], [-w, h]].map(t);
  if (!bare) cast(g, all, high);
  ink(g, shape(...all), color, 1);
  const face = (pts, nx, ny) => { const col = toward(color, nx * c - ny * s, nx * s + ny * c, 1.15); ink(g, shape(...pts.map(t)), col, 0.5); return col; };
  for (const side of [-1, 1]) {
    const pts = [[-w, side * h], [w, side * h], [w - hip, 0], [-w + hip, 0]];
    const col = face(pts, 0, side); const edge = (v) => w - hip * (1 - v) - 0.5; // how far a row reaches
    g.save(); g.clip(shape(...pts.map(t)));
    for (let r = 1; r <= rows; r++) {
      const [v, up] = [r / rows, (r - 1) / rows];
      if (!straw) for (let u = -w + 1 + (r % 2) * 1.5, n = 0; u < w; u += 3, n++) { if (hash(n + r * 17, Math.round(w * 3 + side)) > 0.7) { g.fillStyle = hash(n, r) > 0.5 ? lighter(col, 0.16) : darker(col, 0.16); g.fill(shape(...[[u, side * h * up], [u + 3, side * h * up], [u + 3, side * h * v], [u, side * h * v]].map(t))); } line(g, [t([u, side * h * up]), t([u, side * h * v])], 0.34, darker(col, 0.26)); }
      else for (let u = -w, n = 0; u < w; u += 1.7, n++) line(g, [t([u, side * h * up]), t([u + (hash(n, r) - 0.5) * 1.4, side * h * (v - 0.04)])], 0.36, n % 3 ? darker(col, 0.2) : lighter(col, 0.3));
      if (r < rows) line(g, [t([-edge(v), side * h * v]), t([edge(v), side * h * v])], 0.46, darker(col, 0.34));
    }
    g.restore();
  }
  if (hip) for (const side of [-1, 1]) { const pts = [[side * w, -h], [side * w, h], [side * (w - hip), 0]]; const col = face(pts, side, 0); g.save(); g.clip(shape(...pts.map(t))); for (let r = 1; r < rows; r++) { const u = side * (w - hip + (hip * r) / rows); line(g, [t([u, -h]), t([u, h])], 0.46, darker(col, 0.34)); } g.restore(); }
  const ridge = [t([-w + hip, 0]), t([w - hip, 0])]; line(g, ridge, 2.2); line(g, ridge, 1.2, lighter(color, 0.34));
}
/** A roof of `n` sides that come together in a point, as on a tower. */
export function spire(g, x, y, r, n, a, color, high = 14, knob = null) {
  const at = (i, q = r) => [x + Math.cos(a + (i / n) * 6.2832) * q, y + Math.sin(a + (i / n) * 6.2832) * q];
  const rim = Array.from({ length: n }, (_, i) => at(i)); if (high) cast(g, rim, high);
  ink(g, shape(...rim), color, 1);
  for (let i = 0; i < n; i++) {
    const m = a + ((i + 0.5) / n) * 6.2832; const col = toward(color, Math.cos(m), Math.sin(m), 1.2);
    ink(g, shape([x, y], at(i), at(i + 1)), col, 0.5);
    for (const q of [0.34, 0.56, 0.78]) line(g, [at(i, r * q), at(i + 1, r * q)], 0.42, darker(col, 0.3));
  }
  if (knob) round(g, x, y, Math.max(1.1, r * 0.14), knob, { w: 0.5, edge: 0.35 });
}
/** A flame from above: tongues around a hot middle. `beat` turns them. */
export function blaze(g, x, y, r, beat = 0) {
  for (const [q, c, w] of [[1, '#f0562a', 0.5], [0.68, '#ffa62e', 0], [0.36, '#ffe58a', 0]]) {
    const pts = []; const n = 8;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + beat * 0.5 + q; const far = r * q * (0.82 + hash(i, beat + 3) * 0.5); pts.push([x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(a + 0.5) * r * q * 0.62, y + Math.sin(a + 0.5) * r * q * 0.62]); }
    ink(g, shape(...pts), c, w);
  }
}
/** A cut stone that points at you: bright and dark faces around its tip. */
export function gem(g, x, y, r, color, n = 6, a = 0.3, lean = 0) {
  const at = (i, q) => [x + Math.cos(a + (i / n) * 6.2832) * q, y + Math.sin(a + (i / n) * 6.2832) * q]; const tip = [x - lean * 0.6, y - lean * 0.8];
  ink(g, shape(...Array.from({ length: n }, (_, i) => at(i, r))), color, 0.7, darker(color, 0.72));
  for (let i = 0; i < n; i++) { const m = a + ((i + 0.5) / n) * 6.2832; g.fillStyle = toward(color, Math.cos(m), Math.sin(m), 1.7); g.fill(shape(tip, at(i, r), at(i + 1, r))); }
  g.fillStyle = lighter(color, 0.75); g.fill(shape(...Array.from({ length: n }, (_, i) => { const [p, q] = at(i, r * 0.3); return [p - lean * 0.5, q - lean * 0.6]; })));
}
/** A piece of cloth in the wind from x, y, always to the right, as no one else tells where the wind blows. */
export function pennant(g, x, y, long, color) {
  cast(g, [[x, y - 1], [x + long, y - 1], [x + long, y + 2], [x, y + 2]], 5);
  part(g, [[x, y - 2.2], [x + long * 0.35, y - 3.6, x + long * 0.6, y - 2.2], [x + long * 0.85, y - 1, x + long, y - 2], [x + long * 0.8, y + 0.4], [x + long, y + 2.6], [x + long * 0.75, y + 3.4, x + long * 0.5, y + 2.2], [x + long * 0.3, y + 1, x, y + 2.2]], color, { w: 0.55, edge: 0.45 });
  round(g, x, y, 1.1, '#d9a441', { w: 0.45, edge: 0.3 });
}
