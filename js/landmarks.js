// The great sights of the big map, one per country. `paint(g, burnt)` draws around 0,0; `room` is how far to the sides and up or down nothing else may stand; `full` tells that its place has no room for a larger picture.
import { hash, darker, lighter, ellipse, shape, ink, cel, line, shadow, flag } from './paint.js';
import { cypress, flame, spire } from './scenery.js';
import { crater } from './props.js';
import { giant, mouth } from './giants.js';
import { WORLD } from './world.js';
import { GOLD, raise } from './joinery.js';
import { loft } from './solids.js';
import { cottage, rampart, slimTower, turret } from './village.js';

const ROOFS = ['#c9573a', '#4a78b8', '#b0483a'];
const ripple = (g, x, y, w, c) => { // where something stands in the water: broken lines of foam before it, no disc
  g.save();
  g.lineCap = 'round'; g.strokeStyle = c;
  for (const [k, from, to, width] of [[1, 0.2, 1.35, 1.4], [1, 1.75, 2.95, 1.4], [1.24, 0.85, 1.7, 0.9]]) { g.lineWidth = width; g.beginPath(); g.ellipse(x, y, w * k, w * 0.27 * k, 0, from, to); g.stroke(); }
  g.restore();
};
const fill = (g, path, color) => { g.fillStyle = color; g.fill(path); };

/** The ship that came to help: a mast and a bow. */
export function wreck(g, x, y, burnt, foam) {
  g.save();
  g.translate(x, y - 50);
  line(g, [[8, 50], [13, 27]], 3.4); line(g, [[8, 50], [13, 27]], 1.8, '#c08a50');
  line(g, [[6, 34], [20, 38]], 2.4); line(g, [[6, 34], [20, 38]], 1.1, '#c08a50');
  cel(g, shape([-10, 52], [-13, 40, -7, 35], [2, 45, 11, 47], [12, 52]), burnt ? '#5a4a4c' : '#8a5a34', 1.4, 1.1);
  ripple(g, 0, 50, 14, foam);
  g.restore();
}

