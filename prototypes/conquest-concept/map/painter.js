// PROTOTYPE - NOT FOR PRODUCTION
// Paints the map of layout.js: the land, its water and everything on it that never moves. Twice: as hell keeps it, and healed.
import { cel, ellipse, fbm, hash, ink, lighter, line, noise, rect, rock, shadow, shape } from '../../../js/paint.js';
import { barrel, charred, cottage, gateLeaf, heart, leafy, pillars, raiseWall, remains, shrub, stoneheap, TOWER, townSight, wallPiece, wallTower } from './forms.js';
import { STONE } from './look.js';
import { nearest, puffs } from './scene.js';
import { LINE } from '../../../js/solids.js';
import { MAP1 as M } from './layout.js';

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

export const RIVERS = M.rivers.map((r) => bendy(r, false, 1.6, 26));
export const HEIGHTS = M.heights.map((h) => bendy(h, true, 4.4, 17));
const SEA = bendy(M.sea, false, 3, 30);
export const TRAILS = M.trails.map((t) => bendy(t, false, 2.2, 30));
const WIDE = 12; // half the width of a road
const SQUARES = M.areas.map(({ outpost: [x, y] }) => bendy([[x - 45, y + 6], [x - 30, y - 15], [x, y - 22], [x + 30, y - 15], [x + 45, y + 6], [x + 32, y + 27], [x, y + 34], [x - 32, y + 27]], true, 1.4, 14).reverse());
const ENDS = M.gates.map(([x, y]) => Array.from({ length: 24 }, (_, i) => { const a = (-i / 24) * 6.2832; return [x + Math.cos(a) * 29, y + 2 + Math.sin(a) * 18]; }));
// Around every place for a tower the grass is worn away, down to the road.
const wound = (pts) => (pts.reduce((sum, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * y; }, 0) > 0 ? [...pts].reverse() : pts);
const CLEARINGS = M.spots.flatMap(([x, y]) => {
  let [best, d] = [null, 1e9]; for (const t of TRAILS) for (let i = 1; i < t.length; i++) { const l = Math.hypot(t[i][0] - x, t[i][1] - y); if (l < d) [best, d] = [[t[i], t[i - 1]], l]; }
  const [[u, v], [a, b]] = best; const l = Math.hypot(u - a, v - b) || 1; const [tx, ty] = [(u - a) / l, (v - b) / l]; const [mx, my] = [(x * 0.45 + u * 0.55), (y * 0.45 + v * 0.55)];
  return [wound(bendy([[x - 22, y], [x - 13, y - 12], [x + 1, y - 15], [x + 15, y - 11], [x + 22, y + 1], [x + 13, y + 12], [x, y + 15], [x - 14, y + 11]], true, 1.8, 11)),
    wound(bendy([[x - tx * 11, y - ty * 11], [mx - tx * 21, my - ty * 21], [u - tx * 27, v - ty * 27], [u + tx * 27, v + ty * 27], [mx + tx * 21, my + ty * 21], [x + tx * 11, y + ty * 11]], true, 0.8, 14))];
});
const DIGS = M.mines.map(([, x, y]) => wound(bendy([[x - 38, y + 1], [x - 24, y - 14], [x + 2, y - 18], [x + 27, y - 13], [x + 38, y + 2], [x + 25, y + 16], [x, y + 20], [x - 25, y + 15]], true, 1.8, 12))); // the river, which is painted later, cuts off what would lie in it
const YARDS = [...SQUARES, ...ENDS, ...CLEARINGS, ...DIGS]; // where a road widens; wound like the ribbons, so that they add up
const WALL = [...M.town.wall, M.town.wall[0]];
const WAYS = M.town.streets.map((s) => bendy(s, false, 0.8, 30));
export const seaAt = (x) => { for (let i = 1; i < SEA.length; i++) if (SEA[i][0] >= x) return SEA[i][1]; return 430; };
/** The room that things take up in the picture: how far to each side, up and down. */
export const ROOM = { outpost: [37, 74, 20], gold: [39, 43, 21], iron: [35, 60, 19], crystal: [36, 56, 19], spot: [19.5, 18, 11.5], gate: [25, 49, 13], bridge: [41, 27, 25] };
export const TAKEN = [...M.areas.map((a) => ['outpost', ...a.outpost]), ...M.mines, ...M.spots.map((s) => ['spot', ...s]), ...M.gates.map((s) => ['gate', ...s]), ...M.bridges.map((s) => ['bridge', ...s])];
// Where burnt land can meet green land. What stands there would be half burnt and half green, so nothing does.
let sides = null;
const split = (x, y, r, h) => {
  sides ??= [...M.areas.map((_, a) => { const p = puffs([a]); return (u, v) => p.some(([c, d, w]) => ((u - c) / (w + 12)) ** 2 + ((v - d) / (w + 10)) ** 2 < 1); }), (u, v) => nearest(u, v) !== 0 && gap(u, v, RIVERS[0]) < 65];
  const box = [-1, 0, 1].flatMap((s) => [2, -h / 2, -h].map((o) => [x + s * (r + 1), y + o]));
  return M.gates.some(([u, v]) => box.some(([a, b]) => ((a - u) / 74) ** 2 + ((b - v + 6) / 57) ** 2 < 1)) || sides.some((is) => { const n = box.filter((q) => is(...q)).length; return n > 0 && n < box.length; });
};
/** Room to stand for something `r` wide and `h` high: away from water, roads, walls and every place the game uses. */
const free = (x, y, r, h = r * 2.6) => !split(x, y, r, h) && y < seaAt(x) - 15 - r && !within(x, y, M.town.wall) && gap(x, y, WALL) > r + 24 && M.town.wall.every(([u, v]) => Math.abs(u - x) > r + 17 || y < v - 64 || y - h > v + 8) && RIVERS.every((l) => gap(x, y, l) > r + 22) && TRAILS.every((l) => gap(x, y, l) > r + WIDE + 5 && gap(x, y - h, l) > WIDE + 2)
  && TAKEN.every(([kind, u, v]) => { const [w, up, down] = ROOM[kind]; return Math.abs(u - x) > w + r || y < v - up - 1 || y - h > v + down; })
  && M.farms.every(([[u, v], f]) => (Math.abs(u - x) > r + 22 || y < v - 34 || y - h > v + 11) && f.every(([a, b, w, d]) => x < a - r - 2 || x > a + w + r + 2 || y < b - 2 || y - h > b + d + 2)) && M.ruins.every(([u, v]) => Math.abs(u - x) > r + 23 || y < v - 26 || y - h > v + 9);

