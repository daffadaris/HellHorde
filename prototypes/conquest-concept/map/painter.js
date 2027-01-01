// PROTOTYPE - NOT FOR PRODUCTION
// Paints the map of layout.js from straight above: the land, its water and everything on it that never moves. Twice: as hell keeps it, and healed.
import { INK, darker, ellipse, fbm, hash, ink, lighter, line, noise, rect, shape } from '../../../js/paint.js';
import { HOUSES, TOWER, barrel, boat, charred, cottage, gateLeaf, heart, leafy, pillars, remains, shrub, stoneheap, townSight, wallPiece, wallTower } from './forms.js';
import { STONE, cast, toward } from './look.js';
import { broad, SPAN } from './forms.js';
import * as field from './scene.js';
import { BIG, MAP1, LAND1 as M } from './layout.js';

// Everything here is in the measure of the land, BIG times that of the battle. ROADS, WATER and GATE_TOWER are in the measure of the battle.
const nearest = (x, y) => field.nearest(x / BIG, y / BIG);
const puffs = (hidden) => field.puffs(hidden).map(([x, y, r]) => [x * BIG, y * BIG, r]);

const GREEN = { grass: '#96b437', dark: '#86a42f', pale: '#a6c246', speck: '#728f28', tuft: '#5d7d20', bank: '#6a8a22', lip: '#b9d45a', sand: '#dfca94', sandDark: '#d0b87d', sandPale: '#ead9ab', rim: '#b39a62', rock: '#93806a', rockDark: '#6f5d4c', rockPale: '#b8a58c', top: '#a0be42', topDark: '#90ae38', line: '#33261b', trail: '#e2c78c', trailDark: '#c5a264', trailRim: '#7d5a30', trailPale: '#eed9a8', sea: '#4fb0b8', seaDeep: '#3a93a6', seaFar: '#2d7a92', shallow: '#86cfc8', foam: '#e6f5ea', wet: '#c2a970' };
const ASH = { grass: '#5e565b', dark: '#544c52', pale: '#686066', speck: '#474046', tuft: '#3c353b', bank: '#3f373e', lip: '#776d74', sand: '#786b67', sandDark: '#6b5f5c', sandPale: '#857873', rim: '#4e4447', rock: '#4b424a', rockDark: '#352d35', rockPale: '#6b6068', top: '#675f65', topDark: '#5b5359', line: '#1c1418', trail: '#8b7d79', trailDark: '#6f6260', trailRim: '#2a2024', trailPale: '#9a8c87', sea: '#5c5a35', seaDeep: '#4c4c2e', seaFar: '#403f28', shallow: '#777640', foam: '#a3a552', wet: '#5a4f4c' };

/** Points of a round line through `pts`, every few steps, with the small bends of something nobody drew with a ruler. */
export function bendy(pts, closed, amp = 3, size = 20) {
  const [n, out] = [pts.length, []];
  const p = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const parts = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3));
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      const q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      const [x, y] = [q(0), q(1)];
      out.push([x + (fbm(x + 300, y + 90, size) - 0.5) * amp * 3, y + (fbm(x + 40, y + 700, size) - 0.5) * amp * 3]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
const path = (pts, closed = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (closed) p.closePath(); return p; };
const moved = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
const ribbon = (pts, width) => { // a band along a line, never the same width for long
  const [l, r] = [[], []];
  pts.forEach(([x, y], i) => {
    const [a, b] = [pts[Math.max(0, i - 2)], pts[Math.min(pts.length - 1, i + 2)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    const [u, v] = [width * (0.78 + 0.44 * noise(i / 9, 3)), width * (0.78 + 0.44 * noise(i / 9, 60))];
    l.push([x + nx * u, y + ny * u]); r.push([x - nx * v, y - ny * v]);
  });
  return [...l, ...r.reverse()];
};
/** How far a point is from a line. */
export const gap = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))); d = Math.min(d, Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y)); } return d; };
export const within = (x, y, pts) => { let odd = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [[ax, ay], [bx, by]] = [pts[i], pts[j]]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; } return odd; };

