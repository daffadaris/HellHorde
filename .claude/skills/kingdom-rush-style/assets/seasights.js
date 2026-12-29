// Sights out at sea on both maps: a coral reef with its fish, and the lighthouse with its turning light. Solid and seen from above at a slant like the boats.
import { darker, ellipse, glow, hash, ink, lighter, line, strand } from './paint.js';
import { LINE, loft, poly, solid, view } from './solids.js';

const ring = (h, w, d, n, rough = 0, seed = 1, turn = 0) => Array.from({ length: n }, (_, j) => { const a = ((j + turn) / n) * Math.PI * 2; const k = 1 + (hash(j * 13, seed) - 0.5) * rough; return [Math.cos(a) * w * k, h, Math.sin(a) * d * k]; });
const blob = (x, y, w, h, n, rough, seed) => { // a soft uneven patch
  const at = (j) => { const a = (j / n) * Math.PI * 2; const k = 1 + (hash(((j % n) + n) % n, seed) - 0.5) * rough; return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]; };
  const mid = (j) => { const [a, b] = [at(j), at(j + 1)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const p = new Path2D();
  p.moveTo(...mid(0));
  for (let j = 1; j <= n; j++) p.quadraticCurveTo(...at(j), ...mid(j));
  p.closePath();
  return p;
};

// ---------- the reef ----------

const foot = (g, x, y, w) => { g.fillStyle = 'rgba(16,110,126,.42)'; g.fill(ellipse(x + w * 0.16, y + 0.4, w * 1.1, w * 0.36)); };
function staghorn(g, x, y, s, color) { // branches with white tips
  foot(g, x, y, 6 * s);
  const arms = [];
  for (const [u, v, forks] of [[-7, -7, 1], [7.4, -7.4, 0], [-3.4, -11, 1], [3.6, -11.6, 1], [0.2, -9, 0]]) {
    const [a, b] = [[x + u * s * 0.42, y + v * s * 0.62], [x + u * s, y + v * s]];
    arms.push([[x + u * 0.12 * s, y], a, b]);
    if (forks) arms.push([a, [a[0] + Math.sign(u) * 1.7 * s, a[1] - 1.4 * s], [a[0] + Math.sign(u) * 3.4 * s, a[1] - 4.4 * s]]);
  }
  for (const a of arms) ink(g, strand(a, 2.6 * s, 1.5 * s), color, 1.3, LINE);
  for (const a of arms) { g.fillStyle = color; g.fill(strand(a, 2.6 * s, 1.5 * s)); line(g, a.map(([u, v]) => [u - 0.4 * s, v]), 0.6 * s, lighter(color, 0.4)); g.fillStyle = '#fff6ea'; g.fill(ellipse(a[2][0], a[2][1], 1.1 * s)); }
}
function brain(g, x, y, r, color) { // a dome with winding grooves
  foot(g, x, y, r);
  const V = view(x, y, 0.3);
  const at = (a, up) => V.at([Math.cos(a) * Math.cos(up) * r, Math.sin(up) * r * 0.92, Math.sin(a) * Math.cos(up) * r]);
  solid(g, V, loft([0, 0.25, 0.55, 0.85, 1.15, 1.45].map((u) => ring(Math.sin(u) * r * 0.92, Math.cos(u) * r, Math.cos(u) * r, 20)), true), color, 1);
  for (let i = 0; i < 4; i++) line(g, Array.from({ length: 15 }, (_, j) => at(0.25 + j * 0.19, 0.2 + i * 0.3 + Math.sin(j * 1.9 + i * 2) * 0.1)).filter((_, j) => i < 3 || (j > 3 && j < 12)), Math.max(0.5, r * 0.09), darker(color, 0.4));
}
function table(g, x, y, w, color, tiers = 3) { // lobed shelves one above another, each with a pale rim
  foot(g, x, y, w * 0.8);
  const shelf = (u, v, r, seed) => {
    const edge = (q, down) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; const k = q * (1 + Math.sin(a * 7 + seed) * 0.11 + Math.sin(a * 3 + seed * 2) * 0.08); return [u + Math.cos(a) * r * k, v + down + Math.sin(a) * r * 0.42 * k]; });
    ink(g, poly(edge(0.94, w * 0.17)), darker(color, 0.42), 0.8, LINE);
    ink(g, poly(edge(1, 0)), lighter(color, 0.62), 0.8, LINE);
    g.fillStyle = color; g.fill(poly(edge(0.84, 0)));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.2; line(g, [[u + Math.cos(a) * r * 0.24, v + Math.sin(a) * r * 0.1], [u + Math.cos(a) * r * 0.66, v + Math.sin(a) * r * 0.28]], 0.5, darker(color, 0.24)); }
  };
  [[0, 0, 1, 1], [-0.34, -0.36, 0.72, 4], [0.24, -0.66, 0.5, 2]].slice(0, tiers).forEach(([u, v, r, seed]) => shelf(x + u * w, y - w * 0.24 + v * w, r * w, seed));
}
function cups(g, x, y, s, color) { // a heap of round cups
  foot(g, x, y, 5 * s);
  for (const [u, v, r] of [[-1.6, -5, 2], [1.8, -4.8, 2.2], [-3.8, -2.4, 2.3], [0, -3, 2.6], [3.9, -2, 2.2], [-1.8, -0.8, 2.1], [2, -0.4, 2]]) { ink(g, ellipse(x + u * s, y + v * s, r * s, r * s * 0.9), color, 0.8, LINE); g.fillStyle = lighter(color, 0.45); g.fill(ellipse(x + (u - 0.4) * s, y + (v - 0.5) * s, r * s * 0.55, r * s * 0.42)); g.fillStyle = darker(color, 0.45); g.fill(ellipse(x + u * s, y + (v - 0.2) * s, r * s * 0.26, r * s * 0.2)); }
}
function fan(g, x, y, s, color) { // spread like a hand, across the current
  foot(g, x, y, 5 * s);
  const rim = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.08 + (i / 12) * 0.84); const r = (i % 2 ? 11.4 : 10) * s; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.05]; });
  ink(g, poly([[x - 1.1 * s, y], ...rim, [x + 1.1 * s, y]]), color, 1.1, LINE);
  g.fillStyle = lighter(color, 0.3); g.fill(poly([[x, y - 1.6 * s], ...rim.slice(1, 7).map(([u, v]) => [x + (u - x) * 0.86, y + (v - y) * 0.86])]));
  for (const i of [2, 4, 6, 8, 10]) line(g, [[x, y - s], [x + (rim[i][0] - x) * 0.84, y + (rim[i][1] - y) * 0.84]], 0.8 * s, darker(color, 0.34));
}
/** A line that keeps `far` from the middles of the tiles `lands`, so it follows their coast: from the water at `from`, for `long`. `side` 1 or -1 says which way it goes. */
export function coastline(lands, from, far, long, side = 1) {
  const reach = (x, y) => { let [least, u, v] = [Infinity, 0, 0]; for (const [a, b] of lands) { const d = Math.hypot(x - a, y - b); if (d < least) [least, u, v] = [d, (x - a) / d, (y - b) / d]; } return [least, u, v]; };
  let [x, y] = from;
  const pts = [];
  for (let i = 0; i < long / 2; i++) {
    const [d, u, v] = reach(x, y);
    [x, y] = [x + u * (far - d) * 0.6 - v * 2 * side, y + v * (far - d) * 0.6 + u * 2 * side];
    pts.push([x, y]);
  }
  const mean = (i, o) => { const near = pts.slice(Math.max(0, i - 5), i + 6); return near.reduce((sum, q) => sum + q[o], 0) / near.length; };
  return pts.map((_, i) => [mean(i, 0), mean(i, 1)]).filter((_, i) => i % 2 === 0);
}
const PINK = '#ff6f91';
const CORALS = [ // [what, color, size, more]
  [staghorn, PINK, 0.66], [table, '#f4684a', 5.6], [brain, '#8fd13f', 3], [cups, '#a75bd8', 0.56], [staghorn, '#ffbe2e', 0.54], [table, '#1fa9bd', 5.4], [fan, '#a75bd8', 0.54], [brain, '#ffbe2e', 3.2],
  [cups, '#ff8f2a', 0.6], [staghorn, '#8fd13f', 0.48], [table, '#ff8f2a', 4.4, 2], [brain, '#1fa9bd', 2.8], [fan, PINK, 0.52], [cups, PINK, 0.44], [staghorn, '#ff8f2a', 0.6],
];

