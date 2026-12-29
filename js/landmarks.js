// The great sights of the big map, one per country. `paint(g, burnt)` draws around 0,0; `room` is how far to the sides and up or down nothing else may stand; `full` tells that its place has no room for a larger picture.
import { hash, darker, ellipse, shape, ink, cel, line, shadow, drum, block, cone, house, door, hole, flag, rock } from './paint.js';
import { cypress, flame, spire } from './scenery.js';
import { crater } from './props.js';
import { giant, mouth } from './giants.js';
import { WORLD } from './world.js';

const ROOFS = ['#c9573a', '#4a78b8', '#b0483a'];
export const cottage = (g, x, y, roof, burnt, k = 1) => {
  shadow(g, x + 2, y + 0.5, 11 * k, 4 * k);
  house(g, x, y, 15 * k, 7 * k, 7 * k, burnt ? '#6d6065' : '#efdfbb', burnt ? '#3d3239' : ROOFS[roof] ?? roof, false);
  door(g, x - 3 * k, y, 3.2 * k, 4.6 * k, '#7a4526', null);
  hole(g, x + 3.6 * k, y - 2 * k, 2.6 * k, 2.8 * k, burnt ? '#ff8b2b' : '#ffd35a');
};
const turret = (g, x, y, h, burnt, roof = '#4a78b8', r = 7.4) => {
  drum(g, x, y, r, h, burnt ? '#6f6370' : '#d8bd90', { top: r * 0.92, stones: 7 });
  cone(g, x, y - h, r * 1.19, r * 1.75, burnt ? '#3d3239' : roof);
};
const slit = (g, x, y, burnt) => hole(g, x, y, 2, 3.4, burnt ? '#ff8b2b' : '#5a3d30');
const wall = (g, [ax, ay], [bx, by], h, stone) => { // from a to b, with battlements
  cel(g, shape([ax, ay], [bx, by], [bx, by - h], [ax, ay - h]), stone, 1.4, 0.7);
  const n = Math.round(Math.hypot(bx - ax, by - ay) / 6.4);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; block(g, ax + (bx - ax) * t, ay + (by - ay) * t - h, 3.6, 3, 1, stone); }
  for (let i = 0; i < n; i++) { const [t, v] = [hash(i, ax), 0.2 + hash(bx, i) * 0.5]; line(g, [[ax + (bx - ax) * t, ay + (by - ay) * t - h * v], [ax + (bx - ax) * t + 2.6, ay + (by - ay) * t - h * v + ((by - ay) / (bx - ax)) * 2.6]], 0.6, darker(stone, 0.4)); }
};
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
  const whole = () => { g.translate(x, y + 5 * k); g.rotate((hash(x, 5) - 0.5) * 0.24); house(g, 0, 0, 17 * k, 8 * k, 9 * k, burnt ? '#6d6065' : '#efdfbb', burnt ? '#3d3239' : ROOFS[roof], roof === 2); };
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
  const stone = burnt ? '#5b5360' : '#e6d5ae';
  shadow(g, 4, 9, 52, 17);
  cel(g, shape([-48, 0], [-47, 12], [-36, 18], [-18, 21], [2, 20], [20, 22], [38, 17], [48, 10], [49, -1], [0, -12]), burnt ? '#4a414e' : '#d3ba86', 4, 0.9);
  for (const u of [-38, -27, -15, -4, 9, 22, 33, 42]) line(g, [[u, 3 + hash(u, 1) * 4], [u + 1, 15 - Math.abs(u) * 0.06]], 1, darker(burnt ? '#4a414e' : '#d3ba86', 0.4));
  ink(g, ellipse(0, -1, 47, 12), burnt ? '#5c5566' : '#c4d08e', 0.8, burnt ? '#2f262e' : '#5b6a35');
  for (const [x, y, h, w, spired] of towers) {
    block(g, x, y, w, h, 2, stone);
    for (let v = 9; v < h - 5; v += 8) slit(g, x + (hash(v, salt) - 0.5) * 3, y - v, burnt);
    if (spired && !burnt) cone(g, x, y - h, w * 0.72, 9, roof); else { block(g, x, y - h, w + 2.4, 2.6, 2.4, stone); for (const u of [-0.4, 0, 0.4]) block(g, x + u * (w + 1), y - h - 2.4, 2, 2.4, 1, stone); }
  }
  for (const [x, y, k] of houses) cottage(g, x, y, roof, burnt, k);
  if (burnt) { flame(g, -30, 2, 1.7); flame(g, 32, 4, 1.5); } else { const [x, y, h, w] = towers.find((t) => t[4]); flag(g, x, y - h - w * 0.9, 9, salt ? '#3f86e0' : '#e8452e', 7); for (const [x, y] of [[-44, 5], [46, 4]]) cypress(g, x, y, 20); }
}