const grown = (list) => list.map((l) => l.map(([x, y]) => [x * BIG, y * BIG]));
export const WATER = MAP1.rivers.map((r) => bendy(r, false, 1.6, 26));
export const RIVERS = grown(WATER);
export const HEIGHTS = M.heights.map((h) => bendy(h, true, 4.4, 17));
const SEA = bendy(M.sea, false, 3, 30);
export const ROADS = MAP1.trails.map((t) => bendy(t, false, 2.2, 30));
export const TRAILS = grown(ROADS);
/** The road over each bridge, as points around the middle of the bridge, without its small bends: the bridge follows it. */
export const SPANS = M.bridges.map(([x, y]) => {
  const [road, i] = TRAILS.flatMap((t) => t.map((p, n) => [t, n, Math.hypot(p[0] - x, p[1] - y)])).sort((a, b) => a[2] - b[2])[0];
  const calm = road.map((_, n) => { const near = road.slice(Math.max(0, n - 3), n + 4); return [near.reduce((sum, p) => sum + p[0], 0) / near.length - x, near.reduce((sum, p) => sum + p[1], 0) / near.length - y]; });
  return calm.slice(Math.max(0, i - 16), i + 17).filter(([u, v]) => Math.hypot(u, v) < SPAN.L + 16);
});
const TRACKS = M.tracks.map((t) => bendy(t, false, 1.2, 20));
export const WIDE = 15; // half the width of a road
/** How far up from its place an outpost and a gate of hell stand, so that the road runs past them. */
export const MOVED = { outpost: 0, gate: -4 };
const SQUARES = M.areas.map(({ outpost: [x, y] }) => bendy([[x - 44, y + 2], [x - 35, y - 27], [x, y - 36], [x + 35, y - 27], [x + 44, y + 2], [x + 37, y + 34], [x, y + 42], [x - 37, y + 34]], true, 1.4, 14).reverse());
const ENDS = M.gates.map(([x, y]) => Array.from({ length: 24 }, (_, i) => { const a = (-i / 24) * 6.2832; return [x + Math.cos(a) * 31, y + MOVED.gate + Math.sin(a) * 30]; }));
// Around every place for a tower the grass is worn away, down to the road.
const wound = (pts) => (pts.reduce((sum, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * y; }, 0) > 0 ? [...pts].reverse() : pts);
const CLEARINGS = M.spots.flatMap(([x, y]) => {
  let [best, d] = [null, 1e9]; for (const t of TRAILS) for (let i = 1; i < t.length; i++) { const l = Math.hypot(t[i][0] - x, t[i][1] - y); if (l < d) [best, d] = [[t[i], t[i - 1]], l]; }
  const [[u, v], [a, b]] = best; const l = Math.hypot(u - a, v - b) || 1; const [tx, ty] = [(u - a) / l, (v - b) / l]; const [mx, my] = [(x * 0.45 + u * 0.55), (y * 0.45 + v * 0.55)];
  return [wound(bendy([[x - 22, y], [x - 16, y - 15], [x + 1, y - 21], [x + 16, y - 15], [x + 22, y + 1], [x + 16, y + 15], [x, y + 22], [x - 16, y + 15]], true, 1.8, 11)),
    wound(bendy([[x - tx * 12, y - ty * 12], [mx - tx * 11, my - ty * 11], [u - tx * 18, v - ty * 18], [u + tx * 18, v + ty * 18], [mx + tx * 11, my + ty * 11], [x + tx * 12, y + ty * 12]], true, 0.8, 14))];
});
const DIGS = M.mines.map(([, x, y]) => wound(bendy([[x - 33, y + 1], [x - 25, y - 17], [x + 2, y - 23], [x + 27, y - 17], [x + 35, y + 2], [x + 27, y + 19], [x, y + 25], [x - 25, y + 19]], true, 1.8, 12))); // the river, which is painted later, cuts off what would lie in it
const YARDS = [...SQUARES, ...ENDS, ...CLEARINGS, ...DIGS]; // where a road widens
const HEADS = SPANS.flatMap((way, i) => [0, 1].map((e) => { const [x, y] = M.bridges[i]; const [u, v] = e ? way.at(-1) : way[0]; return Array.from({ length: 16 }, (_, k) => [x + u * 0.86 + Math.cos(k * 0.3927) * (broad(SPAN.L) + 1), y + v * 0.86 + Math.sin(k * 0.3927) * (broad(SPAN.L) + 1)]); })); // it is as wide as the bridge where it meets it
/** All roads, yards and paths as one piece of ground with round corners: painted, blurred, and its edge found again. */
function trodden() {
  const { x0, x1, y0, y1 } = M.painted; const [w, h] = [Math.ceil((x1 - x0) / 2), Math.ceil((y1 - y0) / 2)];
  const sheet = () => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  const [a, b] = [sheet(), sheet()]; a.setTransform(0.5, 0, 0, 0.5, -x0 / 2, -y0 / 2); a.fillStyle = '#fff';
  for (const p of [...TRAILS.map((t) => ribbon(t, WIDE)), ...TRACKS.map((t) => ribbon(t, 8.4)), ...YARDS, ...HEADS]) a.fill(path(p));
  b.filter = 'blur(3.2px)'; b.drawImage(a.canvas, 0, 0);
  const data = b.getImageData(0, 0, w, h).data; const at = (i, j) => data[(j * w + i) * 4 + 3] / 255;
  const next = new Map(); const spot = (i, j, u, v) => { const [p, q] = [at(i, j), at(u, v)]; const t = (0.5 - p) / (q - p); return [x0 + (i + 0.5 + (u - i) * t) * 2, y0 + (j + 0.5 + (v - j) * t) * 2]; };
  const name = (i, j, e) => (e === 0 ? `${i},${j}h` : e === 1 ? `${i + 1},${j}v` : e === 2 ? `${i},${j + 1}h` : `${i},${j}v`); const places = new Map();
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { // where the edge runs through each square of four dots
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; const inn = c.map(([u, v]) => at(u, v) > 0.5); const n = inn.filter(Boolean).length; if (!n || n === 4) continue;
    const outs = []; const ins = []; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; if (inn[e] === inn[f]) continue; const k = name(i, j, e); places.set(k, spot(...c[e], ...c[f])); (inn[e] ? outs : ins).push(k); }
    ins.forEach((k, m) => next.set(k, outs[m]));
  }
  const edges = []; while (next.size) { const ring = []; let k = next.keys().next().value; while (next.has(k)) { ring.push(places.get(k)); const n = next.get(k); next.delete(k); k = n; } edges.push(ring); }
  const size = (r) => Math.abs(r.reduce((sum, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return sum + x * v - u * y; }, 0) / 2);
  const rings = edges.filter((r) => size(r) > 420).map((r) => r.filter((_, i) => i % 2 === 0)); // no slivers of grass in between
  return { rings, inside: (x, y) => { const [i, j] = [Math.round((x - x0) / 2), Math.round((y - y0) / 2)]; return i < 0 || j < 0 || i >= w || j >= h ? 0 : at(i, j); } };
}
const WALL = [...M.town.wall, M.town.wall[0]];
const WAYS = M.town.streets.map((s) => bendy(s, false, 0.8, 30));
{ // the street to the gate goes on along the road, as far as under the bridge
  const [road, [gx], [bx, by]] = [TRAILS[0], M.town.wall[M.town.gate], M.bridges[0]]; const end = road.reduce((a, [x, y], i) => (Math.hypot(x - bx, y - by) < Math.hypot(road[a][0] - bx, road[a][1] - by) ? i : a), 0);
  WAYS[0] = [...road.slice(0, end).filter(([x]) => x > gx + 4).reverse(), ...WAYS[0].filter(([x]) => x < gx - 8)];
}
export const seaAt = (x) => { for (let i = 1; i < SEA.length; i++) if (SEA[i][0] >= x) return SEA[i][1]; return 430 * BIG; };
/** The room that things take up in the picture: how far to each side, up and down. */
export const ROOM = { outpost: [27, 27, 27], gold: [26, 15, 20], iron: [28, 18, 20], crystal: [27, 15, 20], spot: [18, 18, 19], gate: [28, 38, 23], bridge: [42, 28, 28] };
export const TAKEN = [...M.areas.map((a) => ['outpost', ...a.outpost]), ...M.mines, ...M.spots.map((s) => ['spot', ...s]), ...M.gates.map((s) => ['gate', ...s]), ...M.bridges.map((s) => ['bridge', ...s])];
// Where burnt land can meet green land. What stands there would be half burnt and half green, so nothing does.
let sides = null;
const split = (x, y, r) => {
  sides ??= [...M.areas.map((_, a) => { const p = puffs([a]); return (u, v) => p.some(([c, d, w]) => ((u - c) / (w + 12) / BIG) ** 2 + ((v - d) / (w + 10) / BIG) ** 2 < 1); }), (u, v) => nearest(u, v) !== 0 && gap(u, v, RIVERS[0]) < 65 * BIG];
  const box = [-1, 0, 1].flatMap((s) => [-1, 0, 1].map((o) => [x + s * (r + 2), y + o * (r + 2)]));
  return M.gates.some(([u, v]) => box.some(([a, b]) => ((a - u) / 74) ** 2 + ((b - v + 6) / 57) ** 2 < 1)) || sides.some((is) => { const n = box.filter((q) => is(...q)).length; return n > 0 && n < box.length; });
};
/** How far a point is from a box, 0 inside. */
const beside = (x, y, a, b, c, d) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
/** Room for something `r` wide to each side: away from water, roads, walls and every place the game uses. */
const free = (x, y, r) => !split(x, y, r) && y < seaAt(x) - 15 - r && !within(x, y, M.town.wall) && gap(x, y, WALL) > r + 20 && RIVERS.every((l) => gap(x, y, l) > r + 21) && TRAILS.every((l) => gap(x, y, l) > r + WIDE + 5) && TRACKS.every((l) => gap(x, y, l) > r + 15)
  && TAKEN.every(([kind, u, v]) => { const [w, up, down] = ROOM[kind]; return beside(x, y, u - w, v - up, u + w, v + down) > r + 5; })
  && M.farms.every(([[u, v], f]) => Math.hypot(u - x, v - y) > r + 20 && f.every(([a, b, w, d]) => beside(x, y, a, b, a + w, b + d) > r + 3)) && M.ruins.every(([u, v]) => Math.hypot(u - x, v - y) > r + 22);