// ---------- things that stand on the land ----------
const LEAVES = ['#558f2c', '#639c30', '#4a812b', '#74a336', '#8b9c35'];
const tree = (g, x, y, r, i) => leafy(g, x, y, r, i, LEAVES[Math.floor(hash(i, 8) * 4.4)]);
const stump = charred;
function farmhouse(g, x, y, burnt, i) {
  if (burnt) {
    g.save(); g.translate(x, y); g.scale(1.6, 1.6); [x, y] = [0, 0]; shadow(g, x + 3, y + 1, 12, 4);
    cel(g, shape([x - 8, y], [x - 8, y - 6], [x - 5, y - 4], [x - 2, y - 7.6], [x + 2, y - 3], [x + 5, y - 5], [x + 8, y - 3.4], [x + 8, y]), '#6a5a58', 1.4, 0.7);
    for (const u of [-5, 1, 6]) line(g, [[x + u, y - 1], [x + u + 2, y - 9 - (u % 3)]], 1.4, '#251a1c');
    ink(g, ellipse(x, y - 0.6, 3.4, 1.4), '#ff8b2b', 0.4, '#c5361a'); g.restore(); return;
  }
  cottage(g, x, y, i * 3 + 1, ['#c9573a', '#a86a3a', '#b0483a'][i % 3], '#efdfbb');
}
function boat(g, x, y, s) {
  g.fillStyle = 'rgba(20,50,60,.3)'; g.fill(ellipse(x + 1.6, y + 2.4, 9 * s, 3.4 * s));
  cel(g, shape([x - 9 * s, y - 1.4 * s], [x, y - 5 * s, x + 9 * s, y - 1.4 * s], [x + 5 * s, y + 4 * s, x, y + 4 * s], [x - 5 * s, y + 4 * s, x - 9 * s, y - 1.4 * s]), '#b0763c', 1, 1.1, LINE);
  ink(g, shape([x - 6.6 * s, y - 1 * s], [x, y - 3.4 * s, x + 6.6 * s, y - 1 * s], [x + 3 * s, y + 1.6 * s, x, y + 1.6 * s], [x - 3 * s, y + 1.6 * s, x - 6.6 * s, y - 1 * s]), '#6d4627', 0.7, LINE);
  line(g, [[x - 1.6 * s, y - 2 * s], [x - 1.6 * s, y + 1.4 * s]], 1.2, '#d3a468');
}

