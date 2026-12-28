// How the towers, their crews and the soldiers are painted: soft light from the left, a thin bright edge inside every dark line, grain, single stones, riveted plates.
// Same units as js/works.js: the ground under the middle of a tower is 0,0 and things stand up towards -y.
import { FLAT, INK, hash, darker, lighter, ellipse, shape, ink, line, glow } from './paint.js';

export const [WOOD, DARKWOOD, IRON, STEEL, BRASS, SKIN] = ['#a8713f', '#6f4528', '#6d7588', '#b4bdca', '#d9a441', '#f0bd90'];
/** Where a tower's wall meets the ground: a little in front of the middle, so that the whole tower covers its spot. */
export const FOOT = 2.6;

// ---------- painting: soft light from the left, a thin bright edge inside a dark line ----------

const spread = (g, [x, y, w, h], color, { round = false, light = 0.3, dark = 0.5 }) => {
  const f = round ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(x, y, x + w * 0.7, y + h);
  const stops = round ? [[0, darker(color, 0.12)], [0.24, lighter(color, light)], [0.55, color], [1, darker(color, dark)]] : [[0, lighter(color, light)], [0.45, color], [1, darker(color, dark)]];
  for (const [at, c] of stops) f.addColorStop(at, c);
  return f;
};
/** One solid part. `edge` is how wide the bright edge at its upper left is, `w` how thick the dark line around it. */
export function part(g, pts, color, o = {}) {
  const { edge = 0.38, w = 0.5, shine = 0.6 } = o;
  const xs = pts.flatMap((p) => p.filter((_, i) => i % 2 === 0));
  const ys = pts.flatMap((p) => p.filter((_, i) => i % 2));
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  const path = shape(...pts);
  ink(g, path, lighter(color, shine), w);
  g.save(); g.clip(path); g.translate(edge, edge * 0.9); g.fillStyle = spread(g, box, color, o); g.fill(path); g.restore();
  return path;
}
export const oval = (x, y, rx, ry = rx, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]);
export const curve = ([ax, ay], [cx, cy], [bx, by], n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]; });
/** The outline of a thick line; `wide(t)` is half its width at `t` from 0 to 1. */
export function limbOf(points, wide) {
  const n = points.length - 1;
  const sides = points.map(([x, y], i) => {
    const [[ax, ay], [bx, by]] = [points[Math.max(0, i - 1)], points[Math.min(n, i + 1)]];
    const k = wide(i / n) / (Math.hypot(bx - ax, by - ay) || 1);
    return [[x + (by - ay) * k, y - (bx - ax) * k], [x - (by - ay) * k, y + (bx - ax) * k]];
  });
  return [...sides.map((s) => s[0]), ...sides.map((s) => s[1]).reverse()];
}
/** The way from `a` over a bent elbow or knee to `b`. */
export const bent = (a, e, b, round = 0.45) => {
  const near = (p) => [e[0] + (p[0] - e[0]) * round, e[1] + (p[1] - e[1]) * round];
  return [a, ...curve(near(a), e, near(b), 8), b];
};
/** Draws something that grows out of what is there already: invisible at `from`, solid at `to`, or with two numbers for `to` invisible up to the first distance from `from` and solid from the second. `box` is [left, top, right, bottom] around it. */
export function rooted(g, box, from, to, draw, around = false) {
  const m = g.getTransform();
  const at = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const [x, y] = [0, 1].map((k) => Math.floor(Math.min(...at.map((p) => p[k]))) - 1);
  const layer = Object.assign(document.createElement('canvas'), { width: Math.ceil(Math.max(...at.map((p) => p[0])) - x) + 2, height: Math.ceil(Math.max(...at.map((p) => p[1])) - y) + 2 });
  const l = layer.getContext('2d');
  l.setTransform(m.a, m.b, m.c, m.d, m.e - x, m.f - y);
  draw(l);
  const fade = around ? l.createRadialGradient(...from, to[0], ...from, to[1]) : l.createLinearGradient(...from, ...to);
  fade.addColorStop(0.1, '#000');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  l.globalCompositeOperation = 'destination-out';
  l.fillStyle = fade;
  l.fillRect(box[0] - 2, box[1] - 2, box[2] - box[0] + 4, box[3] - box[1] + 4);
  g.save();
  g.resetTransform();
  g.drawImage(layer, x, y);
  g.restore();
}
/** An arm, a leg or a neck in one piece, round at its bends and ends. `wide(t)` is half its width at `t` from 0 to 1; over its first `root` units it grows out of the body behind it. `grain` is how close its discs lie: less for very thin ones. `like` is the box [left, top, width, height] of that body: with it the light falls on both as on one piece. */
export function limb(g, points, wide, color, o = {}) {
  const { w = 0.75, edge = 0.6, shine = 0.6, root = 0, inside, grain = 0.3, like } = o;
  const steps = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  const long = steps.reduce((a, b) => a + b, 0) || 1;
  const discs = [];
  let gone = 0;
  steps.forEach((d, i) => {
    const n = Math.max(1, Math.ceil(d / grain));
    for (let k = 0; k <= n; k++) { const q = k / n; discs.push([points[i][0] + (points[i + 1][0] - points[i][0]) * q, points[i][1] + (points[i + 1][1] - points[i][1]) * q, wide((gone + d * q) / long)]); }
    gone += d;
  });
  const blob = (more) => { const p = new Path2D(); for (const [x, y, r] of discs) { const k = Math.max(0.05, r + more); p.moveTo(x + k, y); p.arc(x, y, k, 0, Math.PI * 2); } return p; };
  const box = [Math.min(...discs.map(([x, , r]) => x - r)), Math.min(...discs.map(([, y, r]) => y - r)), Math.max(...discs.map(([x, , r]) => x + r)), Math.max(...discs.map(([, y, r]) => y + r))];
  const paint = (h) => {
    h.fillStyle = INK; h.fill(blob(w / 2));
    const body = blob(-w / 2);
    h.save(); h.clip(body); h.fillStyle = lighter(color, shine); h.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
    h.save(); h.translate(edge, edge * 0.9); h.fillStyle = spread(h, like ?? [box[0], box[1], box[2] - box[0], box[3] - box[1]], color, o); h.fill(blob(0)); h.restore();
    inside?.(h); h.restore();
  };
  if (!root) { paint(g); return; }
  rooted(g, [box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1], points[0], [wide(0) + w / 2, wide(0) + w / 2 + root * 0.7], paint, true);
}
export const rivet = (g, x, y, r = 0.48, color = '#4d5464') => { ink(g, ellipse(x, y, r), color, 0.16); g.fillStyle = '#e9eef6'; g.fill(ellipse(x - r * 0.3, y - r * 0.35, r * 0.42)); };
export const dim = (color, u) => (u < 0 ? lighter(color, Math.max(0, 0.26 - Math.abs(u + 0.5) * 0.45)) : darker(color, u * 0.46)); // as `u` runs over a round wall
export const soft = (g, x, y, rx, ry, k = 0.4) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); f.addColorStop(0.35, `rgba(24,14,18,${k})`); f.addColorStop(1, 'rgba(24,14,18,0)'); g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };

