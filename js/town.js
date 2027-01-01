// The buildings of the town and the gold camps, solid and seen from above at a slant like the towers. The ground under the middle is 0,0. js/joinery.js holds the parts.
// Each has its own outline first, then its own color; levels 1 to 3 go from wood over stone to dark stone with gold, and a last level has bowls of fire like the towers.
import { beat, torches } from './craft.js';
import { defender } from './garrison.js';
import { worn } from './kingdom.js';
import { darker, ellipse, hash, ink, lighter, line } from './paint.js';
import { DARK, GOLD, IRON, PLASTER, STEEL, STONE, TIMBER, raise, ring } from './joinery.js';
import { LINE, loft, poly } from './solids.js';

const cloth = () => worn('#4b8cf2');
const trimOf = (level) => [TIMBER, IRON, GOLD][Math.min(level, 3) - 1];
const wallOf = (level) => ['#c9a06c', STONE, '#a6a2b4'][Math.min(level, 3) - 1];

/** A soul like a flame, with a face. */
function wisp({ g, at, k: q }, u, h, z, size, [color, light, dark] = ['#c98af5', '#f6e8ff', '#5a2a8a']) {
  const [x, y] = at([u, h + beat.v * 0.6, z]);
  const k = size * q;
  const drop = (s) => poly([[-2.2, 0], [-2.7, -2.4], [-1.6, -4.4], [-0.3, -6], [1, -8.4], [1, -5.6], [2.2, -3.8], [2.7, -1.8], [1.9, 0], [0, 0.8]].map(([a, b]) => [x + a * k * s, y + b * k * s]));
  ink(g, drop(1), color, 0.4 * q, dark); g.fillStyle = light; g.fill(drop(0.58));
  for (const s of [-1, 1]) { g.fillStyle = dark; g.fill(ellipse(x + s * 0.7 * k, y - 1.9 * k, 0.4 * k, 0.65 * k)); }
}
/** A mug of beer as large as a house. */
function mug(S, u, h, z, r, color = '#c9822f', hoop = '#6b4426') {
  const tall = r * 2.1;
  S.bent(Array.from({ length: 9 }, (_, i) => { const a = -1.25 + (i / 8) * 2.5; return [u + Math.cos(-0.42) * (r * 0.9 + Math.cos(a) * r * 0.75), h + tall * 0.5 + Math.sin(a) * tall * 0.32, z + Math.sin(-0.42) * (r + 0.4) * -1]; }), r * 0.17, '#e0a34a', { n: 8 });
  S.round(u, h, z, [[0, r * 0.94], [tall * 0.5, r * 1.04], [tall, r * 0.94]], color);
  for (const t of [0.16, 0.7]) S.round(u, h + tall * t, z, [[0, r * 1.04], [tall * 0.11, r * 1.05]], hoop, { line: 0.34 });
  for (const a of [-0.9, -0.3, 0.3, 0.9]) S.stroke([S.around(u, h, z, r, a)(0, tall * 0.3), S.around(u, h, z, r, a)(0, tall * 0.68)], 0.34, darker(color, 0.5));
  for (const [a, b, e, q] of [[-0.55, 0, -0.5, 0.62], [0.55, 0, -0.45, 0.6], [0, 0.35, -0.1, 0.72], [-0.1, -0.2, 0.45, 0.66]]) S.round(u + a * r, h + tall * 0.96, z + e * r, [[-0.3, r * q * 0.9], [r * 0.26, r * q], [r * 0.52, r * q * 0.72], [r * 0.62, r * q * 0.3]].map(([t, w]) => [t + b * r * 0.4, w]), '#fff6e2', { n: 14, line: 0.36 });
}
const anvil = (S, u, z, metal = IRON) => { S.round(u, 0, z, [[0, 1.5], [2, 1.35]], DARK, { n: 12 }); S.box(u, 2, z, 1.7, 1, 1.5, metal); S.box(u, 3, z, 4.2, 1.5, 2, metal); S.spike([u + 2, 3.9, z], [u + 4.4, 4.2, z], 0.8, metal); };
const cut = (S, u, h, z, w = 3.6, tall = 2.6, d = 3, color = '#cfc4b2') => S.box(u, h, z, w, tall, d, color, { line: 0.42 });