// ---------- the town ----------
const ROOFS = ['#c9573a', '#b0483a', '#4a78b8', '#c9573a', '#8a5a9c', '#a86a3a'];
function town(g) {
  const T = M.town;
  const [mx, my] = T.middle;
  const [[ax, ay], [bx, by]] = [T.wall[T.gate], T.wall[T.gate + 1]];
  const yard = path(bendy([...T.wall.slice(0, T.gate + 1), [ax + 13, ay - 20], [bx + 13, by + 20], ...T.wall.slice(T.gate + 1)], true, 1, 30)); // trodden bare in front of the gate too
  g.lineWidth = 3; g.strokeStyle = '#5a6f1e'; g.stroke(yard); g.fillStyle = GREEN.grass; g.fill(yard);
  g.save(); g.clip(yard);
  const blob = (x, y, r, k) => bendy([[x - r, y], [x - r * 0.4, y - r * 0.62], [x + r * 0.6, y - r * 0.5], [x + r, y + r * 0.1], [x + r * 0.3, y + r * 0.6], [x - r * 0.6, y + r * 0.5]], true, k, 10);
  const spread = (n, seed, draw) => { for (let i = 0; i < n; i++) draw(36 + hash(i, seed) * 270, 104 + hash(seed, i) * 290, i); };
  spread(90, 5, (x, y, i) => { g.fillStyle = i % 2 ? GREEN.dark : GREEN.pale; g.fill(path(blob(x, y, 8 + hash(i, 6) * 12, 3))); });
  g.lineJoin = g.lineCap = 'round'; // trodden earth along the streets and inside the wall
  for (const [c, w] of [[GREEN.bank, 4.6], [GREEN.lip, 3], [GREEN.bank, 1.7], [GREEN.trailRim, 0.9], [GREEN.trail, 0]]) { g.strokeStyle = g.fillStyle = c; for (const s of WAYS) { g.lineWidth = 31 + w * 2; g.stroke(path(s, false)); } g.fill(path(blob(mx, my + 3, 47 + w, 3))); for (const [x, y] of T.ends) g.fill(path(blob(x, y, 27 + w, 2))); for (const [x, y] of T.spots) g.fill(path(blob(x, y, 27 + w, 2))); }
  spread(260, 1, (x, y, i) => { if (WAYS.some((w) => gap(x, y, w) < 13)) { g.fillStyle = i % 2 ? GREEN.trailPale : GREEN.trailDark; g.fill(ellipse(x, y, 2 + hash(i, 3) * 3, 1.4)); } });
  g.restore();
  // Cobbled streets from the gate to the square in the middle.
  const paved = (x, y) => Math.min(...WAYS.map((w) => gap(x, y, w)), Math.hypot(x - mx, (y - my) / 0.72) - 17);
  g.lineJoin = g.lineCap = 'round';
  for (const [c, k] of [[LINE, 1.2], ['#857a6c', 0]]) { g.strokeStyle = c; g.lineWidth = 17 + k * 2; for (const w of WAYS) g.stroke(path(w, false)); g.fillStyle = c; g.fill(ellipse(mx, my, 27 + k, 20 + k)); }
  for (let v = 100, j = 0; v < 400; v += 3.3, j++) for (let u = 40 + (j % 2) * 2.2; u < 330; u += 4.4) { const [x, y] = [u + (hash(u, v) - 0.5) * 1.2, v + (hash(v, u) - 0.5) * 0.8]; if (paved(x, y) > 7) continue; const c = [STONE.wall, '#aca08f', STONE.pale, STONE.dark][Math.floor(hash(u, v + 9) * 4)]; g.fillStyle = c; g.fill(ellipse(x, y, 1.9, 1.35)); g.fillStyle = lighter(c, 0.24); g.fill(ellipse(x - 0.4, y - 0.4, 1.1, 0.6)); }
  // Cottages, each with a garden's room around it.
  const homes = []; const [HW, UP, LOW] = [18.6, 28, 6.4];
  const clearOf = (x, y, r, up, low = 2) => within(x, y, T.wall) && [[-r, 0, 9], [r, 0, 9], [-r * 0.7, low, 16], [r * 0.7, low, 16], [0, low, 17], [-r * 0.7, -up, 8], [r * 0.7, -up, 8]].every(([u, v, far]) => gap(x + u, y + v, WALL) > far && within(x + u, y + v, T.wall)) && [[-r, 0], [r, 0], [-r, low], [r, low], [0, low], [-r, -up * 0.6], [r, -up * 0.6], [0, -up], [-r * 0.6, -up], [r * 0.6, -up]].every(([u, v]) => paved(x + u, y + v) > 8.6)
    && T.spots.every(([u, v]) => Math.abs(u - x) > 25 + r || y + low < v - 20 || y - up > v + 13) && T.ends.every(([u, v]) => Math.abs(u - x) > 14 + r || y + low < v - 28 || y - up > v + 8) && T.wall.every(([u, v]) => Math.abs(u - x) > 19 + r || y + low < v - 62 || y - up > v + 7) && (Math.abs(x - mx) > 21 + r || y + low < my - 30 || y - up > my + 12);
  const apart = (x, y, r, up, low, [u, v, q, high, deep]) => Math.abs(u - x) > r + q + 1.4 || y + low < v - high - 1 || y - up > v + deep + 1;
  let best = []; // the fullest of a few tries
  const places = []; for (let y = 108; y < 392; y += 3) for (let x = 40; x < 302; x += 3) if (clearOf(x, y, HW, UP, LOW)) places.push([x, y, HW, UP, LOW]);
  for (let n = 0; n < 400; n++) { const list = []; for (const o of places.map((p, i) => [hash(i, n + 31), p]).sort((p, q) => p[0] - q[0]).map(([, p]) => p)) if (list.every((p) => apart(...o, p))) list.push(o); if (list.length > best.length) best = list; }
  homes.push(...best.sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx))); // round the heart, so that no two neighbors are alike
  const things = homes.map(([x, y], i) => [y, () => cottage(g, x, y, i, ROOFS[i % ROOFS.length], ['#efdfbb', '#e6cfa2', '#f3e8d0'][i % 3])]);
  T.ends.forEach(([x, y], i) => things.push([y, () => townSight(g, x, y, i)]));
  const small = [];
  for (let i = 0; i < 1500 && small.length < 120; i++) {
    const [x, y] = [38 + hash(i, 41) * 266, 108 + hash(41, i) * 284]; const kind = i % 5; const [r, up] = kind === 0 ? [10, 28] : kind === 1 ? [3.2, 6] : [5, 6.6];
    if (!clearOf(x, y, r, up) || (y > my && (gap(x, y + 16, WALL) < 15 || !within(x, y + 16, T.wall))) || T.spots.some(([u, v]) => Math.abs(u - x) < 22 + r && y > v - 48 && y - up < v + 13) || ![...homes, ...small].every((o) => apart(x, y, r, up, 2, o))) continue;
    small.push([x, y, r, up, 2]);
    things.push([y, () => { if (kind === 0) tree(g, x, y, 9.6, i); else if (kind === 1) barrel(g, x, y); else { shrub(g, x, y, i); } }]);
  }
  things.push([my + 8, () => { heart(g, mx, my + 2); }]);
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
}
function wallParts() {
  const { wall: C, gate, middle: [, my] } = M.town; const big = (i) => i === gate || i === (gate + 1) % C.length; const thick = (i) => TOWER[big(i) ? 1 : 0] - 0.4;
  const parts = C.flatMap((a, i) => { const k = (i + 1) % C.length; return i === gate ? [] : [wallPiece(a, C[k], 1, thick(i), thick(k))]; });
  C.forEach(([x, y], i) => {
    const north = y < my; // those behind the town show their door, the others their arrow slits
    const into = [1, C.length - 1].map((k) => C[(i + k) % C.length]).map(([u, v]) => { const d = Math.hypot(u - x, (v - y) / 0.46); return [(u - x) / d, (v - y) / 0.46 / d]; }).reduce((p, q) => p.map((v, k) => (v + q[k]) * (north ? 1 : -1))); // to the middle of the corner between its two walls, or away from it
    const facing = big(i) ? 0.5 : Math.atan2(into[0], into[1]);
    parts.push(wallTower(x, y, big(i), north, Math.max(-1.1, Math.min(1.1, facing))));
    if (big(i)) parts.push(gateLeaf(x + 8, y + (north ? 7 : -7), north ? -0.12 : 0.12)); // hung on the side of the tower where the road goes through
  });
  return parts;
}
/** The wall of the town with its broad open towers, with a gate to the bridge that stands open. */
export const wall = (g) => raiseWall(g, wallParts());
/** The tower of the gate on our side of the road, and all that stands before it, as it is on the land: it hides who walks behind it. */
export const GATE_TOWER = M.town.wall[M.town.gate];
export function gateTower(g) {
  const [x, y] = GATE_TOWER;
  g.save(); g.clip(rect(x - 21, y - 96, 52, 94));
  wallParts().filter((p) => p.y > y - 12).sort((a, b) => a.y - b.y).forEach((p) => p.paint(g));
  g.restore();
}