/** A reef along `spine` (points about 4 apart), `k` its size. It lies under water, broken by gaps; only a few rocks come out. `paint(g)` draws it once, `live(g, t)` what moves in and over it: fish as soft shapes seen from above, and light on the ripples. `side` 1 or -1 is where the open sea lies. `over(x, y)` tells if it lies there. */
export function reef(spine, k = 1, side = 1, gaps = [0.36, 0.71]) {
  const last = spine.length - 1;
  const out = (i, far) => { const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(last, i + 1)]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [spine[i][0] - ((b[1] - a[1]) / d) * far * side, spine[i][1] + ((b[0] - a[0]) / d) * far * side]; };
  const wide = spine.map((_, i) => { const t = i / last; const open = Math.min(1, ...gaps.map((o) => Math.abs(t - o) * last * 0.36), t * last * 0.3 + 0.3, (1 - t) * last * 0.3 + 0.3); return open < 0.3 ? 0 : (3 + hash(i, 3) * 3.4 + Math.sin(i * 0.9) * 1.1) * open * k; });
  const bank = (more, down = 0) => { const all = new Path2D(); wide.forEach((w, i) => { if (!w) return; const [x, y] = out(i, (hash(i, 7) - 0.5) * 4 * k); all.addPath(blob(x, y + down * k, w + more * k, (w + more * k) * 0.66, 9, 0.34, i + 3)); }); return all; };
  const [xs, ys] = [0, 1].map((o) => spine.map((p) => p[o]));
  const box = [Math.min(...xs) - 20 * k, Math.min(...ys) - 24 * k, Math.max(...xs) + 20 * k, Math.max(...ys) + 20 * k];

  function garden(g) { // the corals, as they stand on the bottom
    g.fillStyle = '#4c5a78'; g.fill(bank(-0.4, 2));
    g.fillStyle = '#8f83a6'; g.fill(bank(-1.2));
    const grow = [];
    wide.forEach((w, i) => { if (w > 1.6 * k) for (const far of w > 5 * k ? [-0.7, 0.55] : i % 3 ? [0] : []) grow.push([out(i, (far + (hash(i, 9) - 0.5) * 0.4) * w), CORALS[(grow.length * 4 + (i % 3)) % CORALS.length], 1.12 + hash(i, 5) * 0.34]); });
    grow.sort((a, b) => a[0][1] - b[0][1]).forEach(([[x, y], [draw, color, size, more], q]) => { g.save(); g.translate(x, y + 1.6 * k); g.scale(k * q, k * q); draw(g, 0, 0, size, color, more); g.restore(); });
  }
  return {
    spine,
    over: (x, y) => spine.some(([u, v]) => Math.hypot(u - x, v - y) < 14 * k), // is it in the way there?
    paint(g) {
      g.fillStyle = 'rgba(150,228,230,.42)'; g.fill(bank(7.4));
      g.fillStyle = 'rgba(134,230,222,.8)'; g.fill(bank(4.4));
      g.fillStyle = '#b9efdc'; g.fill(bank(1.9, 0.6));
      // Water lies over it.
      const sharp = Math.max(1, g.getTransform().a);
      const [w, h] = [box[2] - box[0], box[3] - box[1]];
      const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * sharp), height: Math.ceil(h * sharp) });
      const q = c.getContext('2d');
      q.setTransform(sharp, 0, 0, sharp, -box[0] * sharp, -box[1] * sharp);
      garden(q);
      q.globalCompositeOperation = 'source-atop';
      q.fillStyle = 'rgba(70,206,220,.17)'; q.fillRect(box[0], box[1], w, h);
      g.drawImage(c, box[0], box[1], c.width / sharp, c.height / sharp);
      for (const [at, r] of [[0.02, 2.8], [gaps[0] + 0.06, 2.3], [gaps[1] - 0.05, 2], [0.98, 2.5]]) {
        const [i, n] = [Math.round(at * last), Math.round(r * 9)];
        const [u, v] = out(i, 2.4 * k);
        g.fillStyle = '#e8fafa'; g.fill(blob(u, v + 0.8 * k, r * 1.8 * k, r * 0.95 * k, 9, 0.2, n));
        solid(g, view(u, v, n), loft([[-0.5, 1, 0], [r * 0.7, 0.9, 0.4], [r * 1.2, 0.5, 0]].map(([y, q2, turn]) => ring(y * k, r * q2 * k, r * q2 * 0.9 * k, 7, 0.24, n, turn))), '#8d8279', 0.8 * k);
      }
    },
    live(g, t) {
      const slide = (at) => { const i = Math.min(last - 1, Math.floor(at)); return [i, at - i]; };
      for (const [far, speed, many, size, color, from] of [[14, 1.5, 6, 1.2, 'rgba(14,86,116,.5)', 0], [-9.5, -1.1, 5, 0.95, 'rgba(14,96,122,.55)', 0.5]]) for (let n = 0; n < many; n++) { // one shoal outside, one in the quiet water behind the reef
        const at = ((((t * speed) / (4 * k) + from * last - Math.floor(n / 2) * 2.1 * k * Math.sign(speed) - (n % 2) * 0.9) % last) + last) % last;
        const [i, part] = slide(at);
        const off = (far + (n % 2 ? 2.2 : -1.8) + Math.sin(t * 0.5 + n) * 0.8) * k;
        const [a, b] = [out(i, off), out(i + 1, off)];
        const wag = Math.sin(t * 8 + n * 2) * 0.55;
        g.save();
        g.globalAlpha = Math.min(1, at / 3, (last - at) / 3); // they come out of the deep and go back into it
        g.translate(a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part);
        g.scale(size * k, size * 0.84 * k);
        g.rotate(Math.atan2((b[1] - a[1]) * Math.sign(speed), (b[0] - a[0]) * Math.sign(speed)));
        g.fillStyle = color;
        g.beginPath(); // nose, one side, the tail that swings, the other side, and two fins
        g.moveTo(3, 0); g.bezierCurveTo(1.6, -1.5, -0.8, -1.2, -2.2, wag * 0.4 - 0.25);
        g.lineTo(-4.2, wag - 1.3); g.lineTo(-3.5, wag); g.lineTo(-4.2, wag + 1.3); g.lineTo(-2.2, wag * 0.4 + 0.25);
        g.bezierCurveTo(-0.8, 1.2, 1.6, 1.5, 3, 0);
        g.moveTo(0.9, -1); g.lineTo(-0.6, -2.2); g.lineTo(-0.5, -1); g.moveTo(0.9, 1); g.lineTo(-0.5, 1); g.lineTo(-0.6, 2.2);
        g.fill();
        g.restore();
      }
      g.lineCap = 'round';
      g.lineWidth = 0.7 * k;
      for (let i = 0; i < 12; i++) {
        const u = (t * 0.2 + i * 0.37) % 1;
        const [[x, y], w] = [spine[Math.floor(hash(i, 2) * last)], (2.6 + (i % 3)) * k];
        const [px, py] = [x + (u * 5 - 2) * k, y + (-3 + (i % 3) * 2) * k];
        g.strokeStyle = `rgba(240,255,252,${(Math.sin(u * Math.PI) * 0.6).toFixed(3)})`;
        g.beginPath(); g.moveTo(px - w, py); g.quadraticCurveTo(px - w / 2, py - 1.3 * k, px, py); g.quadraticCurveTo(px + w / 2, py + 1.3 * k, px + w, py); g.stroke();
      }
      g.lineCap = 'butt';
    },
  };
}