const PLANS = {
  // ---------- the mine ----------
  mine(S, level) { // a hill that is full of gold, and the way into it
    const rock = ['#a08266', '#8f8579', '#7d7890'][level - 1];
    const high = 10 + level * 1.6;
    S.rock(-7.4, 0, -3.4, 4.6, high * 0.6, darker(rock, 0.1), 3);
    S.rock(0.4, 0, -3, 9.6, high, rock, 2, { n: 9, flat: 0.5 });
    S.rock(8.2, 0, -0.6, 4, 5.4, rock, 5);
    for (const [u, h, z, r, t, d] of [[2.6, high - 2, -3.4, 1.8, 5.6, 0.8], [8.6, 4, 0, 1.4, 4, 1.2], [-0.8, high - 1.6, -2.8, 1.5, 4, -1], [-8.4, high * 0.48, -2.4, 1.4, 4, -1.4], [5.2, high - 2.8, -1, 1.2, 3.2, 1]].slice(0, level + 2)) S.crystal(u, h, z, r, t, GOLD, d);
    S.box(-2.4, 0, 3.4, 10, 8, 5, ['#7c5638', '#b3a692', '#75708a'][level - 1]);
    const P = S.front(-2.4, 0, 5.9);
    S.door(P, 0, 6.4, 6.8, { dark: true, frame: null, arch: level > 1 });
    S.glow(-2.4, 2.2, 5.9, 3.4, '255,180,60', 0.55);
    for (const s of [-1, 1]) S.box(-2.4 + s * 4.2, 0, 6.1, 1.6, 7.6, 1.3, level > 2 ? GOLD : TIMBER);
    S.box(-2.4, 7.4, 5.8, 12, 2, 2.2, level > 2 ? GOLD : TIMBER);
    if (level > 1) S.face([P(-1.8, 8.4, 1.1), P(0, 10.2, 1.1), P(1.8, 8.4, 1.1), P(0, 6.6, 1.1)], level > 2 ? '#fff0b4' : GOLD, 0.4);
    const rail = (o) => [[-2.4 + o, 0, 6], [-1.6 + o, 0, 8.6], [1 + o, 0, 10.6], [5 + o * 0.2, 0, 11.2 - o], [10.4, 0, 11 - o]];
    for (let i = 0; i < 6; i++) { const t = i / 5; const [u, z, a] = [-2.2 + t * t * 10, 7 + Math.sin(t * 1.6) * 4.2, 1.5 - t * 1.5]; S.stroke([[u - Math.sin(a) * 2.2, 0, z + Math.cos(a) * 2.2], [u + Math.sin(a) * 2.2, 0, z - Math.cos(a) * 2.2]], 0.95, DARK); }
    for (const o of [-1.4, 1.4]) S.stroke(rail(o), 0.7, '#6b6470');
    const [cu, cz] = [5.4, 10.8]; // the cart, heaped with gold
    S.gold(cu, 4, cz - 0.4, 2.9, 3);
    S.put(loft([[1.5, 1.9, 1.5], [4.6, 2.9, 2.1]].map(([h, a, b]) => [[-a, h, -b], [-a, h, b], [a, h, b], [a, h, -b]].map(([p, q, r]) => [p + cu, q, r + cz]))), level > 2 ? '#575a70' : '#7d879b');
    S.stroke([S.front(cu, 4.5, cz)(-2.9, 0, 2.1), S.front(cu, 4.5, cz)(2.9, 0, 2.1)], 0.8, level > 2 ? GOLD : STEEL);
    for (const o of [-1.9, 1.9]) S.wheel(S.front(cu + o, 1, cz + 1.7), 1.05, { rim: '#4d4a58', spokes: 0, thick: 0.4, inner: 0.3, hub: '#4d4a58' });
    if (level > 1) S.gold(-9, 0, 6.6, 2.2 + level * 0.2, 2.4, 3);
  },
  vein(S, level) { // a shaft that goes down and down, with a wheel over it
    const top = level === 5;
    S.round(0, 0, 0, [[0, 11], [2, 10.4]], '#9b8a7c', { n: 11, facets: true });
    S.face(ring(20, 8.4, 2.05), '#54413c', 0.4); S.face(ring(20, 6.8, 2.05).map(([a, b, c]) => [a, b, c + 0.7]), '#2a1b1e', 0);
    for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3; S.crystal(Math.cos(a) * 9.2, 1.6, Math.sin(a) * 9.2, 1 + (i % 3) * 0.25, 2.4 + (i % 2) * 1.6, GOLD, Math.cos(a) * 1.2); }
    const beam = top ? GOLD : TIMBER;
    for (const z of [-7, 7]) { if (z > 0) { const sway = beat.v * 0.7; S.stroke([[0, 17, 0], [sway, 8, 0]], 0.5); S.gold(sway, 6.8, 0, 2.3, 2); S.round(sway, 3.6, 0, [[0, 1.7], [3.4, 2.4]], '#8a5a36', { n: 14 }); S.round(sway, 5.2, 0, [[0, 2.15], [0.8, 2.3]], IRON, { n: 14, line: 0.3 }); } for (const s of [-1, 1]) S.pole([s * 8, 1.4, z], [s * 1.2, 17.6, z * 0.32], 0.85, beam); S.pole([-5, 8.4, z * 0.7], [5, 8.4, z * 0.7], 0.6, DARK); }
    S.pole([0, 17.4, -3.4], [0, 17.4, 2], 0.9, IRON);
    S.wheel(S.front(0, 17.6, 1.6), 4.4, { rim: top ? GOLD : STEEL, turn: beat.v * 0.12, spokes: 6, hub: DARK });
  },
  well(S, level) { // souls rise between horns of black stone
    const [stone, tip] = ['#6a5a86', level === 5 ? GOLD : '#b9a4d8'];
    const horn = (a, tall) => { const [c, s] = [Math.cos(a), Math.sin(a)]; const P = (t) => [c * (9 + Math.sin(t * 2.6) * 3.4 - t * 4.4), t * tall, s * (9 + Math.sin(t * 2.6) * 3.4 - t * 4.4)]; S.bent([0, 0.15, 0.3, 0.45, 0.6, 0.72].map(P), (t) => 2.1 - t * 1, stone); S.bent([0.7, 0.8, 0.9, 1].map(P), (t) => 1.1 * (1 - t) + 0.1, tip); };
    for (const a of [-2.5, -0.55]) horn(a, 17);
    S.round(0, 0, 0, [[0, 9], [1.6, 8.8]], darker(stone, 0.16), { n: 8, facets: true });
    S.round(0, 1.6, 0, [[0, 7.2], [3.6, 6.4], [4.4, 7.4], [5.4, 7.4]], stone, { n: 8, facets: true });
    S.face(ring(20, 5.9, 7.05), '#8a34dc', 0.4); S.face(ring(20, 3.6, 7.05), '#dba6ff', 0);
    S.glow(0, 9, 0, 13, '190,90,255', 0.6);
    for (const [u, h, z, k] of level === 5 ? [[-3, 8, -1, 0.85], [3.2, 9.6, -1, 0.9], [0, 15.4, 0, 0.85], [0.6, 6.8, 2.4, 0.8]] : [[-2, 7.6, 0, 0.95], [2.2, 12, 0, 0.85]]) wisp(S, u, h, z, k);
    for (const a of [2.3, 0.45]) horn(a, 11.4);
  },

  // ---------- the forge ----------
  forge(S, level) { // low and heavy, its mouth full of fire
    const [wall, roof] = [['#b59c84', '#a59fa4', '#827d92'][level - 1], ['#8d5138', '#5f6f92', '#5a4570'][level - 1]];
    for (let i = 0; i < level; i++) S.chimney(-5 + i * 4.6, 3, -4, 11.6 + (i % 2) * 1.6, { w: 3, color: darker(wall, 0.1), hot: true });
    S.box(0, 0, 0, 15, 6.6, 9.6, wall);
    S.stones(S.front(-4.6, 0, 4.85), 4, 6, wall, 2, 3); S.stones(S.right(7.55, 0, 0), 8, 6, darker(wall, 0.4), 4, 5);
    S.gable(0, 6.6, 0, 15, 9.6, 4.8, roof, { wall, rows: 3, cols: 6, trim: level > 2 ? GOLD : lighter(roof, 0.45) });
    const P = S.front(-1.8, 0, 6.4);
    S.box(-1.8, 0, 5.4, 7.6, 6.4, 2, lighter(wall, 0.16)); // the furnace stands out of the wall
    S.door(P, 0, 5, 5.2, { dark: true, frame: level > 2 ? GOLD : '#6c5f62' });
    S.glow(-1.8, 2, 6.6, 7, '255,110,30', 0.6); S.fire(-1.8, 0.3, 6.6, 0.72);
    S.window(S.front(5, 0, 4.85), 0, 2.4, 2, 2.4);
    anvil(S, 5.6, 8.6, level > 2 ? '#575a70' : IRON);
    for (let i = 0; i < level; i++) S.spike([-7.4 - i * 0.4 + i * 1.7, 0, 8.6], [-8.4 + i * 1.7, 7.4, 6], 0.75, STEEL);
  },
  guild(S, level) { // a guildhall: its tall gable to the street with the great cogwheel on it, a lower workshop on each side
    const top = level === 5;
    const [wall, roof] = [STONE, top ? '#2f9fb0' : '#3f8296'];
    const trim = top ? GOLD : lighter(roof, 0.5);
    for (const u of [-7.4, 7.8]) S.chimney(u, 3, -4.6, 11, { w: 2.5, hot: true });
    for (const s of [-1, 1]) {
      S.box(s * 7.4, 0, -1.4, 6.6, 5.4, 9, lighter(wall, 0.12));
      S.gable(s * 7.4, 5.4, -1.4, 6.6, 9, 3.2, roof, { wall, rows: 2, cols: 3, trim, over: 1.1, ends: 0.5 });
      S.door(S.front(s * 7.6, 0, 3.15), 0, 3, 4, { dark: true, frame: DARK }); S.glow(s * 7.6, 1.4, 3.2, 3, '255,150,50', 0.9);
    }
    S.stones(S.right(10.75, 0, -1.4), 8, 5, darker(wall, 0.4), 2, 3);
    S.box(0, 0, 0.4, 10, 10.4, 11, wall);
    S.gable(0, 10.4, 0.4, 10, 11, 6.4, roof, { axis: 'z', wall, rows: 4, cols: 4, trim, over: 1.3, ends: 0.8 });
    const P = S.front(0.2, 9.4, 5.95); // the cogwheel lies flat against the wall
    const [r, c] = [3.1, top ? GOLD : '#4fbccb'];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + beat.v * 0.1; const q = (b, e) => P(Math.cos(a + b) * e, Math.sin(a + b) * e, 1); S.face([q(-0.17, r * 0.8), q(-0.13, r * 1.25), q(0.13, r * 1.25), q(0.17, r * 0.8)], c, 0.42); }
    S.wheel(P, r, { rim: c, spokes: 5, turn: beat.v * 0.1, inner: 0.62, hub: DARK, thick: 1.1 });
    S.door(S.front(0, 0, 5.95), 0, 4.4, 4, { frame: top ? GOLD : '#9c8f80' });
  },
  war(S, level) { // a round furnace of dark iron with teeth, and an axe as tall as a house glowing in it
    const [iron, edge] = ['#5d5a6e', level === 5 ? GOLD : '#c9553a'];
    S.round(0, 0, 0, [[0, 10], [1.8, 9.6]], darker(iron, 0.2), { n: 10, facets: true });
    S.round(0, 1.8, 0, [[0, 8.6], [5.6, 7.6], [6.4, 8.6], [7.6, 8.6]], iron);
    S.face(ring(22, 7, 9.45), '#c8321a', 0.4); S.face(ring(22, 5.2, 9.45), '#ff9a2e', 0);
    S.glow(0, 12, 0, 12, '255,110,30', 0.5);
    S.fire(-4.4, 8.6, -2.4, 0.8); S.fire(3.6, 8.6, -3.4, 0.8);
    const P = S.facing(0, 19.4, -0.4);
    S.pole(P(0, -12), P(0, 6.4), 1, DARK);
    for (const s of [-1, 1]) { // the two blades
      const blade = (out) => [[0.9, 1.8], [3, 2.4], [6.6, 5.6], [8, 2.4], [8.3, 0], [8, -2.4], [6.6, -5.6], [3, -2.4], [0.9, -1.8]].map(([a, b]) => P(s * a, b, out));
      S.put(loft([blade(-0.6), blade(0.6)]), '#b4bccb');
      S.face([[6.6, 5.6], [8, 2.4], [8.3, 0], [8, -2.4], [6.6, -5.6], [6, -2.4], [5.9, 0], [6, 2.4]].map(([a, b]) => P(s * a, b, 0.7)), '#ff7a2e', 0.24, '#8a2410');
      S.stroke([P(s * 7, 3.2, 0.8), P(s * 7.3, 0, 0.8), P(s * 7, -3.2, 0.8)], 0.55, '#ffe58a');
    }
    for (const t of [-2.6, 1.6]) S.bent([P(0, t, 0.3), P(0, t + 1, 0.3)], 1.35, edge, { n: 12 });
    S.ball(...P(0, 7), 1.2, edge);
    S.fire(-2, 8.2, 3.6, 0.62); S.fire(2.6, 8.2, 3.2, 0.7);
    const R = (a) => S.around(0, 1.8, 0, (t) => 8.6 - t * 0.17, a);
    S.face([[-3.6, 0.8], [-4, 3], [-2.8, 5.2], [2.8, 5.2], [4, 3], [3.6, 0.8]].map(([a, b]) => R(-0.1)(a, b, 0.1)), '#ff8a2a', 0.5); // its grate
    for (const a of [-2.3, 0, 2.3]) S.face([R(-0.1)(a - 1, 5.2, 0.2), R(-0.1)(a, 2.4, 0.2), R(-0.1)(a + 1, 5.2, 0.2)], '#efe6d0', 0.3);
    for (const a of [-1.2, 1.2]) S.face([R(-0.1)(a - 0.9, 0.8, 0.2), R(-0.1)(a, 3.2, 0.2), R(-0.1)(a + 0.9, 0.8, 0.2)], '#efe6d0', 0.3);
    for (const a of [-1.3, -0.95, 0.75, 1.15]) S.ball(...R(a)(0, 6.9, 0.9), 0.6, edge);
  },
  runes(S, level) { // standing stones with burning signs around an anvil
    const blue = level === 5 ? '#8ff4ff' : '#5fc8ff';
    S.round(0, 0, 0, [[0, 11.4], [1.2, 11]], '#7f7d98', { n: 12, facets: true });
    S.glow(0, 5, 0, 15, '95,200,255', level === 5 ? 0.75 : 0.5);
    const stone = (u, z, tall, lean, sign) => {
      S.put(loft([[0, 2.9, 1.5], [tall * 0.8, 2.5, 1.3], [tall, 1.3, 0.9]].map(([h, a, b]) => [[-a, h, -b], [-a, h + (h === tall ? -0.8 : 0), b], [a, h + (h === tall ? 0.6 : 0), b], [a, h, -b]].map(([p, q, r]) => [p + u + (h / tall) * lean, q + 1, r + z]))), '#77799a');
      const P = (s, t) => [u + lean * ((t + tall * 0.5) / tall) + s, tall * 0.5 + t + 1, z + 1.5 - (t / tall) * 0.3];
      for (const [w, c] of [[1.5, '#1d3f66'], [0.75, blue]]) for (const way of sign) S.stroke(way.map(([a, b]) => P(a * 1.15, -b * 1.15)), w, c);
    };
    // the signs are made up, on purpose: a flame, the marks of a claw, an eye
    stone(0, -6.6, 17, 0, [[[-0.5, 2.6], [-1.5, 1], [-1, -0.8], [-0.5, 0], [0.3, -3], [0.7, -0.8], [1.5, 0.6], [0.6, 2.6], [-0.5, 2.6]]]);
    stone(-8, -1.4, 13, -1, [[[-0.3, -2.7], [-1.2, -1], [-1.8, 1.3]], [[0.9, -2.5], [0, 0], [-0.9, 2.7]], [[1.8, -0.8], [1.2, 0.8], [0.4, 2.4]]]);
    stone(7.6, -2, 13, 1, [[[-1.9, 0.2], [-0.2, -1.5], [1.8, -0.2], [0, 1.5], [-1.9, 0.2]], [[0, -0.4], [-0.1, 0.4]]]);
    const metal = level === 5 ? GOLD : '#aab2c8';
    S.round(0, 1, 4, [[0, 2.6], [3, 2.2]], DARK, { n: 12 }); S.box(0, 4, 4, 3, 1.4, 2.4, metal); S.box(0, 5.4, 4, 7, 2.2, 3, metal); S.spike([3.4, 6.7, 4], [7.4, 7.2, 4], 1.1, metal);
    S.stroke([S.front(0, 6.5, 5.55)(-2.6, 0), S.front(0, 6.5, 5.55)(-0.8, 0.3), S.front(0, 6.5, 5.55)(0.4, -0.5), S.front(0, 6.5, 5.55)(2.4, 0.2)], 0.7, blue);
    for (const s of level === 5 ? [-1, 1] : []) S.crystal(s * 8.4, 1, 5.6, 1.5, 5, '#5fc8ff', s);
  },

  // ---------- the masons ----------
  mason(S, level) { // a stone-cutter's shed, and the wheel that a man walks in to lift the blocks: its arm climbs steeply, like the old harbor cranes
    const wood = ['#b27a45', TIMBER, '#7d5a48'][level - 1];
    const roof = ['#c98f3e', '#b0503a', '#4a70a8'][level - 1];
    const wall = wallOf(level);
    const metal = trimOf(level);
    const tip = [10.4, 21.4 + level, -2];
    S.pole([-4.6, 0, -3], [-4.6, 15, -3], 1.15, wood);
    S.pole([-8.8, 8.4, -3.4], tip, 1.15, wood, { to: 0.75 });
    S.pole([-4.6, 14.4, -3], [4, 17.6 + level * 0.7, -2.6], 0.55, DARK);
    if (level > 1) for (const t of [0.36, 0.72]) S.ball(-8.8 + 19.2 * t, 8.4 + (13 + level) * t, -3, 1.35, metal);
    const high = level > 1 ? 6.6 : 5.8;
    S.box(1.6, 0, -2.6, 11.4, high, 7, wall);
    const F = S.front(1.6, 0, 0.9);
    S.face([F(-4.6, 0), F(-4.6, high - 1), F(4.6, high - 1), F(4.6, 0)], '#3a2624', 0.4);
    cut(S, 0.4, 0, 1.4, 3.2, 2.6, 2); S.pole([4, 0, 1.2], [4.8, 4.8, 1.4], 0.4, TIMBER); S.box(4.8, 4, 1.4, 2.6, 1.3, 1.3, IRON, { line: 0.34 });
    S.gable(1.6, high, -2.2, 11.4, 8, 3.4, roof, { wall, rows: 3, cols: 5, over: 1.6, trim: level > 2 ? GOLD : lighter(roof, 0.45) });
    for (const u of [-3.6, 6.8]) S.pole([u, 0, 2.4], [u, high - 1, 2.4], 0.55, wood);
    S.wheel(S.front(-7.6, 5.8, 1.8), 5.8, { rim: level > 2 ? GOLD : wood, spokes: 8, turn: beat.v * 0.09, thick: 2.6, hub: metal, inner: 0.78 });
    const sway = beat.v * 0.5; // the block on its rope
    S.stroke([tip, [tip[0] + sway, 12.6, 3.4]], 0.6); cut(S, tip[0] + sway, 8.6, 3.4, 4.2, 3.4, 3.4, '#efe6d6');
    S.stroke([[tip[0] + sway, 8.6, 5.15], [tip[0] + sway, 12, 5.15]], 0.4, '#6b4a34');
    for (const [u, h, z] of [[1.6, 0, 8.2], [6, 0, 8.6], [3.8, 2.6, 8.4], [-2.8, 0, 8.6], [10.2, 0, 7]].slice(0, level + 2)) cut(S, u, h, z, 4, 2.6, 3.2, h ? '#e4dac8' : '#cfc4b2');
  },
  raiser(S, level) { // a tower half built, higher on one side, in its scaffold
    const [stone, wood] = [level === 5 ? '#cfc6d8' : '#cdc4b4', level === 5 ? GOLD : TIMBER];
    S.pole([-7.6, 0, -5.4], [-7.6, 21, -5.4], 0.6, wood);
    S.box(0, 0, 0, 11.4, 9, 9.6, stone);
    for (const [u, z, n] of [[-3.8, -3.2, 3], [0, -3.2, 2], [3.8, -3.2, 1], [-3.8, 0, 3], [0, 0, 1], [-3.8, 3.2, 2]]) for (let i = 0; i < n; i++) cut(S, u, 9 + i * 3.2, z, 3.8, 3.2, 3.2, (i + u) % 2 ? stone : lighter(stone, 0.25));
    S.stones(S.front(0, 0, 4.85), 10.4, 8.6, stone, 4, 4); S.stones(S.right(5.75, 0, 0), 8.6, 8.6, darker(stone, 0.4), 3, 8);
    S.pole([-3.8, 18.4, -3.2], [-3.8, 25, -3.2], 0.75, wood); S.pole([-7, 23.2, -3.2], [7.6, 26, -3.2], 0.75, wood);
    const sway = beat.v * 0.5; S.stroke([[7, 25.6, -3.2], [7 + sway, 17, 0]], 0.55); cut(S, 7 + sway, 13.4, 0, 3.8, 3, 3.2, '#f3ebdc');
    S.door(S.front(2.4, 0, 4.85), 0, 3.6, 5);
    for (const [u, h] of [[-7.6, 19], [-1.6, 15.4]]) S.pole([u, 0, 7.4], [u, h, 7.4], 0.65, wood);
    for (const h of [6, 12]) S.box(-4.6, h, 6.8, 8.6, 0.9, 3, '#c98f52');
    for (const s of [-0.5, 0.5]) S.stroke([[-6.6 + s * 1.4, 0, 9.4], [-4 + s * 1.4, 6.6, 8.6]], 0.55, '#e0b070');
    for (let t = 0.15; t < 1; t += 0.2) S.stroke([[-7.3 + t * 2.6, t * 6.6, 9.4], [-5.9 + t * 2.6, t * 6.6, 9.4]], 0.5, '#e0b070');
    S.round(-3, 12.9, 7, [[0, 1], [1.8, 1.25]], IRON, { n: 12, line: 0.36 });
    cut(S, 7.6, 0, 8.2, 4, 2.8, 3.2); cut(S, 2.6, 0, 9.8, 3.8, 2.6, 3, '#e4dac8');
  },
  thorn(S, level) { // a round bulwark bristling with iron
    const top = level === 5;
    const [stone, metal] = ['#8d879f', top ? '#ffd76a' : '#dfe6ef'];
    const spikes = (h, r, n, front, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2; if ((S.V.near([Math.cos(a), 0, Math.sin(a)]) > 0) !== front) continue; S.spike([Math.cos(a) * r, h, Math.sin(a) * r], [Math.cos(a) * (r + 6), h + 1.6, Math.sin(a) * (r + 6)], 1.15, metal); } };
    spikes(4, 7.6, 11, false); spikes(9, 7, 11, false, 0.28);
    S.tower(0, 0, 0, 8, 11.4, stone, { top: 7.2, stones: 6 });
    S.round(0, 6, 0, [[0, 7.9], [1.1, 7.9]], top ? GOLD : IRON, { line: 0.36 });
    S.crown(0, 11.4, 0, 7.6, lighter(stone, 0.14), { only: 'back', cap: top ? GOLD : null });
    S.flag(0, 13.8, -1, 9.4, cloth());
    S.crown(0, 11.4, 0, 7.6, lighter(stone, 0.14), { only: 'front', cap: top ? GOLD : null });
    spikes(9, 7.1, 11, true, 0.28); spikes(3.6, 7.8, 11, true);
  },

  // ---------- the mage school ----------
  school(S, level) { // a crooked tower under a wizard's hat
    const [wall, hat] = ['#ece2f2', '#3f74dc'];
    const tall = 8.4 + level * 1.5;
    if (level > 1) { S.tower(7.4, 0, -2, 3.6, 7.6 + level, darker(wall, 0.06), { stones: 2 }); S.window(S.around(7.4, 0, -2, 3.5, -0.1), 0, 4.6, 1.6, 2.6, { light: '#ffe27a' }); S.spire(7.4, 7.4 + level, -2, 5, 8, '#2f5cc0', { rows: 2 }); }
    S.tower(-1.6, 0, 0, 7, tall, wall, { top: 6, stones: 6 });
    const P = (a) => S.around(-1.6, 0, 0, (t) => 7 - t * (1 / tall), a);
    S.door(P(-0.08), 0, 3.8, 5.4, { color: '#6a4aa8', frame: level > 2 ? GOLD : '#a99cc4' });
    S.window(P(-0.95), 0, 4, 1.8, 2.8, { light: '#ffe27a' }); S.window(P(0.8), 0, 4.4, 1.8, 2.8, { light: '#ffe27a' });
    S.spire(-1.6, tall - 0.6, 0, 9.6, 17, hat, { rows: 0, curl: 4.6, flare: 0.5, knob: null });
    const B = (a, t) => S.around(-1.6, tall - 0.6, 0, 9.6 * (1 - t) * 0.72 + 0.6, a)(0, 17 * t, 0.35); // on the hat
    S.stroke(Array.from({ length: 13 }, (_, i) => S.around(-1.6, tall + 0.9, 0, 7.7, -1.35 + i * 0.225)(0, 0, 0)), 2.1); S.stroke(Array.from({ length: 13 }, (_, i) => S.around(-1.6, tall + 0.9, 0, 7.7, -1.35 + i * 0.225)(0, 0, 0)), 1.3, GOLD); // its band
    for (const [a, t, r] of [[-0.5, 0.26, 1.7], [0.55, 0.3, 1.3], [-0.05, 0.5, 1.2]]) { const [x, y] = S.at(B(a, t)); ink(S.g, poly(Array.from({ length: 10 }, (_, i) => { const [b, d] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? r * 0.45 : r]; return [x + Math.cos(b) * d, y + Math.sin(b) * d]; })), '#ffd84a', 0.26, '#8a5208'); }
    if (level > 2) for (const [u, h, s] of [[-10.4, 15, 1], [8.4, 23, -1]]) { S.glow(u, h + beat.v * s * 0.8, 0, 4.4, '150,120,255', 0.9); S.ball(u, h + beat.v * s * 0.8, 0, 1.6, '#c3a8ff'); }
    const [u, z] = [2.6, 8.6]; // the book on its stand
    S.round(u, 0, z, [[0, 1.5], [0.8, 0.7], [3, 0.7]], level > 2 ? GOLD : DARK, { n: 10 });
    for (const s of [-1, 1]) S.face([[u, 3.2, z + 1], [u + s * 3, 3.9, z + 1], [u + s * 3, 6, z - 1.4], [u, 5.3, z - 1.4]], s < 0 ? '#fffaf0' : '#e6dcc8', 0.4);
    for (const s of [-1, 1]) for (const t of [0.3, 0.6]) S.stroke([[u + s * 0.7, 3.4 + t * 2.1, z + 1 - t * 2.4], [u + s * 2.4, 3.8 + t * 2.1, z + 1 - t * 2.4]], 0.24, '#8a7a9a');
  },
  frugal(S, level) { // an open round temple, and under its dome an hourglass as tall as the columns
    const top = level === 5;
    const [roof, rib] = [top ? '#f2b838' : '#58b4d4', top ? '#fff0b4' : '#d9f2fb'];
    const stone = '#f0e4cc';
    S.round(0, 0, 0, [[0, 11], [1.3, 10.8]], '#b9ae9c'); S.round(0, 1.3, 0, [[0, 9.6], [1.3, 9.4]], '#d9cdb6');
    S.face(ring(22, 8, 2.65), '#a3927c', 0.3);
    const column = (a) => { const [u, h, z] = S.around(0, 2.6, 0, 7.6, a)(0, 0); S.round(u, h, z, [[0, 1.5], [0.8, 1.5]], stone, { n: 10, line: 0.36 }); S.round(u, h + 0.8, z, [[0, 1], [11, 0.85]], stone, { n: 12 }); S.round(u, h + 11.6, z, [[0, 1.1], [1, 1.6]], stone, { n: 10, line: 0.36 }); };
    for (const a of [Math.PI, 2.3, -2.3]) column(a);
    const end = top ? GOLD : '#8a5a34'; // the hourglass
    S.glow(0, 7, 0, 7, '255,205,110', 0.6);
    S.round(0, 2.6, 0.6, [[0, 3.7], [1, 3.7]], end, { n: 16 });
    S.round(0, 3.6, 0.6, [[0, 2.9], [1, 2.8], [2.4, 1.3], [2.9, 0.6], [3.4, 1.3], [4.8, 2.8], [5.8, 2.9]], '#d9f2fb', { n: 18 });
    S.round(0, 3.8, 0.6, [[0, 2.5], [0.7, 2.4], [1.9, 0.3]], '#f2a02e', { n: 16, line: 0.2 }); S.round(0, 7, 0.6, [[0, 0.6], [1, 2], [1.5, 2.4]], '#f2a02e', { n: 16, line: 0.2 });
    for (const a of [-1.05, 1.05]) S.pole(S.around(0, 0, 0.6, 3.2, a)(0, 3.4), S.around(0, 0, 0.6, 3.2, a)(0, 9.6), 0.4, end);
    S.round(0, 9.4, 0.6, [[0, 3.7], [1, 3.7]], end, { n: 16 });
    for (const a of [-1.5, 1.5, -0.78, 0.78]) column(a);
    S.round(0, 15.2, 0, [[0, 9.2], [1.8, 9.5]], stone);
    const dome = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 1.45; return [Math.sin(a) * 6.6, Math.cos(a) * 8.8]; });
    S.round(0, 17, 0, dome, roof);
    for (const a of [-1.15, -0.4, 0.4, 1.15]) S.stroke(dome.map(([h, r]) => S.around(0, 17, 0, r, a)(0, h, 0.1)), 0.6, rib);
    S.round(0, 23.2, 0, [[0, 1.7], [1, 1.7], [2.4, 0.5]], GOLD, { n: 12 });
  },
  echo(S, level) { // the same tower twice, and a spark that jumps between them
    const metal = level === 5 ? GOLD : '#cdb6f0';
    S.round(0, 0, 0, [[0, 11.4], [1, 11]], '#9a90b4', { n: 12, facets: true });
    const tips = [[6, -4, 0.9, '#9a6ae0', -1.6], [-5.4, 2.6, 1.05, '#6c40c4', 1.6]].map(([u, z, k, roof, curl], i) => {
      S.tower(u, 1, z, 4.4 * k, 12.6 * k, '#e6ddf0', { top: 3.9 * k, stones: 3, seed: i + 2 });
      S.window(S.around(u, 1, z, 4.1 * k, -0.1), 0, 6.4 * k, 2, 3.4, { light: '#ffe27a', frame: '#6a5a92' });
      if (i) S.door(S.around(u, 1, z, 4.4 * k, -0.1), 0, 2.8, 4, { color: '#6a4aa8', frame: null });
      const tip = S.spire(u, 13.2 * k, z, 5.8 * k, 9 * k, roof, { rows: 2, curl, knob: null });
      S.ball(...tip, 1.9, metal);
      return S.at(tip);
    });
    const [[ax, ay], [bx, by]] = tips;
    const zig = [[0, 0], [0.2, -2.4], [0.34, 0.4], [0.52, -2.2], [0.66, 0.8], [0.84, -1.4], [1, 0]].map(([t, e]) => [ax + (bx - ax) * t, ay + (by - ay) * t + e * (1 + beat.v * 0.3) - Math.sin(t * Math.PI) * 1.6]);
    S.glow(0, 22, 0, 9, '180,130,255', level === 5 ? 0.9 : 0.6);
    line(S.g, zig, 1.7, '#4a2a8a'); line(S.g, zig, 0.8, '#ffffff');
    if (level === 5) for (const s of [-1, 1]) S.crystal(s * 2 + 3, 1, 7.4 - s, 1.3, 4.6, '#b48af0', s);
  },

  // ---------- the watchtower ----------
  lookout(S, level) { // a crow's nest on crossed poles; then the same on a foot of stone
    const wood = level > 2 ? '#8a5a42' : TIMBER;
    const roof = ['#b8783e', '#3f78d8', '#d8402e'][level - 1];
    const [foot, top] = [[0, 4, 6.4][level - 1], 11.6 + level * 1.2];
    if (foot) { S.box(0, 0, 0, 11, foot, 9.6, level > 2 ? '#9d98ac' : STONE, { top: 0.92 }); S.stones(S.front(0, 0, 4.7), 9, foot, level > 2 ? '#9d98ac' : STONE, 3, 2); S.stones(S.right(5.3, 0, 0), 8, foot, darker(STONE, 0.45), 2, 6); S.door(S.front(0, 0, 4.8), 0, 3, Math.min(4.6, foot - 0.4)); }
    const leg = (s, e) => S.pole([s * 5.2, foot, e * 4.4], [s * 3.4, top, e * 2.8], 0.85, wood);
    leg(-1, -1); leg(1, -1);
    if (!foot) { S.pole([-1, 0, 4.6], [-1, top, 2.8], 0.34, DARK, { line: 0.3 }); S.pole([1, 0, 4.6], [1, top, 2.8], 0.34, DARK, { line: 0.3 }); for (let t = 0.08; t < 1; t += 0.13) S.stroke([[-1, top * t, 4.6 - t * 1.8], [1, top * t, 4.6 - t * 1.8]], 0.55, '#e0b070'); }
    const cross = (a, b) => { S.pole(a, b, 0.45, '#c08a50', { line: 0.4 }); };
    const q = (s, t) => [s * (5.2 - t * 1.8), foot + (top - foot) * t, 4.4 - t * 1.6];
    for (const [t, e] of foot ? [[0.08, 0.86]] : [[0.06, 0.5], [0.5, 0.94]]) { cross(q(-1, t), q(1, e)); cross(q(1, t), q(-1, e)); }
    leg(-1, 1); leg(1, 1);
    S.box(0, top, 0, 11.6, 0.9, 10, '#c08a50');
    for (const [a, c] of [[-4.8, -4], [4.8, -4]]) S.pole([a, top + 0.8, c], [a, top + 8, c], 0.5, wood);
    for (const [P, w, n] of [[S.front(0, top + 0.9, 4.9), 11, 3], [S.right(5.7, top + 0.9, 0), 9.4, 2]]) {
      if (level > 1) S.rail(P, w, 3, n, lighter(wood, 0.2)); // crossed bars, as on the towers of the Roman border
      else for (let i = 0; i < 5; i++) { const s = (i - 2) * w * 0.2; S.face([P(s - w / 10, 0), P(s - w / 10, 2.9), P(s + w / 10, 2.9), P(s + w / 10, 0)], i % 2 ? wood : lighter(wood, 0.14), 0.34); }
    }
    for (const [a, c] of [[-4.8, 4], [4.8, 4]]) S.pole([a, top + 0.8, c], [a, top + 8, c], 0.5, wood);
    S.put(loft([[[-7.4, top + 7.6, -6.4], [-7.4, top + 7.6, 6.4], [7.4, top + 7.6, 6.4], [7.4, top + 7.6, -6.4]], [[-0.3, top + 13.4, -0.3], [-0.3, top + 13.4, 0.3], [0.3, top + 13.4, 0.3], [0.3, top + 13.4, -0.3]]]), roof);
    S.shingles((a, b) => [(a * 2 - 1) * 7.4 * (1 - b), top + 7.6 + b * 5.8, 6.4 * (1 - b)], [0, 6.4, 5.8], roof, 3, 5, 2);
    S.shingles((a, b) => [7.4 * (1 - b), top + 7.6 + b * 5.8, (1 - a * 2) * 6.4 * (1 - b)], [5.8, 7.4, 0], roof, 3, 4, 5);
    if (level > 1) { if (level > 2) for (const [a, c] of [[-7.4, 6.4], [7.4, 6.4], [7.4, -6.4]]) { const q = [[a, top + 7.7, c], [0, top + 13.5, 0]]; S.stroke(q, 1.5); S.stroke(q, 0.85, GOLD); } S.flag(0, top + 13, 0, 4.4, cloth()); } else S.ball(0, top + 13.6, 0, 0.9, DARK);
  },
  eagle(S, level) { // a nest on a pillar of rock, and an eagle of stone that spreads its wings over it
    const c = level === 5 ? GOLD : '#c3bccd';
    const wing = (s) => { // five long feathers, the top ones longest
      const P = (a, b, out = 0) => [s * a, b, -1 + out - Math.abs(a) * 0.12];
      for (const [x0, y0, x1, y1] of [[2, 19, 9, 17.4], [2.4, 20, 11, 19.8], [3, 21, 12.6, 22.6], [3.6, 22, 13.2, 25.6], [4, 23, 12.6, 28.4]]) S.put(loft([-0.5, 0.5].map((o) => [P(x0, y0 - 1.5, o), P(x1 - 1, y1 - 1.5, o), P(x1 + 0.6, y1, o), P(x1 - 0.6, y1 + 1.2, o), P(x0, y0 + 1.6, o)])), c, 0.42);
    };
    S.rock(-3.6, 0, 1, 5, 7, '#8f8799', 4); S.rock(0.6, 0, -0.6, 6.6, 11.4, '#a59cae', 2, { n: 8, flat: 0.78 }); S.rock(6, 0, 3.4, 3.2, 4, '#8f8799', 6);
    wing(-1); wing(1);
    S.round(0, 10.6, 0, [[0, 6.4], [1.6, 8], [3.2, 7.8]], '#8a5a34', { n: 16 });
    S.face(ring(18, 6.4, 13.8), '#4a2e20', 0.3);
    S.round(0, 13, -0.6, [[0, 3], [3, 3.6], [6.4, 3.2], [9, 2.4]], c, { n: 16 }); // its body, then its head
    for (const [a, t] of [[-0.5, 2.4], [0.3, 2.4], [-0.1, 4.4], [-0.7, 4.8], [0.55, 4.8]]) { const P = S.around(0, 13, -0.6, 3.5, a); S.stroke([P(-0.8, t + 0.5), P(0, t - 0.5), P(0.8, t + 0.5)], 0.4, darker(c, 0.45)); }
    S.round(0, 21.2, 0.2, [[0, 2.2], [1.6, 2.9], [3.6, 2.5], [4.8, 1]], lighter(c, 0.35), { n: 16 });
    { const B = S.facing(0, 0, 0); S.bent([B(-0.6, 23.4, 1.6), B(-1.2, 23.4, 4.2), B(-1.6, 22.2, 5.8), B(-1.5, 20.4, 5.8)], (t) => 1.5 - t * 1.35, level === 5 ? '#e0763c' : '#f0b43e'); } // hooked
    for (const s of [-1, 1]) { const P = S.around(0, 21.2, 0.2, 2.8, -0.4 + s * 0.62); S.face([P(-0.8, 2.7, 0.1), P(0.8, 2.1 + (s < 0 ? 0 : 0.9), 0.1), P(0.7, 1.4, 0.1), P(-0.6, 1.4, 0.1)], level === 5 ? '#ff5a2e' : '#8ff4ff', 0.34); }
    for (let i = 0; i < 26; i++) { const a = -1.5 + (i / 25) * 3; const P = S.around(0, 10.6, 0, 7.8, a); const e = hash(i, 3) - 0.5; const t = 0.3 + hash(i, 8) * 2.8; const long = 1.8 + hash(i, 5) * 1.5; const q = [P(-long, t + e * 4.4, 0.3 + hash(i, 6)), P(long, t - e * 4.4, 0.3)]; S.stroke(q, 1.25); S.stroke(q, 0.68, ['#b98046', '#d3a05c', '#94602f'][i % 3]); } // a heap of sticks, every which way
  },
  marker(S, level) { // a stone tower that carries a giant spyglass
    const brass = level === 5 ? GOLD : '#d08a3c';
    S.tower(0, 0, 0, 7.4, 11.6, '#b6b0c2', { top: 6.6, stones: 7 });
    S.door(S.around(0, 0, 0, 7.6, -0.3), 0, 3.4, 5);
    S.banner(S.around(0, 0, 0, 7, 0.55), 0, 9.6, 3, 6, cloth());
    S.crown(0, 11.4, 0, 7, '#c6c1d0', { only: 'back' });
    S.round(0, 13.6, 0, [[0, 2.4], [1, 2.4], [1.4, 1], [4.4, 0.9]], IRON, { n: 12 });
    const P = (t) => [-9 + t * 21, 15.6 + t * 8.4, -2 + t * 4]; // along the glass
    const tube = (a, b, r0, r1, color) => S.bent([P(a), P((a + b) / 2), P(b)], (t) => r0 + (r1 - r0) * t, color, { n: 16 });
    tube(0, 0.06, 1.5, 1.5, IRON); tube(0.05, 0.36, 1.8, 1.8, '#7a4a2e'); tube(0.34, 0.66, 2.5, 2.6, brass); tube(0.62, 0.68, 3.1, 3.1, lighter(brass, 0.3)); tube(0.66, 0.94, 3.1, 4.1, brass); tube(0.93, 1, 4.6, 4.6, lighter(brass, 0.3));
    const [x, y] = S.at(P(1.015)); S.g.save(); S.g.translate(x, y); S.g.rotate(-0.34); ink(S.g, ellipse(0, 0, 1.6, 3.9), '#9fe6ff', 0.5, LINE); S.g.fillStyle = '#fff'; S.g.fill(ellipse(-0.3, -1.5, 0.5, 1.2)); S.g.restore();
    S.crown(0, 11.4, 0, 7, '#c6c1d0', { only: 'front' });
    const [u, z] = [-8.6, 7]; // what it marks
    S.pole([u, 0, z], [u, 6, z], 0.6, TIMBER);
    for (const [r, c] of [[3.3, '#fff6e6'], [2.2, '#e0402e'], [1, '#ffd84a']]) S.face(Array.from({ length: 18 }, (_, i) => [u + Math.cos((i / 18) * 6.283) * r, 6.6 + Math.sin((i / 18) * 6.283) * r, z + 0.9]), c, r > 3 ? 0.5 : 0.2);
  },
  alarm(S, level) { // a bell as large as a house, in a frame of beams under a small roof
    const top = level === 5;
    const metal = top ? GOLD : '#dd9440';
    S.box(0, 0, 0, 18, 1.6, 11, '#a79c92'); S.stones(S.front(0, 0, 5.55), 17, 1.4, '#a79c92', 5, 2);
    const leg = (s, z) => S.pole([s * 8.6, 1.4, z], [s * 7, 19, z * 0.5], 1.05, TIMBER);
    for (const s of [-1, 1]) leg(s, -4.4);
    S.pole([-8, 18, 0], [8, 18, 0], 1.1, DARK);
    const B = (h) => (17 - h) * beat.v * 0.06;
    S.ball(B(1) * 1.3, 4, 0.6, 1.8, IRON);
    S.round(0, 0, 0, [[5, 7], [5.8, 6.9], [7.2, 5.3], [9.6, 4.3], [12.6, 3.9], [14.6, 3.1], [15.8, 1.6], [17, 0.9]].map(([h, r]) => [h, r, B(h)]), metal);
    const band = (h, r, w, c) => S.stroke(Array.from({ length: 13 }, (_, i) => S.around(B(h), h, 0, r, -1.4 + i * 0.233)(0, 0, 0.05)), w, c);
    band(6.2, 6.5, 0.8, darker(metal, 0.4)); band(11.4, 4.1, 0.5, darker(metal, 0.4)); band(12.5, 3.95, 0.5, darker(metal, 0.4));
    for (const s of [-1, 1]) leg(s, 4.4);
    for (const s of [-1, 1]) S.brace(S.front(0, 0, 3.2), [s * 7.6, 12.6], [s * 3.6, 18], 0.9, TIMBER);
    S.gable(0, 18.4, 0, 17, 5.4, 3.6, '#c8402e', { rows: 2, cols: 7, over: 1.8, wall: '#b27a45', trim: top ? GOLD : '#f0a884' });
  },

  // ---------- the tavern ----------
  tavern(S, level) { // a crooked inn with its timbered gable to the street, each floor leaning out over the one below, and a mug as large as its door
    const roof = ['#9c5a34', '#3f8a54', '#b3362c'][level - 1];
    const trim = level > 2 ? GOLD : lighter(roof, 0.45);
    const wall = level > 1 ? STONE : '#c9a06c';
    S.box(-2, 0, -1, 11.6, 5.6, 10, wall);
    S.stones(S.right(3.85, 0, -1), 9, 5, darker(wall, 0.4), 2, 3);
    S.box(-2, 5.6, -0.4, 13.6, 5.4, 12, PLASTER, { top: 1.03 });
    S.chimney(2.4, 11, -3.4, 9, { w: 2.6, color: '#b09a8c' });
    S.gable(-2, 11, -0.4, 14, 11.6, 9, roof, { axis: 'z', rows: 4, cols: 5, sag: 0.6, trim, over: 1.7, ends: 1.5, wall: PLASTER });
    const [P, R] = [S.front(-2, 5.6, 5.75), S.right(4.95, 5.6, -0.4)];
    for (const a of [-6.4, -2.2, 2.2, 6.4]) S.brace(P, [a, 0.4], [a, 5.2], 0.8);
    S.brace(P, [-6.2, 0.8], [-2.6, 5], 0.7); S.brace(P, [6.2, 0.8], [2.6, 5], 0.7);
    S.brace(P, [-6.8, 0.3], [6.8, 0.3], 1.3); S.brace(P, [-6.8, 5.4], [6.8, 5.4], 1.1);
    S.window(P, 0, 1.3, 2.8, 3.2);
    S.brace(P, [0, 5.6], [0, 12.4], 0.8); S.brace(P, [-4, 5.8], [-0.4, 9.4], 0.7); S.brace(P, [4, 5.8], [0.4, 9.4], 0.7);
    for (const a of [-5.4, 0, 5.4]) S.brace(R, [a, 0.4], [a, 5.2]); S.brace(R, [-5.6, 0.3], [5.6, 0.3], 1.3); S.window(R, 2.7, 1.4, 2.4, 2.8, { light: '#f0b040' });
    const F = S.front(-2, 0, 4.05);
    S.door(F, -2.6, 3.8, 4.9); S.window(F, 2.6, 1.5, 3, 2.4);
    mug(S, 7.8, 0, 7.4, 2.7 + level * 0.2);
    for (let i = 0; i < level; i++) S.barrel(-8.4 + i * 3.3, 0, 8.6 + (i % 2) * 0.7, 1.6, 3.4);
  },
  feast(S, level) { // a long hall with a mug for a tower, and a table before it
    const top = level === 5;
    const roof = top ? '#d9982c' : '#c0502e';
    S.box(0, 0, -2.4, 19, 6.6, 8.4, PLASTER);
    S.box(0, 0, -2.4, 19.4, 1.8, 8.8, '#b3a692');
    const P = S.front(0, 0, 2);
    for (const a of [-9, -4.6, 4.6, 9]) S.brace(P, [a, 1.8], [a, 6.4]);
    for (const a of [-6.8, 6.8]) S.window(P, a, 2.8, 2.4, 2.8);
    S.door(P, 0, 5.4, 5.6, { dark: true, frame: DARK }); S.glow(0, 2.6, 2, 5, '255,190,80', 0.8);
    S.window(S.right(9.55, 0, -2.4), 0, 2.8, 2.4, 2.8, { light: '#f0b040' });
    S.gable(0, 6.6, -2.4, 19, 8.4, 5.6, roof, { rows: 3, cols: 8, over: 1.6, trim: top ? '#fff0b4' : lighter(roof, 0.5) });
    mug(S, -0.4, 10.6, -2, 3.9);
    const [table, d] = ['#b9793c', 8];
    for (const s of [-1, 1]) S.box(s * 8, 0, d, 1.2, 2.6, 2.6, DARK);
    S.box(0, 2.6, d, 20, 0.9, 4, table);
    for (const [u, z, kind] of [[-8, d, 1], [-5, d + 0.4, 0], [-1.6, d - 0.2, 1], [1.8, d + 0.4, 0], [5, d, 1], [8, d + 0.3, 0]]) if (kind) { S.round(u, 3.5, z, [[0, 0.85], [1.8, 0.85]], '#c9822f', { n: 10, line: 0.3 }); S.round(u, 5.2, z, [[0, 0.95], [0.7, 0.8], [1, 0.3]], '#fff6e2', { n: 10, line: 0.24 }); } else { S.round(u, 3.5, z, [[0, 1.5], [0.3, 1.5]], '#e9dfc8', { n: 12, line: 0.26 }); S.round(u, 3.8, z, [[0, 1.05], [0.7, 0.95], [1.2, 0.4]], '#c8692e', { n: 10, line: 0.28 }); }
    if (top) for (const s of [-1, 1]) S.flag(s * 9.4, 12, -2.4, 5.4, cloth());
  },
  heroes(S, level) { // a tournament tent with a scalloped hem, open in front, over a round table with a sword in it
    const top = level === 5;
    const [red, pale] = [top ? '#7a4fc8' : '#c8402e', '#fbeecb'];
    const n = 12;
    const [R, eave] = [8.8, 14.4];
    const mid = (i) => ((i + 0.5) / n) * Math.PI * 2;
    const near = (i) => S.V.near([Math.cos(mid(i)), 0, Math.sin(mid(i))]);
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => near(a) - near(b));
    const at = (a, r, h) => [Math.cos(a) * r, h, Math.sin(a) * r];
    const strip = (h0, r0, h1, r1, only = () => true) => { for (const j of order) if (only(near(j))) { const [a, b] = [j, j + 1].map((v) => (v / n) * Math.PI * 2); const q = Math.max(0.05, r1 - 0.5); S.put(loft([[at(a, r0, h0), at(b, r0, h0), at(b, r0 - 0.5, h0), at(a, r0 - 0.5, h0)], [at(a, r1, h1), at(b, r1, h1), at(b, q, h1), at(a, q, h1)]]), j % 2 ? red : pale, 0.36); } };
    S.face(ring(24, R, 0.05), '#6a4a3c', 0.4);
    strip(0, R, eave, R - 0.4, (v) => v < 0);
    S.glow(0, 6, 0, 8, '255,220,130', 0.5);
    S.round(0, 0, 1.6, [[0, 1.8], [2.4, 1.4]], DARK, { n: 12 }); S.round(0, 2.2, 1.6, [[0, 5.8], [1.4, 5.8]], top ? GOLD : '#b9793c'); S.face(ring(22, 4.6, 3.65).map(([a, b, c]) => [a, b, c + 1.6]), top ? '#ffe08a' : '#dba562', 0.24);
    const B = (a, b) => [a * 0.94 + b * 0.34, 3.8, 1.6 - a * 0.34 + b * 0.94]; // the sword lies across it
    S.face([[-4.4, 0], [-3.2, -0.95], [1.6, -0.95], [1.6, 0.95], [-3.2, 0.95]].map(([a, b]) => B(a, b)), '#e6ecf4', 0.42); S.stroke([B(-3.4, 0), B(1.4, 0)], 0.3, '#8b95a6');
    for (const [w, c] of [[1.7, LINE], [0.9, GOLD]]) S.stroke([B(1.8, -2), B(1.8, 2)], w, c); for (const [w, c] of [[1.5, LINE], [0.8, DARK]]) S.stroke([B(2.2, 0), B(4, 0)], w, c); S.ball(...B(4.4, 0), 0.75, GOLD);
    for (const s of [-1, 1]) S.pole(S.around(0, 0, 0, R, s * 1.02)(0, 0), S.around(0, 0, 0, R, s * 1.02)(0, eave), 0.6, top ? GOLD : TIMBER);
    strip(eave + 1, R + 1.5, eave + 4.6, 4.2, (v) => v > -0.8); strip(eave + 4.6, 4.2, eave + 8.4, 0.5, (v) => v > -0.8);
    for (const j of order) if (near(j) > -0.25) { const a = (q) => ((j + q) / n) * Math.PI * 2; S.face([[0, 1.3], [0, -0.1], [0.2, -1], [0.5, -1.4], [0.8, -1], [1, -0.1], [1, 1.3]].map(([q, e]) => at(a(q), R + 1.6, eave + e)), j % 2 ? pale : red, 0.36); } // the hem
    S.flag(0, eave + 8, 0, 4.4, cloth());
    const shield = (u, z, c) => { const P = S.facing(u, 0, z); S.pole([u, 0, z], [u, 5, z], 0.5, DARK); S.put(loft([0.4, 1.1].map((o) => [[-2.2, 8], [-2.2, 4.8], [0, 2.2], [2.2, 4.8], [2.2, 8]].map(([a, b]) => P(a, b, o)))), c); S.face([[-0.55, 7.5], [0.55, 7.5], [0.55, 3.8], [-0.55, 3.8]].map(([a, b]) => P(a, b, 1.2)), '#fbeecb', 0); S.ball(...P(0, 5.9, 1.3), 0.8, GOLD); };
    shield(-9.6, 5.6, '#3a66c0'); shield(9.4, 7.4, '#4a9060');
  },
  fallen(S, level) { // a longship turned over for a roof, cold light inside
    const top = level === 5;
    const [hull, metal] = ['#5f7092', top ? GOLD : STEEL];
    const pale = top ? '#aef4ff' : '#7fd8f0';
    S.box(0, 0, -0.6, 15, 4.6, 9, '#8d97a8'); S.stones(S.front(0, 0, 3.95), 14, 4.4, '#8d97a8', 5, 3); S.stones(S.right(7.55, 0, -0.6), 8, 4.4, darker('#8d97a8', 0.4), 2, 7);
    const form = (t) => { const e = t * 2 - 1; const w = 7 * (1 - Math.abs(e) ** 2.6); return { u: e * 13, w: Math.max(0.3, w), eave: 4.2 + Math.abs(e) ** 2.4 * 8, keel: 11.6 + Math.abs(e) ** 2.6 * 5.4 }; };
    const rings = Array.from({ length: 13 }, (_, i) => { const { u, w, eave, keel } = form(i / 12); return Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * Math.PI; return [u, eave + Math.sin(a) * (keel - eave), -Math.cos(a) * w - 0.6]; }); });
    S.put(loft(rings, true), hull);
    for (const q of [0.25, 0.5, 0.74]) { const pts = Array.from({ length: 13 }, (_, i) => { const { u, w, eave, keel } = form(i / 12); const a = Math.PI - q * 1.45; return [u, eave + Math.sin(a) * (keel - eave), -Math.cos(a) * w - 0.5]; }); S.stroke(pts, 0.42, darker(hull, 0.5)); }
    const keel = Array.from({ length: 13 }, (_, i) => { const { u, keel: h } = form(i / 12); return [u, h + 0.3, -0.6]; });
    S.stroke(keel, 2.1); S.stroke(keel, 1.25, top ? GOLD : '#9fb0cc');
    for (const s of [-1, 1]) { const f = form(s < 0 ? 0 : 1); S.bent(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 4.1; return [f.u + s * (i ? Math.sin(a) * 1.9 * (1 - i * 0.05) + 0.4 : 0), f.keel + (i ? 2.6 - Math.cos(a) * 2.2 * (1 - i * 0.04) : 0), -0.6]; }), (t) => 1 - t * 0.45, top ? GOLD : '#9fb0cc'); } // its curled ends
    S.box(0, 0, 4.6, 7.4, 6.4, 2.6, '#a9b3c2'); S.gable(0, 6.4, 4.6, 7.4, 3, 3, '#7387ac', { axis: 'z', wall: '#a9b3c2', rows: 2, cols: 2, over: 0.8 });
    S.door(S.front(0, 0, 5.95), 0, 4.2, 5.6, { dark: true, frame: metal }); S.glow(0, 3, 6.6, 9, '110,215,245', top ? 0.85 : 0.6);
    wisp(S, 0, 0.6, 7.4, 0.92, [pale, '#f2feff', '#1c4a66']);
    for (const [u, z] of top ? [[-8.4, 7.4], [-5.2, 9.2], [5.6, 9.2], [8.8, 7.4]] : [[-7.6, 8], [7.8, 8]]) { S.pole([u, 0, z], [u, 4, z], 0.5, DARK); S.round(u, 3.6, z, [[0, 1.8], [1.4, 1.75], [2.6, 1.1], [3.2, 0.2]], metal, { n: 12 }); S.stroke([S.around(u, 3.6, z, 1.85, -0.7)(0, 0.5), S.around(u, 3.6, z, 1.85, 0.6)(0, 0.5)], 0.9, '#2a3a52'); }
  },

  // ---------- the gold camp, outside the walls ----------
  camp(S, level) { // a tent of hides over a seam of gold, later behind a palisade
    const post = (a, h = 6) => { const [c, s] = [Math.cos(a) * 10.6, Math.sin(a) * 10.6]; S.round(c, 0, s, [[0, 1.25], [h, 1.2], [h + 1.9, 0.1]], hash(Math.round(a * 9), 2) > 0.5 ? TIMBER : '#b9804a', { n: 8, line: 0.4 }); };
    const all = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).map((a) => ({ a, near: S.V.near([Math.cos(a), 0, Math.sin(a)]), x: S.V.turn([Math.cos(a), 0, Math.sin(a)])[0] })).sort((p, q) => p.near - q.near);
    if (level > 1) for (const { a, near } of all) if (near <= 0.1) post(a);
    const tower = (a) => { const [u, z] = [Math.cos(a) * 10.2, Math.sin(a) * 10.2]; S.round(u, 0, z, [[0, 2.7], [10.4, 2.3]], TIMBER, { n: 12 }); S.round(u, 10.4, z, [[0, 3.2], [2.2, 3.4]], '#8a5a36', { n: 12 }); S.spire(u, 12.4, z, 4, 5.4, '#d8503a', { rows: 2 }); };
    if (level > 2) tower(Math.PI + 0.5);
    const hide = '#f0dcae';
    for (const [dx, dz] of [[-1, 0.4], [1, -0.2]]) S.pole([-2, 13.6, -1.6], [-2 + dx * 1.6, 17, -1.6 + dz], 0.4, DARK); // the poles of the tent
    S.round(-2, 0, -1.6, [[0, 7.4], [3, 6], [7, 3.4], [11, 1.5], [14.2, 0.7]], hide, { n: 9, facets: true });
    const P = (s, t) => { const q = 7.4 - t * 0.56 + (t > 7 ? (t - 7) * 0.1 : 0); return S.around(-2, 0, -1.6, q * 0.97, -0.05)(s, t, 0.1); };
    S.face([P(-2.4, 0.2), P(-0.3, 7.6), P(2.4, 0.2)], '#3a2020', 0.4); S.face([P(-2.4, 0.2), P(-0.3, 7.6), P(-1.2, 4), P(-3.8, 0.4)], lighter(hide, 0.4), 0.34);
    S.bent(Array.from({ length: 9 }, (_, i) => S.around(-2, 0, -1.6, 3.5, -1.5 + i * 0.375)(0, 6.9, 0.1)), 0.45, '#c8402e', { n: 6, line: 0.34 });
    S.rock(5.6, 0, 1.4, 3.8, 5, '#8a7a6c', 3); for (const [u, h, r, t, d] of [[5, 4, 1.5, 4.4, -0.6], [7, 3.4, 1.2, 3.2, 1], [4.2, 2.4, 1, 2.6, -1]].slice(0, level)) S.crystal(u, h, 1.6, r, t, GOLD, d);
    S.gold(3.4, 0, 7, 1.9 + level * 0.5, 1.8 + level * 0.4);
    if (level > 1) for (const { a, near, x } of all) if (near > 0.1 && (x < -0.35 || x > 0.62)) post(a, 4.4);
    if (level > 2) tower(0.12);
  },
  keep(S, level) { // a square fort that guards a hill of coins, archers on its corners
    const top = level === 5;
    const stone = top ? '#dccb9e' : '#c2b9ae';
    const corner = (u, z) => { S.tower(u, 0, z, 3.4, 11.4, stone, { top: 3, stones: 2, seed: 3 + u }); S.crown(u, 11.2, z, 3.3, lighter(stone, 0.16), { n: 7, high: 1.5, only: 'back', cap: top ? GOLD : null }); };
    const rim = (u, z) => S.crown(u, 11.2, z, 3.3, lighter(stone, 0.16), { n: 7, high: 1.5, only: 'front', cap: top ? GOLD : null });
    const man = (u, z, s) => { const [x, y] = S.at([u, 13.4, z]); S.g.save(); S.g.translate(x, y - 2.2); S.g.scale(s * 0.86, 0.86); defender(S.g, 'archers', 3); S.g.restore(); };
    for (const [u, z] of [[-7.8, -5.2], [7.8, -5.2]]) { corner(u, z); rim(u, z); }
    S.box(0, 0, 0, 15.6, 7.4, 10.4, stone); S.stones(S.front(-4, 0, 5.25), 4, 7, stone, 1, 3); S.stones(S.right(7.85, 0, 0), 9, 7, darker(stone, 0.4), 3, 4);
    S.parapet(0, 7.4, 0, 15.6, 10.4, lighter(stone, 0.16), { only: 'back' });
    S.gold(0, 7.4, 0, 4.8, 5.6);
    S.parapet(0, 7.4, 0, 15.6, 10.4, lighter(stone, 0.16), { only: 'front' });
    S.door(S.front(0, 0, 5.25), 0, 4.4, 5.6, { frame: top ? GOLD : '#8f857c' });
    for (const [u, z, s] of [[7.8, 5, 1], [-7.8, 5, -1]]) { corner(u, z); man(u, z, s); rim(u, z); }
  },
  reaper(S, level) { // the skull of some great ox for a hut, and a scythe taller than it
    const top = level === 5;
    const [bone, blade] = [top ? '#f4d690' : '#ecdcb6', top ? '#ff5a5a' : STEEL];
    const C = S.facing(0, 0, -7);
    S.pole(C(-7.6, 0), C(6.8, 23), 0.85, DARK); // the scythe
    const edge = [[8, 23.6], [3, 26.4], [-3.4, 26.2], [-9.4, 22.6], [-12.4, 17], [-7.6, 20.6], [-2.6, 22.6], [2.4, 22.8], [7, 21]];
    S.put(loft([-0.4, 0.5].map((o) => edge.map(([a, b]) => C(a, b, o)))), blade); S.stroke(edge.slice(1, 5).map(([a, b]) => C(a * 0.97, b - 0.5, 0.6)), 0.55, '#ffffff');
    const horn = (s) => S.bent([[5.4, 9.4, 0], [9, 9.8, 0.4], [11.8, 12, 0.8], [12.2, 15.6, 0.8], [10.6, 18.6, 0.6]].map(([a, b, c]) => [s * a, b, c]), (t) => 2.3 * (1 - t) + 0.15, top ? GOLD : '#7a5a48');
    horn(-1); horn(1);
    // from the back of the head over the brow down the long nose: [z, half its width, its height]
    const cutAt = [[-7, 4, 7], [-4, 7, 11], [-0.5, 7.8, 13], [2, 7.6, 12.4], [4, 5.4, 9.8], [7, 4, 7.4], [10, 3.7, 5.4], [10.8, 3, 4.4]];
    S.put(loft(cutAt.map(([z, w, h]) => Array.from({ length: 14 }, (_, i) => { const a = -0.25 + (i / 13) * (Math.PI + 0.5); return [Math.cos(a) * w, Math.max(0, h * 0.34 + Math.sin(a) * h * 0.66), z]; })), true), bone);
    const P = S.front(0, 0, 10.9);
    S.face([P(-2.7, 0), P(-2.6, 2.4), P(0, 3.6), P(2.6, 2.4), P(2.7, 0)], '#2a141a', 0.4); // its mouth, full of gold
    S.glow(0, 1.2, 10.9, 5, '255,190,60', 0.8); S.gold(0, 0, 11.4, 2.1, 1.7);
    for (const a of [-2, -0.7, 0.7, 2]) S.face([P(a - 0.62, 3.1 - Math.abs(a) * 0.35, 0.1), P(a, 1.2, 0.1), P(a + 0.62, 3.1 - Math.abs(a) * 0.35, 0.1)], '#fff6dc', 0.28);
    for (const s of [-1, 1]) { S.face([[s * 0.7, 6.6, 8.8], [s * 1.7, 5.9, 9.2], [s * 1.5, 5, 10.5], [s * 0.6, 5.5, 10.3]], '#4a2a26', 0.2); } // the nose
    S.stroke([[0, 11.4, 3], [0.3, 9.6, 4.6], [-0.2, 8.2, 6.4]], 0.5, darker(bone, 0.5));
    for (const s of [-1, 1]) { // the eyes
      const E = (a, b) => [s * (4.9 + a * 0.75), 8.4 + b, 4.1 - a * 0.55 - b * 0.35];
      S.face(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return E(Math.cos(a) * 2, Math.sin(a) * 1.9 + Math.cos(a) * 0.5); }), '#2a141a', 0.5);
      S.glow(...E(0, 0), 2.6, '255,80,50', 0.8); S.ball(...E(0, -0.1), 0.95, '#ff5a3a');
    }
    if (top) S.gold(8.4, 0, 7.4, 2.4, 2.2, 5);
  },
};

const MOVES = new Set(['vein', 'well', 'forge', 'guild', 'war', 'mason', 'raiser', 'thorn', 'school', 'echo', 'lookout', 'marker', 'alarm', 'feast', 'heroes', 'fallen']);
/** Whether it has parts that move, so that its picture has to change. */
export const stirs = (kind) => MOVES.has(kind);
/** By kind or form: paints it at `level`. `moved` goes from -1 to 1 with the breath of all that hangs, burns or floats. */
export const BUILDINGS = Object.fromEntries(Object.entries(PLANS).map(([kind, paint]) => [kind, (g, level, moved = 0) => {
  beat.v = moved;
  raise(g, (S) => paint(S, level), { ground: kind.length * 5 + kind.charCodeAt(0) });
  if (level === 5) torches(g, 12.4, 7.4);
  beat.v = 0;
}]));
