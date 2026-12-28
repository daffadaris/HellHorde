// PROTOTYPE - NOT FOR PRODUCTION
// Question: do the first five towers and the soldier hold up when built and painted as richly as Kingdom Rush's, with designs of our own?
// Date: 2026-12-28
// Same units as js/works.js: the ground under the tower's middle is 0,0 and things stand up towards -y. Weapons face right.
import { INK, FLAT, hash, darker, lighter, ellipse, shape, rect, ink, line, glow } from '../../js/paint.js';

const [WOOD, DARKWOOD, IRON, STEEL, BRASS, SKIN] = ['#a8713f', '#6f4528', '#6d7588', '#b4bdca', '#d9a441', '#f0bd90'];
// The colors a kingdom can wear: coats at levels 1 to 3, then flags, plumes and shields.
export const REALMS = {
  Blue: { coats: ['#5c7fb4', '#3f70cc', '#2f5dbd'], flag: '#3f78d8' },
  Teal: { coats: ['#5aa3a0', '#23968f', '#157a78'], flag: '#1fa79c' },
  Violet: { coats: ['#8d78b8', '#7d55c4', '#6539ac'], flag: '#8a5ad6' },
  Green: { coats: ['#6f9a5c', '#46923c', '#2f7430'], flag: '#4aa640' },
  Crimson: { coats: ['#b0605c', '#bf3a3a', '#9c2430'], flag: '#d23c40' },
  White: { coats: ['#b9b4a8', '#d3d0ca', '#e9e6df'], flag: '#f0ede4', sign: '#4a4654' },
};
let realm = REALMS.Blue;
export const wear = (name) => { realm = REALMS[name]; };
const FOOT = 2.6;

// ---------- painting: soft light from the left, a thin bright edge inside a dark line ----------

const spread = (g, [x, y, w, h], color, { round = false, light = 0.3, dark = 0.5 }) => {
  const f = round ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(x, y, x + w * 0.7, y + h);
  const stops = round ? [[0, darker(color, 0.12)], [0.24, lighter(color, light)], [0.55, color], [1, darker(color, dark)]] : [[0, lighter(color, light)], [0.45, color], [1, darker(color, dark)]];
  for (const [at, c] of stops) f.addColorStop(at, c);
  return f;
};
/** One solid part. `edge` is how wide the bright edge at its upper left is, `w` how thick the dark line around it. */
function part(g, pts, color, o = {}) {
  const { edge = 0.38, w = 0.5, shine = 0.6 } = o;
  const xs = pts.flatMap((p) => p.filter((_, i) => i % 2 === 0));
  const ys = pts.flatMap((p) => p.filter((_, i) => i % 2));
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const path = shape(...pts);
  ink(g, path, lighter(color, shine), w);
  g.save(); g.clip(path); g.translate(edge, edge * 0.9); g.fillStyle = spread(g, box, color, o); g.fill(path); g.restore();
  return path;
}
const oval = (x, y, rx, ry = rx, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]);
const curve = ([ax, ay], [cx, cy], [bx, by], n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]; });
/** The outline of a thick line; `wide(t)` is half its width at `t` from 0 to 1. */
function limbOf(points, wide) {
  const n = points.length - 1;
  const sides = points.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[Math.max(0, i - 1)], points[Math.min(n, i + 1)]];
    const k = wide(i / n) / (Math.hypot(bx - ax, by - ay) || 1);
    return [[x + (by - ay) * k, y - (bx - ax) * k], [x - (by - ay) * k, y + (bx - ax) * k]];
  });
  return [...sides.map((s) => s[0]), ...sides.map((s) => s[1]).reverse()];
}
const rivet = (g, x, y, r = 0.48, color = '#4d5464') => { ink(g, ellipse(x, y, r), color, 0.16); g.fillStyle = '#e9eef6'; g.fill(ellipse(x - r * 0.3, y - r * 0.35, r * 0.42)); };
const dim = (color, u) => (u < 0 ? lighter(color, Math.max(0, 0.26 - Math.abs(u + 0.5) * 0.45)) : darker(color, u * 0.46)); // as `u` runs over a round wall
const soft = (g, x, y, rx, ry, k = 0.4) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); f.addColorStop(0.35, `rgba(24,14,18,${k})`); f.addColorStop(1, 'rgba(24,14,18,0)'); g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };

// ---------- round walls ----------