// ---------- the lighthouse ----------

const LAMP = 41; // how high its light is
/** On a rock of its own. About 44 wide and 54 high over x, y. `dry` stands on land, `ruin` lost its top and its keeper. */
export function lighthouse(g, x, y, k = 1, { dry = false, ruin = false } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const V = view(0, 0, 0.3);
  if (dry) { g.fillStyle = 'rgba(28,12,20,.3)'; g.fill(ellipse(5, 3, 26, 11)); } else {
    g.fillStyle = 'rgba(214,244,245,.5)'; g.fill(blob(1, 2, 28, 13.4, 13, 0.16, 3));
    g.fillStyle = '#e8fafa'; g.fill(blob(1, 1.6, 24.4, 11.2, 13, 0.16, 3));
  }
  const stone = (u, z, r, h, color, seed) => { const W = view(...V.at([u, 0, z]), seed); solid(g, W, loft([ring(-1, r, r * 0.9, 7, 0.24, seed), ring(h * 0.6, r * 0.94, r * 0.84, 7, 0.24, seed, 0.4), ring(h, r * 0.6, r * 0.54, 7, 0.3, seed)]), color, 1.1); };
  stone(-15, -7, 5.4, 6, '#8d8279', 2);
  solid(g, V, loft([ring(-1, 20.6, 17, 11, 0.16, 5), ring(4, 19.4, 16, 11, 0.16, 5, 0.3), ring(6.4, 16.6, 13.6, 11, 0.16, 5, 0.2)]), '#988c80', 1.5);
  const lawn = Array.from({ length: 22 }, (_, j) => { const a = (j / 22) * Math.PI * 2; const q = 1 + (j % 2 ? 0.05 : -0.05); return V.at([Math.cos(a) * 14.6 * q, 6.6, Math.sin(a) * 11.6 * q]); });
  ink(g, poly(lawn), '#86b936', 0.9, '#3c6a14');
  // The keeper's house.
  const box = (u0, u1, z0, z1, h0, h1, color) => solid(g, V, loft([h0, h1].map((h) => [[u0, h, z0], [u0, h, z1], [u1, h, z1], [u1, h, z0]])), color, 1);
  if (!ruin) {
    box(4, 13, -4, 4, 6.4, 13, '#f3e8cf');
    solid(g, V, loft([[[3, 12.6, -5], [3, 12.6, 5], [3, 18, 0]], [[14, 12.6, -5], [14, 12.6, 5], [14, 18, 0]]]), '#3f78b8', 1);
    ink(g, poly([[6.6, 11.6, 4], [6.6, 8.8, 4], [9.2, 8.8, 4], [9.2, 11.6, 4]].map(V.at)), '#ffd35a', 0.8, LINE);
  }
  // The tower, in bands.
  const T = view(...V.at([-4.6, 6.4, 0]), 0.3);
  g.fillStyle = 'rgba(38,60,14,.4)'; g.fill(ellipse(-1, -3.4, 9.6, 3.4));
  const wide = (h) => 6.6 - (h / 30) * 2.4;
  const [lime, red] = ruin ? ['#d3c8b4', '#b5604f'] : ['#fbf1da', '#e04a34'];
  const front = (a, h, w, tall, color) => { const p = (d, e) => T.at([Math.cos(a + d) * wide(h + e), h + e, Math.sin(a + d) * wide(h + e)]); const q = w / wide(h); ink(g, poly([p(-q, 0), p(-q, tall * 0.7), p(-q * 0.6, tall), p(q * 0.6, tall), p(q, tall * 0.7), p(q, 0)]), color, 0.9, LINE); };
  if (ruin) { // broken off above the third band
    const edge = (h, r) => ring(h, wide(h) * r, wide(h) * r, 22).map(([u, , z], j) => [u, h + [0, 3.4, 1.4, 5.6, 2.2, 4, -1.4][j % 7], z]);
    solid(g, T, loft([ring(0, wide(0), wide(0), 22), edge(14, 1)], true), lime, 1.5);
    ink(g, poly(edge(14, 1).map(T.at)), '#5a4a4c', 1, LINE);
    for (const [from, to, color] of [[0, 5, lime], [5, 10, red]]) solid(g, T, loft([ring(from, wide(from), wide(from), 22), ring(to, wide(to), wide(to), 22)], true), color, 0.55);
    const wall = edge(14, 1).slice(0, 12); // the side towards us
    ink(g, poly([...wall, ...ring(10, wide(10), wide(10), 22).slice(0, 12).reverse()].map(T.at)), lime, 0.9, LINE);
    front(1.25, 0, 1.9, 6, '#241a1c'); line(g, [[1, 14], [2.6, 11], [1.4, 8.4], [3, 6.4]].map(([u, h]) => T.at([u, h, wide(h)])), 0.8, LINE);
    for (const [u, z, r, h, color, seed] of [[8, 2, 4.4, 5, lime, 3], [13, -3, 3, 3.4, red, 8], [4.6, 7, 2.6, 3, red, 9], [-14, 8, 3.4, 3.4, lime, 12]]) stone(u, z, r, h + 5, color, seed);
    g.restore();
    return;
  }
  solid(g, T, loft([ring(0, wide(0), wide(0), 22), ring(30, wide(30), wide(30), 22)], true), '#fbf1da', 1.5);
  for (let i = 0; i < 6; i++) solid(g, T, loft([ring(i * 5, wide(i * 5), wide(i * 5), 22), ring(i * 5 + 5, wide(i * 5 + 5), wide(i * 5 + 5), 22)], true), i % 2 ? lime : red, 0.55);
  front(1.25, 0, 1.9, 6, '#7a4526'); front(1.5, 11.4, 1.1, 3.2, '#4a2f3a'); front(1.1, 21, 1, 3, '#4a2f3a');
  solid(g, T, loft([ring(29.4, 5, 5, 18), ring(30.6, 6.8, 6.8, 18), ring(31.8, 6.8, 6.8, 18)], true), '#b9ab9c', 1); // the walk around the lamp
  solid(g, T, loft([ring(31.8, 3.6, 3.6, 8), ring(38, 3.6, 3.6, 8)]), '#ffe27a', 1.1);
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; if (T.near([Math.cos(a), 0, Math.sin(a)]) > 0) line(g, [T.at([Math.cos(a) * 3.6, 31.8, Math.sin(a) * 3.6]), T.at([Math.cos(a) * 3.6, 38, Math.sin(a) * 3.6])], 0.7, LINE); }
  const rail = Array.from({ length: 10 }, (_, j) => { const a = 0.02 + (j / 9) * 2.6; return [Math.cos(a) * 6.6, Math.sin(a) * 6.6]; });
  for (const [u, z] of rail) line(g, [T.at([u, 31.8, z]), T.at([u, 34.4, z])], 0.6, LINE);
  line(g, rail.map(([u, z]) => T.at([u, 34.4, z])), 0.9, LINE);
  solid(g, T, loft([ring(38, 4.9, 4.9, 18), ring(40.4, 3.8, 3.8, 18), ring(42.4, 1.8, 1.8, 18), ring(43, 0.6, 0.6, 18)], true), '#e04a34', 1.1);
  const [bx, by] = T.at([0, 44, 0]); ink(g, ellipse(bx, by, 1.2), '#ffd35a', 0.8, LINE);
  stone(-13, 10, 4.2, 4.4, '#a3968a', 4); stone(15, 11, 5, 5, '#8d8279', 6); stone(20, 4, 3, 3, '#a3968a', 7);
  g.restore();
}
/** Its light goes around over the sea, at the second t. */
export function beam(g, x, y, t, k = 1) {
  const [u, v] = [x - 4.4 * k, y - (LAMP - 4) * k];
  glow(g, u, v, 11 * k, '255,226,120', 0.4 + Math.sin(t * 2) * 0.08);
  for (const o of [0, Math.PI]) {
    const a = t * 0.6 + o;
    const at = (d, r) => [u + Math.cos(a + d) * r * k, v + Math.sin(a + d) * r * 0.46 * k];
    const strong = 0.35 + 0.65 * Math.abs(Math.cos(a)); // weaker when it looks at us or away, for then it crosses the tower
    const f = g.createLinearGradient(...at(0, 5), ...at(0, 78));
    f.addColorStop(0, `rgba(255,240,170,${0.62 * strong})`); f.addColorStop(0.5, `rgba(255,240,170,${0.24 * strong})`); f.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = f;
    g.fill(poly([at(-0.3, 5), at(-0.12, 80), at(0.12, 80), at(0.3, 5)]));
  }
}
export const both = (g) => { const bank = reef(Array.from({ length: 26 }, (_, i) => [-50 + i * 4, 22 + Math.sin(i * 0.4) * 7])); bank.paint(g); bank.live(g, 9); lighthouse(g, 0, -20); beam(g, 0, -20, 0.9); }; // side by side, to look at
