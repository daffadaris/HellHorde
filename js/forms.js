// The forms a tower takes for good after level 3, at levels 4 and 5: each shows what it does. At level 5 there is more of it, in gold, with fire on both sides.
import { INK, FLAT, darker, lighter, ellipse, shape, rect, ink, line, glow } from './paint.js';
import { DARKWOOD, IRON, BRASS, SKIN, FOOT, GLASS, PINK, part, limbOf, oval, curve, rivet, dim, on, wall, wider, band, stones, plating, deck, shard, finger, fire, torches, house } from './craft.js';
import { CREW, banner } from './folk.js';
import { worn } from './kingdom.js';

const top = (level, plain) => (level > 4 ? BRASS : plain);
const along = ([ax, ay], [bx, by], q) => [ax + (bx - ax) * q, ay + (by - ay) * q];
/** A clamp of metal round a limb: `points` is its middle line, `i` where on it. */
function clamp(g, points, i, color, w = 1.8) {
  const [[ax, ay], [bx, by]] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
  g.save(); g.translate(...points[i]); g.rotate(Math.atan2(by - ay, bx - ax));
  part(g, [[-0.7, -w], [0.7, -w], [0.7, w], [-0.7, w]], color, { w: 0.34, edge: 0.25 });
  g.restore();
}
/** A bolt as thick as a man, from `a` to its point `b`. */
function spear(g, a, b, w, wood, steel, head = 4) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  g.save(); g.translate(...a); g.rotate(Math.atan2(dy, dx));
  part(g, [[0, -w], [long - head * 0.7, -w], [long - head * 0.7, w], [0, w]], wood, { w: 0.4, edge: 0.25 });
  line(g, [[1, 0.1], [long - head, 0.1]], 0.2, darker(wood, 0.35));
  part(g, [[long - head, -w * 0.8], [long - head * 1.12, -w * 2.5], [long, 0], [long - head * 1.12, w * 2.5], [long - head, w * 0.8]], steel, { w: 0.44, edge: 0.35, shine: 0.9 });
  g.fillStyle = 'rgba(40,44,62,.4)'; g.fill(shape([long - head * 0.9, 0.1], [long - 0.4, 0.05], [long - head * 1.05, w * 2.2]));
  g.restore();
}
function ironChain(g, x, y, n, metal, w = 0.75) {
  for (let i = 0; i < n; i++) { const q = i % 2 ? rect(x - 0.35, y + i * 1.4 - 0.9, 0.7, 1.9, 0.35) : ellipse(x, y + i * 1.4, w, 1); for (const [k, c] of [[1.1, INK], [0.52, metal]]) { g.lineWidth = k; g.strokeStyle = c; g.stroke(q); } }
}
function bigHook(g, x, y, k, color) { // hangs from x, y and opens to the right
  const bend = [[x, y], [x + 0.1 * k, y + 1.8 * k], ...curve([x + 0.1 * k, y + 1.8 * k], [x + 3 * k, y + 4.4 * k], [x - 0.3 * k, y + 6 * k], 7).slice(1), ...curve([x - 0.3 * k, y + 6 * k], [x - 4 * k, y + 6.6 * k], [x - 3.4 * k, y + 2.2 * k], 8).slice(1)];
  part(g, limbOf(bend, (q) => (q > 0.7 ? 1.1 - ((q - 0.7) / 0.3) : 1.1) * k), color, { edge: 0.35, shine: 0.85 });
  part(g, oval(x, y, 0.95 * k), color, { w: 0.36 });
}
/** The foot of every Hook tower: chain wound round a reel, and the deck on posts. Gives back the wall of the deck. */
function reel(g, timber, stone, metal, trim) {
  const base = { foot: 10, top: 9.8, h: 2.6 };
  const drum = { foot: 7.9, top: 7.9, h: 5.4, y: 0.4 };
  const t = { foot: 9.3, top: 9.3, h: 2.2, y: FOOT - 7 };
  stones(g, base, 0, 1, stone, 2, 12); deck(g, base, lighter(stone, 0.2), '#3e2c28', 0.1);
  wall(g, drum, 0, 1, '#3f2f2c');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) {
    const k = -1.45 + ((i + (r % 2) * 0.5) / 11.5) * 2.9;
    const [x, y] = on(wider(drum, 0.5), Math.sin(k), 0.1 + r * 0.25);
    const [c, w] = [dim(metal, Math.sin(k)), 0.35 + Math.cos(k) * 0.9];
    ink(g, ellipse(x, y, w, 0.72), c, 0.32); g.fillStyle = '#3f2f2c'; g.fill(ellipse(x, y + 0.1, w * 0.5, 0.26));
  }
  for (const s of [-1, 1]) { const [x] = on(base, s * 0.9, 0); part(g, [[x - 1.2, 4.6], [x - 1, -4.4], [x + 1, -4.4], [x + 1.2, 4.6]], timber, { round: true }); for (const v of [3.2, -2.6]) rivet(g, x, v, 0.42, trim); }
  plating(g, t, 0, 1, timber, 8, 3); band(g, t, 0.55, 1, trim, 9);
  deck(g, t, lighter(trim, 0.15), '#5a3b2c');
  return t;
}
/** A man at the crank, his feet on x, y. */
function crank(g, x, y, trim) {
  part(g, [[x + 3, y + 0.6], [x + 3.2, y - 5], [x + 4.6, y - 5], [x + 4.8, y + 0.6]], DARKWOOD, { w: 0.42 });
  CREW.winch(g, x, y, 3, true);
  line(g, [[x + 0.2, y - 3.5], [x + 4, y - 4.1]], 1.2); line(g, [[x + 0.2, y - 3.5], [x + 4, y - 4.1]], 0.65, '#c08a50');
  part(g, oval(x + 3.9, y - 4.1, 1.05), trim, { w: 0.36, edge: 0.25 });
  for (const u of [0.9, 2.5]) ink(g, ellipse(x + u, y - 3.6 - u * 0.1, 0.6), SKIN, 0.26);
}
/** The rock of every Soul beam, with the eye in its palm. */
function palm(g, t, rock, trim, light, { eye = true } = {}) {
  wall(g, t, 0, 1, rock);
  for (const [u, v, w] of [[-0.62, 0.3, 0.3], [0.62, 0.36, 0.3], [-0.3, 0.8, 0.24], [0.4, 0.78, 0.22]]) { const c = dim(rock, u); line(g, [on(t, u - w * 0.5, v + 0.12), on(t, u, v + 0.03), on(t, u + w * 0.5, v + 0.1)], 0.3, darker(c, 0.5)); line(g, [on(t, u - w * 0.5, v + 0.08), on(t, u, v - 0.01), on(t, u + w * 0.5, v + 0.06)], 0.2, lighter(c, 0.35)); }
  band(g, t, 0, 0.17, darker(rock, 0.35)); band(g, t, 0.8, 1, trim, 9);
  deck(g, t, lighter(trim, 0.2), '#2f2238');
  if (!eye) return;
  const [cx, cy] = on(t, 0, 0.42);
  const lid = (w, h) => [[cx - w, cy], [cx - w * 0.36, cy - h * 0.84, cx, cy - h], [cx + w * 0.36, cy - h * 0.84, cx + w, cy], [cx + w * 0.36, cy + h * 0.84, cx, cy + h], [cx - w * 0.36, cy + h * 0.84, cx - w, cy]];
  glow(g, cx, cy, 5.6, light, 0.55);
  part(g, lid(4.4, 3.1), trim, { w: 0.42 });
  ink(g, shape(...lid(3.3, 2.1)), `rgb(${light})`, 0.32);
  g.fillStyle = '#ffe2f4'; g.fill(ellipse(cx, cy, 1.5, 1.6)); g.fillStyle = '#3a0c2c'; g.fill(ellipse(cx, cy, 0.5, 1.5));
}
const knuckle = (g, s, rock) => part(g, [[s * 8.8 - 2.9, 7], [s * 8.8 - 2.2, 4.2], [s * 8.8, 3.4], [s * 8.8 + 2.3, 4.4], [s * 8.8 + 2.8, 7], [s * 8.8, 7.9]], darker(rock, 0.1), { edge: 0.4 });
/** The tub every Frost tower stands in. Gives back the height of its water. */
function tub(g, color, metal, water, solid) {
  const t = { foot: 8.6, top: 9.4, h: 8.4 };
  if (solid) stones(g, t, 0, 1, color, 4, 23); else plating(g, t, 0, 1, color, 8, 9);
  band(g, t, 0.03, 0.18, metal, 9); band(g, t, 0.74, 0.9, metal, 9);
  deck(g, t, lighter(metal, 0.25), water, 0.13);
  return [t, FOOT - t.h];
}
const drips = (g, t, color, list) => { for (const [u, long] of list) { const [x, y] = on(t, u, 1); const w = 0.45 + long * 0.1; part(g, [[x - w, y - 0.5], [x + w, y - 0.5], [x + w * 0.45, y + long * 0.45], [x, y + long], [x - w * 0.5, y + long * 0.4]], color, { w: 0.34, edge: 0.24, shine: 0.9, dark: 0.35 }); } };
const paving = (g, seed, stone) => { for (const [x, w] of [[-6.4, 2.4], [6, 2.6]]) { part(g, [[x - w, 7.2], [x - w * 0.8, 3.3 + seed], [x + w * 0.75, 2.9 + seed], [x + w, 6.8]], stone, { edge: 0.4 }); part(g, [[x - w * 0.8, 3.3 + seed], [x - w * 0.5, 2.2 + seed], [x + w * 0.9, 1.9 + seed], [x + w * 0.75, 2.9 + seed]], lighter(stone, 0.35), { w: 0.4 }); for (const s of [-1, 1]) rivet(g, x + s * w * 0.6, 5.9, 0.45); } };
const barrel = (g, level) => { // spears by the door of the Barracks
  for (const [x, a, y] of [[-10.9, -12.4, -6], [-9.4, -9.6, -7.4], [-10, -11, -4.6]]) { line(g, [[x, 4], [a, y]], 1.05); line(g, [[x, 4], [a, y]], 0.52, '#b98a58'); part(g, [[a - 1, y + 0.3], [a, y - 3], [a + 1, y + 0.3]], '#dbe3ec', { w: 0.34, edge: 0.2, shine: 0.85 }); }
  part(g, [[-12, 2.6], [-8, 2.6], [-8.4, 7.6], [-11.6, 7.6]], '#93613a', { round: true, w: 0.44 }); for (const v of [3.8, 6.4]) line(g, [[-11.9, v], [-10, v + 0.4], [-8.1, v]], 0.6, top(level, IRON));
};