// ---------- things that stand on the land ----------
const LEAVES = ['#558f2c', '#639c30', '#4a812b', '#74a336', '#8b9c35'];
const tree = (g, x, y, r, i) => leafy(g, x, y, r, i, LEAVES[Math.floor(hash(i, 8) * 4.4)]);
const stump = charred;
function farmhouse(g, x, y, burnt, i) {
  if (!burnt) { cottage(g, x, y, [0, 2, 1][i % 3], ['#c9573a', '#a86a3a', '#c79a4e'][i % 3], [0.1, -0.2, 0.3][i % 3]); return; }
  const box = (w, h) => [[x - w, y - h], [x + w * 0.5, y - h], [x + w, y - h * 0.6], [x + w, y + h], [x - w * 0.3, y + h], [x - w, y + h * 0.7]];
  cast(g, box(12, 9), 5); ink(g, shape(...box(12, 9)), '#6a5a58', 1); ink(g, shape(...box(9, 6)), '#2a1c20', 0.7); // the walls still stand, the roof fell in
  ink(g, ellipse(x + 1, y, 5, 3.4), '#c5361a', 0); ink(g, ellipse(x + 1, y, 2.8, 1.8), '#ff8b2b', 0);
  for (const [u, v, p, q] of [[-10, -4, 3, 1], [-4, 7, 2, -6], [4, 6, 10, -5], [-9, 4, -2, 2]]) { line(g, [[x + u, y + v], [x + p, y + q]], 2.4, C_LINE); line(g, [[x + u, y + v], [x + p, y + q]], 1.2, '#453538'); }
}
const C_LINE = ASH.line;