/** A point on the front of a round wall `t`: `u` from -1 (left edge) to 1, `v` from 0 (foot) to 1 (top). */
const on = ({ foot, top, h, x = 0, y = FOOT }, u, v) => { const r = foot + (top - foot) * v; return [x + u * r, y - v * h + Math.sqrt(Math.max(0, 1 - u * u)) * r * FLAT]; };
const TURN = Array.from({ length: 17 }, (_, i) => Math.sin(-Math.PI / 2 + (i / 16) * Math.PI));
const belt = (t, a, b) => [...TURN.map((u) => on(t, u, a)), ...[...TURN].reverse().map((u) => on(t, u, b))];
const wall = (g, t, a, b, color, o) => part(g, belt(t, a, b), color, { round: true, edge: 0.3, ...o });
const wider = (t, k) => ({ ...t, foot: t.foot + k, top: t.top + k });
function band(g, t, a, b, color, studs = 0, o = {}) { // a hoop around the wall, a little proud of it
  const q = wider(t, 0.45);
  wall(g, q, a, b, color, { shine: 0.75, ...o });
  for (let i = 0; i < studs; i++) rivet(g, ...on(q, Math.sin(-1.2 + (i / (studs - 1)) * 2.4), (a + b) / 2), 0.46, darker(color, 0.25));
}
function planks(g, t, a, b, color, n, seed = 1) { // boards with their grain, gaps and nails
  wall(g, t, a, b, darker(color, 0.6));
  for (let i = 0; i < n; i++) {
    const [p, q] = [Math.sin(-1.5 + (i / n) * 3), Math.sin(-1.5 + ((i + 0.93) / n) * 3)];
    const m = (p + q) / 2;
    const c = dim([color, darker(color, 0.1), lighter(color, 0.1)][Math.floor(hash(i + 3, seed) * 3)], m);
    const cut = hash(seed, i) * 0.025;
    g.fillStyle = c; g.fill(shape(on(t, p, a), on(t, p, b - cut), on(t, q, b - cut), on(t, q, a)));
    line(g, [on(t, p + 0.012, a + 0.02), on(t, p + 0.012, b - cut - 0.01)], 0.22, lighter(c, 0.4));
    for (const k of [0.35, 0.7]) { const u = p + (q - p) * k; const s = a + (b - a) * hash(i * 7, seed + k * 10) * 0.45; line(g, [on(t, u, s), on(t, u + 0.008, s + (b - a) * 0.22), on(t, u - 0.004, s + (b - a) * 0.45)], 0.17, darker(c, 0.38)); }
    if (hash(i, seed * 5) > 0.62) { const [x, y] = on(t, m, a + (b - a) * 0.6); ink(g, ellipse(x, y, 0.42, 0.6), darker(c, 0.3), 0.12, darker(c, 0.6)); }
  }
}
function stones(g, t, a, b, color, rows, seed = 1) { // field stones, each with its own tone and a lit edge
  wall(g, t, a, b, darker(color, 0.62));
  const n = 9;
  for (let r = 0; r < rows; r++) {
    const [lo, hi] = [a + ((b - a) * r) / rows, a + ((b - a) * (r + 1)) / rows];
    let at = -1.56 - hash(r, seed) * 0.2;
    for (let i = 0; at < 1.52 && i < 20; i++) {
      const w = (3.1 / n) * (0.7 + hash(i + r * 13, seed) * 0.75);
      const [p, q] = [Math.max(-1.52, at + 0.025), Math.min(1.52, at + w - 0.025)];
      at += w;
      if (q - p < 0.08) continue;
      const j = (k) => (hash(i * 5 + k, r * 11 + seed) - 0.5) * 0.3 * (hi - lo);
      const g0 = (hi - lo) * 0.09;
      const [A, B, C, D] = [[p, lo + g0 + j(1) * 0.5], [p + 0.02, hi - g0 + j(2) * 0.4], [q - 0.02, hi - g0 + j(3) * 0.4], [q, lo + g0 + j(4) * 0.5]].map(([k, v]) => on(t, Math.sin(k), v));
      const mid = (P, Q, k = 0.5) => [P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k];
      const c = dim([color, darker(color, 0.13), lighter(color, 0.14), color][Math.floor(hash(i, r + seed * 3) * 4)], Math.sin((p + q) / 2));
      g.fillStyle = c; g.fill(shape(mid(A, B, 0.3), [...B, ...mid(B, C, 0.25)], mid(B, C, 0.75), [...C, ...mid(C, D, 0.3)], mid(C, D, 0.7), [...D, ...mid(D, A, 0.25)], mid(D, A, 0.75), [...A, ...mid(A, B, 0.3)]));
      line(g, [mid(A, B, 0.6), mid(B, C, 0.22), mid(B, C, 0.7)], 0.22, lighter(c, 0.5));
      if (hash(r * 3, i + seed) > 0.72) line(g, [mid(B, C, 0.4), mid(mid(A, B), mid(C, D), 0.5), mid(A, D, 0.6)], 0.16, darker(c, 0.42));
    }
  }
}
function plating(g, t, a, b, color, n, seed = 1) { // sheets of metal, riveted, a scratch here and there
  wall(g, t, a, b, darker(color, 0.55));
  for (let i = 0; i < n; i++) {
    const [p, q] = [Math.sin(-1.5 + (i / n) * 3), Math.sin(-1.5 + ((i + 0.95) / n) * 3)];
    const c = dim(color, (p + q) / 2);
    g.fillStyle = c; g.fill(shape(on(t, p, a + 0.02), on(t, p, b - 0.02), on(t, q, b - 0.02), on(t, q, a + 0.02)));
    line(g, [on(t, p + 0.02, a + 0.04), on(t, p + 0.02, b - 0.04), on(t, q, b - 0.04)], 0.28, lighter(c, 0.55));
    if (hash(i, seed) > 0.45) line(g, [on(t, p + (q - p) * 0.3, a + (b - a) * 0.4), on(t, p + (q - p) * 0.75, a + (b - a) * 0.6)], 0.18, lighter(c, 0.4));
    for (const v of [a + (b - a) * 0.16, b - (b - a) * 0.16]) for (const k of [0.16, 0.84]) rivet(g, ...on(t, p + (q - p) * k, v), 0.34, darker(c, 0.35));
  }
}
/** The deck: a rim, and a floor of boards that lies a little lower. */
function deck(g, t, rim, floor, thick = 0.16) {
  const [y, r] = [t.y ?? FOOT, t.top];
  const c = y - t.h;
  part(g, oval(0, c, r, r * FLAT, 30), rim, { shine: 0.75, light: 0.4, dark: 0.35 });
  const k = r * (1 - thick);
  const hole = ellipse(0, c + 0.25, k, k * FLAT);
  ink(g, hole, darker(floor, 0.5), 0.35);
  g.save(); g.clip(hole);
  g.fillStyle = floor; g.fill(ellipse(0.3, c + 1.5, k, k * FLAT));
  for (let i = -4; i <= 4; i++) line(g, [[i * k * 0.24, c - 4], [i * k * 0.27, c + 5]], 0.2, darker(floor, 0.45));
  g.restore();
}
/** Merlons on the rim; the front half is drawn after the crew. */
function crown(g, t, color, front, n = 9, cap = null) {
  const y = (t.y ?? FOOT) - t.h;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2;
    if ((Math.sin(a) > 0) !== front) continue;
    const [x, v] = [Math.cos(a) * t.top * 0.95, y + Math.sin(a) * t.top * 0.95 * FLAT + 0.5];
    const c = dim(color, Math.cos(a));
    const h = front ? 2 : 2.4;
    part(g, [[x - 1.45, v + 0.3], [x - 1.4, v - h], [x + 1.4, v - h], [x + 1.45, v + 0.3]], c, { w: 0.42 });
    part(g, [[x - 1.5, v - h], [x - 1.2, v - h - 0.9], [x + 1.2, v - h - 0.9], [x + 1.5, v - h]], lighter(cap || c, 0.35), { w: 0.36 });
    if (!cap) line(g, [[x + 0.3, v - h + 0.4], [x + 0.6, v - h + 1.1], [x + 0.2, v - 0.5]], 0.17, darker(c, 0.45));
  }
}

// ---------- the ground it stands on ----------

const ragged = (r, seed, k = 0.5) => Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * Math.PI * 2; const q = r * (0.95 + hash(i, seed) * 0.13); return [Math.cos(a) * q, FOOT + 1.2 + Math.sin(a) * q * k]; });
function earth(g, seed) {
  g.fillStyle = 'rgba(70,50,34,.4)'; g.fill(shape(...ragged(13.4, seed)));
  g.fillStyle = 'rgba(184,150,92,.6)'; g.fill(shape(...ragged(12.5, seed + 5)));
  soft(g, 0.9, FOOT + 1.6, 13.4, 6.4, 0.6);
  for (let i = 0; i < 8; i++) { // stones
    const a = 0.25 + i * 0.4 + hash(i, seed) * 0.2;
    const [x, y, r] = [Math.cos(a) * 12.3, FOOT + 1.4 + Math.sin(a) * 6, 0.42 + hash(seed, i) * 0.42];
    part(g, oval(x, y, r * 1.35, r, 8), '#9a948a', { w: 0.24, edge: 0.2 });
  }
  for (const [x, y, s] of [[-11.9, 3.6, -1], [11.8, 4.4, 1], [-10.4, 6.6, -1]]) { // dry weeds
    for (const k of [-0.5, 0.1, 0.7]) line(g, [[x, y], [x + s * k * 1.2, y - 1.4], [x + s * k * 2.2, y - 2.5 + Math.abs(k) * 0.6]], 0.32, '#5b4a2c');
    for (const k of [-0.5, 0.7]) { g.fillStyle = '#7d7a3a'; g.fill(ellipse(x + s * k * 2.2, y - 2.4 + Math.abs(k) * 0.6, 0.42, 0.6)); }
  }
}

// ---------- crew: short, round, a big head; about a third of the tower's width high ----------