// ---------- the land ----------
/** Paints the whole land on `g`, in the coordinates of the field. */
export function paintLand(g, burnt) {
  const C = burnt ? ASH : GREEN;
  const { x0, x1, y0, y1 } = M.painted;
  const fill = (p, c) => { g.fillStyle = c; g.fill(p); };
  const stroke = (p, w, c) => { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.stroke(p); };
  const patch = (x, y, r, c, k = 0.66) => fill(path(bendy([[x - r, y], [x - r * 0.5, y - r * k], [x + r * 0.6, y - r * k * 0.9], [x + r, y + r * 0.1], [x + r * 0.4, y + r * k], [x - r * 0.6, y + r * k * 0.8]], true, 3, 12)), c);
  fill(rect(x0, y0, x1 - x0, y1 - y0), C.grass);
  const scatter = (n, seed, draw) => { for (let i = 0; i < n; i++) draw(x0 + hash(i, seed) * (x1 - x0), y0 + hash(seed, i) * (y1 - y0), i); };
  scatter(420, 11, (x, y, i) => patch(x, y, 9 + hash(i, 5) * 24, fbm(x, y, 60) > 0.5 ? C.pale : C.dark));
  for (const s of M.sand) { const p = bendy(s, true, 6, 26); stroke(path(p), 7, C.dark); fill(path(p), C.sandDark); fill(path(bendy(s, true, 8.4, 24)), C.sand); }
  scatter(900, 31, (x, y, i) => { if (M.sand.some((s) => within(x, y, s))) patch(x, y, 5 + hash(i, 6) * 13, i % 5 === 0 ? C.grass : i % 2 ? C.sandPale : C.sandDark, 0.5); });
  const torn = [];
  if (burnt) for (let i = 0; i < 900; i++) { // the ground is torn open in stars, and it burns below
    const [x, y] = [x0 + hash(i, 71) * (x1 - x0), y0 + hash(i, 72) * (y1 - y0)];
    if (!free(x, y, 17, 30) || !free(x, y + 13, 17, 26) || HEIGHTS.some((h) => within(x, y, h) || gap(x, y, [...h, h[0]]) < 30 || gap(x, y - 15, [...h, h[0]]) < 30) || M.woods.some(([u, v, a, b]) => Math.abs(u - x) < a + 16 && Math.abs(v - y) < b + 14) || torn.some(([u, v]) => Math.hypot(u - x, v - y) < 46) || M.rocks.some(([u, v]) => Math.hypot(u - x, v - y) < 32) || Math.abs(x - M.view.x1) < 24 || Math.abs(y - M.view.y0) < 24) continue;
    torn.push([x, y]);
    const arms = Array.from({ length: 5 }, (_, n) => { let a = (n / 5) * 6.28 + hash(i, n) * 1.1; const pts = [[x, y, 3.6]]; for (let k = 0; k < 3; k++) { a += (hash(i * 9 + n, 80 + k) - 0.5) * 1.5; const l = 4 + hash(i + n, 90 + k) * 3; pts.push([pts[k][0] + Math.cos(a) * l, pts[k][1] + Math.sin(a) * l * 0.66, 3.6 * [0.72, 0.42, 0.04][k]]); } return pts; });
    for (const [c, k, out] of [['#2a1c20', 1, 1.5], ['#c5361a', 1, 0], ['#ff8b2b', 0.55, 0], ['#ffd35a', 0.2, 0]]) for (const p of arms) { const [l, q] = [[], []]; p.forEach(([u, v, w], n) => { const o = p[Math.min(3, n + 1)]; const e = p[Math.max(0, n - 1)]; const d = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1; const h = (w * k) / 2 + out; l.push([u - ((o[1] - e[1]) / d) * h, v + ((o[0] - e[0]) / d) * h]); q.push([u + ((o[1] - e[1]) / d) * h, v - ((o[0] - e[0]) / d) * h]); }); fill(path([...l, ...q.reverse()]), c); }
  }
  scatter(5200, 41, (x, y, i) => { const sandy = M.sand.some((s) => within(x, y, s)); if (i % 3 === 0 && !sandy) { for (const u of [-1, 0, 1]) line(g, [[x + u * 0.7, y], [x + u * 1.5, y - 2.4 + Math.abs(u) * 0.7]], 0.55, C.tuft); } else fill(ellipse(x, y, 0.7 + hash(i, 4) * 0.7, 0.6), sandy ? C.rim : C.speck); });
  if (!burnt) scatter(500, 47, (x, y, i) => { if (!M.sand.some((s) => within(x, y, s))) fill(ellipse(x, y, 0.95), ['#f3ead0', '#e8c14a', '#d9694a'][i % 3]); });

  // Roads: trodden earth, wide enough for a crowd, sunk a little into the grass that hangs over their edge.
  const road = (w, dy = 0) => [...TRAILS.map((t) => path(ribbon(moved(t, 0, dy), WIDE + w))), ...YARDS.map((s) => path(moved(s, 0, dy)))];
  const lay = (w, c, dy = 0) => { for (const p of road(w, dy)) fill(p, c); if (w > 0) for (const s of YARDS) stroke(path(moved(s, 0, dy)), w * 2, c); };
  lay(7, C.bank); lay(5, C.lip); lay(3.4, C.bank); lay(1.5, C.trailRim); lay(0, C.trailDark);
  g.save(); { const all = new Path2D(); for (const p of road(0)) all.addPath(p); g.clip(all); }
  lay(0, C.trail, 2.6);
  const forms = [...TRAILS.map((t) => ribbon(t, WIDE)), ...YARDS];
  const deep = (x, y, but) => Math.max(-9, ...forms.map((s, i) => (i !== but && within(x, y, s) ? gap(x, y, [...s, s[0]]) : -9)));
  scatter(5200, 61, (x, y, i) => { if (deep(x, y) < 3) return; if (i % 7 === 0) patch(x, y, 4 + hash(i, 2) * 6, i % 2 ? C.trailPale : C.trailDark, 0.36); else if (i % 7 < 3) { ink(g, ellipse(x, y, 1.1 + hash(i, 3) * 0.9, 0.8 + hash(i, 4) * 0.5), burnt ? '#a59792' : '#cbb48a', 0.35, C.trailRim); } else fill(ellipse(x, y, 0.8, 0.5), C.trailDark); });
  g.restore();
  for (const [n, t] of forms.entries()) for (let i = 0; i < t.length; i += 1) { // blades along the edge
    const [x, y] = [t[i][0] + (hash(i, 8) - 0.5) * 2, t[i][1] + (hash(8, i) - 0.5) * 1.4]; 
    if (deep(...t[i], n) > -9 || hash(i, 12) < 0.3) continue;
    const h = 2.6 + hash(i, 9) * 2.4;
    for (const [c, k] of [[C.bank, 1], [C.lip, 0.55]]) fill(shape([x - 2.6 * k, y + 1], [x - 2.8 * k, y - h * 0.7 * k], [x - 0.9 * k, y - h * 0.3 * k], [x + 0.2, y - h * k], [x + 1.1 * k, y - h * 0.3 * k], [x + 2.9 * k, y - h * 0.66 * k], [x + 2.6 * k, y + 1]), c);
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

  // Cliffs: high ground with a wall of rock on the side we see.
  for (const h of HEIGHTS) {
    const H = 13;
    g.fillStyle = 'rgba(24,12,16,.26)'; g.fill(path(moved(h, 6, H + 4)));
    const side = path([...h]);
    const blocks = []; // the wall is made of blocks of rock, each with a lit and a dark side
    for (let i = 0, from = 0; i <= h.length; i++) { const [q, w] = [h[from % h.length], h[i % h.length]]; if (Math.hypot(w[0] - q[0], w[1] - q[1]) < 8 + hash(from, 7) * 6) continue; if (w[0] < q[0] - 1.2) blocks.push([w, q, from]); from = i; }
    blocks.sort((p, q) => p[0][1] + p[1][1] - q[0][1] - q[1][1]).forEach(([[ax, ay], [bx, by], id]) => {
      const [m, n, deep] = [ax + (bx - ax) * (0.3 + hash(id, 1) * 0.12), ax + (bx - ax) * (0.7 + hash(id, 2) * 0.14), H + (hash(id, 3) - 0.5) * 5]; const on = (x) => ay + ((by - ay) * (x - ax)) / (bx - ax);
      ink(g, shape([ax, ay - 1], [bx, by - 1], [bx + 0.6, by + deep - 2], [n, on(n) + deep + 1.4], [m, on(m) + deep + 1], [ax - 0.6, ay + deep - 2]), C.rock, 1.5, C.line);
      fill(shape([ax, ay], [m, on(m)], [m - 1, on(m) + deep * 0.7], [m, on(m) + deep + 1], [ax - 0.6, ay + deep - 2]), C.rockPale); fill(shape([n, on(n)], [bx, by], [bx + 0.6, by + deep - 2], [n, on(n) + deep + 1.4], [n + 0.8, on(n) + deep * 0.6]), C.rockDark);
      line(g, [[m, on(m) + deep * 0.45], [m + (n - m) * 0.6, on(m) + deep * 0.52]], 0.8, C.rockDark);
    });
    stroke(side, 2.4, C.line); fill(side, C.top);
    g.save(); g.clip(side);
    for (let i = 0; i < 110; i++) { const [cx, cy] = h[Math.floor(hash(i, 3) * h.length)]; patch(cx + (hash(i, 4) - 0.5) * 110, cy + (hash(4, i) - 0.5) * 80, 7 + hash(i, 6) * 12, i % 2 ? C.topDark : C.pale); }
    stroke(side, 5, C.rockPale); stroke(side, 1.6, C.rock);
    g.restore();
  }

  // Everything that stands, from the back to the front.
  const things = [];
  const offCliff = (x, y, r) => HEIGHTS.every((h) => { const l = [...h, h[0]]; return gap(x, y - 2, l) > r + 5 && (within(x, y, h) ? gap(x, y - r * 2, l) > 3 : gap(x, y - r * 2.6 - 15, l) > r + 3 && gap(x, y - 15, l) > r + 3 && !within(x, y - r * 2.6 - 15, h)); });
  const put = (x, y, draw) => things.push([y, draw]);
  M.woods.forEach(([x, y, rx, ry, n], w) => { const grown = []; for (let i = 0; i < n * 5 && grown.length < n * 1.1; i++) { const [a, d, id] = [hash(i, w * 7 + 1) * 6.28, Math.sqrt(hash(i, w * 7 + 2)), w * 100 + i]; const [u, v] = [x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry]; const r = 9.6 + hash(id, 6) * 2.6; if (grown.every(([a, b]) => Math.hypot(a - u, (b - v) * 1.6) > 11) && free(u, v, r) && offCliff(u, v, r) && grown.push([u, v])) put(u, v, () => (burnt ? (i % 5 < 2 ? 0 : stump(g, u, v, r, id)) : tree(g, u, v, r, id))); } });
  let now = -1;
  const placed = []; // groups of things on the open land, none in the way of another
  const room = (x, y, r, h) => torn.every(([u, v]) => Math.abs(u - x) > r + 17 || y < v - 12 || y - h > v + 12) && free(x, y, r, h) && offCliff(x, y, r) && M.woods.every(([u, v, a, b]) => Math.abs(u - x) > a + r + 7 || y < v - b - 20 || y - h > v + b + 3) && placed.every(([u, v, q, k]) => Math.abs(u - x) > r + q || y < v - k || y - h > v);
  const seat = (x, y, r, h, draw) => { if (!room(x, y, r, h)) return false; placed.push([x, y, r, h, now]); put(x, y, draw); return true; };
  if (burnt) for (let i = 0; i < 1400; i++) { const [x, y, kind] = [x0 + hash(i, 301) * (x1 - x0), y0 + hash(i, 302) * (y1 - y0), i % 3]; if (placed.some(([u, v, , , mark]) => mark === 'bones' && Math.hypot(u - x, v - y) < 66)) continue; if (seat(x, y, kind === 0 ? 13 : 9, kind === 2 ? 19 : 13, () => remains(g, x, y, kind, 0.5))) placed.at(-1)[4] = 'bones'; }
  for (let i = 0; i < 1100; i++) {
    const [x, y] = [x0 + hash(i, 201) * (x1 - x0), y0 + hash(i, 202) * (y1 - y0)]; const n = 3 + Math.floor(hash(i, 9) * 4); now = i;
    if (!free(x, y, 6, 12) || placed.some(([u, v, , , group]) => group !== i && Math.hypot(u - x, (v - y) * 1.3) < 34)) continue; // groups with open grass between them
    for (let k = 0; k < n; k++) { const [u, v, id] = [x + (hash(i, k + 20) - 0.5) * 44, y + (hash(k + 20, i) - 0.5) * 26, i * 7 + k]; const kind = (i + k * 3) % 6;
      if (kind < 2) { const r = 9.6 + hash(id, 6) * 2.2; seat(u, v, r, r * 2.9, () => (burnt ? stump : tree)(g, u, v, r, id)); } else if (kind < 4) seat(u, v, 5.4, 7, () => shrub(g, u, v, id, burnt)); else if (kind === 4) seat(u, v, 5, 7, () => { stoneheap(g, u, v, id, burnt); });
      else if (!burnt && free(u, v, 7, 5)) for (let c = 0; c < 7; c++) { const [a, b] = [u + (hash(id, c) - 0.5) * 15, v + (hash(c, id) - 0.5) * 7]; put(a, b, () => { line(g, [[a, b], [a, b - 2.6]], 0.7, C.tuft); ink(g, ellipse(a, b - 3, 1.25, 1.05), ['#fff3e0', '#f2c33c', '#e8694a', '#d98ae0'][id % 4], 0.5, '#5a4420'); fill(ellipse(a, b - 3, 0.4), '#e8a020'); }); } }
  }
  M.farms.forEach(([[x, y]], i) => put(x, y, () => farmhouse(g, x, y, burnt, i)));
  M.ruins.forEach(([x, y], i) => put(x, y, () => pillars(g, x, y, i)));
  M.rocks.filter(([x, y]) => free(x, y, 9, 8) && offCliff(x, y, 9)).forEach(([x, y]) => put(x, y, () => stoneheap(g, x, y, 1, burnt, 1.3)));
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());

  town(g); wall(g);
  { // the pier below the town
    const [x, y] = M.pier;
    for (const v of [8, 19, 30]) for (const s of [-1, 1]) line(g, [[x + s * 6.4, y + v], [x + s * 6.4, y + v + 5]], 2.2, '#4a2f1b');
    for (let v = 0; v < 32; v += 3.4) ink(g, rect(x - 7.6, y + v, 15.2, 3, 0.4), hash(v, 3) > 0.5 ? '#c08a50' : '#ab7540', 0.5, '#33261b');
    boat(g, x + 22, y + 20, 1.35); boat(g, x - 23, y + 27, 1.25); boat(g, x + 56, y + 34, 1.25);
  }
}