// ---------- the town ----------
const ROOFS = ['#c9573a', '#b0483a', '#4a78b8', '#c9573a', '#8a5a9c', '#a86a3a'];
function town(g, burnt) {
  const T = M.town;
  const [mx, my] = T.middle;
  const [west, east, north, south] = [Math.min(...T.wall.map((p) => p[0])), Math.max(...T.wall.map((p) => p[0])), Math.min(...T.wall.map((p) => p[1])), Math.max(...T.wall.map((p) => p[1]))];
  const [[ax, ay], [bx, by]] = [T.wall[T.gate], T.wall[T.gate + 1]];
  const yard = path(bendy([...T.wall.slice(0, T.gate + 1), ...T.wall.slice(T.gate + 1)], true, 1, 30)); // trodden bare in front of the gate too
  g.fillStyle = GREEN.grass; g.fill(yard);
  g.save(); g.clip(yard);
  const blob = (x, y, r, k) => bendy([[x - r, y], [x - r * 0.5, y - r * 0.84], [x + r * 0.55, y - r * 0.8], [x + r, y + r * 0.1], [x + r * 0.45, y + r * 0.88], [x - r * 0.6, y + r * 0.8]], true, k, 10);
  const spread = (n, seed, draw) => { for (let i = 0; i < n; i++) draw(west + hash(i, seed) * (east - west), north + hash(seed, i) * (south - north), i); };
  spread(200, 5, (x, y, i) => { g.fillStyle = i % 2 ? GREEN.dark : GREEN.pale; g.fill(path(blob(x, y, 8 + hash(i, 6) * 12, 3))); });
  g.lineJoin = g.lineCap = 'round'; // trodden earth along the streets and inside the wall
  for (const [c, w] of [[GREEN.bank, 4.6], [GREEN.lip, 3], [GREEN.bank, 1.7], [GREEN.trailRim, 0.9], [GREEN.trail, 0]]) { g.strokeStyle = g.fillStyle = c; for (const s of WAYS) { g.lineWidth = 31 + w * 2; g.stroke(path(s, false)); } g.fill(path(blob(mx, my, 50 + w, 3))); for (const [x, y] of T.ends) g.fill(path(blob(x, y, 27 + w, 2))); for (const [x, y] of T.spots) g.fill(path(blob(x, y, 27 + w, 2))); }
  spread(580, 1, (x, y, i) => { if (WAYS.some((w) => gap(x, y, w) < 13)) { g.fillStyle = i % 2 ? GREEN.trailPale : GREEN.trailDark; g.fill(ellipse(x, y, 2 + hash(i, 3) * 3, 1.4)); } });
  g.restore();
  { const out = WAYS[0].filter(([x]) => Math.abs(x - ax) < 26); g.lineCap = 'butt'; g.strokeStyle = GREEN.trail; g.lineWidth = 27; g.stroke(path(out, false)); } // no seam where the road goes in
  const stones = [STONE.wall, '#aca08f', STONE.pale, STONE.dark];
  // Cobbled streets from the gate to the square in the middle.
  const paved = (x, y) => Math.min(...WAYS.map((w) => gap(x, y, w)), Math.hypot(x - mx, y - my) - 20);
  g.lineJoin = g.lineCap = 'round';
  for (const [c, k] of [[INK, 1.2], ['#857a6c', 0]]) { g.strokeStyle = c; g.lineWidth = 17 + k * 2; for (const w of WAYS) g.stroke(path(w, false)); g.fillStyle = c; g.fill(ellipse(mx, my, 30 + k)); }
  const cobble = (x, y, k) => { const c = stones[Math.floor(hash(k, Math.round(x + y * 3)) * 4)]; g.fillStyle = c; g.fill(ellipse(x, y, 1.9, 1.5)); g.fillStyle = lighter(c, 0.24); g.fill(ellipse(x - 0.4, y - 0.4, 1.1, 0.75)); };
  for (let r = 29, j = 0; r > 4; r -= 3.5, j++) for (let n = Math.round((r * 6.2832) / 4.4), i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * 6.2832; cobble(mx + Math.cos(a) * r, my + Math.sin(a) * r, i); } // rings around the square
  for (const w of WAYS) { // rows that bend with the street
    let [k, left] = [0, 0]; for (let i = 1; i < w.length; i++) {
      const [[a, b], [c, d]] = [w[i - 1], w[i]]; const l = Math.hypot(c - a, d - b) || 1; const [ux, uy] = [(c - a) / l, (d - b) / l];
      for (; left < l; left += 2.2, k++) for (const v of k % 2 ? [-6.6, 0, 6.6] : [-3.3, 3.3]) { const [x, y] = [a + ux * left - uy * v + (hash(k, v + 9) - 0.5) * 0.9, b + uy * left + ux * v + (hash(v + 9, k) - 0.5) * 0.7]; if (Math.hypot(x - mx, y - my) > 31) cobble(x, y, k); }
      left -= l;
    }
  }
  for (let n = 0; n < SPANS.length; n++) for (const e of [-1, 1]) for (let i = 0; i < 120; i++) { // beyond the bridges the cobbles get fewer and fewer
    if (n === 0 && e < 0) continue; const [bx, by] = M.bridges[n]; const road = TRAILS[n === 1 ? 1 : 0]; const from = road.reduce((a, [x, y], k) => (Math.hypot(x - bx, y - by) < Math.hypot(road[a][0] - bx, road[a][1] - by) ? k : a), 0);
    const far = SPAN.L - 3 + hash(i, n + 90) ** 2.4 * 92; let [k, d] = [from, 0]; while (road[k + e] && d < far) { d += Math.hypot(road[k + e][0] - road[k][0], road[k + e][1] - road[k][1]); k += e; }
    const side = (hash(n + 91, i * 3 + e) - 0.5) * 25; const q = road[k - e]; const l = Math.hypot(road[k][0] - q[0], road[k][1] - q[1]) || 1; const [x, y] = [road[k][0] - ((road[k][1] - q[1]) / l) * side + (hash(i, 77) - 0.5) * 3, road[k][1] + ((road[k][0] - q[0]) / l) * side];
    const c = (burnt ? ['#776a6c', '#857679', '#6c6063', '#7d6f71'] : stones)[Math.floor(hash(i, n + 9) * 4)]; ink(g, ellipse(x, y, 2, 1.6), c, 0.5, burnt ? '#4a4048' : '#6f665a'); g.fillStyle = lighter(c, 0.24); g.fill(ellipse(x - 0.4, y - 0.4, 1.1, 0.75));
  }
  // Houses along the streets and around the square, each turned to the way it stands at.
  const corners = (x, y, w, h, a) => { const [c, q] = [Math.cos(a), Math.sin(a)]; return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]].map(([u, v]) => [x + u * w * c - v * h * q, y + u * w * q + v * h * c]); };
  const clearOf = (x, y, r, pts = [[x - r, y], [x + r, y], [x, y - r], [x, y + r]]) => pts.every(([u, v]) => within(u, v, T.wall) && gap(u, v, WALL) > 11 && paved(u, v) > 10.4) && T.wall.every(([u, v]) => pts.every(([p, q]) => Math.hypot(u - p, v - q) > 17))
    && T.spots.every(([u, v]) => pts.every(([p, q]) => Math.hypot(u - p, v - q) > 21)) && T.ends.every(([u, v]) => pts.every(([p, q]) => Math.hypot(u - p, v - q) > 17)) && pts.every(([p, q]) => Math.hypot(mx - p, my - q) > 26);
  const apart = (p, q) => { // two boxes that lie in any direction
    for (const o of [p, q]) for (const a of [o[4], o[4] + Math.PI / 2]) { const [c, d] = [Math.cos(a), Math.sin(a)]; const [s, t] = [p, q].map((m) => corners(...m).slice(0, 4).map(([u, v]) => u * c + v * d)); if (Math.max(...s) + 3.4 < Math.min(...t) || Math.max(...t) + 3.4 < Math.min(...s)) return true; }
    return false;
  };
  const along = (x, y) => { let [best, a] = [1e9, 0]; for (const w of [...WAYS, WALL]) for (let i = 1; i < w.length; i++) { const d = gap(x, y, [w[i - 1], w[i]]) + (w === WALL ? 12 : 0); if (d < best) [best, a] = [d, Math.atan2(w[i][1] - w[i - 1][1], w[i][0] - w[i - 1][0])]; } return a; };
  const places = []; for (let y = north; y < south; y += 4) for (let x = west; x < east; x += 4) for (const [k, [w, h]] of HOUSES.entries()) { const a = along(x, y) + (hash(x, y) > 0.7 ? Math.PI / 2 : 0); if (clearOf(x, y, 0, corners(x, y, w, h, a))) places.push([x, y, w, h, a, k]); }
  let best = []; // the fullest of a few tries
  for (let n = 0; n < 70; n++) { const list = []; for (const o of places.map((p, i) => [hash(i, n + 31), p]).sort((p, q) => p[0] - q[0]).map(([, p]) => p)) if (list.every((p) => Math.hypot(p[0] - o[0], p[1] - o[1]) > 34 || apart(o, p))) list.push(o); if (list.length > best.length) best = list; }
  const homes = best.sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx)); // round the heart, so that no two neighbors are alike
  const small = []; const low = []; const tall = [];
  for (let i = 0; i < 7000 && small.length < 300; i++) {
    const [x, y] = [west + hash(i, 41) * (east - west), north + hash(41, i) * (south - north)]; const kind = i % 5; const r = kind === 0 ? 8.4 : kind === 1 ? 3.2 : 4.4;
    if (!clearOf(x, y, r) || small.some(([u, v, q]) => Math.hypot(u - x, v - y) < r + q + 1.5) || homes.some((h) => !apart([x, y, r, r, h[4]], h))) continue;
    small.push([x, y, r]);
    if (kind === 0) tall.push(() => tree(g, x, y, 8.6, i)); else low.push(() => (kind === 1 ? barrel(g, x, y) : shrub(g, x, y, i)));
  }
  low.forEach((draw) => draw());
  T.ends.forEach(([x, y], i) => townSight(g, x, y, i));
  homes.forEach(([x, y, , , a, k], i) => cottage(g, x, y, k, k === 1 ? '#c79a4e' : ROOFS[i % ROOFS.length], a));
  heart(g, mx, my);
  tall.forEach((draw) => draw());
}
/** The tower of the wall on our side of the gate. */
export const GATE_TOWER = MAP1.town.wall[M.town.gate];
/** The wall of the town with its towers. Between the two beside the gate the road goes in, past two open wings. */
export function wall(g) {
  const { wall: C, gate } = M.town; const big = (i) => i === gate || i === (gate + 1) % C.length; const thick = (i) => TOWER[big(i) ? 1 : 0] - 1;
  C.forEach((a, i) => { const b = C[(i + 1) % C.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i !== gate) cast(g, [[a[0] - ((b[1] - a[1]) / l) * 6.5, a[1] + ((b[0] - a[0]) / l) * 6.5], [b[0] - ((b[1] - a[1]) / l) * 6.5, b[1] + ((b[0] - a[0]) / l) * 6.5], [b[0] + ((b[1] - a[1]) / l) * 6.5, b[1] - ((b[0] - a[0]) / l) * 6.5], [a[0] + ((b[1] - a[1]) / l) * 6.5, a[1] - ((b[0] - a[0]) / l) * 6.5]], 13); });
  C.forEach((a, i) => { if (i !== gate) wallPiece(g, a, C[(i + 1) % C.length], thick(i), thick((i + 1) % C.length)); });
  const [[ax, ay], [bx, by]] = [C[gate], C[(gate + 1) % C.length]].sort((p, q) => p[1] - q[1]); const stub = (by - ay) / 2 - 19; // what is left of the wall beside the gate
  for (const [p, q] of [[[ax, ay], [ax, ay + stub]], [[bx, by], [bx, by - stub]]]) { cast(g, [[p[0] - 6.5, p[1]], [p[0] + 6.5, p[1]], [q[0] + 6.5, q[1]], [q[0] - 6.5, q[1]]], 13); wallPiece(g, p, q, TOWER[1] - 1, 0); }
  gateLeaf(g, ax - 6, ay + stub - 1.5, Math.PI + 0.12); gateLeaf(g, bx - 6, by - stub + 1.5, Math.PI - 0.12);
  for (const y of [ay + stub, by - stub]) { const box = (r) => [[ax - r, y - r], [ax + r, y - r], [ax + r, y + r], [ax - r, y + r]]; cast(g, box(8), 13); ink(g, shape(...box(8)), STONE.wall, 1.2); ink(g, shape(...box(5)), STONE.pale, 0.6, STONE.dark); } // gateposts
  C.forEach(([x, y], i) => wallTower(g, x, y, big(i)));
}