export const FORMS = {
  // ---------- Bolt ----------
  storm(g, level) { // a whole fan of bolts on one string, for swarms
    const t = { foot: 9.2, top: 8.4, h: 9.6 };
    const metal = top(level, '#9fb2d6');
    stones(g, t, 0, 1, '#7484ac', 5, 31); band(g, t, 0, 0.16, '#4b5a80', 9); band(g, t, 0.8, 1, metal, 9);
    deck(g, t, lighter(metal, 0.2), '#5a4238');
    const [px, py, n] = [0, -6.2, level > 4 ? 5 : 3];
    const ends = [-1, 1].map((s) => [px + s * 11.6, py - 3.4]);
    line(g, [ends[0], [px, py + 0.6], ends[1]], 0.9); line(g, [ends[0], [px, py + 0.6], ends[1]], 0.45, '#efe4c6');
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (n > 3 ? 0.42 : 0.52); const at = (r) => [px + Math.cos(a) * r, py + Math.sin(a) * r]; spear(g, at(1), at(n > 3 ? 15 : 15.4), 0.72, '#c79a62', '#dbe5f2', 4.2); }
    const arc = Array.from({ length: 19 }, (_, i) => { const a = -Math.PI + 0.28 + (i / 18) * (Math.PI - 0.56); return [px + Math.cos(a) * 12, py + Math.sin(a) * 8.4]; });
    part(g, limbOf(arc, (q) => 0.55 + Math.sin(q * Math.PI) * 1), metal, { edge: 0.45, shine: 0.85 });
    for (const i of [3, 6, 12, 15]) clamp(g, arc, i, darker('#4b5a80', 0.05));
    CREW.bowman(g, -4.9, -3, 3, false); g.save(); g.scale(-1, 1); CREW.bowman(g, -4.9, -3, 3, false); g.restore();
    part(g, [[-2.6, -1.6], [-2.2, -7.2], [0, -8.4], [2.2, -7.2], [2.6, -1.6]], DARKWOOD, { round: true }); part(g, [[-2.8, -4.8], [2.8, -4.8], [2.8, -3.2], [-2.8, -3.2]], metal, { w: 0.36, edge: 0.25 }); for (const x of [-1.8, 0, 1.8]) rivet(g, x, -4, 0.4);
    const [x, y] = on(t, 0, 0.36); // a shield of three bolts on the wall
    part(g, [[x - 2.8, y - 3], [x + 2.8, y - 3], [x + 2.8, y + 0.8, x, y + 3.6], [x - 2.8, y + 0.8, x - 2.8, y - 3]], banner(), { w: 0.44 }); for (const s of [-1, 0, 1]) { line(g, [[x, y + 2.4], [x + s * 1.5, y - 1.4]], 0.5, '#eef2fa'); g.fillStyle = '#eef2fa'; g.fill(shape([x + s * 1.5 - 0.65, y - 1], [x + s * 1.9, y - 2.5], [x + s * 1.5 + 0.65, y - 0.9])); }
    if (level > 4) torches(g);
  },
  impaler(g, level) { // one bolt as long as the tower is wide, for the big ones
    const t = { foot: 8.8, top: 7.8, h: 10 };
    const metal = top(level, '#8f97a8');
    for (const [x, y, lean] of [[-9.6, 4.6, -3], [9.8, 4.4, 3], [-7.4, 6.8, -2.2], [7.6, 6.8, 2.2]]) part(g, [[x - 1, y], [x + lean, y - 5.4], [x + 1, y]], '#d8cdb6', { w: 0.42, edge: 0.3 }); // stakes round its foot
    stones(g, t, 0, 1, '#a59fa8', 5, 41); band(g, t, 0, 0.16, '#5d5a68', 9); band(g, t, 0.8, 1, metal, 9);
    deck(g, t, lighter(metal, 0.2), '#5a4238');
    CREW.bowman(g, -4.6, -6.6, 3, false);
    const [tail, tip] = [[-9.4, -6], [level > 4 ? 14.4 : 13.4, -16.4]];
    const mid = along(tail, tip, 0.56);
    const bow = [...curve([mid[0] - 4.6, mid[1] - 9.4], [mid[0] + 1.8, mid[1] - 5.6], mid, 7), ...curve(mid, [mid[0] + 5.6, mid[1] + 4], [mid[0] + 2.8, mid[1] + 9.6], 7).slice(1)];
    part(g, [[-4, -3], [-2.6, -8.4], [5.4, -11.6], [6.4, -3.2]], DARKWOOD, { edge: 0.4 }); part(g, [[-3.6, -4.6], [6.2, -4.8], [6.4, -3], [-4, -2.8]], metal, { w: 0.4 }); for (const x of [-2.4, 1.2, 4.8]) rivet(g, x, -3.8, 0.42);
    line(g, [bow[0], along(tail, tip, 0.12), bow.at(-1)], 0.95); line(g, [bow[0], along(tail, tip, 0.12), bow.at(-1)], 0.48, '#efe4c6');
    spear(g, tail, tip, 1.25, '#b9864f', '#e2e8f0', 7.4);
    for (const q of [0.16, 0.3, 0.44]) clamp(g, [along(tail, tip, q - 0.02), along(tail, tip, q), along(tail, tip, q + 0.02)], 1, metal, 1.75);
    part(g, limbOf(bow, (q) => 0.6 + Math.sin(q * Math.PI) * 1.05), metal, { edge: 0.45, shine: 0.85 }); for (const i of [3, 7, 11]) clamp(g, bow, i, '#4b4a58');
    const [x, y] = on(t, 0, 0.3); part(g, oval(x, y, 3, 3, 20), darker(metal, 0.15)); ink(g, ellipse(x, y, 2.1), '#33252a', 0.3); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; line(g, [[x, y], [x + Math.cos(a) * 3.9, y + Math.sin(a) * 3.9]], 1.05); line(g, [[x, y], [x + Math.cos(a) * 3.9, y + Math.sin(a) * 3.9]], 0.55, '#c08a50'); } rivet(g, x, y, 0.9, metal); // the wheel that draws it
    if (level > 4) torches(g, 11.8, 7);
  },

  // ---------- Cannon ----------
  quake(g, level) { // a well of rock with a boulder in it, and the ground split all round
    const metal = top(level, '#6b6f7c');
    const crack = (pts) => { line(g, pts, 1); line(g, pts, 0.45, level > 4 ? '#ff9a3a' : '#5a3c28'); };
    crack([[-7, 6], [-10.6, 7.4], [-12, 6.6], [-14, 8]]); crack([[7, 6.4], [10, 8.2], [12.4, 7.6], [14, 9]]); crack([[1, 7.4], [2.4, 9.2], [1.4, 10.2]]);
    CREW.gunner(g, -9.4, -1.4, 3);
    const gun = { foot: 9.2, top: 8.6, h: 11 };
    stones(g, gun, 0, 1, '#8f7a62', 5, 51); band(g, gun, 0.02, 0.16, metal, 9); band(g, gun, 0.46, 0.58, metal, 9); band(g, gun, 0.86, 1, metal, 9);
    const y = FOOT - gun.h;
    part(g, oval(0, y, 9, 4.1, 30), lighter('#8f7a62', 0.25), { shine: 0.7 }); ink(g, ellipse(0, y + 0.2, 7.2, 3.1), '#241a1c', 0.4);
    const ball = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283; const r = 1 + (i % 3) * 0.06; return [Math.cos(a) * 6.4 * r, y - 3.6 + Math.sin(a) * 5.4 * r]; });
    g.save(); g.beginPath(); g.rect(-20, -40, 40, 40 + y + 0.2); g.ellipse(0, y + 0.2, 7.2, 3.1, 0, 0, 7); g.clip();
    part(g, ball, '#a39178', { edge: 0.7, light: 0.36 });
    for (const q of [[[-4.6, y - 5.6], [-2, y - 4.4], [-2.6, y - 1.6], [-0.6, y + 0.6]], [[-2, y - 4.4], [1.4, y - 6], [2.2, y - 8.4]], [[1.4, y - 6], [4.4, y - 3.6], [3.4, y - 0.6]]]) { line(g, q, level > 4 ? 0.95 : 0.34, level > 4 ? '#5a2414' : '#5e4e3e'); if (level > 4) line(g, q, 0.45, '#ffae48'); }
    if (level > 4) glow(g, 0, y - 3, 8, '255,140,50', 0.45);
    g.restore();
    if (level > 4) for (const [x, v, a] of [[-5.8, y - 6, -2.5], [0.2, y - 9, -1.55], [6, y - 6, -0.6]]) part(g, [[x + Math.sin(a) * 1.1, v - Math.cos(a) * 1.1], [x + Math.cos(a) * 2.6, v + Math.sin(a) * 2.6], [x - Math.sin(a) * 1.1, v + Math.cos(a) * 1.1]], metal, { w: 0.4 });
    if (level > 4) torches(g, 12, 1.4);
    paving(g, 0.6, '#8d8790'); CREW.loader(g, 9.9, 7, 3);
  },
  hellfire(g, level) { // the barrel is a horned beast that spits fire
    const bed = { foot: 9.6, top: 9, h: 4 };
    const gun = { foot: 7.2, top: 5.6, h: 12.5, y: 0 };
    const [hoop, body, horn] = [top(level, '#4c4452'), '#8a3b34', '#e4d6bc'];
    CREW.gunner(g, -8.6, -2.6, 3);
    stones(g, bed, 0, 1, '#6d5f66', 3, 61); deck(g, bed, '#8f8088', '#3a2626', 0.12);
    glow(g, 0, 0, 10, '255,120,40', 0.5);
    g.save(); g.translate(-0.8, 0.8); g.rotate(0.34);
    const y = -13.3;
    for (const s of [-1, 1]) part(g, limbOf([...curve([s * 4.6, -10], [s * 10.4, -10.4], [s * 9.4, -16.4], 8), ...curve([s * 9.4, -16.4], [s * 9, -19], [s * 6.8, -20.4], 5).slice(1)], (q) => 1.7 * (1 - q * 0.92)), horn, { edge: 0.4 });
    plating(g, gun, 0, 1, body, 6, 6); band(g, gun, 0.02, 0.17, hoop, 6); band(g, gun, 0.4, 0.52, hoop, 6);
    const mouth = { foot: 6.2, top: 6.8, h: 2.6, y: -10.7 };
    wall(g, mouth, 0, 1, hoop, { shine: 0.8 });
    for (const s of [-1, -0.45, 0.45, 1]) { const x = s * 5.2; const v = y - Math.sqrt(1 - (s * 0.78) ** 2) * 2.5; part(g, [[x - 1, v + 0.5], [x + s * 0.3, v - 2.4], [x + 1, v + 0.5]], '#d8d2c2', { w: 0.34, edge: 0.3 }); }
    part(g, oval(0, y, 6.8, 3.1, 30), lighter(hoop, 0.2), { shine: 0.85, light: 0.45 }); ink(g, ellipse(0, y + 0.15, 5.1, 2.2), '#7a1c10', 0.42); g.fillStyle = '#ffb03a'; g.fill(ellipse(0.2, y + 0.5, 4, 1.5));
    fire(g, -2.4, y + 0.6, 0.72, -1); fire(g, 2.6, y + 0.6, 0.78, 1); fire(g, 0.1, y + 1, level > 4 ? 1.35 : 1.05, 0.6);
    for (const s of [-0.95, -0.35, 0.35, 0.95]) { const x = s * 5.4; const v = y + Math.sqrt(1 - (s * 0.8) ** 2) * 2.6; part(g, [[x - 1.05, v - 0.1], [x + s * 0.2, v - 2.6], [x + 1.05, v - 0.1]], '#f1ecdc', { w: 0.36, edge: 0.3 }); }
    for (const s of [-1, 1]) { const [x, v] = on(gun, s * 0.46, 0.7); part(g, [[x - 2 * s, v - 0.4], [x + 2 * s, v - 2.2], [x + 1.9 * s, v - 1]], hoop, { w: 0.34, edge: 0.2 }); ink(g, shape([x - 1.3 * s, v + 0.6], [x + 1.6 * s, v - 0.9], [x + 1.4 * s, v + 0.8], [x, v + 1.3]), '#1c1010', 0.32); glow(g, x + 0.3 * s, v + 0.2, 2.2, '255,140,40', 1); g.fillStyle = '#ffd35a'; g.fill(ellipse(x + 0.4 * s, v + 0.3, 0.75, 0.42)); }
    g.restore();
    if (level > 4) torches(g, 12, 1.4);
    paving(g, 0, '#7c6e76'); CREW.loader(g, 9.8, 6.8, 3);
    for (const [x, v] of [[-10.6, 7], [-8, 8]]) { part(g, oval(x, v, 1.7), '#4a3038', { w: 0.42, edge: 0.4 }); fire(g, x + 0.2, v - 1, 0.26); }
  },

  // ---------- Frost ----------
  blizzard(g, level) { // a wave of ice that froze as it broke, every spike leaning one way
    const [t, y] = tub(g, '#6d9cc4', top(level, '#b9cfe0'), '#8fcdea', false);
    glow(g, 3, y - 7, 15, '150,220,255', 0.55);
    const wave = [[-5.6, -1.4, 2, 6.4, 3.4], [-3, -2, 2.4, 9.6, 5.4], [0, -2, 2.8, 12.8, 7], [3.2, -1.6, 3, 14.6, 8], [6, -0.8, 2.4, 11, 6.6], ...(level > 4 ? [[-1.6, -0.2, 2.2, 8.4, 5.8], [1.8, 0.4, 2.6, 11.4, 7.4]] : []), [4.6, 0.8, 2.3, 8.4, 6.4], [7, 1.4, 1.6, 5, 4.6], [1.2, 1.6, 1.8, 5.8, 5]];
    for (const [x, v, w, long, lean] of wave) shard(g, x, y + v, w, long * (level > 4 ? 1.08 : 1), lean);
    CREW.icemage(g, -5.4, y + 3, 3);
    drips(g, t, '#b4e6f8', [[-0.88, 2.6], [-0.68, 5], [-0.48, 3], [-0.24, 5.8], [-0.04, 3.2], [0.2, 5], [0.44, 3.2], [0.66, 5.4], [0.88, 3]]);
    for (const [x, v] of [[-10, 6.6], [10.4, 6]]) shard(g, x, v, 1.2, 3.6, 1.6);
    if (level > 4) torches(g, 12, 7.4);
  },
  shatter(g, level) { // violet glass, cracked right through, with its splinters all round
    const metal = top(level, '#a79cc4');
    const [t, y] = tub(g, '#7d6aa8', metal, '#5a4488', true);
    glow(g, 2, y - 7, 14, '190,140,255', 0.6);
    for (const [x, v, w, long, lean] of [[-6.4, -1, 1.5, 6, -5], [7.4, -0.8, 1.6, 6.4, 5.4], [-3.4, -2, 1.7, 7.6, -4], [6, -1.8, 1.7, 8.4, 3.8]]) shard(g, x, y + v, w, long, lean, GLASS);
    const [x, b, h] = [1.8, y + 1.2, level > 4 ? 15.6 : 14]; // the great crystal
    shard(g, x, b, 4.6, h, -0.4, GLASS);
    const crack = [[x - 3.4, b - h * 0.42], [x - 1.2, b - h * 0.36], [x - 0.4, b - h * 0.52], [x + 1.4, b - h * 0.4], [x + 3.6, b - h * 0.5]];
    for (const q of [crack, [crack[1], [x - 1.8, b - h * 0.2], [x - 0.6, b - 1]], [crack[2], [x - 0.8, b - h * 0.72], [x + 0.4, b - h * 0.84]], [crack[3], [x + 1.8, b - h * 0.2]]]) { line(g, q, 0.75, '#3a1f66'); line(g, q, 0.36, '#ffffff'); }
    if (level > 4) { shard(g, -1.6, b + 0.6, 2, 7.4, -2.4, GLASS); shard(g, 5.4, b + 0.6, 2, 7.8, 2, GLASS); }
    CREW.icemage(g, -5, y + 2.9, 3);
    for (const [u, w, long] of [[-0.62, 1.5, 4.4], [-0.2, 1.3, 3.6], [0.3, 1.6, 4.8], [0.72, 1.4, 4]]) { const [px, py] = on(t, u, 0.12); shard(g, px, py + 1.6, w, long, u * 4, GLASS); } // splinters that stuck in the ground
    if (level > 4) torches(g, 12, 6);
  },

  // ---------- Barracks: the house stays, the roof tells who lives there ----------
  shields(g, level) { // shield over shield, like the wall they make
    const metal = top(level, '#aeb9ca');
    const t = house(g, '#98a0b0', metal, 4);
    const cy = FOOT - t.h;
    if (level > 4) torches(g, 12.4, 1.6);
    barrel(g, level);
    part(g, [...curve([-10, cy + 1], [-10.4, -15.6], [0, -17.8], 10), ...curve([0, -17.8], [10.4, -15.6], [10, cy + 1], 10).slice(1), [6, 0], [0, 1.4], [-6, 0]], '#3a4256');
    const shield = (x, y, k, tilt, c) => { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k); const q = (s) => [[-2.6 * s, -3.4 * s], [0, -4.2 * s, 2.6 * s, -3.4 * s], [2.8 * s, 1 * s, 0, 4.2 * s], [-2.8 * s, 1 * s, -2.6 * s, -3.4 * s]]; part(g, q(1), metal, { w: 0.46, edge: 0.35, shine: 0.8 }); part(g, q(0.76), c, { w: 0.24, edge: 0.3 }); rivet(g, 0, -0.5, 0.72, metal); g.restore(); };
    const [flag, deep] = [banner(), darker(banner(), 0.2)];
    for (const x of [-1, 1]) shield(x * 3, -14.4, 0.92, x * 0.32, deep);
    for (const x of [-1, 0, 1]) shield(x * 5.6, -9.8 - (x ? 0 : 0.8), 1.06, x * 0.3, x ? flag : lighter(flag, 0.12));
    for (const x of [-1.5, -0.5, 0.5, 1.5]) shield(x * 6, -4.6 + (Math.abs(x) < 1 ? 1 : 0), 1.12, x * 0.16, Math.abs(x) < 1 ? flag : deep);
    line(g, [[0, -16.4], [0, -23.4]], 1.2); line(g, [[0, -16.4], [0, -23.4]], 0.6, '#c08a50'); part(g, [[0.3, -23.2], [3.4, -24.2, 6.4, -22.6], [5.2, -21.4], [6.4, -19.8], [3.4, -20.8, 0.3, -19.4]], flag, { w: 0.4 }); rivet(g, 0, -23.8, 0.7, metal);
    CREW.guard(g, 9.2, 8.4, 3);
  },
  hunters(g, level) { // a black hood, and the skull of what they hunt over the door
    const metal = top(level, '#8a8fa8');
    const t = house(g, '#666a86', metal, 4);
    const [cy, r, hood] = [FOOT - t.h - 0.2, 10.8, worn('#33447a')];
    if (level > 4) torches(g, 12.4, 1.6);
    barrel(g, level);
    part(g, [...curve([-r, cy], [-6.6, -13], [-3.6, -18.6], 9), ...curve([-3.6, -18.6], [-1, -24], [7.4, -24.4], 7).slice(1), ...curve([7.4, -24.4], [3.4, -21], [4.4, -17.4], 6).slice(1), ...curve([4.4, -17.4], [6.4, -12], [r, cy], 9).slice(1), ...oval(0, cy, r, r * FLAT, 24).slice(1, 12)], hood, { round: true, edge: 0.55, light: 0.34 });
    for (const [a, c, b] of [[[-6.4, -2.4], [-4.4, -11], [-0.6, -18.6]], [[6, -2.4], [3.6, -10], [2.2, -18]], [[-1.2, 0], [-0.8, -9], [0.6, -17]]]) line(g, curve(a, c, b, 8), 0.4, darker(hood, 0.45));
    for (const [x, y] of [[-4, -8.8], [3.8, -13.4]]) { part(g, [[x - 1.5, y - 1.2], [x + 1.3, y - 1.4], [x + 1.6, y + 1.2], [x - 1.2, y + 1.5]], darker(hood, 0.25), { w: 0.3, edge: 0.2 }); for (const [a, b] of [[-1.6, -0.4], [1.6, 0.2], [0, 1.7]]) line(g, [[x + a - 0.3, y + b], [x + a + 0.3, y + b]], 0.22, '#c8cfe4'); } // patches
    band(g, { foot: r + 0.3, top: r, h: 2, y: cy + 0.6 }, 0, 1, metal, 9);
    // the trophy
    const [sx, sy, k] = [0, -4.8, level > 4 ? 1.12 : 1];
    for (const s of [-1, 1]) part(g, limbOf([...curve([sx + s * 2.2 * k, sy - 1.6], [sx + s * 8.4 * k, sy - 1.6], [sx + s * 8.4 * k, sy - 6.6 * k], 9), ...curve([sx + s * 8.4 * k, sy - 6.6 * k], [sx + s * 8.2 * k, sy - 9 * k], [sx + s * 6.2 * k, sy - 10 * k], 4).slice(1)], (q) => 1.4 * k * (1 - q * 0.93)), level > 4 ? BRASS : '#b8453a', { edge: 0.35 });
    part(g, [[-3.1 * k, sy - 1.8], [-2.6 * k, sy - 4.4 * k, 0, sy - 4.4 * k], [2.6 * k, sy - 4.4 * k, 3.1 * k, sy - 1.8], [2.6 * k, sy + 0.6, 1.8 * k, sy + 1], [1.6 * k, sy + 3.4 * k], [0, sy + 4.2 * k, -1.6 * k, sy + 3.4 * k], [-1.8 * k, sy + 1], [-2.6 * k, sy + 0.6, -3.1 * k, sy - 1.8]], '#ece3cd', { edge: 0.4, dark: 0.3 });
    for (const s of [-1, 1]) { ink(g, shape([s * 0.5, sy - 0.5], [s * 2.3 * k, sy - 1.9], [s * 2.1 * k, sy + 0.1], [s * 1, sy + 0.5]), '#2a1620', 0.2); if (level > 4) { glow(g, s * 1.5, sy - 0.6, 1.4, '255,80,50', 0.9); g.fillStyle = '#ff7a4a'; g.fill(ellipse(s * 1.5, sy - 0.6, 0.42)); } }
    g.fillStyle = '#2a1620'; g.fill(shape([-0.5, sy + 1.4], [0, sy + 0.5], [0.5, sy + 1.4])); for (const x of [-0.8, 0, 0.8]) line(g, [[x, sy + 2.2], [x, sy + 3.4]], 0.24, '#5a4a48');
    CREW.guard(g, 9.2, 8.4, 3);
  },
  crossbow(g, level) { // a crossbow lies on the roof, drawn and aimed at the sky
    const metal = top(level, '#aeb9ca');
    const t = house(g, null, level > 4 ? BRASS : '#8a5c36', 4);
    const [cy, r] = [FOOT - t.h - 0.2, 10.6];
    if (level > 4) torches(g, 12.4, 1.6);
    barrel(g, level);
    const roof = '#cf5a30';
    part(g, [[-r, cy], [-4.6, -14.6], [4.6, -14.6], [r, cy], ...oval(0, cy, r, r * FLAT, 24).slice(1, 12)], roof, { round: true, edge: 0.5 });
    for (let row = 0; row < 4; row++) { const [y, w] = [cy + 3.2 - row * 3.1, r * 0.92 - row * 1.55]; for (let i = -3; i <= 3; i++) { const x = (i + (row % 2) * 0.5) * w * 0.31; if (Math.abs(x) < w) line(g, curve([x - w * 0.15, y - 0.8 - Math.abs(x) * 0.18], [x, y + 1.2 - Math.abs(x) * 0.18], [x + w * 0.15, y - 0.8 - Math.abs(x) * 0.18], 4), 0.34, darker(roof, 0.42)); } } // shingles
    const spine = [...curve([-13, -7.6], [-10.4, -17], [0, -17.6], 9), ...curve([0, -17.6], [10.4, -17], [13, -7.6], 9).slice(1)];
    line(g, [spine[0], [0, -5.4], spine.at(-1)], 0.95); line(g, [spine[0], [0, -5.4], spine.at(-1)], 0.48, '#efe4c6');
    part(g, [[-1.9, 0.6], [-1.6, -17.4], [1.6, -17.4], [1.9, 0.6], [0, 1.8]], DARKWOOD, { round: true, edge: 0.4 });
    spear(g, [0, -4.6], [0, level > 4 ? -25 : -24], 0.85, '#d2aa70', '#e2e8f0', 5);
    part(g, limbOf(spine, (q) => 0.65 + Math.sin(q * Math.PI) * 1.05), metal, { edge: 0.45, shine: 0.85 }); for (const i of [3, 6, 9, 12, 15]) clamp(g, spine, i, i === 9 ? DARKWOOD : '#5a5f70');
    for (const y of [-3.2, -10.6]) { part(g, [[-2.4, y - 0.8], [2.4, y - 0.8], [2.4, y + 0.8], [-2.4, y + 0.8]], metal, { w: 0.34, edge: 0.25 }); for (const s of [-1, 1]) rivet(g, s * 1.6, y, 0.36); }
    if (level > 4) for (const s of [-1, 1]) spear(g, [s * 2.6, -4.6], [s * 4.8, -21.4], 0.6, '#d2aa70', '#e2e8f0', 3.6);
    CREW.guard(g, 9.2, 8.4, 3);
  },

  // ---------- Hook ----------
  chains(g, level) { // a wheel on a mast with a hook on every spoke
    const [metal, trim, n] = [level > 4 ? '#e0b650' : '#b9c2ce', top(level, '#7f8798'), level > 4 ? 5 : 3];
    reel(g, '#5f6780', '#8b909c', '#a5aebc', trim);
    const [y, rx] = [-17.4, 10.4];
    const spots = Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + (i - (n - 1) / 2) * (n > 3 ? 0.98 : 1.32); return [Math.cos(a) * -rx, y + Math.sin(a) * 3.1, Math.sin(a)]; });
    for (const [x, v, near] of spots) if (near < 0) { ironChain(g, x, v + 1, 3, metal); bigHook(g, x, v + 5, 0.8, darker(metal, 0.2)); }
    CREW.winch(g, -5, -4.6, 3, true); g.save(); g.scale(-1, 1); CREW.winch(g, -5, -4.6, 3, false); g.restore();
    part(g, [[-1.6, -2.8], [-1.2, y - 1], [1.2, y - 1], [1.6, -2.8]], '#7f5232', { round: true, edge: 0.4 }); for (const v of [-5, -9.6, -14]) part(g, [[-1.9, v - 0.8], [1.9, v - 0.8], [1.9, v + 0.8], [-1.9, v + 0.8]], trim, { w: 0.36, edge: 0.25, round: true });
    ink(g, ellipse(0, y, rx + 1, 4), darker(trim, 0.35), 0.5); // the wheel, from a little below
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2; line(g, [[0, y], [Math.cos(a) * rx, y + Math.sin(a) * 3.3]], 1.3); line(g, [[0, y], [Math.cos(a) * rx, y + Math.sin(a) * 3.3]], 0.75, '#a87848'); }
    for (const [w, c] of [[2.4, INK], [1.5, trim]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(ellipse(0, y, rx, 3.3)); } g.lineWidth = 0.35; g.strokeStyle = lighter(trim, 0.6); g.stroke(ellipse(-0.2, y - 0.3, rx, 3.3));
    part(g, [[-2, y + 0.4], [-1.2, y - 3], [0, y - 5], [1.2, y - 3], [2, y + 0.4]], trim, { round: true, edge: 0.35 });
    for (const [x, v, near] of spots.filter((p) => p[2] >= 0).sort((a, b) => a[1] - b[1])) { const drop = near > 0.9 ? 2 : 4; ironChain(g, x, v + 1.2, drop, metal); bigHook(g, x + 0.4, v + 1 + drop * 1.4, near > 0.9 ? 0.86 : 0.98, metal); }
    if (level > 4) torches(g, 11.8, 7.2);
  },
  crusher(g, level) { // two iron jaws as big as a cart
    const [metal, trim] = ['#a8adb9', top(level, '#8a4a40')];
    reel(g, '#754540', '#857b7c', '#9a9fac', trim);
    const neck = [...curve([-1.4, -4], [-2.6, -14], [1.4, -18.4], 7), ...curve([1.4, -18.4], [4, -21], [8.4, -18.6], 6).slice(1)];
    part(g, [[-9.4, -8.6], [-9.8, -13], [-7, -14.4], [-4.4, -13], [-4.6, -8.8], [-7, -7.6]], '#6d6a78', { edge: 0.45 }); line(g, [[-7, -14], [-1.8, -15.6]], 1.4); line(g, [[-7, -14], [-1.8, -15.6]], 0.8, '#a87848'); for (const [x, y] of [[-8.2, -11.8], [-6, -10.2]]) rivet(g, x, y, 0.5); // the weight that balances it
    part(g, limbOf(neck, (q) => 2.3 - q * 0.5), '#8a4f3a', { edge: 0.5 }); for (const i of [2, 5, 9]) clamp(g, neck, i, trim, 2.5);
    crank(g, -5.6, -3.4, trim);
    const [px, py] = [8, -15.6];
    ironChain(g, 8, -18.4, 2, metal);
    for (const s of [1, -1]) { // each jaw: a thick curved arm, teeth on the inside
      const arm = [...curve([px, py], [px + s * 7.6, py + 0.4], [px + s * 6.6, py + 7.4], 8), ...curve([px + s * 6.6, py + 7.4], [px + s * 6, py + 12.4], [px + s * 0.9, py + 14], 7).slice(1)];
      for (const [i, w] of [[8, 1.6], [10, 1.8], [12, 1.6]]) { const [x, y] = arm[i]; part(g, [[x, y - 1.6], [x - s * 4.3 * (w / 1.6), y + 0.5], [x, y + 1.6]], '#f1ecdc', { w: 0.34, edge: 0.25 }); }
      part(g, limbOf(arm, (q) => (q > 0.75 ? 1.95 * (1 - (q - 0.75) * 3.7) : 1.35 + q * 0.8)), s > 0 ? darker(metal, 0.12) : metal, { edge: 0.5, shine: 0.85 });
      if (level > 4) { const hot = arm.slice(10); glow(g, ...arm[13], 4, '255,110,40', 0.7); part(g, limbOf(hot, (q) => 1.5 * (1 - q * 0.94)), '#ff7a34', { w: 0.4, shine: 0.7 }); }
      clamp(g, arm, 5, trim, 2.1);
    }
    part(g, oval(px, py, 2.6), trim, { edge: 0.4 }); rivet(g, px, py, 1.1, metal);
    if (level > 4) torches(g, 11.8, 7.2);
  },
  slinger(g, level) { // a catapult with a cage, and a devil waiting in it
    const [metal, trim] = ['#a5aebc', top(level, '#7f8798')];
    reel(g, '#a5623a', '#9a917f', '#a5aebc', trim);
    const [px, py, head] = [2.4, -10.4, [-8.6, level > 4 ? -20.4 : -19.6]];
    const beam = [[7.4, -5.4], [px, py], head];
    for (const x of [-1.4, 6.4]) { line(g, [[x, -3.4], [px, py]], 2.6); line(g, [[x, -3.4], [px, py]], 1.7, '#7f5232'); }
    part(g, [[4.8, -6.6], [9.4, -7.4], [10.2, -2.6], [5.4, -1.8]], '#6d6a78', { edge: 0.45 }); for (const [x, y] of [[6.2, -5.4], [8.6, -5.8], [6.6, -3], [9, -3.4]]) rivet(g, x, y, 0.42); // the weight
    part(g, limbOf(curve(beam[0], beam[1], beam[2], 10), () => 1.15), '#b98048', { edge: 0.4 }); clamp(g, curve(...beam, 10), 3, trim, 1.7); clamp(g, curve(...beam, 10), 7, trim, 1.7);
    { // the cage and who sits in it
      const [x, y] = head;
      ink(g, ellipse(x, y + 0.4, 4.6, 4.8), '#3a2428', 0.4);
      part(g, [[x - 2.6, y + 3.4], [x - 2.8, y + 0.2, x, y], [x + 2.8, y + 0.2, x + 2.6, y + 3.4], [x, y + 4.4]], '#c93a2c', { w: 0.34 });
      for (const s of [-1, 1]) part(g, [[x + s * 1.1, y - 2.6], [x + s * 3.4, y - 2.8, x + s * 3.2, y - 5], [x + s * 2, y - 4, x + s * 0.4, y - 3.4]], '#f0dcb0', { w: 0.3, edge: 0.18 });
      part(g, oval(x, y - 0.6, 2.6, 2.4), '#e24a34', { w: 0.36 });
      for (const s of [-1, 1]) { ink(g, shape([x + s * 0.3, y - 0.8], [x + s * 1.7, y - 1.7], [x + s * 1.5, y - 0.2], [x + s * 0.6, y]), '#ffe27a', 0.18); g.fillStyle = INK; g.fill(ellipse(x + s * 0.9, y - 0.7, 0.26, 0.36)); }
      line(g, [[x - 1.1, y + 1], [x, y + 0.6], [x + 1.1, y + 1]], 0.4, '#5a1414');
      for (const u of [-0.72, -0.26, 0.26, 0.72]) { const p = curve([x + u * 4.4, y + 3.8], [x + u * 6, y - 1], [x + u * 1.6, y - 5.2], 7); line(g, p, 0.95); line(g, p, 0.48, metal); }
      for (const [v, w] of [[y + 3.6, 3.4], [y - 0.4, 4.7]]) { const p = curve([x - w, v], [x, v + 2], [x + w, v], 7); line(g, p, 1.25); line(g, p, 0.72, trim); }
      rivet(g, x, y - 5.3, 0.9, trim);
    }
    part(g, oval(px, py, 1.7), trim, { edge: 0.35 }); rivet(g, px, py, 0.7, metal);
    crank(g, -5, -3.2, trim);
    if (level > 4) torches(g, 11.8, 7.2);
  },

  // ---------- Soul beam ----------
  prism(g, level) { // a cut stone for every ray
    const [rock, nail] = ['#97729c', top(level, '#e6cfe8')];
    const t = { foot: 9, top: 7.8, h: 9.6 };
    for (const s of [-1, 1]) finger(g, curve([s * 5.4, -6.6], [s * 9.6, -13.4], [s * 6.4, -18], 12), 1.7, darker(rock, 0.22), nail);
    palm(g, t, rock, nail, '255,120,215');
    g.save(); g.translate(0, -1.6);
    glow(g, 1.8, -10, 12, '255,170,235', 0.7);
    part(g, oval(1.8, -4.7, 5, 2, 24), darker(rock, 0.1)); ink(g, ellipse(1.8, -4.9, 4, 1.4), '#ffb0e8', 0.3);
    const tones = [PINK, GLASS, ['#1f4a72', '#4a9ac8', '#7fd8f0', '#d2f6ff', '#f6feff', '#58bfe4']];
    const fan = level > 4 ? [[-1.4, 10.4, -5.4, 1], [4.6, 10.4, 5.4, 2], [0.2, 13, -2.6, 2], [3.4, 13, 2.8, 1], [1.8, 15, 0.1, 0]] : [[0, 11.4, -4, 1], [3.6, 11.4, 4, 2], [1.8, 14, 0.1, 0]];
    for (const [x, long, lean, c] of fan) shard(g, x, -4.2, level > 4 ? 1.9 : 2.3, long, lean, tones[c]);
    CREW.mage(g, -4.6, -2.9, 3);
    g.restore();
    for (const s of [-1, 1]) { finger(g, curve([s * 8.4, 5.2], [s * 14.4, -4], [s * 9.4, -12.6], 16), 2.3, s < 0 ? lighter(rock, 0.08) : darker(rock, 0.12), nail); knuckle(g, s, rock); }
    if (level > 4) torches(g, 13, 7.4);
  },
  eater(g, level) { // the hand has closed on an eye, and the eye is hungry
    const [rock, nail] = ['#6d3048', top(level, '#e0cdb8')];
    const t = { foot: 9.2, top: 8.2, h: 8.8 };
    for (const s of [-1, 1]) finger(g, curve([s * 5, -5.4], [s * 9.4, -15], [s * 2.8, -20], 12), 2, darker(rock, 0.25), nail);
    palm(g, t, rock, darker(nail, 0.12), '255,70,95', { eye: false });
    const jaw = on(t, 0, 0.42); // a mouth instead of the eye in the palm
    ink(g, shape([-6, jaw[1] - 1.6], [0, jaw[1] - 0.4, 6, jaw[1] - 1.6], [4.4, jaw[1] + 3.4, 0, jaw[1] + 3.6], [-4.4, jaw[1] + 3.4, -6, jaw[1] - 1.6]), '#2a0a16', 0.5); glow(g, 0, jaw[1] + 1, 5, '255,60,80', 0.6);
    for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) part(g, [[x - 1, jaw[1] - 1.1 + (1 - Math.abs(x) / 6) * 0.5], [x + 1, jaw[1] - 1.1 + (1 - Math.abs(x) / 6) * 0.5], [x * 0.96, jaw[1] + 1.5]], '#f1e8d6', { w: 0.32, edge: 0.22 });
    for (const x of [-2.7, -0.9, 0.9, 2.7]) part(g, [[x - 0.8, jaw[1] + 3.3 - Math.abs(x) * 0.3], [x + 0.8, jaw[1] + 3.3 - Math.abs(x) * 0.3], [x, jaw[1] + 1.3]], '#e4d8c2', { w: 0.32, edge: 0.2 });
    const [x, r] = [2, level > 4 ? 6 : 5.4]; // the eye, in a socket of flesh
    const y = -5.4 - r;
    part(g, oval(x, -5.4, r * 0.92, 2.5, 22), darker(rock, 0.15), { edge: 0.4 });
    glow(g, x, y, 13, '255,60,90', 0.6);
    part(g, oval(x, y, r, r, 26), '#f2dcd2', { edge: 0.5, dark: 0.45 });
    for (const [a, l] of [[-2.7, 1.9], [2.6, 1.7], [-0.4, 1.6], [0.6, 1.5], [1.9, 1.4], [-1.9, 1.5]]) line(g, [[x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93], [x + Math.cos(a + 0.12) * (r - l * 0.6), y + Math.sin(a + 0.12) * (r - l * 0.6)], [x + Math.cos(a - 0.05) * (r - l), y + Math.sin(a - 0.05) * (r - l)]], 0.28, '#c4384a');
    part(g, oval(x + 0.7, y + 0.2, r * 0.6, r * 0.62, 22), '#e02a4c', { w: 0.4, dark: 0.55 }); g.fillStyle = '#ff9a7a'; g.fill(ellipse(x + 0.9, y + 0.6, r * 0.34, r * 0.4)); g.fillStyle = '#22040e'; g.fill(shape([x + 0.7, y - r * 0.54], [x + 1.7, y + 0.2, x + 0.7, y + r * 0.62], [x - 0.3, y + 0.2, x + 0.7, y - r * 0.54])); g.fillStyle = '#ffffff'; g.fill(ellipse(x - 0.9, y - 1.7, 0.8, 0.62));
    part(g, [...curve([x - r * 0.86, -7], [x, -3.6], [x + r * 0.86, -7], 9), ...curve([x + r * 0.92, -5.4], [x, -1.4], [x - r * 0.92, -5.4], 9)], lighter(rock, 0.1), { edge: 0.35 }); // its lower lid
    CREW.mage(g, -5.6, -4, 3);
    for (const s of [-1, 1]) { finger(g, curve([s * 8.4, 5.2], [s * 15.4, -6], [s * 7.4, -12.4], 16), 2.7, s < 0 ? lighter(rock, 0.08) : darker(rock, 0.12), nail); knuckle(g, s, rock); }
    if (level > 4) torches(g, 13, 7.4);
  },
};