const arm = (g, points, color, hand = SKIN) => { line(g, points, 1.75); line(g, points, 1.05, color); const [x, y] = points.at(-1); ink(g, ellipse(x, y, 0.62), hand, 0.26); };
/** Somebody with his feet on x, y. `hat` covers his head, `beard` is its color, `after` draws what he holds. */
function lad(g, x, y, { coat, trim, hat, beard, apron, before, after, robe = false, step = 0 }) {
  soft(g, x + 0.3, y, 2.8, 1.3, 0.55);
  g.save(); g.translate(x, y);
  before?.(g);
  if (!robe) for (const s of [-1, 1]) ink(g, rect(s * (0.95 + step * 0.45) - 0.8, -1.2, 1.6, 1.4 - (step && s < 0 ? 0.3 : 0), 0.4), '#3b2b28', 0.3);
  part(g, [[-1.7, -4.3], [0, -5.2, 1.7, -4.3], [2.5, -2.4, 2.2, robe ? 0.1 : -0.7], [0, robe ? 0.8 : -0.1, -2.2, robe ? 0.1 : -0.7], [-2.5, -2.4, -1.7, -4.3]], coat, { round: true, w: 0.42, edge: 0.28 });
  if (apron) part(g, [[-0.7, -4], [1.5, -4], [1.8, -0.7], [-1, -0.7]], apron, { w: 0.24, edge: 0.2 });
  if (trim) { line(g, [[-2.2, -1.9], [0, -1.4], [2.2, -1.9]], 0.75, INK); line(g, [[-2.2, -1.9], [0, -1.4], [2.2, -1.9]], 0.42, trim); }
  part(g, oval(0.15, -5.7, 1.9, 1.75, 16), SKIN, { w: 0.4, edge: 0.22, dark: 0.3 });
  for (const e of [0.2, 1.35]) { g.fillStyle = '#2b1a18'; g.fill(ellipse(e, -5.75, 0.24, 0.38)); }
  if (beard) part(g, [[-1.75, -5.8], [-1, -4.6, 0.2, -4.75], [1.3, -4.9, 2, -5.2], [1.9, -3.2, 0.5, -2.8], [-1.6, -3.2, -1.75, -5.8]], beard, { w: 0.28, edge: 0.2 });
  part(g, oval(0.85, -5.05, 0.5, 0.42, 10), '#e9a878', { w: 0.2, edge: 0.14 });
  hat?.(g);
  after?.(g);
  g.restore();
}
const helmet = (color, rim) => (g) => { part(g, [[-2.15, -6], [-2.3, -8.8, 0.2, -8.9], [2.6, -8.8, 2.35, -6.5], [0.3, -7, -2.15, -6]], color, { w: 0.42, edge: 0.32, shine: 0.85 }); if (rim) line(g, [[-2, -6.2], [0.2, -6.85], [2.2, -6.6]], 0.45, rim); };
const scarf = (color) => (g) => { ink(g, shape([-1.8, -6.6], [-3.6, -6], [-3, -5.1], [-1.7, -5.8]), darker(color, 0.2), 0.28); part(g, [[-2, -6.2], [-2.1, -8.2, 0.2, -8.3], [2.4, -8.2, 2.1, -6.6], [0.2, -7.1, -2, -6.2]], color, { w: 0.38, edge: 0.25 }); };
const town = (level) => realm.coats[level - 1];
const CREW = {
  bowman: (g, x, y, level, ready) => lad(g, x, y, {
    coat: town(level), hat: helmet(['#7d5a3c', '#97a1b2', '#c3ccd8'][level - 1], level > 2 && BRASS),
    after: ready ? (h) => { arm(h, [[-1.7, -3.9], [-2.6, -5.4], [-2.4, -7.6]], town(level)); line(h, [[-3.2, -5.2], [-1.7, -10.6]], 0.85); line(h, [[-3.2, -5.2], [-1.7, -10.6]], 0.42, '#d8b880'); ink(h, shape([-2.5, -10], [-1.1, -12.4], [-0.8, -9.7]), STEEL, 0.3); }
      : (h) => arm(h, [[1.5, -3.8], [2.7, -3.6], [3.9, -4.6]], town(level)),
  }),
  gunner: (g, x, y, level) => lad(g, x, y, {
    coat: ['#7a5238', '#80463a', '#8f3a32'][level - 1], beard: '#54362a', trim: level > 1 && ['', IRON, BRASS][level - 1], hat: helmet(['#5a4434', '#6d7588', '#454c5e'][level - 1], level > 2 && BRASS),
    after: (h) => { line(h, [[1.4, -1.6], [4.4, -6.6]], 0.85); line(h, [[1.4, -1.6], [4.4, -6.6]], 0.42, '#b98a58'); arm(h, [[-0.6, -3.7], [0.8, -2.5], [2.1, -2.8]], ['#7a5238', '#80463a', '#8f3a32'][level - 1]); glow(h, 4.7, -7.6, 2.6, '255,150,40', 0.85); ink(h, shape([4, -6.6], [3.7, -8, 4.9, -9.4], [6, -7.9, 5.2, -6.4]), '#ff9d2e', 0.28, '#7c2a12'); h.fillStyle = '#ffe08a'; h.fill(ellipse(4.7, -7.2, 0.4, 0.75)); },
  }),
  loader: (g, x, y, level) => lad(g, x, y, {
    coat: ['#b08a5a', '#9a5a3c', town(2)][level - 1], beard: '#c07a3a', hat: scarf(['#7a5a40', '#b5442f', '#c9a040'][level - 1]),
    after: (h) => { part(h, oval(2.6, -2.6, 1.7), '#454a5a', { w: 0.4, edge: 0.4 }); h.fillStyle = '#c8d0dc'; h.fill(ellipse(2, -3.3, 0.42, 0.3)); arm(h, [[-1.2, -3.8], [0.3, -2.2], [1.7, -1.6]], SKIN); },
  }),
  winch: (g, x, y, level, left) => lad(g, x, y, {
    coat: ['#b9a680', '#4a8580', town(2)][level - 1], beard: left ? null : '#a8582c', hat: scarf(['#a04a34', '#b5442f', '#c94630'][level - 1]),
    after: (h) => { arm(h, [[-1.3, -3.9], [-0.4, -2.9], [0.9, -3.4]], SKIN); arm(h, [[1.4, -3.9], [2.3, -3.1], [2.6, -3.5]], SKIN); },
  }),
  smith: (g, x, y, level) => lad(g, x, y, {
    coat: ['#7f8ba0', darker(town(2), 0.1), town(3)][level - 1], beard: '#b85a26', apron: '#7a5236', hat: level > 1 ? scarf(['', '#b5442f', '#c9a040'][level - 1]) : null,
    before: (h) => { line(h, [[0.4, -2.4], [-3.6, -6.6]], 1.05); line(h, [[0.4, -2.4], [-3.6, -6.6]], 0.55, '#b98a58'); part(h, [[-5.2, -6.6], [-3.2, -8.8], [-1.9, -7.6], [-3.9, -5.4]], level > 2 ? BRASS : IRON, { w: 0.4 }); },
    after: (h) => arm(h, [[-1.4, -3.8], [-0.9, -2.4], [0.5, -2.5]], SKIN),
  }),
  mage: (g, x, y, level) => { // the keeper of the claw: a robe and hood of the tower's own colors, its eye as a clasp, a claw for a staff
    const robe = ['#766b84', '#6a5a94', '#58498c'][level - 1];
    const trim = ['#9d93aa', '#b7a4d8', BRASS][level - 1];
    soft(g, x + 0.3, y, 3, 1.4, 0.55);
    g.save(); g.translate(x, y);
    part(g, [[-1.5, -4.9], [0, -5.4, 1.5, -4.9], [1.9, -2.6, 2.6, -0.2], [0, 0.9, -2.6, -0.2], [-1.9, -2.6, -1.5, -4.9]], robe, { round: true, w: 0.42, edge: 0.28 });
    line(g, curve([-2.45, -0.5], [0, 0.5], [2.45, -0.5], 8), 0.55, trim);
    part(g, [[-1.05, -4.6], [1.05, -4.6], [1.2, -0.5], [0, 0.35], [-1.2, -0.5]], town(level), { w: 0.28, edge: 0.2 }); // a stole in the color of the kingdom
    part(g, [[1, -4.7], [2.2, -4.5, 3, -3.4], [2.5, -2.3], [1.2, -3.1]], robe, { w: 0.36, edge: 0.22 });
    // the hood: a lined opening, a point that bends back, and his face in its shade
    part(g, [[-2.3, -4.6], [-2.8, -7.6, -1.5, -9.6], [-0.9, -11, -1.7, -12.6], [1, -11.6, 1.5, -9.2], [2.2, -7.4, 2, -4.6], [0, -3.7, -2.3, -4.6]], robe, { round: true, w: 0.44, edge: 0.32 });
    part(g, [[-1.75, -5], [-2, -7.8, 0.1, -9.2], [2.1, -7.8, 1.8, -5], [0, -4.2, -1.75, -5]], trim, { w: 0.26, edge: 0.18 });
    ink(g, shape([-1.35, -5], [-1.6, -7.4, 0.1, -8.4], [1.7, -7.4, 1.4, -5], [0, -4.4, -1.35, -5]), '#2a1c36', 0.2);
    part(g, oval(0.05, -6, 1.3, 1.35, 14), '#d9a682', { w: 0.18, edge: 0.12, dark: 0.4 });
    for (const [e, d] of [[-0.5, 1], [0.62, -1]]) { glow(g, e, -6.3, 0.75, '255,110,215', 0.5); g.fillStyle = '#3a1838'; g.fill(shape([e - 0.52, -6.3 - d * 0.18], [e, -6.75, e + 0.52, -6.3 + d * 0.18], [e, -5.85, e - 0.52, -6.3 - d * 0.18])); g.fillStyle = '#ffc4f0'; g.fill(ellipse(e, -6.28, 0.27, 0.2)); } // his eyes shine like the crystal
    part(g, [[-1.35, -5.7], [-0.6, -5.2, 0.1, -5.3], [0.8, -5.2, 1.45, -5.7], [1.5, -3.6, 0.1, -2.2], [-1.4, -3.6, -1.35, -5.7]], '#e4dfea', { w: 0.3, edge: 0.18, dark: 0.26 });
    line(g, [[-0.35, -4.5], [-0.1, -3.2]], 0.16, '#8f86a0'); line(g, [[0.55, -4.5], [0.35, -3.3]], 0.16, '#8f86a0');
    part(g, oval(0.1, -5.55, 0.4, 0.34, 10), '#d08e6c', { w: 0.16, edge: 0.1 });
    line(g, [[2.75, 0.2], [2.75, -4], [2.9, -7]], 1.15); line(g, [[2.75, 0.2], [2.75, -4], [2.9, -7]], 0.62, '#6f5a68');
    glow(g, 2.95, -8.4, 2.2, '255,110,212', 0.8);
    ink(g, ellipse(2.95, -8.4, 0.72, 0.85), '#ff86da', 0.26); g.fillStyle = '#ffe2f8'; g.fill(ellipse(2.75, -8.7, 0.25, 0.3));
    for (const s of [-1, 1]) part(g, limbOf(curve([2.95 + s * 0.2, -6.8], [2.95 + s * 1.8, -8], [2.95 + s * 0.5, -10], 6), (q) => 0.5 * (1 - q * 0.9)), trim, { w: 0.28, edge: 0.14 });
    ink(g, ellipse(2.7, -3.2, 0.62), SKIN, 0.28);
    part(g, [[-1, -1.6], [0, -2.5], [1, -1.6], [0, -0.7]], trim, { w: 0.26, edge: 0.14 }); g.fillStyle = '#ff6fd0'; g.fill(ellipse(0, -1.6, 0.42, 0.36)); g.fillStyle = '#5a1450'; g.fill(ellipse(0, -1.6, 0.13, 0.34)); // the eye
    g.restore();
  },
};