// A bay town after the flood: the ridge of a house still looks out of the water, the rest shows through it.
function sunken(g, x, y, k, roof, burnt, sea) {
  const whole = () => { g.translate(x, y + 5 * k); g.rotate((hash(x, 5) - 0.5) * 0.24); cottage(g, 0, 0, roof, burnt, k * 1.1); };
  g.save(); g.globalAlpha = 0.3; whole(); g.restore();
  g.save();
  g.beginPath(); g.rect(x - 20 * k, y - 40, 40 * k, 40); g.clip();
  whole();
  g.restore();
  ripple(g, x, y - 1, 12 * k, sea.foam);
}
function islet(g, x, y, w, burnt, foam) { // a hilltop that stayed dry: grass over a cliff of rock
  const rim = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; const r = 0.88 + hash(i, Math.round(x)) * 0.24; return [x + Math.cos(a) * w * r, y + Math.sin(a) * w * 0.44 * r]; });
  const front = rim.filter(([, v]) => v > y - 1).sort((a, b) => b[0] - a[0]);
  const rock = burnt ? '#4d434e' : '#b98a58';
  ink(g, shape(...rim.map(([u, v]) => [x + (u - x) * 1.22, y + 7 + (v - y) * 1.3])), burnt ? 'rgba(125,154,166,.35)' : 'rgba(196,240,238,.6)', 0); // shoals
  const cliff = shape(...front, ...front.map(([u, v], i) => [x + (u - x) * 0.96, v + 7.4 + (i % 2) * 1.6]).reverse());
  ink(g, cliff, rock, 1.2);
  front.slice(1).forEach(([u, v], i) => { const [p, q] = front[i]; fill(g, shape([p, q], [u, v], [x + (u - x) * 0.97, v + 6.6], [x + (p - x) * 0.97, q + 6.6]), u + p < x * 2 ? (i % 2 ? '#0000' : darker(rock, 0.12)) : darker(rock, i % 2 ? 0.42 : 0.28)); }); // facets, dark on the right
  ink(g, shape(...rim), burnt ? '#5a5260' : '#86bb45', 1.2);
  fill(g, shape(...rim.map(([u, v]) => [x - w * 0.05 + (u - x) * 0.82, y - 0.8 + (v - y) * 0.74])), burnt ? '#6a6070' : '#a6d25c');
  g.save(); g.translate(x, y + 9.4); g.scale(1, 1.5); ripple(g, 0, 0, w * 1.12, foam); g.restore();
}
function planks(g, a, b, burnt) { // a foot bridge on piles
  const wood = burnt ? '#5a4a4c' : '#c08a50';
  for (let t = 0.12; t < 1; t += 0.25) { const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; line(g, [[x, y], [x, y + 6]], 2, '#3a2418'); }
  line(g, [a, b], 6.4); line(g, [a, b], 4.6, wood);
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
  for (let i = 1; i < n; i++) { const [x, y] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; line(g, [[x, y - 2], [x, y + 2]], 0.6, darker(wood, 0.6)); }
}
// Tall slim houses of old families, crowded on a rock of white stone.
function hillTown(g, burnt, roof, salt, towers, houses) {
  const [stone, cliff] = [burnt ? '#5b5360' : '#e6d5ae', burnt ? '#4a414e' : '#d8c08e'];
  raise(g, (S) => { // the rock: broken faces below, a meadow on top
    const edge = (q, h) => Array.from({ length: 19 }, (_, i) => { const a = (i / 19) * Math.PI * 2; const d = q * (0.95 + hash(i, salt + 3) * 0.08); return [Math.cos(a) * 48 * d, h, Math.sin(a) * 25 * d]; });
    S.put(loft([edge(1, 0), edge(1.03, 5), edge(0.95, 13)]), cliff, 1);
    S.face(edge(0.9, 13.1), burnt ? '#5c5566' : '#b9cc74', 0.7, burnt ? '#2f262e' : '#5b6a35');
  }, { ground: null, yaw: 0, y: 10.5 });
  for (const [i, [x, y, h, w, spired]] of towers.entries()) slimTower(g, x, y, w, h, stone, { burnt, roof: spired ? roof : null, k: 1.5, seed: i + salt, turn: (i * 3 + salt) % 8 });
  for (const [x, y, k] of houses) cottage(g, x, y, roof, burnt, k);
  if (burnt) { flame(g, -30, 2, 1.7); flame(g, 32, 4, 1.5); } else { const [x, y, h, w] = towers.find((t) => t[4]); flag(g, x, y - h - w * 0.9, 9, salt ? '#3f86e0' : '#e8452e', 7); for (const [x, y] of [[-44, 5], [46, 4]]) cypress(g, x, y, 20); }
}

