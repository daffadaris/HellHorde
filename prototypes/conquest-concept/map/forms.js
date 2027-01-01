// PROTOTYPE - NOT FOR PRODUCTION
// Everything that stands on the map, from straight above, its middle on x, y. look.js has the brushes, units.js who walks, towers.js what shoots.
import { BRASS, curve, limb, limbOf, oval, part, rivet } from '../../../js/craft.js';
import { INK, darker, ellipse, glow, hash, ink, lighter, line, shape } from '../../../js/paint.js';
import { banner } from '../../../js/folk.js';
import { DARK, SCORCHED, STONE, blaze, boards, brush, cast, castRound, disc, flags, gem, ground, merlons, pennant, roof, round, spire, toward, turner } from './look.js';

const at0 = (draw) => (g, x, y, ...rest) => { g.save(); g.translate(x, y); draw(g, ...rest); g.restore(); };
const quad = (w, h, x = 0, y = 0) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];
const block = (g, pts, color, o) => part(g, pts, color, { w: 0.8, edge: 0.6, ...o });
/** A lump of rock or ore, `n` corners. */
export function lump(g, x, y, r, i, color, high = r * 0.6) {
  const n = 7; const rim = Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.2832 + hash(i, 3); const q = r * (0.84 + hash(k, i) * 0.3); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  if (high) cast(g, rim, high);
  ink(g, shape(...rim), color, Math.min(0.9, 0.3 + r * 0.1));
  const top = rim.map(([u, v], k) => { const q = 0.5 + hash(i, k + 5) * 0.14; return [x - r * 0.1 + (u - x) * q, y - r * 0.12 + (v - y) * q]; });
  for (let k = 0; k < n; k++) { const m = (k + 1) % n; g.fillStyle = toward(color, (rim[k][0] + rim[m][0]) / 2 / r - x / r, (rim[k][1] + rim[m][1]) / 2 / r - y / r, 1.1); g.fill(shape(rim[k], rim[m], top[m], top[k])); }
  g.fillStyle = lighter(color, 0.2); g.fill(shape(...top));
}

// ---------- outposts: bell towers ----------
/** Half the width of an outpost. */
export const POST = 24;
/** A bell tower: you look past four corner roofs and the beams down on its great bell. While hell holds it, it is burnt out and the bell lies beside it. */
export const outpost = at0((g, hell = false) => {
  const wall = hell ? '#6a5c5c' : STONE.wall; const R = 20;
  const body = [[-R, -R + 4], [-R + 4, -R], [R - 4, -R], [R, -R + 4], [R, R - 4], [R - 4, R], [-R + 4, R], [-R, R - 4]];
  cast(g, body, hell ? 15 : 24); block(g, [[-6, R - 2], [6, R - 2], [7, R + 5], [-7, R + 5]], hell ? '#5b4f50' : STONE.dark);
  block(g, body, darker(wall, 0.12)); // the parapet: blocks all around
  for (let i = -3; i <= 3; i++) for (const [x, y, w, h] of [[i * 4.9, -R + 1.6, 1.7, 1.7], [i * 4.9, R - 1.6, 1.7, 1.7], [-R + 1.6, i * 4.9, 1.7, 1.7], [R - 1.6, i * 4.9, 1.7, 1.7]]) if (!hell || hash(i * 3 + x, y) > 0.3) block(g, quad(w, h, x, y), hell ? '#85757a' : STONE.pale, { w: 0.55, edge: 0.4 });
  const pit = quad(14.4, 14.4); block(g, pit, hell ? '#2a1c20' : '#6b4a32', { w: 0.7, edge: 0, shine: 0 });
  g.save(); g.clip(shape(...pit));
  if (hell) { g.fillStyle = '#c5361a'; g.fill(shape([-9, -4], [-3, -9], [3, -6], [9, -9], [10, 1], [6, 9], [-4, 7], [-10, 8])); g.fillStyle = '#ff8b2b'; g.fill(shape([-5, -3], [1, -5], [6, -3], [5, 4], [-2, 4], [-6, 3])); g.fillStyle = '#ffd35a'; g.fill(ellipse(0.5, -0.5, 2.8, 2)); } else { g.fillStyle = '#8a6040'; g.fillRect(-12, -12, 30, 30); for (let u = -14; u < 15; u += 3.2) line(g, [[u, -15], [u, 15]], 0.5, '#54382a'); }
  g.restore();
  const beam = (pts, w = 3) => { cast(g, limbOf(pts, () => w / 2), 4); line(g, pts, w + 1.5); line(g, pts, w, hell ? '#3a2a2a' : '#a8713f'); line(g, pts.map(([x, y]) => [x - 0.5, y - 0.5]), w * 0.3, hell ? '#5a4444' : '#d3a066'); };
  if (hell) { beam([[-14, -7], [-2, -4]]); beam([[5, 14], [9, 3], [7, -3]]); beam([[14, -10], [6, -12]]); }
  else {
    beam([[-14, 0], [14, 0]]); beam([[0, -14], [0, 14]]); castRound(g, 0, 0, 8.8, 6);
    round(g, 0, 0, 9, '#e0a52e', { edge: 1.1, shine: 0.8 }); round(g, 0, 0, 6.9, '#eebb44', { w: 0.45, edge: 0.8, shine: 0.85 }); round(g, 0, 0, 3.6, '#f6cf63', { w: 0.4, edge: 0.7, shine: 0.9 }); beam([[-5.6, 0], [5.6, 0]], 1.9); for (const x of [-5.4, 5.4]) rivet(g, x, 0, 0.8, '#6d7588');
  }
  for (const [x, y, i] of [[-1, -1, 0], [1, -1, 1], [-1, 1, 2], [1, 1, 3]]) { // the corner towers
    const [u, v] = [x * (R - 2.6), y * (R - 2.6)];
    if (hell) { round(g, u, v, 6.2, wall); round(g, u, v, 3.6, '#2a1c20', { w: 0.5, edge: 0 }); if (i % 2 === 0) blaze(g, u, v, 3.2, i); else brush(g, x > 0 ? -0.6 : 3.7, 1, u, v).solid([[2, -1.8], [10, 0], [2, 1.8]], '#4a3a3e', { w: 0.6, edge: 0.4 }); } else { round(g, u, v, 7.2, STONE.wall); spire(g, u, v, 6.9, 8, 0.39, '#3f78d8', 0, BRASS); }
  }
  if (!hell) { pennant(g, R - 2.6, -R + 2.6, 12, banner()); pennant(g, -R + 2.6, -R + 2.6, 9, banner()); return; }
  castRound(g, 27, 12, 6, 2); round(g, 27, 12, 6.2, '#b98a3a', { edge: 0.8 }); round(g, 27, 12, 4.4, '#3d2a1c', { w: 0.5, edge: 0 }); round(g, 28.2, 13, 1.5, '#d9a441', { w: 0.5, edge: 0.3 }); line(g, [[22.4, 8.6], [25, 10.4], [24, 12.6]], 0.7, '#33201a'); // the bell, fallen on its side
  for (const [x, y, r] of [[-25, 14, 3], [-22, 20, 2.1], [17, 23, 2.4], [24, -12, 2.6]]) lump(g, x, y, r, x + y, '#75676a');
});