/** Where the little movements of crews and flames are, from -1 to 1; 0 is standing still. Set by `newTower` while it paints. */
export const beat = { v: 0 };

// ---------- round walls ----------

/** A point on the front of a round wall `t`: `u` from -1 (left edge) to 1, `v` from 0 (foot) to 1 (top). */
export const on = ({ foot, top, h, x = 0, y = FOOT }, u, v) => { const r = foot + (top - foot) * v; return [x + u * r, y - v * h + Math.sqrt(Math.max(0, 1 - u * u)) * r * FLAT]; };
/** The front of a round wall from left to right, as `u` for `on`. */
export const TURN = Array.from({ length: 17 }, (_, i) => Math.sin(-Math.PI / 2 + (i / 16) * Math.PI));
const belt = (t, a, b) => [...TURN.map((u) => on(t, u, a)), ...[...TURN].reverse().map((u) => on(t, u, b))];
export const wall = (g, t, a, b, color, o) => part(g, belt(t, a, b), color, { round: true, edge: 0.3, ...o });
export const wider = (t, k) => ({ ...t, foot: t.foot + k, top: t.top + k });
export function band(g, t, a, b, color, studs = 0, o = {}) { // a hoop around the wall, a little proud of it
  const q = wider(t, 0.45);
  wall(g, q, a, b, color, { shine: 0.75, ...o });
  for (let i = 0; i < studs; i++) rivet(g, ...on(q, Math.sin(-1.2 + (i / (studs - 1)) * 2.4), (a + b) / 2), 0.46, darker(color, 0.25));
}
export function planks(g, t, a, b, color, n, seed = 1) { // boards with their grain, gaps and nails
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
export function stones(g, t, a, b, color, rows, seed = 1) { // field stones, each with its own tone and a lit edge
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
export function plating(g, t, a, b, color, n, seed = 1) { // sheets of metal, riveted, a scratch here and there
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
export function deck(g, t, rim, floor, thick = 0.16) {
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
export function crown(g, t, color, front, n = 9, cap = null) {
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
export function earth(g, seed) {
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

// ---------- ice, crystal and claws ----------

/** Tones of a cut stone: its outline, then dark, middle and light faces, its tip, and what shows between them. */
export const ICE = ['#1f4a72', '#4a94c8', '#8ad2f2', '#d6f4fd', '#f4fdff', '#5cb4e2'];
export const GLASS = ['#3a1f66', '#7a4fc0', '#b48af0', '#e6d4ff', '#fbf6ff', '#9a6ad8'];
export const PINK = ['#4a1444', '#a03a8c', '#ee5cc0', '#ffb8ea', '#ffe6f8', '#f060c4'];
/** A pointed piece of ice with three faces, its foot on x, y; `lean` is how far its point goes to the side, `tones` what it is made of. */
export function shard(g, x, y, w, long, lean, tones = ICE) {
  const [rim, dark, mid, light, white, base] = tones;
  const [px, py] = [x + lean, y - long];
  const [sx, sy] = [x + lean * 0.62, y - long * 0.66];
  const [l, m] = [w * 0.92, w * 0.3];
  ink(g, shape([x - w * 0.72, y], [sx - l, sy + 0.6], [px, py], [sx + l, sy], [x + w * 0.72, y], [x, y + w * 0.34]), base, 0.5, rim);
  const f = (color, ...q) => { g.fillStyle = color; g.fill(shape(...q)); };
  f(light, [x - w * 0.72, y], [sx - l, sy + 0.6], [sx - m, sy + 1.3], [x - w * 0.2, y + w * 0.3]);
  f(mid, [x - w * 0.2, y + w * 0.3], [sx - m, sy + 1.3], [sx + w * 0.5, sy + 0.9], [x + w * 0.4, y + w * 0.2]);
  f(dark, [x + w * 0.4, y + w * 0.2], [sx + w * 0.5, sy + 0.9], [sx + l, sy], [x + w * 0.72, y]);
  f(white, [px, py], [sx - l, sy + 0.6], [sx - m, sy + 1.3]); f(lighter(mid, 0.4), [px, py], [sx - m, sy + 1.3], [sx + w * 0.5, sy + 0.9]); f(lighter(dark, 0.18), [px, py], [sx + w * 0.5, sy + 0.9], [sx + l, sy]);
  line(g, [[x - w * 0.5, y - 0.4], [sx - l * 0.8, sy + 1.2]], 0.3, '#ffffff');
}
/** A finger of stone along `spine`: bones one on the other, and a claw of `nail` at the end. */
export function finger(g, spine, thick, c, nail) {
  const n = 4;
  const last = spine.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.round((i / n) * last), Math.round(((i + 1) / n) * last)];
    const piece = spine.slice(a, b + 1);
    const [w0, w1] = [thick * (1 - (i / n) * 0.55), thick * (1 - ((i + 1) / n) * 0.55)];
    part(g, limbOf(piece, i < n - 1 ? (q) => (w0 + (w1 - w0) * q) * (0.86 + Math.sin(q * Math.PI) * 0.16) : (q) => w0 * (1 - q * 0.94)), i < n - 1 ? c : nail, { edge: 0.42, shine: i < n - 1 ? 0.5 : 0.8 });
    if (i < n - 1) { const [x, y] = piece[Math.floor(piece.length / 2)]; line(g, [[x - 0.7, y - 0.5], [x + 0.1, y + 0.1], [x - 0.2, y + 0.9]], 0.2, darker(c, 0.5)); }
  }
}

/** A painted flame, its foot on x, y; `k` is its size, `lean` how far its tip goes to the side. */
export function fire(g, x, y, k = 1, lean = 0) {
  lean += beat.v * k; k *= 1 + beat.v * 0.05;
  glow(g, x, y - 3 * k, 6 * k, '255,130,40', 0.6);
  const tongue = (q, color, w) => part(g, [[x - 2.3 * k * q, y - 0.6 * k], [x - 3 * k * q, y - 3.4 * k * q, x - 1.2 * k * q + lean * 0.4, y - 4.6 * k * q], [x - 0.6 * k * q + lean * 0.6, y - 5.8 * k * q, x + lean, y - 8.4 * k * q], [x + 1.1 * k * q + lean * 0.6, y - 5.4 * k * q, x + 1.4 * k * q + lean * 0.4, y - 4.6 * k * q], [x + 3 * k * q, y - 3 * k * q, x + 2.2 * k * q, y - 0.5 * k], [x, y + 0.9 * k * q, x - 2.3 * k * q, y - 0.6 * k]], color, { w, edge: 0.2 });
  tongue(1, '#f0562a', 0.42); tongue(0.66, '#ffa62e', 0.16); tongue(0.36, '#ffe58a', 0);
}
/** What tells the last level: a golden bowl of fire on each side of the foot. */
export function torches(g, x = 11.4, y = 6.4) {
  for (const s of [-1, 1]) {
    part(g, [[s * x - 0.6, y + 0.6], [s * x - 0.5, y - 2.4], [s * x + 0.5, y - 2.4], [s * x + 0.6, y + 0.6]], BRASS, { w: 0.4 });
    fire(g, s * x, y - 3, 0.48);
    part(g, [[s * x - 1.9, y - 3.6], [s * x + 1.9, y - 3.6], [s * x + 1.2, y - 1.9, s * x, y - 1.8], [s * x - 1.2, y - 1.9, s * x - 1.9, y - 3.6]], BRASS, { w: 0.4, edge: 0.3, shine: 0.85 });
  }
}

/** The guardhouse of the Barracks up to its roof: lit windows like eyes, a door like a mouth; `stone` is null for planks. Gives back the wall, for the roof. */
export function house(g, stone, rim, level) {
  const t = { foot: 9.8, top: 9.2, h: 8.8 };
  if (stone) stones(g, t, 0, 1, stone, 4, level + 7); else planks(g, t, 0, 1, '#a5713f', 13, 6);
  band(g, t, 0, 0.15, stone ? darker(stone, 0.35) : '#7a4f2e', stone ? 9 : 0);
  for (const s of [-1, 1]) { // the windows
    const [x, y] = on(t, s * 0.6, 0.4);
    glow(g, x, y, 3.4, '255,180,70', 0.55);
    part(g, [[x - 1.7, y + 1.5], [x - 1.7, y - 1.1], [x, y - 2.2, x + 1.7, y - 1.1], [x + 1.7, y + 1.5]], rim, { w: 0.4, edge: 0.25 });
    ink(g, shape([x - 1.1, y + 1], [x - 1.1, y - 0.9], [x, y - 1.6, x + 1.1, y - 0.9], [x + 1.1, y + 1]), '#ffc65a', 0.24); line(g, [[x, y - 1.4], [x, y + 1]], 0.34, '#4a2c20'); line(g, [[x - 1.1, y], [x + 1.1, y]], 0.34, '#4a2c20');
  }
  { // the door
    const y = 7.2;
    part(g, [[-3.4, y], [-3.4, 2.8], [-3, 0.6, 0, 0.4], [3, 0.6, 3.4, 2.8], [3.4, y]], stone ? darker(stone, 0.15) : '#7c5030', { w: 0.46 });
    ink(g, shape([-2.4, y], [-2.4, 3], [-2.1, 1.3, 0, 1.2], [2.1, 1.3, 2.4, 3], [2.4, y]), '#4e2f1f', 0.36);
    for (const x of [-1.55, -0.5, 0.55, 1.6]) { line(g, [[x, 2], [x, y - 0.3]], 0.55, '#7d4f2e'); line(g, [[x - 0.3, 2.2], [x - 0.3, y - 0.4]], 0.16, '#a8713f'); }
    for (const v of [3.4, 5.9]) line(g, [[-2.3, v], [2.3, v]], 0.6, IRON);
    rivet(g, 1.3, 4.7, 0.5, BRASS);
  }
  return t;
}