/** `spot` is the battle whose win frees it. */
const SIZES = [0.5, 0.5, 0.5, 0.46, 0.5, 0.44, 0.66]; // on the big map, so that the land stays greater than what stands on it
const stands = (i, dx = 0, dy = 0) => ({ spot: WORLD.spots[i], x: WORLD.marks[i][0] + dx, y: WORLD.marks[i][1] + dy, size: SIZES[i] }); // by the place of its battle
export const LANDMARKS = [
  { ...stands(0), room: [45, 31], paint(g, burnt) { // a walled city: three gates, a keep above the roofs
    const stone = burnt ? '#6f6370' : '#d6bf94';
    const dim = darker(stone, 0.1);
    shadow(g, 5, 12, 86, 30);
    ink(g, shape([-74, 0], [-56, -22], [0, -32], [56, -22], [74, 0], [44, 26], [-44, 26]), burnt ? '#4d454d' : '#d9bd86', 0.8);
    rampart(g, [0, -31], [-52, -22], 9, dim); rampart(g, [52, -22], [0, -31], 9, dim); rampart(g, [-52, -22], [-74, 0], 9, dim); rampart(g, [74, 0], [52, -22], 9, dim);
    for (const x of [-52, 52]) turret(g, x, -21, 15, burnt, ROOFS[1], 6);
    for (const [x, y, i] of [[-34, -15, 0], [33, -16, 2], [-50, -5, 1], [51, -6, 0]]) cottage(g, x, y, i, burnt, 0.95);
    for (const x of [-15, 15]) turret(g, x, -17, 33, burnt, ROOFS[1], 5.4);
    raise(g, (S) => { // the keep: one block on another, its tower over all roofs
      S.box(0, 0, 0, 16, 15, 12, stone); S.stones(S.front(0, 0, 6.05), 15, 14, stone, 6, 3); S.stones(S.right(8.05, 0, 0), 11, 14, darker(stone, 0.4), 4, 5);
      S.parapet(0, 15, 0, 17, 13, stone, { size: 2.2, gap: 1.6 });
      const F = S.front(0, 0, 6.05);
      S.door(F, 0, 4.6, 6.6, { color: burnt ? '#c5361a' : undefined }); for (const a of [-5.4, 5.4]) S.slit(F, a, 8.4, 3);
      S.box(0, 15, -1, 8.6, 9, 7.4, lighter(stone, 0.1)); S.slit(S.front(0, 15, 2.75), 0, 3.4, 3); S.slit(S.right(4.35, 15, -1), 0, 3.4, 3);
      S.parapet(0, 24, -1, 9.6, 8.4, stone, { size: 2, gap: 1.4 });
      if (!burnt) S.flag(0, 24, -1, 9, '#e8452e', { long: 7 });
    }, { ground: null, y: -12, k: 1.45 });
    for (const [x, y, i] of [[-31, 0, 2], [30, -1, 1], [-13, 6, 1], [12, 7, 0], [-46, 8, 0], [47, 8, 2], [-27, 13, 1], [28, 13, 0]]) cottage(g, x, y, i, burnt, 0.95);
    if (burnt) for (const [x, y, k] of [[-34, -20, 2.2], [20, 2, 1.8], [44, -8, 2]]) flame(g, x, y, k);
    // the front wall and its gates
    rampart(g, [-74, 2], [-44, 28], 13, stone); rampart(g, [44, 28], [74, 2], 13, stone); rampart(g, [-44, 28], [44, 28], 14, stone);
    for (const [x, y] of [[-59, 16], [59, 16], [0, 29]]) raise(g, (S) => { // gatehouses: two round towers and the arch between them
      for (const s of [-1, 1]) { S.round(s * 4.2, 0, 0, [[0, 3], [1, 2.8], [1.6, 2.5], [12, 2.3], [12.8, 2.9], [14.6, 2.9]], stone, { n: 16 }); S.slit(S.front(s * 4.2, 0, 2.6), 0, 6, 2.4); if (s < 0) { S.box(0, 0, 0, 7, 11.4, 4, stone); S.parapet(0, 11.4, 0, 7, 4, lighter(stone, 0.14), { size: 1.6, gap: 1.2, high: 1.5 }); S.door(S.front(0, 0, 2.05), 0, 4, 7, { color: burnt ? '#c5361a' : '#7a4526' }); } }
      if (!burnt) S.banner(S.front(0, 0, 2.2), 0, 11, 2.6, 3.6, '#3f86e0');
    }, { ground: null, x, y, k: 1.55, yaw: -0.16 });
    for (const [x, y] of [[-75, 4], [-42, 31], [42, 31], [75, 4]]) turret(g, x, y, 21, burnt);
  } },
  { ...stands(1), room: [43, 26], paint(g, burnt) { // a town in a ring of standing stones; in hell's hands they burn
    g.scale(1.4, 1.4);
    shadow(g, 3, 4, 58, 30);
    ink(g, ellipse(0, 0, 53, 27), burnt ? '#8a2a1a' : '#4fa9c6', 1, burnt ? '#2f262e' : '#5a4a1c');
    ink(g, ellipse(0, 0, 49, 24.4), burnt ? '#ee5a1f' : '#5bbdd2', 0);
    ink(g, ellipse(0, 0.4, 45, 21.8), burnt ? '#ffb02e' : '#c4eef0', 0);
    ink(g, ellipse(0, 0.5, 42, 20), burnt ? '#5d555c' : '#b9c23c', 0.7, burnt ? '#2f262e' : '#5a4a1c');
    ink(g, ellipse(0, 3, 27, 11), burnt ? '#4d454d' : '#d9bd86', 0);
    const ring = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + 0.26).sort((a, b) => Math.sin(a) - Math.sin(b));
    const stone = (a) => { // tall slabs, each with a rune
      const [x, y, h] = [Math.cos(a) * 50, Math.sin(a) * 25 + 2, 16 + hash(Math.round(a * 9), 4) * 6];
      if (burnt) { spire(g, x, y, h + 2); flame(g, x + 4, y + 2, 1.5); return; }
      const lean = (hash(4, Math.round(a * 9)) - 0.5) * 2;
      raise(g, (S) => {
        const tall = h / 1.3 / 0.89;
        S.put(loft([[0, 1], [tall * 0.6, 0.94], [tall, 0.5]].map(([t, q], i) => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([p, r], j) => [p * 2.8 * q + lean * (t / tall), t + (i === 2 ? (hash(j, Math.round(a * 7)) - 0.5) * 2 : 0), r * 1.7 * q]))), '#bdb6ab');
        const F = S.front(lean * 0.5, tall * 0.5, 1.75);
        for (const [w, c] of [[1.5, '#2a5f74'], [0.8, '#8fe6f4']]) S.stroke([F(-0.6, 2.4), F(0.9, 1), F(-0.5, -1)], w, c);
      }, { ground: null, x, y, k: 1.3 });
    };
    for (const a of ring) if (Math.sin(a) < 0) stone(a);
    cottage(g, -19, -1, 0, burnt, 0.9);
    cottage(g, 19, 0, 2, burnt, 0.9);
    turret(g, 0, 3, 27, burnt, '#c9573a');
    if (!burnt) flag(g, 0, -42, 8, '#ffc42e', 7);
    cottage(g, -11, 12, 1, burnt, 0.9);
    cottage(g, 12, 12, 0, burnt, 0.9);
    for (const a of ring) if (Math.sin(a) >= 0) stone(a);
  } },
  { ...stands(2, 5, 4), room: [38, 29], full: true, paint(g, burnt) { // the sea took the lower town; those who stayed live on what looks out of it. Open water lies between all parts and around them.
    const sea = { foam: burnt ? '#7d9aa6' : '#f2fdfc' };
    for (const [x, y, w] of [[-15, -20, 8], [16, -12, 7], [-34, 44, 8], [40, 42, 8]]) fill(g, shape([x - w, y], [x, y - w * 0.45], [x + w, y], [x, y + w * 0.45]), burnt ? 'rgba(20,40,56,.22)' : 'rgba(24,112,146,.2)'); // houses that lie too deep
    sunken(g, -38, -17, 0.95, 1, burnt, sea);
    sunken(g, 38, -21, 0.95, 0, burnt, sea);
    // the church, leaning, its clock long stopped
    g.save();
    g.translate(0, -8);
    g.save();
    g.beginPath(); g.rect(-60, -90, 120, 91); g.clip();
    g.rotate(0.09);
    raise(g, (S) => { // as the bell tower that stands in a lake in the Tyrol: arches under a steep pyramid
      const [stone, roof] = [burnt ? '#6f6370' : '#e6d2a8', burnt ? '#3d3239' : '#4a78b8'];
      S.box(0, 0, 0, 9, 24, 9, stone);
      const walls = [S.front(0, 0, 4.55), S.right(4.55, 0, 0)];
      for (const [i, P] of walls.entries()) { S.stones(P, 8.6, 9, i ? darker(stone, 0.4) : stone, 3, i + 2); S.door((s, t, o) => P(s, t + 16.6, o), 0, 3.6, 5.6, { dark: true, frame: lighter(stone, 0.3) }); }
      S.door(S.front(0, 4, 4.55), 0, 3.6, 5, { color: '#4a3a34' });
      const [x, y] = S.at(S.front(0, 0, 4.7)(0, 13.2)); ink(g, ellipse(x, y, 4, 4.2), burnt ? '#ff8b2b' : '#fff6df', 0.9); line(g, [[x, y], [x, y - 2.8]], 0.9); line(g, [[x, y], [x + 2, y + 0.8]], 0.9);
      S.box(0, 24, 0, 10.6, 1.4, 10.6, lighter(stone, 0.2));
      const e = 5.8;
      S.put(loft([[[-e, 25.4, -e], [-e, 25.4, e], [e, 25.4, e], [e, 25.4, -e]], [[-0.1, 39, -0.1], [-0.1, 39, 0.1], [0.1, 39, 0.1], [0.1, 39, -0.1]]]), roof);
      S.shingles((a, b) => [(a * 2 - 1) * e * (1 - b), 25.4 + b * 13.6, e * (1 - b)], [0, e, 13.6], roof, 4, 4, 2); S.shingles((a, b) => [e * (1 - b), 25.4 + b * 13.6, (1 - a * 2) * e * (1 - b)], [13.6, e, 0], roof, 4, 4, 5);
      if (!burnt) S.ball(0, 39.6, 0, 1.2, GOLD);
    }, { ground: null, y: 7, k: 1.35, shadow: null });
    g.restore();
    ripple(g, 0, 0, 14, sea.foam);
    g.restore();
    islet(g, -32, 14, 18, burnt, sea.foam);
    islet(g, 32, 14, 18, burnt, sea.foam);
    planks(g, [-16, 16], [16, 16], burnt);
    if (!burnt) cypress(g, -43, 13, 15);
    cottage(g, -30, 15, 0, burnt, 1.1);
    cottage(g, 25, 16, 1, burnt, 1);
    turret(g, 40, 14, 20, burnt, '#c9573a', 5.6);
    wreck(g, 0, 50, burnt, sea.foam);
  } },
  { ...stands(3, 9, -5), room: [53, 29], paint: giant }, // something huge lay down here to die
  { ...stands(4, -34, 2), room: [34, 26], paint(g, burnt) { // two towns that never agreed, each with its towers
    g.scale(1.16, 1.16);
    hillTown(g, burnt, '#cf6440', 0, [[-21, -6, 42, 10], [5, -8, 56, 11, true], [27, -5, 33, 9.4]], [[-36, 1, 0.9], [-9, -2, 0.95], [15, -1, 0.9], [38, 0, 0.9], [-24, 9, 1], [0, 10, 1.05], [25, 9, 1]]);
  } },
  { ...stands(4, 34, -2), room: [30, 24], paint(g, burnt) {
    g.scale(1.02, 1.02);
    hillTown(g, burnt, '#4f7db0', 1, [[-30, -5, 28, 10], [-8, -8, 34, 14, true], [14, -7, 50, 8.4], [30, -5, 24, 10]], [[-20, 0, 0.95], [3, -1, 0.9], [24, 1, 1], [-37, 6, 0.9], [-12, 9, 1.1], [12, 10, 0.95], [36, 8, 0.9]]);
  } },
  { ...stands(5, 0, 6), room: [68, 54], paint: mouth }, // a skull the size of a mountain, and the river of fire runs out of it
  { ...stands(6), room: [34, 39], paint: (g, burnt) => crater(g, 0, 0, 54, 56, burnt) }, // the fire mountain, for battles still to come
];