// ---------- mines ----------
const ORES = { gold: ['#a08a6a', '#ffc83a'], iron: ['#8a6c5e', '#c9683f'], crystal: ['#7a7184', '#b05cf0'] };
const nugget = (g, x, y, r, kind, i) => (kind === 'crystal' ? gem(g, x, y, r * 1.25, '#b05cf0', 6, hash(i, 2) * 2, 0.5) : lump(g, x, y, r, i, ORES[kind][1], 0));
export const deposit = at0((g, kind, burnt) => {
  const rock = burnt ? '#5d5158' : ORES[kind][0]; if (kind === 'gold') g.translate(10, 0); // beside the river, not in it
  for (const [i, [x, y, r]] of [[-10, -4, 7.4], [3, -7, 8.6], [12, 2, 6.6], [-3, 5, 7.6], [-16, 5, 4], [7, 10, 4.2]].entries()) {
    lump(g, x, y, r, i * 3 + 1, rock, r * 0.9);
    for (let n = 0; n < (r > 6 ? 3 : 1); n++) { const a = hash(i, n + 20) * 6.28; const d = r > 6 ? r * 0.42 : 0; nugget(g, x + Math.cos(a + n * 2.1) * d - 0.6, y + Math.sin(a + n * 2.1) * d - 0.6, 1.9 + hash(n, i) * 1.1, kind, i + n); }
  }
});
const heap = (g, x, y, kind, n = 7) => { for (let i = 0; i < n; i++) { const a = i * 2.4; const d = Math.sqrt(i / n) * 5; nugget(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 2.1, kind, i + 3); } };
/** A stamp mill for gold: a house beside the river, its wheel in the water to the left. */
export const mill = at0((g, turn = 0) => {
  const wheel = [-16, 0]; cast(g, quad(4.2, 12.4, ...wheel), 7);
  for (const s of [-1, 1]) block(g, quad(1.3, 12.6, wheel[0] + s * 3.9, 0), '#8a5a36', { w: 0.7 });
  for (let i = 0; i < 9; i++) { const y = -12 + ((i + turn) / 9) * 24; block(g, quad(3.1, 0.95, wheel[0], y), i % 2 ? '#c08a50' : '#a8713f', { w: 0.5, edge: 0.3 }); } // its paddles
  for (const y of [-14, 14]) g.fill((g.fillStyle = 'rgba(240,252,250,.8)', ellipse(wheel[0], y, 4.6, 1.7)));
  line(g, [[-20.6, 0], [2, 0]], 2.9); line(g, [[-20.6, 0], [2, 0]], 1.7, '#77808f');
  block(g, [[3, 9], [23, 9], [23, 14], [3, 14]], '#b07a48'); for (let x = 6; x < 23; x += 3) line(g, [[x, 9.4], [x, 13.8]], 0.45, '#6f4528');
  roof(g, 12.6, -2, 13.4, 11, 0, '#c9573a', { high: 13 }); block(g, quad(2.6, 2.6, 19, -8), STONE.dark); g.fillStyle = INK; g.fill(ellipse(19, -8, 1.5));
  heap(g, 17, 14.6, 'gold', 8);
});
/** An iron furnace: a round stack with the melt in it, its shed, ore and bars. */
export const furnace = at0((g, beat = 0) => {
  roof(g, 17, 2, 9.6, 12, 0, '#9a7048', { high: 9 });
  castRound(g, -6, -2, 15, 18); round(g, -6, -2, 15, '#a85a40');
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; line(g, [[-6 + Math.cos(a) * 11, -2 + Math.sin(a) * 11], [-6 + Math.cos(a) * 14.8, -2 + Math.sin(a) * 14.8]], 0.6, '#5f2d22'); }
  g.lineWidth = 3.1; g.strokeStyle = INK; g.stroke(ellipse(-6, -2, 11)); g.lineWidth = 1.9; g.strokeStyle = '#6d7588'; g.stroke(ellipse(-6, -2, 11));
  round(g, -6, -2, 9.4, '#7c3a2a', { w: 0.7, edge: 0 }); glow(g, -6, -2, 17, '255,130,40', 0.55); round(g, -6, -2, 7.8, '#e2471f', { w: 0.5, edge: 0 }); blaze(g, -6, -2, 7.4, beat);
  line(g, [[-6, 12], [-6, 18]], 5); line(g, [[-6, 12], [-6, 18]], 3.6, '#ff8b2b'); line(g, [[-6, 12.6], [-6, 18]], 1.5, '#ffe58a'); // the melt runs out
  for (let i = 0; i < 4; i++) block(g, quad(3.4, 1.3, 5.4 + (i % 2) * 0.8, 13 + i * 1.9), '#b9c0cc', { w: 0.5, edge: 0.35 });
  heap(g, -19.4, 12.6, 'iron', 7);
});
/** A crane over a pit of crystals. */
export const crane = at0((g, swing = 0) => {
  const [px, py] = [9, 1]; ink(g, shape(...disc(px, py, 15, 9).map(([x, y], i) => [x + hash(i, 1) * 2, y + hash(1, i) * 2])), '#9a8a86', 1); round(g, px + 0.6, py + 0.6, 12, '#3a2c3e', { w: 0.7, edge: 0 }); glow(g, px, py, 13, '190,110,255', 0.6);
  for (const [x, y, r] of [[3, -4, 4.2], [12, -5, 3.6], [8, 4, 5], [15, 3, 3.4], [2, 5, 3]]) gem(g, px - 8 + x, py + y, r, x % 2 ? '#b05cf0' : '#c98bff', 6, x, 1);
  const a = -0.12 + swing * 0.05; const b = brush(g, a, 1, -16, 1);
  cast(g, [[-6, -1.6], [30, -1.3], [30, 1.3], [-6, 1.6]].map(b.t), 12); cast(g, disc(-16, 1, 9), 6);
  round(g, -16, 1, 9.4, '#8a5f3c'); boards(g, -16, 1, 7.6, '#b98a55', 2.5);
  b.solid([[-9, -4.6], [-4.4, -4.6], [-4.4, 4.6], [-9, 4.6]], '#7f8794', { w: 0.8, edge: 0.5 }); // its weight
  for (const s of [-1, 1]) b.solid([[-5, s * 2.9], [28, s * 1], [28, s * 2.2], [-5, s * 4.3]], '#c08a50', { w: 0.6, edge: 0.4 }); for (let x = -2; x < 27; x += 4.4) b.mark([[x, -3], [x + 3.4, 2.6]], 1.1, '#7a4f2e');
  b.solid(oval(0, 0, 3, 5.4, 18), '#a8713f', { w: 0.7 }); for (const y of [-2.6, 0, 2.6]) b.mark([[-2.4, y], [2.4, y]], 0.7, '#e2c79a'); // the drum with its rope
  b.solid(oval(28, 0, 2.5, 2.5, 16), '#6d7588', { w: 0.7 }); { const [x, y] = b.t([28, 0]); gem(g, x + 1, y + 1, 3.3, '#c98bff', 6, 0.4, 1.2); }
  heap(g, -12, 15, 'crystal', 5);
});