// ---------- the land ----------
/** Paints the whole land on `g`, BIG times as large as the field. */
export function paintLand(g, burnt) {
  const C = burnt ? ASH : GREEN;
  const { x0, x1, y0, y1 } = M.painted;
  const fill = (p, c) => { g.fillStyle = c; g.fill(p); };
  const stroke = (p, w, c) => { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.stroke(p); };
  const patch = (x, y, r, c, k = 0.86) => fill(path(bendy([[x - r, y], [x - r * 0.5, y - r * k], [x + r * 0.6, y - r * k * 0.9], [x + r, y + r * 0.1], [x + r * 0.4, y + r * k], [x - r * 0.6, y + r * k * 0.8]], true, 3, 12)), c);
  fill(rect(x0, y0, x1 - x0, y1 - y0), C.grass);
  const scatter = (n, seed, draw) => { for (let i = 0; i < n; i++) draw(x0 + hash(i, seed) * (x1 - x0), y0 + hash(seed, i) * (y1 - y0), i); };
  scatter(950, 11, (x, y, i) => patch(x, y, 9 + hash(i, 5) * 24, fbm(x, y, 60) > 0.5 ? C.pale : C.dark));
  for (const s of M.sand) { const p = bendy(s, true, 6, 26); stroke(path(p), 7, C.dark); fill(path(p), C.sandDark); fill(path(bendy(s, true, 8.4, 24)), C.sand); }
  scatter(900, 31, (x, y, i) => { if (M.sand.some((s) => within(x, y, s))) patch(x, y, 5 + hash(i, 6) * 13, i % 5 === 0 ? C.grass : i % 2 ? C.sandPale : C.sandDark, 0.5); });
  const torn = [];
  if (burnt) for (let i = 0; i < 2000; i++) { // the ground is torn open in stars, and it burns below
    const [x, y] = [x0 + hash(i, 71) * (x1 - x0), y0 + hash(i, 72) * (y1 - y0)];
    if (!free(x, y, 17) || HEIGHTS.some((h) => within(x, y, h) || gap(x, y, [...h, h[0]]) < 30) || M.woods.some(([u, v, a, b]) => Math.abs(u - x) < a + 16 && Math.abs(v - y) < b + 14) || torn.some(([u, v]) => Math.hypot(u - x, v - y) < 46) || M.rocks.some(([u, v]) => Math.hypot(u - x, v - y) < 32) || Math.abs(x - M.view.x1) < 24 || Math.abs(y - M.view.y0) < 24) continue;
    torn.push([x, y]);
    const arms = Array.from({ length: 5 }, (_, n) => { let a = (n / 5) * 6.28 + hash(i, n) * 1.1; const pts = [[x, y, 3.6]]; for (let k = 0; k < 3; k++) { a += (hash(i * 9 + n, 80 + k) - 0.5) * 1.5; const l = 4 + hash(i + n, 90 + k) * 3; pts.push([pts[k][0] + Math.cos(a) * l, pts[k][1] + Math.sin(a) * l, 3.6 * [0.72, 0.42, 0.04][k]]); } return pts; });
    for (const [c, k, out] of [['#2a1c20', 1, 1.5], ['#c5361a', 1, 0], ['#ff8b2b', 0.55, 0], ['#ffd35a', 0.2, 0]]) for (const p of arms) { const [l, q] = [[], []]; p.forEach(([u, v, w], n) => { const o = p[Math.min(3, n + 1)]; const e = p[Math.max(0, n - 1)]; const d = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1; const h = (w * k) / 2 + out; l.push([u - ((o[1] - e[1]) / d) * h, v + ((o[0] - e[0]) / d) * h]); q.push([u + ((o[1] - e[1]) / d) * h, v - ((o[0] - e[0]) / d) * h]); }); fill(path([...l, ...q.reverse()]), c); }
  }
  scatter(11000, 41, (x, y, i) => { const sandy = M.sand.some((s) => within(x, y, s)); if (i % 3 === 0 && !sandy) { for (const u of [0, 1, 2, 3]) { const a = hash(i, 7) * 6 + u * 1.57; line(g, [[x, y], [x + Math.cos(a) * 1.9, y + Math.sin(a) * 1.9]], 0.55, C.tuft); } } else fill(ellipse(x, y, 0.7 + hash(i, 4) * 0.7, 0.6), sandy ? C.rim : C.speck); });
  if (!burnt) scatter(1100, 47, (x, y, i) => { if (!M.sand.some((s) => within(x, y, s))) fill(ellipse(x, y, 0.95), ['#f3ead0', '#e8c14a', '#d9694a'][i % 3]); });

  // Roads: trodden earth, wide enough for a crowd, sunk a little into the grass that hangs over their edge.
  const { rings, inside } = trodden();
  const earth = new Path2D(); for (const r of rings) earth.addPath(path(r));
  const lay = (w, c) => { stroke(earth, w * 2, c); };
  lay(7, C.bank); lay(5, C.lip); lay(3.4, C.bank); lay(1.5, C.trailRim); fill(earth, C.trailDark);
  g.save(); g.clip(earth); g.save(); g.translate(0, 2.6); fill(earth, C.trail); g.restore();
  scatter(11000, 61, (x, y, i) => { if (inside(x, y) < 0.9) return; if (i % 7 === 0) patch(x, y, 4 + hash(i, 2) * 6, i % 2 ? C.trailPale : C.trailDark, 0.36); else if (i % 7 < 3) { ink(g, ellipse(x, y, 1.1 + hash(i, 3) * 0.9, 0.8 + hash(i, 4) * 0.5), burnt ? '#a59792' : '#cbb48a', 0.35, C.trailRim); } else fill(ellipse(x, y, 0.8, 0.5), C.trailDark); });
  g.restore();
  for (const t of rings) for (let i = 0; i < t.length; i += 1) { // blades along the edge
    const [x, y] = [t[i][0] + (hash(i, 8) - 0.5) * 2, t[i][1] + (hash(8, i) - 0.5) * 1.4];
    if (hash(i, 12) < 0.3) continue;
    const r = 1.5 + hash(i, 9) * 1.5; const a = hash(i, 15) * 6.28; // tufts that hang over it
    for (const [c, k] of [[C.bank, 1], [C.lip, 0.6]]) { const p = []; for (let n = 0; n < 6; n++) { const q = a + n * 1.047; p.push([x - (1 - k) + Math.cos(q) * r * 1.35 * k, y - (1 - k) + Math.sin(q) * r * 1.35 * k], [x - (1 - k) + Math.cos(q + 0.52) * r * 0.7 * k, y - (1 - k) + Math.sin(q + 0.52) * r * 0.7 * k]); } fill(shape(...p), c); }
  }

  // Ploughed fields.
  for (const [, fields] of M.farms) for (const [x, y, w, h] of fields) {
    const box = path(bendy([[x, y], [x + w / 2, y - 1], [x + w, y], [x + w + 1, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x - 1, y + h / 2]], true, 0.5, 9));
    ink(g, box, burnt ? '#4a3f40' : '#a5794a', 1, C.line); g.save(); g.clip(box);
    for (let v = 2; v < h; v += 3.6) { line(g, [[x, y + v], [x + w, y + v]], 1, burnt ? '#372d30' : '#7f5a34'); for (let u = 2; u < w; u += 3.4) fill(ellipse(x + u, y + v - 1.2, 1.3, 1), burnt ? '#5f5254' : hash(u, v) > 0.35 ? '#8fae3a' : '#d8b545'); }
    g.restore();
  }

  // Water: sandy banks, then the river; and the sea with its beach.
  const wavy = (x, y, l, c) => fill(shape([x - l, y], [x - l * 0.4, y - 1.4, x, y - 0.4], [x + l * 0.5, y + 0.5, x + l, y - 0.4], [x + l * 0.4, y + 1.2, x, y + 0.4], [x - l * 0.4, y - 0.4, x - l, y]), c);
  const beach = (up, amp) => path([...moved(SEA, 0, -up).map(([x, y], i) => [x, y + (noise(i / 11, amp) - 0.5) * amp]), [x1 + 40, y1 + 40], [x0 - 40, y1 + 40]]);
  fill(beach(19, 12), C.sandDark); fill(beach(16, 11), C.sand);
  for (const r of RIVERS) { fill(path(ribbon(r, 21)), C.sandDark); fill(path(ribbon(r, 18.6)), C.sand); }
  for (const r of RIVERS) { const w = path(ribbon(r, 13.4)); stroke(w, 3, C.rim); fill(w, C.shallow); }
  fill(beach(4, 5), C.wet); fill(beach(0, 4), C.foam); fill(beach(-2.4, 4), C.shallow); fill(beach(-9, 9), C.sea); fill(beach(-26, 16), C.seaDeep); fill(beach(-52, 22), C.seaFar);
  const above = (down) => { g.save(); g.clip(path([...moved(SEA, 0, down), [x1 + 40, y0 - 40], [x0 - 40, y0 - 40]])); }; // the rivers pour out into the shallows
  above(13); for (const r of RIVERS) fill(path(ribbon(r, 11)), C.sea); g.restore();
  for (const r of RIVERS) { // the mouth opens like a bell, and the deep of the river runs out in a point
    const m = r.findIndex(([x, y]) => y > seaAt(x)); const [x, y] = r[m];
    fill(shape([x - 10, y - 16], [x - 11, y - 1, x - 20, y + 5], [x - 28, y + 9, x - 36, y + 11], [x, y + 13, x + 36, y + 11], [x + 28, y + 9, x + 20, y + 5], [x + 11, y - 1, x + 10, y - 16]), C.sea);
    const way = moved(r.slice(0, m - 2), 0.8, 0); const band = ribbon(way, 5); band.splice(way.length, 0, [x + 0.8, y + 5]); fill(path(band), C.seaDeep);
  }
  for (const r of RIVERS) for (let i = 0; i < r.length; i++) for (const k of [-1, 0, 1]) if (hash(i, k + 60) > 0.72 && r[i][1] < seaAt(r[i][0])) {
    const [x, y] = [r[i][0] + k * 6 + (hash(i, k) - 0.5) * 4, r[i][1]];
    if (!burnt) wavy(x, y, 2 + hash(i, 5) * 2, k ? C.foam : C.shallow);
    else if (hash(i, k + 5) > 0.45) { const s = 1.3 + hash(i, k + 2) * 1.6; ink(g, ellipse(x, y, s, s * 0.85), '#b9bb62', 0.7, '#2e2f1d'); fill(ellipse(x - s * 0.3, y - s * 0.35, s * 0.3, s * 0.25), '#eef0b0'); } else patch(x, y, 4 + hash(i, 9) * 4, '#8a8b43', 0.5);
  }
  scatter(900, 57, (x, y, i) => { if (y > seaAt(x) + 12) { if (burnt && i % 4 === 0) patch(x, y, 5 + hash(i, 9) * 8, '#77773f', 0.45); else wavy(x, y, 2.6 + hash(i, 5) * 4, y > seaAt(x) + 34 ? C.sea : C.shallow); } });
  for (const r of RIVERS) for (let i = 6; i < r.length; i += 1) for (const s of [-1, 1]) if (hash(i, s + 33) > 0.93 && r[i][1] < seaAt(r[i][0]) - 20 && M.bridges.every(([u, v]) => Math.hypot(u - r[i][0], v - r[i][1]) > 34)) ink(g, ellipse(r[i][0] + s * 14, r[i][1], 2.6 + hash(i, 2) * 2, 2.2), C.rockPale, 0.7, C.line);

  // Cliffs: high ground with walls of rock that fall away on every side.
  for (const h of HEIGHTS) {
    cast(g, h, 26); const turn = h.reduce((sum, [x, y], i) => { const [u, v] = h[(i + 1) % h.length]; return sum + x * v - u * y; }, 0) > 0 ? 1 : -1; // which side is out
    const out = h.map(([x, y], i) => { const [[a, b], [c, d]] = [h[(i + h.length - 2) % h.length], h[(i + 2) % h.length]]; const l = Math.hypot(c - a, d - b) || 1; return [((d - b) / l) * turn, (-(c - a) / l) * turn]; });
    const jag = h.map(([x, y], i) => { const far = 7 + hash(i >> 1, 7) * 6 + (i % 2) * 1.4; return [x + out[i][0] * far, y + out[i][1] * far]; });
    stroke(path(jag), 2.4, C.line); fill(path(jag), C.rockDark);
    for (let i = 0; i < h.length;) { // faces of rock, bright or dark by where they look
      const n = Math.min(h.length - i, 2 + Math.floor(hash(i, 9) * 3)); const k = (i + n) % h.length; const m = (i + (n >> 1)) % h.length; const c = toward(C.rock, out[m][0], out[m][1], 1.5);
      ink(g, shape(h[i], h[k], jag[k], jag[m], jag[i]), c, 0.7, C.line);
      const half = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; fill(shape(h[i], h[m], half(h[m], jag[m], 0.55), half(h[i], jag[i], 0.45)), lighter(c, 0.2)); line(g, [half(h[m], jag[m], 0.2), half(h[m], jag[m], 0.85)], 0.7, darker(c, 0.4));
      i += n;
    }
    const top = path(h); stroke(top, 2, C.line); fill(top, C.top);
    g.save(); g.clip(top);
    for (let i = 0; i < 110; i++) { const [cx, cy] = h[Math.floor(hash(i, 3) * h.length)]; patch(cx + (hash(i, 4) - 0.5) * 110, cy + (hash(4, i) - 0.5) * 80, 7 + hash(i, 6) * 12, i % 2 ? C.topDark : C.pale); }
    stroke(top, 7, C.rockPale); stroke(top, 4, C.rock); stroke(top, 1.6, C.rockPale);
    g.restore();
  }

  // Everything that stands, the low things first: a tree hides a stone, never the other way round.
  const things = []; const [LOW, MID, HIGH] = [0, 1, 2];
  const put = (z, draw) => things.push([z, draw]);
  const offCliff = (x, y, r) => HEIGHTS.every((h) => gap(x, y, [...h, h[0]]) > r + (within(x, y, h) ? 3 : 15));
  M.woods.forEach(([x, y, rx, ry, n], w) => { const grown = []; for (let i = 0; i < n * 9 && grown.length < n * 1.25; i++) { const [a, d, id] = [hash(i, w * 7 + 1) * 6.28, Math.sqrt(hash(i, w * 7 + 2)), w * 100 + i]; const [u, v] = [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry]; const r = 9 + hash(id, 6) * 4; if (grown.every(([a, b, q]) => Math.hypot(a - u, b - v) > (q + r) * 0.78) && free(u, v, r) && offCliff(u, v, r) && grown.push([u, v, r])) put(HIGH + r / 100, () => (burnt ? (i % 5 < 2 ? 0 : stump(g, u, v, r, id)) : tree(g, u, v, r, id))); } });
  let now = -1;
  const placed = []; // groups of things on the open land, none in the way of another
  const room = (x, y, r) => torn.every(([u, v]) => Math.hypot(u - x, v - y) > r + 17) && free(x, y, r) && offCliff(x, y, r) && M.woods.every(([u, v, a, b]) => beside(x, y, u - a, v - b, u + a, v + b) > r + 9) && placed.every(([u, v, q]) => Math.hypot(u - x, v - y) > r + q);
  const seat = (x, y, r, z, draw) => { if (!room(x, y, r)) return false; placed.push([x, y, r, now]); put(z, draw); return true; };
  if (burnt) for (let i = 0; i < 3000; i++) { const [x, y, kind] = [x0 + hash(i, 301) * (x1 - x0), y0 + hash(i, 302) * (y1 - y0), i % 3]; if (placed.some(([u, v, , mark]) => mark === 'bones' && Math.hypot(u - x, v - y) < 66)) continue; if (seat(x, y, kind === 0 ? 11 : 9, LOW, () => remains(g, x, y, kind, hash(i, 8) * 6.28))) placed.at(-1)[3] = 'bones'; }
  for (let i = 0; i < 2600; i++) {
    const [x, y] = [x0 + hash(i, 201) * (x1 - x0), y0 + hash(i, 202) * (y1 - y0)]; const n = 3 + Math.floor(hash(i, 9) * 4); now = i;
    if (!free(x, y, 6) || placed.some(([u, v, , group]) => group !== i && Math.hypot(u - x, v - y) < 34)) continue; // groups with open grass between them
    for (let k = 0; k < n; k++) { const [u, v, id] = [x + (hash(i, k + 20) - 0.5) * 44, y + (hash(k + 20, i) - 0.5) * 36, i * 7 + k]; const kind = (i + k * 3) % 6;
      if (kind < 2) { const r = 9 + hash(id, 6) * 3.4; seat(u, v, r, HIGH, () => (burnt ? stump : tree)(g, u, v, r, id)); } else if (kind < 4) seat(u, v, 5, LOW, () => shrub(g, u, v, id, burnt)); else if (kind === 4) seat(u, v, 7, LOW, () => stoneheap(g, u, v, id, burnt));
      else if (!burnt && free(u, v, 7)) for (let c = 0; c < 8; c++) { const [a, b] = [u + (hash(id, c) - 0.5) * 15, v + (hash(c, id) - 0.5) * 13]; put(LOW, () => { for (let q = 0; q < 5; q++) ink(g, ellipse(a + Math.cos(q * 1.257) * 0.95, b + Math.sin(q * 1.257) * 0.95, 0.75), ['#fff3e0', '#f2c33c', '#e8694a', '#d98ae0'][id % 4], 0.28, '#5a4420'); fill(ellipse(a, b, 0.6), '#e8a020'); }); } }
  }
  M.farms.forEach(([[x, y]], i) => put(MID, () => farmhouse(g, x, y, burnt, i)));
  M.ruins.forEach(([x, y], i) => put(MID, () => pillars(g, x, y, i)));
  M.rocks.filter(([x, y]) => free(x, y, 9) && offCliff(x, y, 9)).forEach(([x, y]) => put(LOW, () => stoneheap(g, x, y, 1, burnt, 1.3)));
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());

  town(g, burnt); wall(g);
  { // the pier below the town
    const [x, y] = M.pier; cast(g, [[x - 7.6, y], [x + 7.6, y], [x + 7.6, y + 34], [x - 7.6, y + 34]], 5);
    for (let v = 0; v < 34; v += 3.4) ink(g, rect(x - 7.6, y + v, 15.2, 3, 0.4), hash(v, 3) > 0.5 ? '#c08a50' : '#ab7540', 0.5, '#33261b');
    for (const v of [1, 17, 33]) for (const s of [-1, 1]) ink(g, ellipse(x + s * 7.6, y + v, 1.7), '#8a5f3c', 0.7, '#33261b');
    boat(g, x + 21, y + 20, 1.35); boat(g, x - 23, y + 24, 1.9); boat(g, x + 58, y + 36, 0.2);
  }
}