// ---------- the towers ----------

const FORT = {
  bolt(g, level) { // a round fort that is itself a crossbow: the bow lies across its front, the bolt points out over the road
    const t = { foot: 9, top: 7.9, h: 10.6 };
    const lip = { foot: 8.5, top: 9.2, h: 2.8, y: FOOT - 7.2 };
    const metal = ['#8f6238', '#8b94a6', BRASS][level - 1];
    if (level === 1) planks(g, t, 0, 1, '#a5713f', 11, 4); else stones(g, t, 0, 1, ['', '#a39d8f', '#b3ad9d'][level - 1], 5, level);
    band(g, t, 0, 0.17, ['#7a4f2e', '#767f90', '#5f687c'][level - 1], level > 1 ? 9 : 0);
    for (const s of [-1, 1]) { const [x, y] = on(t, s * 0.62, 0.42); part(g, [[x - 1, y + 1.6], [x - 1, y - 1.4], [x, y - 2.6, x + 1, y - 1.4], [x + 1, y + 1.6]], level > 1 ? '#7d8698' : '#8a5c36', { w: 0.35 }); ink(g, shape([x - 0.45, y + 1.4], [x - 0.45, y - 1.2], [x, y - 1.8, x + 0.45, y - 1.2], [x + 0.45, y + 1.4]), '#1f1518', 0); }
    g.save(); g.translate(0, -1.6);
    // the gallery leans out over the wall
    if (level === 1) planks(g, lip, 0, 1, '#8a5a34', 13, 9); else wall(g, lip, 0, 1, ['', '#8f8a80', '#6b7488'][level - 1]);
    if (level > 1) { for (let i = 0; i < 9; i++) { const u = Math.sin(-1.3 + (i / 8) * 2.6); const [x, y] = on(lip, u, 0); part(g, [[x - 0.6, y + 0.1], [x + 0.6, y + 0.1], [x + 0.3, y + 1.5], [x - 0.3, y + 1.5]], dim('#8f8a80', u), { w: 0.28, edge: 0.2 }); } for (const u of [-0.88, -0.6, 0.6, 0.88]) rivet(g, ...on(lip, u, 0.5), 0.5); }
    deck(g, lip, ['#b98a55', '#b9b4a8', '#98a2b4'][level - 1], '#6b4630');
    if (level > 1) crown(g, lip, ['', '#a8a296', '#8a94a8'][level - 1], false, 9, level > 2 && BRASS);
    if (level > 2) { line(g, [[6.6, -6.4], [6.6, -17.6]], 1.25); line(g, [[6.6, -6.4], [6.6, -17.6]], 0.6, '#c08a50'); part(g, [[6.2, -17.4], [3.6, -18.4, 1.2, -16.8], [2.4, -15.6], [1.2, -14], [3.8, -15, 6.2, -13.6]], realm.flag, { w: 0.4 }); rivet(g, 6.6, -17.9, 0.65, BRASS); }
    CREW.bowman(g, -3.6, -4.9, level, true); CREW.bowman(g, 2.6, -4.7, level, false);
    if (level > 1) crown(g, lip, ['', '#a8a296', '#8a94a8'][level - 1], true, 9, level > 2 && BRASS);
    else for (const u of [-0.86, -0.5, 0, 0.5, 0.86]) { const [x, y] = on(lip, u, 1); part(g, [[x - 0.95, y + 1.6], [x - 0.95, y - 1.3], [x, y - 2.7], [x + 0.95, y - 1.3], [x + 0.95, y + 1.6]], dim('#a5713f', u), { w: 0.4 }); }
    // the great bow
    const spine = [...curve([-12.4, -9.4], [-11.4, -1.8], [0, 1.6], 9), ...curve([0, 1.6], [11.4, -1.8], [12.4, -9.4], 9).slice(1)];
    for (const s of [-1, 1]) { line(g, [[s * 12.2, -8.8], [s * 8.9, -7]], 0.75); line(g, [[s * 12.2, -8.8], [s * 8.9, -7]], 0.36, '#efe4c6'); }
    part(g, limbOf(spine, (q) => 0.65 + Math.sin(q * Math.PI) * 0.95), metal, { round: true, edge: 0.45, shine: 0.8 });
    for (const q of [3, 6, 12, 15]) { const [x, y] = spine[q]; const a = Math.atan2(spine[q + 1][1] - spine[q - 1][1], spine[q + 1][0] - spine[q - 1][0]); g.save(); g.translate(x, y); g.rotate(a); part(g, [[-0.75, -1.75], [0.75, -1.75], [0.75, 1.75], [-0.75, 1.75]], ['#d8c498', '#5f687c', '#6d7588'][level - 1], { w: 0.34, edge: 0.25 }); g.restore(); }
    // its stock, and the bolt that looks out of it
    part(g, [[-2.1, -4.8], [2.1, -4.8], [2.5, 2.6], [1.6, 3.6], [-1.6, 3.6], [-2.5, 2.6]], level > 1 ? DARKWOOD : '#7c4e2c', { round: true });
    for (const v of [-3.4, 2.1]) { part(g, [[-2.5, v - 0.7], [2.5, v - 0.7], [2.6, v + 0.7], [-2.6, v + 0.7]], ['#9a7a52', IRON, BRASS][level - 1], { round: true, w: 0.34, edge: 0.25 }); for (const s of [-1.7, 1.7]) rivet(g, s, v, 0.34); }
    part(g, [[-0.7, -3.6], [0.7, -3.6], [0.8, 2.4], [-0.8, 2.4]], '#e2cfa0', { round: true, w: 0.34, edge: 0.2 });
    part(g, [[-2.2, 1.2], [0, 0.2], [2.2, 1.2], [0, 6.6]], ['#a9b0bd', '#c3ccd8', '#dfe6ef'][level - 1], { w: 0.46, edge: 0.4 }); g.fillStyle = 'rgba(40,44,62,.42)'; g.fill(shape([0, 0.4], [2.1, 1.25], [0, 6.2]));
    g.restore();
  },

  cannon(g, level) { // the tower is the gun: one fat barrel leaning out of a bed of stone, with a jaw
    const bed = { foot: 9.4, top: 8.8, h: 4 };
    const gun = { foot: 7, top: 5.3, h: 12.5, y: 0 };
    const [hoop, body] = [['#7b7f8a', '#767f90', '#b98a3c'][level - 1], ['#9c5f34', '#6f7688', '#545b6d'][level - 1]];
    CREW.gunner(g, -8.4, -2.6, level);
    if (level === 1) planks(g, bed, 0, 1, '#7d5232', 12, 3); else stones(g, bed, 0, 1, ['', '#918b86', '#857f88'][level - 1], 3, level + 4);
    deck(g, bed, ['#96683c', '#a9a39c', '#9a949c'][level - 1], '#54392c', 0.12);
    soft(g, 1, 0, 8, 3.4, 0.7);
    g.save(); g.translate(-0.8, 0.8); g.rotate(0.36);
    if (level === 1) planks(g, gun, 0, 1, body, 9, 6); else plating(g, gun, 0, 1, body, level > 2 ? 7 : 6, level);
    band(g, gun, 0.02, 0.17, hoop, 6); band(g, gun, 0.42, 0.55, hoop, 6);
    const mouth = { foot: 5.9, top: 6.3, h: 2.6, y: -10.7 };
    wall(g, mouth, 0, 1, hoop, { shine: 0.8 });
    for (const k of [-1.1, -0.65, -0.2, 0.25, 0.7, 1.15]) { const u = Math.sin(k); if (level < 3) rivet(g, ...on(mouth, u, 0.5), 0.6, darker(hoop, 0.3)); }
    const y = -13.3;
    if (level > 1) for (const s of [-1, -0.45, 0.45, 1]) { const x = s * 4.9; const v = y - Math.sqrt(1 - (s * 0.78) ** 2) * 2.4; part(g, [[x - 0.95, v + 0.5], [x + s * 0.3, v - 2.2], [x + 0.95, v + 0.5]], '#d8d2c2', { w: 0.34, edge: 0.3 }); } // teeth, the far ones
    part(g, oval(0, y, 6.3, 2.9, 30), lighter(hoop, 0.2), { shine: 0.85, light: 0.45 });
    const bore = ellipse(0, y + 0.15, 4.7, 2.05); ink(g, bore, '#241a20', 0.42);
    g.save(); g.clip(bore); g.fillStyle = '#4a3a40'; g.fill(ellipse(-0.6, y - 1.6, 4.7, 2)); g.fillStyle = '#171014'; g.fill(ellipse(0.3, y + 0.8, 4.2, 1.8)); g.restore();
    if (level > 1) for (const s of [-0.95, -0.35, 0.35, 0.95]) { const x = s * 5; const v = y + Math.sqrt(1 - (s * 0.8) ** 2) * 2.4; part(g, [[x - 1, v - 0.1], [x + s * 0.2, v - 2.5], [x + 1, v - 0.1]], '#f1ecdc', { w: 0.36, edge: 0.3 }); } // and the near ones
    if (level > 2) for (const s of [-1, 1]) { const [x, v] = on(gun, s * 0.42, 0.72); ink(g, shape([x - 1.3 * s, v + 0.5], [x + 1.4 * s, v - 0.9], [x + 1.3 * s, v + 0.6], [x, v + 1.1]), '#1c1318', 0.32); glow(g, x + 0.3 * s, v + 0.2, 1.8, '255,140,40', 0.9); g.fillStyle = '#ffc04a'; g.fill(ellipse(x + 0.35 * s, v + 0.2, 0.62, 0.34)); } // eyes, lit by the powder
    g.restore();
    for (const [x, w] of [[-6, 2.4], [5.6, 2.6]]) { part(g, [[x - w, 7.2], [x - w * 0.8, 3.3], [x + w * 0.75, 2.9], [x + w, 6.8]], '#8d8790', { edge: 0.4 }); part(g, [[x - w * 0.8, 3.3], [x - w * 0.5, 2.2], [x + w * 0.9, 1.9], [x + w * 0.75, 2.9]], '#b4aeb4', { w: 0.4 }); line(g, [[x - 0.4, 3.6], [x + 0.2, 4.8], [x - 0.3, 5.8]], 0.22, '#54505a'); if (level > 1) for (const s of [-1, 1]) rivet(g, x + s * w * 0.6, 5.9, 0.45); }
    CREW.loader(g, 9.6, 6.6, level);
    for (const [x, v] of [[-10.8, 7], [-8.2, 8], [-9.6, 5.2]]) { part(g, oval(x, v, 1.6), '#434857', { w: 0.42, edge: 0.4 }); g.fillStyle = '#c8d0dc'; g.fill(ellipse(x - 0.55, v - 0.65, 0.42, 0.3)); }
  },

  blade(g, level) { // a sawmill for devils: half the blade stands out of the roof, the rest runs inside
    const t = { foot: 9.4, top: 8.8, h: 8.6 };
    const steel = ['#a3abb8', '#b9c2ce', '#d3dbe5'][level - 1];
    const trim = ['#6f4528', '#6a7386', BRASS][level - 1];
    if (level === 1) planks(g, t, 0, 1, '#93613a', 11, 7); else if (level === 2) stones(g, t, 0, 1, '#8f94a0', 5, 8); else plating(g, t, 0, 1, '#7f8da4', 7, 5);
    band(g, t, 0, 0.16, ['#7a4f2e', '#667084', '#5f687c'][level - 1], level > 1 ? 9 : 0); band(g, t, 0.82, 1, trim, level > 1 ? 9 : 0);
    deck(g, t, ['#b98a55', '#aab1be', '#b9c4d4'][level - 1], '#5e4030');
    const [x, y, r] = [1.5, -7.6, 8.3];
    for (const s of [-1, 1]) part(g, [[x + s * 8.2 - 1, -3.4], [x + s * 8.2 - 0.9, -9.6], [x + s * 8.2 + 0.9, -9.6], [x + s * 8.2 + 1, -3.4]].map(([a, b]) => [Math.min(10.4, a), b]), darker(trim, 0.1), { w: 0.4 });
    ink(g, ellipse(x, -5.4, 8.4, 1.5), '#1c1216', 0.4);
    g.save(); g.beginPath(); g.rect(-30, -40, 60, 34.6); g.clip();
    const n = 15;
    const rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.1; return [[x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84], [x + Math.cos(a + 0.12) * r * 1.02, y + Math.sin(a + 0.12) * r * 1.02], [x + Math.cos(a + 0.26) * r * 0.9, y + Math.sin(a + 0.26) * r * 0.9]]; }).flat();
    part(g, rim.map(([a, b]) => [a + 0.9, b - 0.5]), darker(steel, 0.5)); // its thickness
    part(g, rim, steel, { shine: 0.9, dark: 0.42, edge: 0.45 });
    for (const [q, c] of [[0.66, darker(steel, 0.3)], [0.62, darker(steel, 0.1)]]) { g.fillStyle = c; g.fill(ellipse(x, y, r * q)); }
    for (const [a, b] of [[-2.5, -1.9], [-1.5, -0.9]]) { g.lineWidth = 0.5; g.strokeStyle = lighter(steel, 0.75); g.beginPath(); g.arc(x, y, r * 0.52, a, b); g.stroke(); }
    for (const a of [-2.3, -1.57, -0.84]) ink(g, ellipse(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, 0.5), '#3a2c30', 0.22);
    if (level > 1) for (const [a, l] of [[-2.75, 1.7], [-0.5, 1.3], [-1.2, 1]]) line(g, [[x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74], [x + Math.cos(a) * r * 0.74 + l, y + Math.sin(a) * r * 0.74 - 0.5]], 0.24, '#ffffff'); // scratches
    g.restore();
    part(g, [[x - 3.2, -4.6], [x - 2.6, -8.6], [x - 1.4, -9.8, x, -9.8], [x + 1.4, -9.8, x + 2.6, -8.6], [x + 3.2, -4.6]], trim, { round: true }); // the bearing its axle turns in
    part(g, oval(x, -7.4, 1.45), ['#8d95a6', '#c3ccd8', '#f0cf7c'][level - 1], { w: 0.38 }); for (const s of [-1, 1]) rivet(g, x + s * 2.1, -5.7, 0.4);
    part(g, [[-7.4, -4.1], [10.6, -5], [10.6, -3.5], [-7.4, -2.5]], level > 1 ? '#6b4630' : '#8a5a34', { w: 0.42 }); for (const s of [-6.4, 9.6]) rivet(g, s, -3.4 - (s + 6) * 0.05, 0.38); // a beam along the slot
    CREW.smith(g, -5.6, -2.4, level);
    // the wheel that drives it, on the front
    const [cx, cy] = on(t, 0, 0.42);
    part(g, oval(cx, cy, 4.3, 4.3, 30), darker(trim, 0.15)); ink(g, ellipse(cx, cy, 3.3), '#33252a', 0.35);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; line(g, [[cx, cy], [cx + Math.cos(a) * 3.4, cy + Math.sin(a) * 3.4]], 1.5); line(g, [[cx, cy], [cx + Math.cos(a) * 3.4, cy + Math.sin(a) * 3.4]], 0.9, ['#b5764a', '#b5442f', '#c94630'][level - 1]); }
    part(g, oval(cx, cy, 1.3), ['#8d95a6', '#c3ccd8', '#f0cf7c'][level - 1], { w: 0.36 });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; rivet(g, cx + Math.cos(a) * 3.8, cy + Math.sin(a) * 3.8, 0.33); }
    for (const [a, b, q] of [[-9.6, 6.2, 0.9], [9.8, 6, 1]]) part(g, [[a - 2.4 * q, b + 0.6], [a - 1.6 * q, b - 1], [a, b - 1.8 * q], [a + 1.7 * q, b - 0.8], [a + 2.4 * q, b + 0.6]], '#c89a62', { w: 0.36 }); // sawdust
  },

  hook(g, level) { // the tower is a reel: chain wound around it, a crane on top, the hook over the road
    const base = { foot: 9.8, top: 9.6, h: 2.4 };
    const reel = { foot: 7.7, top: 7.7, h: 5.4, y: 0.4 };
    const top = { foot: 9, top: 9, h: 2.1, y: FOOT - 7 };
    const [timber, metal] = [['#9a6a40', '#7f5232', '#626b7e'][level - 1], ['#8a92a2', '#a5aebc', '#b9c2ce'][level - 1]];
    if (level > 1) stones(g, base, 0, 1, ['', '#8f8b80', '#86928f'][level - 1], 2, 12); else planks(g, base, 0, 1, '#85583a', 12, 2);
    deck(g, base, ['#a87848', '#a8a497', '#a3afab'][level - 1], '#3e2c28', 0.1);
    wall(g, reel, 0, 1, '#4a3630');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { // the chain, link by link
      const k = -1.45 + ((i + (r % 2) * 0.5) / 12.5) * 2.9; const u = Math.sin(k);
      const [x, y] = on(wider(reel, 0.5), u, 0.1 + r * 0.25);
      const c = dim(metal, u); const wide = 0.35 + Math.cos(k) * 0.85;
      if (i % 2) { ink(g, rect(x - wide, y - 0.42, wide * 2, 0.84, 0.4), c, 0.32); line(g, [[x - wide * 0.6, y - 0.18], [x + wide * 0.5, y - 0.18]], 0.2, lighter(c, 0.7)); }
      else { const q = new Path2D(); q.ellipse(x, y, wide, 0.8, 0, 0, 7); for (const [w, col] of [[1.1, INK], [0.55, c]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(q); } line(g, [[x - wide * 0.7, y - 0.55], [x + wide * 0.2, y - 0.8]], 0.2, lighter(c, 0.7)); }
    }
    for (const s of [-1, 1]) { const [x] = on(base, s * 0.9, 0); part(g, [[x - 1.1, 4.6], [x - 0.9, -4.4], [x + 0.9, -4.4], [x + 1.1, 4.6]], timber, { round: true }); line(g, [[x - 0.2, 3], [x - 0.3, -1.4]], 0.2, darker(timber, 0.4)); } // the posts between base and deck
    if (level < 3) planks(g, top, 0, 1, timber, 13, 5); else plating(g, top, 0, 1, timber, 8, 3);
    if (level > 1) band(g, top, 0.62, 1, ['', '#767f90', BRASS][level - 1], 9);
    deck(g, top, ['#b98a55', '#a9b0bd', '#a3afab'][level - 1], '#6b4630');
    // the crane
    const neck = [...curve([3.6, -4.6], [3, -11.4], [5, -14.2], 6), ...curve([5, -14.2], [7, -16.4], [12.6, -15.4], 6).slice(1)];
    part(g, [[1, -3.6], [1.6, -6.6], [6, -6.6], [6.6, -3.6]], darker(timber, 0.15));
    line(g, [[-1.2, -5.4], [4.2, -13.4], [11.6, -15.8]], 0.85); line(g, [[-1.2, -5.4], [4.2, -13.4], [11.6, -15.8]], 0.4, '#dcc899');
    part(g, limbOf(neck, (q) => 1.75 - q * 0.6), timber, { edge: 0.45 });
    for (const q of [2, 5, 9]) { const [x, y] = neck[q]; const a = Math.atan2(neck[q + 1][1] - neck[q - 1][1], neck[q + 1][0] - neck[q - 1][0]); g.save(); g.translate(x, y); g.rotate(a); part(g, [[-0.7, -2], [0.7, -2], [0.7, 2], [-0.7, 2]], ['#7b7f8a', '#8f98a8', BRASS][level - 1], { w: 0.34, edge: 0.25 }); g.restore(); }
    part(g, oval(12, -14.4, 1.5), metal, { w: 0.42 }); rivet(g, 12, -14.4, 0.45);
    for (let i = 0; i < 3; i++) { const q = i % 2 ? rect(11.65, -13.4 + i * 1.5, 0.7, 2, 0.35) : ellipse(12, -12.2 + i * 1.5, 0.75, 1.05); for (const [w, c] of [[1.15, INK], [0.55, metal]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(q); } }
    const bend = [[12, -8.6], [12.1, -6.8], ...curve([12.1, -6.8], [15.2, -4], [11.8, -2.2], 7).slice(1), ...curve([11.8, -2.2], [7.6, -1.4], [8.2, -6.2], 8).slice(1)];
    part(g, limbOf(bend, (q) => (q > 0.7 ? 1.25 - ((q - 0.7) / 0.3) * 1.1 : 1.25)), ['#8a92a2', '#b9c2ce', '#d9a441'][level - 1], { edge: 0.45, shine: 0.85 });
    part(g, oval(12, -8.8, 1.2), metal, { w: 0.4 }); g.fillStyle = INK; g.fill(ellipse(12, -8.8, 0.4));
    CREW.winch(g, -6.1, -4.2, level, true); CREW.winch(g, -1.6, -3, level, false);
    line(g, [[-6.6, -7], [2.6, -6.2]], 1.35); line(g, [[-6.6, -7], [2.6, -6.2]], 0.75, '#c08a50'); line(g, [[-6.4, -7.15], [2.4, -6.4]], 0.22, '#e6c48e'); // the bar they push
    for (const [x, y] of [[-5, -7], [-3.8, -6.9], [-0.7, -6.6], [0.5, -6.5]]) ink(g, ellipse(x, y, 0.6), SKIN, 0.26);
  },

  beam(g, level) { // a hand of stone that rose out of the ground and closes over the crystal
    const t = { foot: 9, top: 7.8, h: 9.6 };
    const [rock, nail] = [['#6b6474', '#5f5872', '#554c74'][level - 1], ['#8d8498', '#a596c0', BRASS][level - 1]];
    const finger = (spine, thick, c) => { // bones of stone, one on the other, a claw at the end
      const n = 4;
      const last = spine.length - 1;
      for (let i = 0; i < n; i++) {
        const [a, b] = [Math.round((i / n) * last), Math.round(((i + 1) / n) * last)];
        const piece = spine.slice(a, b + 1);
        const [w0, w1] = [thick * (1 - (i / n) * 0.55), thick * (1 - ((i + 1) / n) * 0.55)];
        part(g, limbOf(piece, i < n - 1 ? (q) => (w0 + (w1 - w0) * q) * (0.86 + Math.sin(q * Math.PI) * 0.16) : (q) => w0 * (1 - q * 0.94)), i < n - 1 ? c : nail, { edge: 0.42, shine: i < n - 1 ? 0.5 : 0.8 });
        if (i < n - 1) { const [x, y] = piece[Math.floor(piece.length / 2)]; line(g, [[x - 0.7, y - 0.5], [x + 0.1, y + 0.1], [x - 0.2, y + 0.9]], 0.2, darker(c, 0.5)); }
      }
    };
    for (const s of [-1, 1]) finger(curve([s * 5.4, -6.6], [s * 9, -14.4], [s * 3.6, -18.6], 12), 1.8, darker(rock, 0.22));
    if (level === 1) stones(g, t, 0, 1, rock, 4, 21); else { wall(g, t, 0, 1, rock); for (const [u, v, w] of [[-0.62, 0.3, 0.3], [0.62, 0.36, 0.3], [-0.3, 0.8, 0.24], [0.4, 0.78, 0.22]]) { const c = dim(rock, u); line(g, [on(t, u - w * 0.5, v + 0.12), on(t, u, v + 0.03), on(t, u + w * 0.5, v + 0.1)], 0.3, darker(c, 0.5)); line(g, [on(t, u - w * 0.5, v + 0.08), on(t, u, v - 0.01), on(t, u + w * 0.5, v + 0.06)], 0.2, lighter(c, 0.35)); } }
    band(g, t, 0, 0.17, ['#4d4756', '#4a4266', '#443a66'][level - 1]); band(g, t, 0.8, 1, ['#7d7488', '#7a6a9c', BRASS][level - 1], level > 2 ? 9 : 0);
    deck(g, t, ['#8d8498', '#9c8cc0', '#ecc873'][level - 1], '#3a2c48');
    // an eye of light in the palm
    const [cx, cy] = on(t, 0, 0.42);
    glow(g, cx, cy, 5.6, '255,90,205', 0.55);
    part(g, [[cx - 4.4, cy], [cx - 1.6, cy - 2.6, cx, cy - 3.1], [cx + 1.6, cy - 2.6, cx + 4.4, cy], [cx + 1.6, cy + 2.6, cx, cy + 3.1], [cx - 1.6, cy + 2.6, cx - 4.4, cy]], nail, { w: 0.42 });
    ink(g, shape([cx - 3.3, cy], [cx - 1.2, cy - 1.8, cx, cy - 2.1], [cx + 1.2, cy - 1.8, cx + 3.3, cy], [cx + 1.2, cy + 1.8, cx, cy + 2.1], [cx - 1.2, cy + 1.8, cx - 3.3, cy]), '#f45cc6', 0.32);
    g.fillStyle = '#ffb4e8'; g.fill(ellipse(cx, cy, 1.5, 1.6)); g.fillStyle = '#5a1450'; g.fill(ellipse(cx, cy, 0.5, 1.5)); g.fillStyle = '#ffffff'; g.fill(ellipse(cx - 0.75, cy - 0.7, 0.35, 0.3));
    g.save(); g.translate(0, -1.6);
    // the crystal in its socket
    part(g, oval(2.6, -4.7, 3.7, 1.7, 24), darker(rock, 0.1)); ink(g, ellipse(2.6, -4.9, 2.8, 1.2), '#ff7ad6', 0.3); g.fillStyle = '#ffe2f8'; g.fill(ellipse(2.6, -4.9, 1.9, 0.75));
    glow(g, 2.6, -10, 8.4, '255,95,208', 0.65);
    {
      const [x, w, base, high] = [2.6, 2.5 + level * 0.2, -4.6, -15.6 - level * 0.3];
      const [sh, lo] = [high + 3.4, base - 3.2];
      ink(g, shape([x - w, sh + 0.6], [x - 0.4, high], [x + w, sh], [x + w * 0.86, lo], [x, base], [x - w * 0.86, lo + 0.4]), '#f060c4', 0.55, '#4a1444');
      const f = (color, ...q) => { g.fillStyle = color; g.fill(shape(...q)); };
      const [l, m] = [x - w * 0.3, x + w * 0.5];
      f('#ffb8ea', [x - w, sh + 0.6], [l, sh + 1.6], [l, lo + 1], [x - w * 0.86, lo + 0.4]); f('#ee5cc0', [l, sh + 1.6], [m, sh + 1.2], [m, lo + 0.8], [l, lo + 1]); f('#a03a8c', [m, sh + 1.2], [x + w, sh], [x + w * 0.86, lo], [m, lo + 0.8]);
      f('#ffe6f8', [x - 0.4, high], [x - w, sh + 0.6], [l, sh + 1.6]); f('#ff98dc', [x - 0.4, high], [l, sh + 1.6], [m, sh + 1.2]); f('#c450aa', [x - 0.4, high], [m, sh + 1.2], [x + w, sh]);
      f('#dc78c0', [x - w * 0.86, lo + 0.4], [l, lo + 1], [x, base]); f('#b03a96', [l, lo + 1], [m, lo + 0.8], [x, base]); f('#74246a', [m, lo + 0.8], [x + w * 0.86, lo], [x, base]);
      line(g, [[x - w + 0.5, sh + 1.4], [x - w * 0.8 + 0.3, lo - 0.3]], 0.36, '#ffffff'); line(g, [[l + 0.4, sh + 2.4], [l + 0.4, lo - 1]], 0.26, '#ffc8f0'); line(g, [[m - 0.5, lo - 1.6], [l + 0.9, lo]], 0.2, '#ff9ee0');
    }
    CREW.mage(g, -3.9, -3.3, level);
    g.restore();
    for (const s of [-1, 1]) { finger(curve([s * 8.4, 5.2], [s * 14.6, -6], [s * 6.6, -14.6], 16), 2.5, s < 0 ? lighter(rock, 0.08) : darker(rock, 0.12)); part(g, [[s * 8.8 - 2.9, 7], [s * 8.8 - 2.2, 4.2], [s * 8.8, 3.4], [s * 8.8 + 2.3, 4.4], [s * 8.8 + 2.8, 7], [s * 8.8, 7.9]], darker(rock, 0.1), { edge: 0.4 }); }
  },
};

/** The whole tower as proposed, facing right; `bare` leaves out the ground it stands on. */
export function newTower(g, kind, level, bare = false) {
  if (!bare) earth(g, kind.length * 7 + kind.charCodeAt(1));
  FORT[kind](g, level);
}
/** Where the deck lies, for comparing what stands on it. */
export const drumHeight = () => 8;
/** The crew one by one, for the line-up: each draws himself at the x he is given. */
export const crewLine = (g, level) => [(x) => CREW.bowman(g, x, 0, level, true), (x) => CREW.gunner(g, x, 0, level), (x) => CREW.loader(g, x, 0, level), (x) => CREW.smith(g, x, 0, level), (x) => CREW.winch(g, x, 0, level, false), (x) => CREW.mage(g, x, 0, level)];

// ---------- the soldier of the Barracks: built like the crew, but in arms ----------

/** How he stands: `step` spreads his feet, `arm` is where the sword goes. */
export const STANCES = { rest: { step: 0, arm: 'rest' }, walk: { step: 1, arm: 'rest' }, back: { step: 0.6, arm: 'back' }, blow: { step: 1.3, arm: 'blow' } };
const BIG = 1.3; // as tall as today's soldier
/** The basic soldier, his feet on 0,0, looking right. Levels 1 to 3 of the Barracks give him better gear. */
export function newSoldier(g, level, { step, arm: pose } = STANCES.rest) {
  const coat = town(level);
  const steel = ['#a2aab8', '#bcc6d3', '#dbe3ec'][level - 1];
  const sword = (h, [x, y], angle) => {
    h.save(); h.translate(x, y); h.rotate(angle);
    const [long, w] = [4.2 + level * 0.35, 0.62 + level * 0.06];
    part(h, [[0.5, -w], [long, -w], [long + 1.3, 0], [long, w], [0.5, w]], steel, { w: 0.36, edge: 0.2, shine: 0.9 }); line(h, [[1, 0.1], [long, 0.1]], 0.2, darker(steel, 0.4));
    part(h, [[-1.2, -0.4], [0.4, -0.4], [0.4, 0.4], [-1.2, 0.4]], '#5a3520', { w: 0.26, edge: 0.1 }); part(h, [[0.1, -1.4], [0.8, -1.4], [0.8, 1.4], [0.1, 1.4]], level > 2 ? BRASS : IRON, { w: 0.3, edge: 0.18 });
    h.restore();
  };
  const shield = (h, x, y) => {
    h.save(); h.translate(x, y);
    if (level === 1) {
      part(h, oval(0, 0, 2.15, 2.35), '#7a4f2e', { w: 0.4 }); part(h, oval(0, 0, 1.75, 1.95), '#a8713f', { w: 0.2, edge: 0.2 });
      for (const u of [-0.75, 0.05, 0.85]) line(h, [[u, -1.6 + Math.abs(u) * 0.3], [u, 1.6 - Math.abs(u) * 0.3]], 0.2, '#6a4426');
      part(h, oval(0, 0, 0.8), steel, { w: 0.28, edge: 0.22 });
    } else {
      const q = (k) => [[-2 * k, -2.5 * k], [0, -3 * k, 2 * k, -2.5 * k], [2.1 * k, 0.6 * k, 0, 3 * k], [-2.1 * k, 0.6 * k, -2 * k, -2.5 * k]];
      part(h, q(1), level > 2 ? BRASS : steel, { w: 0.42 }); part(h, q(0.74), realm.flag, { w: 0.22, edge: 0.22 });
      h.fillStyle = realm.sign ?? '#f4f1e6'; h.fill(shape([-0.85, 0.95], [-0.6, -0.35], [-0.95, -0.45], [-0.95, -1.35], [-0.5, -1.35], [-0.5, -0.95], [-0.2, -0.95], [-0.2, -1.35], [0.2, -1.35], [0.2, -0.95], [0.5, -0.95], [0.5, -1.35], [0.95, -1.35], [0.95, -0.45], [0.6, -0.35], [0.85, 0.95])); // the town's tower
    }
    h.restore();
  };
  g.save(); g.scale(BIG, BIG);
  lad(g, 0, 0, {
    coat, step, trim: level > 2 ? BRASS : '#6a4426', beard: '#7d4f2e',
    hat: (h) => {
      if (level > 2) part(h, [[0, -8], [-1.4, -10.6, -3.9, -9.6], [-3.4, -9.1], [-4, -7.4], [-2.2, -7.9, -1.3, -7]], realm.flag, { w: 0.36, edge: 0.25 });
      helmet(['#8a6242', '#a3adbd', '#cdd6e1'][level - 1], level > 1 ? (level > 2 ? BRASS : '#6d7588') : '#5e3f28')(h);
      if (level > 1) part(h, [[0.6, -7], [1.15, -7], [1.1, -5.1], [0.65, -5.1]], level > 2 ? BRASS : '#a3adbd', { w: 0.22, edge: 0.12 }); // the bar over his nose
    },
    before: (h) => {
      if (level > 2) part(h, [[-1.4, -4.4], [-3.4, -2.8, -3.9, -0.3], [-2.4, -0.7], [-1.2, 0.1], [0.4, -3.4]], darker(town(3), 0.15), { w: 0.36, edge: 0.25 }); // a short cloak
      if (pose === 'back') { sword(h, [-2.9, -6.1], -2.65); arm(h, [[-1.5, -3.8], [-2.8, -4.6], [-2.9, -6.1]], coat); }
    },
    after: (h) => {
      if (level > 1) part(h, oval(-1.75, -3.8, 1, 0.85, 14), steel, { w: 0.3, edge: 0.2 });
      if (pose === 'rest') { sword(h, [-2.7, -2.5], -1.95); arm(h, [[-1.8, -3.7], [-2.7, -3.3], [-2.7, -2.5]], coat); }
      h.save(); h.translate(pose === 'blow' ? 0.5 : 2.3, pose === 'blow' ? -1.9 : -2.3); h.scale(0.88, 0.88); shield(h, 0, 0); h.restore();
      if (pose === 'blow') { sword(h, [3.3, -3.7], 0.04); arm(h, [[-1.4, -3.9], [0.9, -3.3], [3.3, -3.7]], coat); }
    },
  });
  g.restore();
}