// ---------- the town ----------
/** Half the width of a tower in the wall: an ordinary one, and one beside the gate. */
export const TOWER = [13, 16];
/** A stretch of wall: blocks on both edges, and the way along the top between them. `ra` and `rb` are how much of its ends the towers cover. */
export function wallPiece(g, [ax, ay], [bx, by], ra = 0, rb = 0, wide = 13) {
  const l = Math.hypot(bx - ax, by - ay); const t = turner(ax, ay, Math.atan2(by - ay, bx - ax)); const h = wide / 2;
  block(g, [[0, -h], [l, -h], [l, h], [0, h]].map(([u, v]) => t([u, v])), darker(STONE.wall, 0.06), { w: 1 });
  for (let r = 0; r < 3; r++) for (let u = (r % 2) * 2.2, i = 0; u < l; u += 4.4, i++) { const v = -3.4 + r * 2.27; const c = [STONE.wall, STONE.pale, STONE.dark, STONE.wall][Math.floor(hash(i + r * 7, Math.round(ax)) * 4)]; g.fillStyle = darker(c, 0.14); g.fill(shape(t([u + 0.25, v + 0.2]), t([Math.min(l, u + 4.15), v + 0.2]), t([Math.min(l, u + 4.15), v + 2.05]), t([u + 0.25, v + 2.05]))); }
  const n = Math.max(1, Math.round((l - ra - rb) / 6.4)); const step = (l - ra - rb) / n;
  for (const s of [-1, 1]) { line(g, [t([0, s * 3.5]), t([l, s * 3.5])], 0.9); for (let i = 0; i < n; i++) { const u = ra + (i + 0.5) * step; block(g, [[u - step * 0.34, s * 3.6], [u + step * 0.34, s * 3.6], [u + step * 0.34, s * (h + 0.5)], [u - step * 0.34, s * (h + 0.5)]].map(([p, q]) => t([p, q])), hash(i, Math.round(ay + s)) > 0.65 ? STONE.wall : STONE.pale, { w: 0.6, edge: 0.42 }); } }
}
export function wallTower(g, x, y, big) {
  const r = TOWER[big ? 1 : 0]; castRound(g, x, y, r, big ? 20 : 15);
  round(g, x, y, r, STONE.wall); merlons(g, x, y, r + 0.3, big ? 16 : 13, STONE.pale, 3.3);
  if (big) { boards(g, x, y, r - 4, '#a8713f'); castRound(g, x, y, 5.6, 4); spire(g, x, y, 6.6, 8, 0.39, '#3f78d8', 0, BRASS); pennant(g, x, y, 15, banner()); } else { flags(g, x, y, r - 3.9, '#b3a78d', 3.1); block(g, quad(2.6, 2.2, x - 0.4, y - 0.2), '#7a4f2e', { w: 0.6, edge: 0.4 }); line(g, [[x - 2.6, y - 0.2], [x + 1.8, y - 0.2]], 0.5, '#4a2c20'); }
}
/** A wing of the gate, open: from above only its upper edge shows. */
export const gateLeaf = (g, x, y, a, long = 15) => { const b = brush(g, a, 1, x, y); cast(g, [[0, -1.3], [long, -1.3], [long, 1.3], [0, 1.3]].map(b.t), 11); b.solid([[0, -1.4], [long, -1.4], [long, 1.4], [0, 1.4]], '#a8713f', { w: 0.8, edge: 0.5 }); for (const u of [3, long - 3]) b.mark([[u, -1.2], [u, 1.2]], 1.3, '#6d7588'); };
/** The half sizes of the kinds of houses. */
export const HOUSES = [[12, 8.6], [10.4, 8], [13.2, 8.2], [9.4, 9.2], [12.4, 9]];
export function cottage(g, x, y, i, color, a = 0) {
  const kind = i % HOUSES.length; const [w, h] = HOUSES[kind]; const t = turner(x, y, a);
  if (kind === 2) roof(g, ...t([w * 0.45, h * 0.75]), 6.4, 5.4, a + Math.PI / 2, darker(color, 0.06), { high: 9, rows: 3 }); // a wing
  roof(g, x, y, w, h, a, color, { hip: [0, 5, 0, 7.4, 3][kind], straw: kind === 1, high: 12 });
  const [p, q] = t([(kind % 2 ? -1 : 1) * w * 0.52, -h * 0.5]); cast(g, quad(1.9, 1.9, p, q), 5); block(g, quad(1.9, 1.9, p, q), '#b9a894', { w: 0.7 }); g.fillStyle = INK; g.fill(ellipse(p, q, 1));
  if (kind === 4) { const [u, v] = t([-w * 0.35, h * 0.5]); const d = turner(u, v, a); block(g, [[-2, -2.6], [2, -2.6], [2, 2.6], [-2, 2.6]].map(d), lighter(color, 0.12), { w: 0.6 }); line(g, [d([0, -2.6]), d([0, 2.6])], 0.8, darker(color, 0.3)); } // a dormer
}
/** What stands where a street ends: a well, a market stall, a cart of gold. */
export function townSight(g, x, y, kind) {
  if (kind === 0) { castRound(g, x, y, 9, 5); round(g, x, y, 9, STONE.wall); for (let i = 0; i < 12; i++) { const a = i * 0.5236; line(g, [[x + Math.cos(a) * 6.2, y + Math.sin(a) * 6.2], [x + Math.cos(a) * 8.8, y + Math.sin(a) * 8.8]], 0.6, darker(STONE.dark, 0.4)); } round(g, x, y, 5.8, '#2f7fa0', { w: 0.7, edge: 0 }); g.fillStyle = '#7fd0dc'; g.fill(ellipse(x + 1, y + 1, 4)); line(g, [[x - 10.5, y], [x + 10.5, y]], 2.6); line(g, [[x - 10.5, y], [x + 10.5, y]], 1.5, '#a8713f'); round(g, x + 1, y, 2.3, '#8a5a36', { w: 0.6 }); return; }
  if (kind === 1) { cast(g, quad(13, 8.4, x, y), 8); for (let i = 0; i < 7; i++) { const u = x - 13 + i * 3.714; ink(g, shape([u, y - 8.4], [u + 3.714, y - 8.4], [u + 3.714, y + 7.4], [u + 1.86, y + 9.8, u, y + 7.4]), i % 2 ? '#fff3e0' : '#d8452e', 0.6); } g.fillStyle = 'rgba(40,16,20,.16)'; g.fill(shape([x - 13, y], [x + 13, y], [x + 13, y + 7.4], [x - 13, y + 7.4])); line(g, [[x - 13, y], [x + 13, y]], 0.7); for (const [u, v, c] of [[-16, 11, '#e0742a'], [16.4, 9.4, '#8fae3a'], [17, 2, '#d8b545']]) { block(g, quad(2.9, 2.9, x + u, y + v), '#a8713f', { w: 0.6 }); for (const [p, q] of [[-1.1, -1.1], [1.1, -1], [-1, 1.1], [1.1, 1.1]]) ink(g, ellipse(x + u + p, y + v + q, 1.1), c, 0.3); } return; }
  const b = brush(g, 0.25, 1, x, y); cast(g, [[-8, -5.4], [8, -5.4], [8, 5.4], [-8, 5.4]].map(b.t), 5); for (const s of [-1, 1]) { b.rod([[7, s * 3], [16, s * 2.4]], 0.9, '#a8713f'); for (const u of [-4.6, 4.6]) b.solid([[u - 2.9, s * 5.6], [u + 2.9, s * 5.6], [u + 2.9, s * 7.5], [u - 2.9, s * 7.5]], '#6f4528', { w: 0.6, edge: 0.3 }); }
  b.solid([[-8, -5.4], [8, -5.4], [8, 5.4], [-8, 5.4]], '#9a6238', { w: 0.8 }); b.flat([[-6.6, -4], [6.6, -4], [6.6, 4], [-6.6, 4]], '#5a3a24', 0.4); for (let i = 0; i < 11; i++) { const [p, q] = b.t([-4.8 + (i % 4) * 3.1 + (i % 2) * 0.6, -2.6 + Math.floor(i / 4) * 2.5]); lump(g, p, q, 2, i, '#ffc83a', 0); }
}
/** The heart of the town: a great crystal on steps of stone, with fires around it. */
export const heart = at0((g) => {
  castRound(g, 0, 0, 21, 3); round(g, 0, 0, 21, STONE.dark); round(g, 0, 0, 17.6, STONE.wall, { w: 0.7 }); flags(g, 0, 0, 14.4, STONE.pale, 3.8);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; const [x, y] = [Math.cos(a) * 17.6, Math.sin(a) * 17.6]; castRound(g, x, y, 3.3, 5); round(g, x, y, 3.5, '#d9a441', { w: 0.7, edge: 0.5 }); blaze(g, x, y, 3.1, i); }
  for (let i = 0; i < 4; i++) { const b = brush(g, (i * Math.PI) / 2); b.solid([[11.6, -2.3], [19.2, -2.3], [17.8, 0], [19.2, 2.3], [11.6, 2.3]], banner(), { w: 0.55, edge: 0.4 }); b.mark([[13, 0], [16.4, 0]], 0.9, '#ffd23a'); } // carpets on the steps
  glow(g, 0, 0, 20, '200,110,255', 0.55);
  for (let i = 0; i < 6; i++) { const a = 0.26 + (i / 6) * 6.2832; gem(g, Math.cos(a) * 7.4, Math.sin(a) * 7.4, 3.1, i % 2 ? '#a04ee8' : '#c27bff', 5, a, 0.9); }
  castRound(g, 0, 0, 6.6, 8, 'rgba(50,14,80,.4)'); gem(g, 0, 0, 8.6, '#a44ff0', 6, 0.26, 2.6);
});