/** `spot` is the battle whose win frees it. */
const SIZES = [0.5, 0.5, 0.5, 0.46, 0.5, 0.44, 0.66]; // on the big map, so that the land stays greater than what stands on it
const stands = (i, dx = 0, dy = 0) => ({ spot: WORLD.spots[i], x: WORLD.marks[i][0] + dx, y: WORLD.marks[i][1] + dy, size: SIZES[i] }); // by the place of its battle
export const LANDMARKS = [
  { ...stands(0), room: [45, 31], paint(g, burnt) { // a walled city: three gates, a keep above the roofs
    const stone = burnt ? '#6f6370' : '#d6bf94';
    shadow(g, 5, 12, 86, 30);
    ink(g, shape([-74, 0], [-56, -22], [0, -32], [56, -22], [74, 0], [44, 26], [-44, 26]), burnt ? '#4d454d' : '#d9bd86', 0.8);
    wall(g, [-74, 0], [-52, -22], 9, darker(stone, 0.12)); wall(g, [-52, -22], [0, -31], 9, darker(stone, 0.12)); wall(g, [0, -31], [52, -22], 9, darker(stone, 0.12)); wall(g, [52, -22], [74, 0], 9, darker(stone, 0.12));
    for (const [x, y] of [[-52, -21], [52, -21]]) turret(g, x, y, 15, burnt, ROOFS[1], 6);
    for (const [x, y, i] of [[-34, -15, 0], [33, -16, 2], [-50, -5, 1], [51, -6, 0]]) cottage(g, x, y, i, burnt, 0.95);
    // the keep
    for (const x of [-15, 15]) turret(g, x, -14, 33, burnt, ROOFS[1], 5.4);
    block(g, 0, -8, 27, 27, 5, stone, 3);
    for (const x of [-8, 0, 8]) slit(g, x, -23, burnt);
    door(g, 0, -8, 8, 12);
    block(g, 0, -40, 15, 13, 3, stone, 2);
    for (const x of [-5.6, 0, 5.6]) block(g, x, -53, 3.4, 3.2, 1.4, stone);
    slit(g, 0, -44, burnt);
    if (!burnt) flag(g, 0, -56, 15, '#e8452e', 11);
    for (const [x, y, i] of [[-31, 0, 2], [30, -1, 1], [-13, 6, 1], [12, 7, 0], [-46, 8, 0], [47, 8, 2], [-27, 13, 1], [28, 13, 0]]) cottage(g, x, y, i, burnt, 0.95);
    if (burnt) for (const [x, y, k] of [[-34, -20, 2.2], [20, 2, 1.8], [44, -8, 2]]) flame(g, x, y, k);
    // the front wall and its gates
    wall(g, [-74, 2], [-44, 28], 13, stone); wall(g, [44, 28], [74, 2], 13, stone); wall(g, [-44, 28], [44, 28], 14, stone);
    for (const [x, y] of [[-59, 17], [0, 31], [59, 17]]) { // gatehouses
      block(g, x, y, 17, 19, 3, stone, 2);
      door(g, x, y, 9, 12, burnt ? '#c5361a' : '#7a4526', burnt ? '#4d424e' : '#a58d63');
      for (const u of [-6, 0, 6]) block(g, x + u, y - 19, 3.6, 3, 1.4, stone);
      if (!burnt) cel(g, shape([x - 2.6, y - 17.6], [x + 2.6, y - 17.6], [x + 2.6, y - 13], [x, y - 11], [x - 2.6, y - 13]), '#3f86e0', 0.6, 0.5);
    }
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
      shadow(g, x + 1.6, y + 0.4, 6, 2.2);
      const lean = (hash(4, Math.round(a * 9)) - 0.5) * 3;
      cel(g, shape([x - 4, y], [x - 3.6 + lean, y - h * 0.86], [x - 0.6 + lean, y - h], [x + 3.4 + lean, y - h * 0.9], [x + 4.4, y], [x, y + 1.4]), '#b9b3a6', 1.4, 0.7);
      line(g, [[x - 1 + lean * 0.5, y - h * 0.66], [x + 1.4 + lean * 0.5, y - h * 0.54], [x - 0.6 + lean * 0.5, y - h * 0.4]], 0.9, '#5bbdd2');
    };
    for (const a of ring) if (Math.sin(a) < 0) stone(a);
    cottage(g, -19, -1, 0, burnt, 0.9);
    cottage(g, 19, 0, 2, burnt, 0.9);
    turret(g, 0, 3, 27, burnt, '#c9573a');
    slit(g, 0, -12, burnt);
    if (!burnt) flag(g, 0, -36, 8, '#ffc42e', 7);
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
    block(g, 0, 8, 18, 40, 3.4, burnt ? '#6f6370' : '#e3cda0', 2.4);
    block(g, 0, -29, 21, 3.4, 3.6, burnt ? '#5d535e' : '#c9ad78', 1.4);
    ink(g, ellipse(0, -20, 5.2), burnt ? '#ff8b2b' : '#fff6df', 1);
    line(g, [[0, -20], [0, -23.4]], 1); line(g, [[0, -20], [2.6, -18.8]], 1);
    door(g, 0, 0, 7, 10, '#4a3a34');
    cel(g, shape([-12.4, -32], [0, -60], [12.4, -32], [0, -28, -12.4, -32]), burnt ? '#3d3239' : '#4a78b8', 2.6, 0.9);
    ink(g, ellipse(0, -61, 2.2), '#ffc93c', 0.8);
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