// ---------- bridges ----------
/** Half the length of a bridge along its road, and half its width in the middle. Its ends open like a bell. */
export const SPAN = { L: 36, Z: 14 };
/** How wide a bridge is at `u` along its road. */
export const broad = (u) => SPAN.Z + 4 * Math.min(1, Math.abs(u) / SPAN.L) ** 3;
/** A bridge bends with its road `way`, points around its middle. `at` turns along and across into a place, `find` the other way round. */
export function bend(way) {
  const long = [0]; for (let i = 1; i < way.length; i++) long.push(long[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  let mid = 0; way.forEach(([x, y], i) => { if (Math.hypot(x, y) < Math.hypot(...way[mid])) mid = i; }); const zero = long[mid];
  const at = ([u, v]) => { let i = 1; while (i < way.length - 1 && long[i] - zero < u) i++; const [[a, b], [c, d]] = [way[i - 1], way[i]]; const l = long[i] - long[i - 1] || 1; const t = (u + zero - long[i - 1]) / l; const [nx, ny] = [-(d - b) / l, (c - a) / l]; return [a + (c - a) * t + nx * v, b + (d - b) * t + ny * v]; };
  const find = (x, y) => { let best = [0, 1e9, 0]; for (let i = 1; i < way.length; i++) { const [[a, b], [c, d]] = [way[i - 1], way[i]]; const l = long[i] - long[i - 1] || 1; const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l / l)); const far = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y); if (far < best[1]) best = [long[i - 1] + l * t - zero, far, (-(x - a) * (d - b) + (y - b) * (c - a)) / l]; } return [best[0], best[2]]; };
  return { at, find };
}
export const bridge = at0((g, way, foul = false) => {
  const { L } = SPAN; const { at } = bend(way); const N = 24; const us = Array.from({ length: N + 1 }, (_, i) => -L + (i / N) * L * 2);
  const strip = (from, to) => [...us.map((u) => at([u, from(u)])), ...us.slice().reverse().map((u) => at([u, to(u)]))];
  const deck = strip((u) => -broad(u), broad);
  g.fillStyle = DARK; g.fill(shape(...us.map((u) => at([u, 0])), ...us.slice().reverse().map((u) => { const [x, y] = at([u, broad(u)]); const h = 3 + 11 * (1 - (u / L) ** 2); return [x + h * 0.62, y + h * 0.5]; }))); // it arches, so its shadow bows away in the middle
  for (const s of [-1, 1]) for (const u of [-9.5, 9.5]) { // round piers part the water
    const nose = (w, far) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return at([u + Math.cos(a) * w, s * (broad(u) - 3 + Math.sin(a) ** 0.8 * far)]); });
    g.fillStyle = foul ? 'rgba(163,165,82,.8)' : 'rgba(240,252,250,.85)'; g.fill(shape(...nose(6.4, 11))); block(g, nose(4.6, 8.6), STONE.dark, { w: 0.9 }); ink(g, shape(...nose(2.6, 6)), STONE.wall, 0);
  }
  ink(g, shape(...deck), STONE.dark, 1.2); g.save(); g.clip(shape(...deck));
  for (let r = 0, u = -L - 2; u < L + 2; u += 4.4, r++) { // rows of stone that bow like the arch below them
    const half = broad(u) + 1; const n = 6; const bow = (v) => u + 1.6 * (1 - (v / half) ** 2);
    for (let k = -1; k < n; k++) {
      const [a, b] = [-half + ((k + (r % 2) * 0.5) / n) * half * 2, -half + ((k + 1 + (r % 2) * 0.5) / n) * half * 2]; const c = lighter([STONE.wall, STONE.pale, '#b9a983', STONE.wall][Math.floor(hash(r, k + 7) * 4)], 0.16 * (1 - (u / L) ** 2)); const e = 0.32;
      g.fillStyle = c; g.fill(shape(at([bow(a) + e, a + e]), at([bow((a + b) / 2) + e, (a + b) / 2]), at([bow(b) + e, b - e]), at([bow(b) + 4.4 - e, b - e]), at([bow((a + b) / 2) + 4.4 - e, (a + b) / 2]), at([bow(a) + 4.4 - e, a + e])));
      line(g, [at([bow(a) + e + 0.3, a + 0.8]), at([bow(b) + e + 0.3, b - 0.8])], 0.45, lighter(c, 0.35));
    }
  }
  g.restore();
  for (const s of [-1, 1]) { // the railings, stone by stone along the bend
    const rail = strip((u) => s * (broad(u) - 3.6), (u) => s * (broad(u) + 0.4)); if (s < 0) cast(g, rail, 4);
    ink(g, shape(...rail), STONE.dark, 1.1);
    for (let i = 0, u = -L; u < L - 1; u += 6, i++) { const to = Math.min(L, u + 6); const c = [STONE.pale, STONE.wall, '#d9cba6'][Math.floor(hash(i, s + 5) * 3)]; const p = (d, w) => at([d, s * (broad(d) + w)]); ink(g, shape(p(u + 0.3, -3.3), p((u + to) / 2, -3.3), p(to - 0.3, -3.3), p(to - 0.3, 0.1), p((u + to) / 2, 0.1), p(u + 0.3, 0.1)), c, 0); line(g, s < 0 ? [p(u + 0.8, -0.5), p(to - 0.8, -0.5)] : [p(u + 0.8, -2.8), p(to - 0.8, -2.8)], 0.7, lighter(c, 0.5)); }
    for (const e of [-1, 1]) { const [x, y] = at([e * L, s * (broad(L) - 1)]); castRound(g, x, y, 4.8, 7); ink(g, ellipse(x, y, 4.8), STONE.wall, 1.1); ink(g, ellipse(x - 0.5, y - 0.5, 3.4), STONE.pale, 0.5, STONE.dark); g.fillStyle = lighter(STONE.pale, 0.5); g.fill(ellipse(x - 1.2, y - 1.3, 1.3)); }
  }
});

// ---------- hell ----------
/** What is left of a gate of hell once it is shut: the pit is filled with rocks, and the claws lie broken around it. */
export const sealed = at0((g) => {
  ground(g, 23, 22, ['#a98f68', '#977d58'], 1.2);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832 + 0.35; const b = brush(g, a + (hash(i, 3) - 0.5) * 0.9, 1, Math.cos(a) * 17, Math.sin(a) * 17); b.solid([[-4, -2.4], [5, -0.6], [6.4, 0.8], [-3.6, 2.6]], i % 3 ? '#4b3f48' : '#e6d8b4', { w: 0.8 }); }
  for (let i = 0; i < 15; i++) { const [a, d] = [i * 2.4, 12 * Math.sqrt(1 - i / 15)]; const [x, y, r] = [Math.cos(a) * d, Math.sin(a) * d, 4.4 + hash(i, 6) * 2]; lump(g, x, y, r, i, i % 3 ? STONE.wall : STONE.dark); }
});
/** A gate of hell: a pit into the fire, with claws of rock around it. Devils climb out of it. */
export const portal = at0((g, beat = 0) => {
  ground(g, 27, 26, SCORCHED, 1.2);
  const edge = (r, k, n = 18) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832; const q = r * (0.9 + hash(i, k) * 0.2); return [Math.cos(a) * q, Math.sin(a) * q]; });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; const p = [[Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a + 0.12) * 21.6, Math.sin(a + 0.12) * 21.6], [Math.cos(a + 0.02) * 25, Math.sin(a + 0.02) * 25]]; line(g, p, 1.9, '#1a1015'); line(g, p, 0.9, '#ff6a22'); }
  ink(g, shape(...edge(19, 1)), '#3a2c36', 1.2); ink(g, shape(...edge(16.4, 2)), '#1d1018', 0.8); g.save(); g.clip(shape(...edge(16.2, 2)));
  g.fillStyle = '#8f2014'; g.fill(shape(...edge(16, 3).map(([x, y]) => [x + 1.6, y + 1.4]))); g.fillStyle = '#d8401a'; g.fill(shape(...edge(12.6, 4).map(([x, y]) => [x + 1, y + 1]))); g.fillStyle = '#ff8b2b'; g.fill(shape(...edge(9, 5))); g.restore();
  glow(g, 0, 0, 24, '255,110,30', 0.5); blaze(g, 0, 0, 8, beat);
  for (let i = 0; i < 9; i++) { // claws that lean in over the fire
    const a = (i / 9) * 6.2832 + 0.35; const b = brush(g, a); const big = i % 3 === 0 ? 1.25 : 1; const s = curve([23.5, 0], [18, i % 2 ? 4 : -4], [10.5 - big, 0], 10);
    cast(g, limbOf(s, (t) => 3.4 * big * (1 - t * 0.95)).map(b.t), 3.5); b.solid(limbOf(s, (t) => 3.7 * big * (1 - t * 0.95)), i % 3 === 0 ? '#f0dfb6' : '#5b4a58', { w: 0.8, edge: 0.6 }); if (i % 3) b.mark([[21, 0.4], [18, i % 2 ? 1.8 : -1.4]], 0.6, '#ff6a22');
  }
  { const b = brush(g, -Math.PI / 2, 1.15); // a great skull at the back
    b.solid([[30, 0], [29, -5.6, 23.5, -5.6], [20, -4.6], [17.4, -2.6], [17.4, 2.6], [20, 4.6], [23.5, 5.6], [29, 5.6, 30, 0]], '#f0dfb6', { w: 0.9, edge: 0.7 }); for (const s of [-1, 1]) { b.solid(limbOf(curve([26, s * 4.6], [27, s * 12], [19.6, s * 13], 9), (t) => 2 * (1 - t * 0.92)), '#d9c090', { w: 0.7, edge: 0.45 }); } for (const y of [-1.6, 0, 1.6]) b.mark([[17.5, y], [19.2, y]], 0.6); }
});
/** What is left of something large: a skull, ribs, a broken wheel. */
export function remains(g, x, y, kind, a = 0) {
  const bone = '#d8c9a8'; const b = brush(g, a, 1, x, y);
  if (kind === 0) { b.solid(limbOf([[-10, 0], [8, 0]], () => 0.9), bone, { w: 0.6 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.solid(limbOf(curve([-7 + i * 3.4, s * 0.8], [-5 + i * 3.4, s * 6], [-9 + i * 3.4, s * (7.4 - Math.abs(i - 2) * 0.9)], 7), (t) => 0.85 * (1 - t * 0.6)), bone, { w: 0.5, edge: 0.3 }); } else if (kind === 1) { cast(g, oval(x, y, 5, 4), 3); b.solid([[6, 0], [5, -2.4], [1, -4.6], [-4, -4], [-5.6, 0], [-4, 4], [1, 4.6], [5, 2.4]], bone, { w: 0.7, edge: 0.55 }); for (const s of [-1, 1]) b.solid(limbOf(curve([-1.6, s * 4], [0, s * 9], [5.6, s * 8.4], 8), (t) => 1.4 * (1 - t * 0.9)), lighter(bone, 0.2), { w: 0.55, edge: 0.35 }); } else { for (let i = 0; i < 8; i++) if (i !== 2 && i !== 5) b.rod([[0, 0], [Math.cos(i * 0.785) * 7, Math.sin(i * 0.785) * 7]], 0.9, '#5a4038'); g.lineWidth = 2.9; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, 7.4, 0.6, 5.4); g.stroke(); g.lineWidth = 1.7; g.strokeStyle = '#6b4a3c'; g.stroke(); round(g, x, y, 1.9, '#7a5a48', { w: 0.5 }); }
}

// ---------- plants and stones ----------
const clump = (x, y, r, i, n, deep = 1.25) => { const p = []; for (let k = 0; k < n; k++) { const [u, m, v] = [k, k + 0.5, k + 1].map((q) => (q / n) * 6.2832 + hash(i, 1) * 6); const q = (j) => r * (0.9 + hash(j % n, i) * 0.2); if (!k) p.push([x + Math.cos(u) * q(k), y + Math.sin(u) * q(k)]); p.push([x + Math.cos(m) * r * deep, y + Math.sin(m) * r * deep, x + Math.cos(v) * q(k + 1), y + Math.sin(v) * q(k + 1)]); } return shape(...p); };
/** A tree: a round crown of leaves, or the star of a fir. */
export function leafy(g, x, y, r, i, color) {
  if (i % 4 === 3) { // a fir: whorls of branches, one over the other
    castRound(g, x, y, r * 0.72, r * 1.5); const n = 9; const c = '#3f7a3c';
    for (const [q, k] of [[1.12, 0], [0.82, 1], [0.54, 2], [0.28, 3]]) { const pts = []; for (let s = 0; s < n; s++) { const a = ((s + k * 0.5) / n) * 6.2832; const far = r * q * (0.9 + hash(s, i + k) * 0.2); pts.push([x - k * 0.5 + Math.cos(a) * far, y - k * 0.6 + Math.sin(a) * far], [x - k * 0.5 + Math.cos(a + 0.35) * r * q * 0.66, y - k * 0.6 + Math.sin(a + 0.35) * r * q * 0.66]); } ink(g, shape(...pts), k === 3 ? lighter(c, 0.3) : toward(c, 0, 0) && (k % 2 ? lighter(c, 0.1) : darker(c, 0.16)), k ? 0.45 : 0.9); }
    return;
  }
  castRound(g, x, y, r * 0.95, r * 1.2); ink(g, clump(x, y, r * 0.96, i, 9), darker(color, 0.26), 1);
  g.save(); g.clip(clump(x, y, r * 0.96, i, 9)); g.fillStyle = color; g.fill(clump(x - r * 0.14, y - r * 0.16, r * 0.84, i + 1, 8));
  for (let k = 0; k < 7; k++) { const a = hash(i, k + 3) * 6.28; const d = r * (0.25 + hash(k, i + 3) * 0.5); const [u, v] = [x - r * 0.16 + Math.cos(a) * d, y - r * 0.18 + Math.sin(a) * d]; const s = r * (0.24 + hash(k, i) * 0.12); const lit = -Math.cos(a) * 0.6 - Math.sin(a) * 0.78; g.fillStyle = darker(color, 0.22); g.fill(clump(u + 0.6, v + 0.7, s, k + i, 6)); g.fillStyle = lit > 0 ? lighter(color, 0.16 + lit * 0.22) : lighter(color, 0.04); g.fill(clump(u, v, s, k + i, 6)); }
  g.restore();
}
/** A tree that burnt: its trunk and its bare branches. */
export function charred(g, x, y, r, i) {
  const c = '#4a3b3e'; for (const pass of [0, 1]) for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.2832 + hash(i, k) * 0.7; const l = r * (0.8 + hash(k, i) * 0.5); const [dx, dy] = pass ? [0, 0] : [3.2, 2.6]; const e = [x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l]; const m = [x + dx + Math.cos(a + 0.25) * l * 0.55, y + dy + Math.sin(a + 0.25) * l * 0.55]; const tip = [m[0] + Math.cos(a + 0.9) * l * 0.4, m[1] + Math.sin(a + 0.9) * l * 0.4];
    if (!pass) { line(g, [[x + dx, y + dy], m, e], 1.6, DARK); continue; } limb(g, [[x, y], m, e], (t) => 1.35 * (1 - t * 0.75), c, { w: 0.6, edge: 0.3 }); limb(g, [m, tip], (t) => 0.7 * (1 - t * 0.6), c, { w: 0.5, edge: 0.2 });
  }
  round(g, x, y, r * 0.24, '#5f4c4c', { w: 0.7 }); if (i % 3 === 0) { g.fillStyle = '#ff6a22'; g.fill(ellipse(x, y, r * 0.11)); }
}
export function shrub(g, x, y, i, dead) {
  if (dead) { for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + hash(i, k); const e = [x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4]; line(g, [[x, y], e], 1.3, '#1c1418'); line(g, [[x, y], e], 0.55, '#6b5756'); } return; }
  const c = ['#6f9f30', '#5f9434', '#87a836'][i % 3]; castRound(g, x, y, 4, 3); ink(g, clump(x, y, 4.1, i, 6), darker(c, 0.22), 0.8); g.fillStyle = c; g.fill(clump(x - 0.5, y - 0.6, 3.1, i, 6)); g.fillStyle = lighter(c, 0.26); g.fill(clump(x - 1.2, y - 1.3, 1.5, i + 2, 5));
  if (i % 3 === 0) for (let k = 0; k < 4; k++) ink(g, ellipse(x + Math.cos(k * 1.7) * 2.4, y + Math.sin(k * 1.7) * 2.4, 0.75), ['#e8694a', '#f2c33c', '#fff3e0'][i % 9 === 0 ? 0 : i % 2 ? 1 : 2], 0.3);
}
export const barrel = (g, x, y) => { castRound(g, x, y, 2.9, 4); round(g, x, y, 3, '#8a5a36', { w: 0.7 }); round(g, x, y, 2.1, '#c0834c', { w: 0.35, edge: 0.3 }); for (const u of [-0.7, 0.7]) line(g, [[x + u, y - 1.8], [x + u, y + 1.8]], 0.3, '#6f4528'); };
export function stoneheap(g, x, y, i, burnt, k = 1) { const c = burnt ? '#6b6068' : '#b3a897'; for (const [u, v, r] of [[-3, 1.4, 3], [2.4, 0.4, 3.8], [-0.4, -2.8, 2.5], [5.4, 3.4, 1.7]]) lump(g, x + u * k, y + v * k, r * k, i + Math.round(u), c); }
/** What is left of a temple: round stumps in a ring, slabs between them. */
export function pillars(g, x, y) {
  const c = '#cdc3ae'; for (const [u, v, a] of [[-4, 3, 0.4], [6, -3, 1.2], [1, 9, 2]]) { const t = turner(x + u, y + v, a); part(g, [[-4.6, -2.8], [4.2, -3.2], [4.8, 2.6], [-3.8, 3]].map(t), darker(c, 0.1), { w: 0.7, edge: 0.5 }); }
  for (let i = 0; i < 8; i++) { if (i === 5) continue; const a = (i / 8) * 6.2832 + 0.2; const [u, v] = [x + Math.cos(a) * 15, y + Math.sin(a) * 15]; const r = i % 3 ? 3.6 : 3; castRound(g, u, v, r, 4 + (i % 3) * 4); round(g, u, v, r, c); round(g, u, v, r * 0.62, lighter(c, 0.2), { w: 0.4, edge: 0.4 }); }
  { const b = brush(g, 0.7, 1, x + Math.cos(4.13) * 15, y + Math.sin(4.13) * 15); cast(g, [[0, -2.6], [13, -2.6], [13, 2.6], [0, 2.6]].map(b.t), 2.5); for (let u = 0; u < 13; u += 4.4) b.solid([[u, -2.7], [u + 4, -2.7], [u + 4, 2.7], [u, 2.7]], c, { w: 0.7, edge: 0.5 }); } // one that fell
}
/** A place for a tower: a ring of stones on bare earth. */
export const plot = at0((g, burnt) => {
  const c = burnt ? '#6b6068' : '#d3c8b0'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.1; lump(g, Math.cos(a) * 16, Math.sin(a) * 16, 3 + hash(i, 4) * 0.9, i, c, 2); }
});
export function boat(g, x, y, a, s = 1) {
  const b = brush(g, a, s, x, y); g.fillStyle = 'rgba(20,50,60,.34)'; g.fill(shape(...[[12, 0], [6, -5, -8, -4.4], [-10, 0, -8, 4.4], [6, 5, 12, 0]].map(turner(x + 2, y + 2, a, s))));
  b.solid([[12.4, 0], [6, -5.4, -8, -4.8], [-10.4, 0, -8, 4.8], [6, 5.4, 12.4, 0]], '#b0763c', { w: 0.9, edge: 0.6 }); b.flat([[10, 0], [5, -3.6, -7, -3.2], [-8.6, 0, -7, 3.2], [5, 3.6, 10, 0]], '#6d4627', 0.5); for (const u of [-4, 1.6]) b.solid([[u, -3.6], [u + 1.9, -3.6], [u + 1.9, 3.6], [u, 3.6]], '#d3a468', { w: 0.5, edge: 0.3 }); for (const q of [-1, 1]) b.rod([[-1, q * 2], [3.4, q * 9]], 0.6, '#c9a06a');
}
