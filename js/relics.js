// What stands on one map only: ruins you restore and helpers you hire. Drawn like js/works.js, in game units, the ground under the middle at 0,0.
import { INK, hash, darker, lighter, ellipse, shape, rect, ink, cel, line, glow, shadow, flag } from './paint.js';
import { sign } from './icons.js';
import { lighthouse } from './seasights.js';
import { worn } from './kingdom.js';
import { sheer, yard } from './boats.js';
import { DARK, GOLD, IRON, STEEL, TIMBER, raise, ring } from './joinery.js';
import { LINE, loft, poly } from './solids.js';

const WOOD = '#a86f3c';
const MARBLE = '#e0dccd';
const flat = (g, path, color) => { g.fillStyle = color; g.fill(path); };

// The board beside something you can still pay for.
function board(g, x, y, name) {
  shadow(g, x + 0.8, y + 0.2, 2.6, 1);
  cel(g, rect(x - 0.8, y - 5, 1.6, 5.4, 0.3), '#7a4a2a', 0.4, 0.5);
  g.save();
  g.translate(x, y - 7.4);
  g.rotate(0.07);
  cel(g, rect(-4.2, -3.7, 8.4, 7.4, 0.7), '#ead9b7', 0.7, 0.7);
  g.scale(0.34, 0.34);
  sign(g, name);
  g.restore();
}
const grass = (g, x, y, k = 1) => ink(g, shape([x - 2 * k, y + 0.4], [x - 2.4 * k, y - 1.6 * k], [x - 1 * k, y - 0.8 * k], [x - 0.3 * k, y - 2.6 * k], [x + 0.5 * k, y - 0.9 * k], [x + 1.9 * k, y - 1.9 * k], [x + 1.7 * k, y + 0.4]), '#7fae22', 0.35, '#35690c');

// A pale clearing, so they catch the eye on the dark ground of hell too.
function clearing(g, color) {
  const p = shape(...Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * Math.PI * 2; const r = 1 - hash(k, 6) * 0.1; return [Math.cos(a) * 20.5 * r, 5 + Math.sin(a) * 8.6 * r]; }));
  ink(g, p, color, 0.6, darker(color, 0.55));
  g.save();
  g.clip(p);
  flat(g, ellipse(-3, 3.6, 14, 4.6), lighter(color, 0.2));
  g.restore();
}

/** A part of a round beam between two angles, from `r0` to `r1` wide and `h0` to `h1` high, in front or behind. */
function bow(S, a0, a1, r0, r1, h0, h1, color, n = 10) {
  S.put(loft(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; const [c, s] = [Math.cos(a), Math.sin(a)]; return [[c * r0, h0, s * r0], [c * r0, h1, s * r0], [c * r1, h1, s * r1], [c * r1, h0, s * r1]]; }), true), color);
}
const spell = (g, pts) => { line(g, pts, 1.7, '#2a56b0'); line(g, pts, 0.9, '#fffbd0'); };
/** A wheel of a cart or an engine, standing up, its axle at u, h, z. */
const cartWheel = (S, u, h, z, r) => S.wheel(S.front(u, h, z), r, { rim: TIMBER, spokes: 6, thick: 1.2, hub: IRON, inner: 0.7 });
const bell = (S, u, h, z, k, metal = GOLD) => { S.ball(u, h + 0.2, z + 0.4, 1.1 * k, IRON); S.round(u, h, z, [[0, 4], [0.5, 3.9], [1.6, 2.9], [4, 2.5], [5.4, 1.8], [6.2, 0.5]].map(([t, r]) => [t * k, r * k]), metal, { n: 18 }); };
const shrub = (S, u, h, z, r, color = '#7fae22') => S.rock(u, h, z, r, r * 1.1, color, 7, { n: 8, flat: 0.6 });

/** By kind: `up` is whether it has been paid for. */
export const RELICS = {
  // A round temple on two steps, like the one at Delphi: three columns still carry a piece of the ring. Restored, a caught storm hangs over it.
  shrine(g, up) {
    raise(g, (S) => {
      S.round(0, 0, 0, [[0, 15], [1.8, 14.7]], darker(MARBLE, 0.16)); S.round(0, 1.8, 0, [[0, 12.8], [1.8, 12.5]], MARBLE);
      S.face(ring(24, 8.2, 3.65), up ? '#5c86c8' : '#a09a8c', 0.4);
      const [r, foot, high] = [10, 3.6, 12];
      const column = (a, h) => { const [u, z] = [Math.cos(a) * r, Math.sin(a) * r]; S.round(u, foot, z, [[0, 2.1], [1.1, 2.1]], MARBLE, { n: 12, line: 0.4 }); S.round(u, foot + 1.1, z, [[0, 1.55], [h, 1.3]], MARBLE, { n: 12 }); if (h === high) S.round(u, foot + 1 + h, z, [[0, 1.4], [1.2, 2.1]], MARBLE, { n: 12, line: 0.4 }); };
      const all = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + 0.2).map((a) => ({ a, near: S.V.near([Math.cos(a), 0, Math.sin(a)]) })).sort((p, q) => p.near - q.near);
      const top = foot + 2.2 + high;
      if (up) {
        for (const { a, near } of all) if (near < 0) column(a, high);
        S.round(0, foot, 0, [[0, 3.4], [3, 2.8], [3.8, 3.4]], '#8f9cc0', { n: 14 }); S.face(ring(16, 2.6, foot + 3.9), '#dff0ff', 0.3);
        for (const { a, near } of all) if (near >= 0) column(a, high);
        bow(S, Math.PI, Math.PI * 2, r - 1.8, r + 2, top, top + 2.8, lighter(MARBLE, 0.3), 16); bow(S, Math.PI, 0, r - 1.8, r + 2, top, top + 2.8, MARBLE, 16);
        for (let i = 0; i < 7; i++) { const P = S.around(0, top, 0, r + 2, -1.2 + i * 0.4); S.face([P(-0.7, 0.9, 0.1), P(-0.7, 2, 0.1), P(0.7, 2, 0.1), P(0.7, 0.9, 0.1)], GOLD, 0.26); }
        const [x, y] = S.at([0, top + 7.4, 0]); // the storm, held above the ring by four sparks
        glow(g, x, y, 13, '110,180,255', 0.9);
        for (const s of [-1, 1]) { spell(g, [[x + s * 10.6, y + 5.6], [x + s * 8.4, y + 2.4], [x + s * 7.4, y + 3.6], [x + s * 4, y + 0.6]]); spell(g, [[x + s * 6, y + 9], [x + s * 5.4, y + 6.4], [x + s * 3.6, y + 6.4], [x + s * 2.4, y + 3]]); }
        S.ball(0, top + 7.4, 0, 5, '#3f7fe0');
        spell(g, [[x - 0.6, y - 3.4], [x + 1.4, y - 1], [x - 0.8, y + 0.2], [x + 1.8, y + 3.4]]);
      } else {
        for (const [i, { a, near }] of all.entries()) column(a, i < 3 ? high : near < 0.2 ? 3.4 : [2, 4.4, 1.4, 2.8][i % 4]);
        const back = all.slice(0, 3).map(({ a }) => (a + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b);
        bow(S, back[0] - 0.2, back[2] + 0.25, r - 1.6, r + 1.8, top, top + 2.8, lighter(MARBLE, 0.2)); // what is left of the ring
        bow(S, back[0] + 0.1, back[1] + 0.1, r - 1.4, r + 1.6, top + 2.8, top + 4.4, MARBLE, 5);
        for (const [u, z, w, turn] of [[-9, 13, 3.4, 0.5], [3.4, 15, 2.6, -0.3]]) S.pole([u - Math.cos(turn) * w, 1.5, z - Math.sin(turn) * w], [u + Math.cos(turn) * w, 1.5, z + Math.sin(turn) * w], 1.6, MARBLE, { n: 12 }); // fallen drums
        for (const [u, z] of [[-4, 3], [6, 5]]) S.stroke([[u, 3.7, z], [u + 2, 3.7, z + 1.6], [u + 3.4, 3.7, z + 0.6]], 0.4, '#5f594e');
      }
    }, { ground: null, y: 4 });
    if (!up) { grass(g, -14.4, 6, 1); grass(g, 8.6, 9.6, 0.9); board(g, 15.4, 9.4, 'hammer'); }
  },
  // A giant's front door: a lintel as large as a cart on two boulders. While nobody pays him he only looks out of it.
  cave(g, up) {
    raise(g, (S) => {
      const stone = '#a39a8c';
      S.rock(-9, 0, -5, 8, 10, darker(stone, 0.06), 3, { n: 8 }); S.rock(9, 0, -6, 8.4, 12, darker(stone, 0.06), 5, { n: 8 }); S.rock(0, 0, -5, 11, 17, stone, 2, { n: 9, flat: 0.62 });
      S.rock(1, 15.4, -5.4, 7.6, 3.4, '#7fae22', 4, { n: 9, flat: 0.72 }); S.rock(10, 10.8, -6.4, 5.4, 2.4, '#8dbb2c', 2, { n: 8, flat: 0.7 });
      const P = S.facing(0, 0, 5.4);
      S.face([P(-7, 0), P(-6.4, 9), P(-3, 12), P(3.4, 12), P(6.6, 9), P(7, 0)], '#241a20', 0.5);
      if (up) { S.face([P(-5, 0), P(-4.4, 7), P(-2, 9.4), P(2.4, 9.4), P(4.6, 7), P(5, 0)], '#6b3a22', 0); S.glow(0, 4, 6, 9, '255,150,50', 0.7); } else {
        for (const s of [-1, 1]) S.face([P(s * 0.9, 6.9, 0.3), P(s * 3.6, 8.6, 0.3), P(s * 3.2, 6, 0.3), P(s * 1.5, 5.7, 0.3)], '#ffd84a', 0.3);
        S.face([[-3, 3], [0, 4.2], [3, 3], [2.4, 1.6], [1.4, 2.7], [0.6, 1.4], [-0.5, 2.7], [-1.4, 1.5], [-2.2, 2.7]].map(([a, b]) => P(a, b, 0.3)), '#5a474e', 0); // and grins
      }
      for (const s of [-1, 1]) { const [u, , z] = P(s * 8, 0, 0.6); S.rock(u, 0, z, 4, 11, lighter(stone, 0.12), s + 4, { n: 7, flat: 0.72 }); }
      { const [u, , z] = P(0, 0, 0.8); S.put(loft([-1, 1].map((e) => [[-10, 10.6], [-9, 14.6], [-2, 15.8], [6, 15.2], [10.4, 13], [9.4, 10.2]].map(([a, b]) => P(a, b, 0.8 + e * 2.8)))), lighter(stone, 0.2)); void u; void z; }
      if (up) { const [u, , z] = P(0, 0, 4); for (const s of [-1, 1]) S.pole([u - 3, 0.7, z - s * 1.4], [u + 3, 0.7, z + s * 1.4], 0.8, TIMBER); S.fire(u, 1, z, 1.05); S.flag(7.4, 12.6, -5, 7, worn('#3f74d6')); }
      for (const [u, z, r] of [[-12.6, 7, 3], [13, 5, 2.6]]) S.rock(u, 0, z, r, r, stone, u);
    }, { ground: null, y: 4 });
    grass(g, 14.6, 8.6); grass(g, -15.4, 7.4, 0.8);
    if (!up) board(g, 16, 11.4, 'coin');
  },
  // Branches as thick as arms, heaped into a bowl on a stump of black rock. An egg nobody warms, or the dragon that came out of it.
  nest(g, up) {
    clearing(g, '#a8958a');
    const black = '#75647a';
    const sticks = (S, front) => { for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; if ((S.V.near([Math.cos(a), 0, Math.sin(a)]) > 0) !== front) continue; const [r, h, lean, long] = [11.6 + hash(i, 3) * 1.6, 5.4 + hash(i, 5) * 3.4, (hash(i, 7) - 0.5) * 5, 4.4 + hash(i, 9) * 2.6]; const [c, s] = [Math.cos(a), Math.sin(a)]; S.pole([c * r + s * long, h - lean, s * r - c * long], [c * r - s * long, h + lean, s * r + c * long], 0.85, ['#b98046', '#d3a05c', '#94602f'][i % 3], { n: 6, line: 0.36 }); } };
    raise(g, (S) => {
      for (const [u, z, r, h] of [[-12, -3, 4, 5.4], [12.4, -2, 4.4, 6.4]]) S.rock(u, 0, z, r, h, black, u, { flat: 0.3 });
      S.rock(0, 0, 0, 10.4, 4.6, black, 3, { n: 9, flat: 0.92 });
      S.round(0, 3.4, 0, [[0, 8.6], [2.6, 11.4], [4.6, 11.8]], '#8a5a34');
      sticks(S, false);
      S.face(ring(22, 10.2, 8), '#3a2418', 0.4);
      if (!up) { S.round(0, 6.4, 0.6, [[0, 2.6], [1.6, 4.2], [4, 4.7], [7, 3.9], [9.4, 2.3], [10.8, 0.4]], '#b9d3cb'); for (const [a, t, r] of [[-0.6, 4, 0.9], [0.3, 6, 1.1], [-0.1, 8, 0.7], [0.7, 3, 0.7]]) { const [x, y] = S.at(S.around(0, 6.4, 0.6, 4.4, a)(0, t)); flat(g, ellipse(x, y, r, r * 1.1), '#5f8a80'); } S.stroke([S.around(0, 6.4, 0.6, 4.7, -0.8)(0, 5), S.around(0, 6.4, 0.6, 4.7, -0.3)(0, 5.8), S.around(0, 6.4, 0.6, 4.7, 0)(0, 4.6), S.around(0, 6.4, 0.6, 4.7, 0.5)(0, 5.4)], 0.5, '#33403f'); }
    }, { ground: null, y: 4 });
    if (up) { g.save(); g.translate(0, -0.3); dragon(g); g.restore(); }
    raise(g, (S) => sticks(S, true), { ground: null, y: 4, shadow: null });
    if (!up) board(g, 15, 11.4, 'hammer');
  },
  // A log house with a stag's antlers under the gable.
  lodge(g, up) {
    clearing(g, '#a8958a');
    const [log, roof] = ['#b87a44', up ? '#3fa356' : '#93a077'];
    const antlers = (S) => { const P = S.front(0, 13.4, 8.9); S.face([P(-1.5, 0.6), P(1.5, 0.6), P(1, -2.4, 0.4), P(0, -3.4, 0.6), P(-1, -2.4, 0.4)], '#a5714a', 0.45); for (const [w, c] of [[1.7, LINE], [0.95, '#f7ecd2']]) for (const s of [-1, 1]) { S.stroke([P(s * 0.7, 0.4, 0.5), P(s * 3, 1.4, 0.6), P(s * 4.6, 4.2, 0.6), P(s * 4, 6.8, 0.6)], w, c); S.stroke([P(s * 2.8, 1.3, 0.6), P(s * 6, 1.8, 0.6)], w, c); S.stroke([P(s * 4.3, 3.6, 0.6), P(s * 6.8, 5.2, 0.6)], w, c); S.stroke([P(s * 2, 1, 0.6), P(s * 1.9, 3.6, 0.6)], w, c); } };
    raise(g, (S) => {
      const target = (u, z) => { S.pole([u, 0, z], [u, 7, z], 0.7, TIMBER); for (const [r, c] of [[3.8, '#fff6e6'], [2.6, '#e0402e'], [1.2, '#ffd84a']]) S.face(Array.from({ length: 18 }, (_, i) => S.facing(u, 8, z + 1)(Math.cos(i * 0.349) * r, Math.sin(i * 0.349) * r)), c, r > 3 ? 0.5 : 0.2); S.stroke([S.facing(u, 8, z + 1)(0, 0, 0.3), S.facing(u, 8, z + 1)(u < 0 ? -3.4 : 3.4, 3.4, 3)], 0.7, DARK); };
      if (up) target(14.4, -3);
      S.box(0, 0, 0, 17, 7.6, 15, log);
      for (const P of [S.front(0, 0, 7.55), S.right(8.55, 0, 0)]) for (let t = 1.5; t < 7; t += 1.5) S.stroke([P(-7.6, t), P(7.6, t)], 0.4, darker(log, 0.5));
      for (const [u, z] of [[-8.5, 7.5], [8.5, 7.5], [8.5, -7.5]]) for (let t = 0.8; t < 7.6; t += 1.5) S.ball(u, t, z + 0.4, 0.95, '#d9a468', false); // the ends of the logs
      S.chimney(3, 9, -4, 9, { w: 3, color: '#a39a90', hot: false });
      S.gable(0, 7.6, 0, 17, 15, 8.4, roof, { axis: 'z', wall: log, rows: 4, cols: 5, over: 1.8, ends: 1.7, trim: up ? '#e0b070' : '#8a7a5c' });
      for (const t of [2, 4]) S.stroke([S.front(0, 7.6, 7.7)(-(8.5 - t * 1.05) + 0.6, t), S.front(0, 7.6, 7.7)(8.5 - t * 1.05 - 0.6, t)], 0.4, darker(log, 0.5));
      const P = S.front(0, 0, 7.55);
      S.door(P, 0, 4.4, 5.8, { frame: '#d9a468', color: '#6a3f24' });
      for (const s of [-1, 1]) S.window(P, s * 5.4, 2.4, 2.6, 2.6, { light: up ? '#ffd45a' : '#3a3038', frame: '#d9a468' });
      antlers(S);
      if (up) target(-14, 5); else { S.stroke([P(-2.6, 1.4, 0.4), P(2.6, 4, 0.4)], 1.9); S.stroke([P(-2.6, 1.4, 0.4), P(2.6, 4, 0.4)], 1.1, '#c08a50'); S.stroke([P(-2.6, 4, 0.4), P(2.6, 1.4, 0.4)], 1.9); S.stroke([P(-2.6, 4, 0.4), P(2.6, 1.4, 0.4)], 1.1, '#c08a50'); } // boarded up
      if (up) S.flag(0, 16, 6, 6, '#4fae5c');
    }, { ground: null, y: 4 });
    if (!up) { grass(g, -12, 9); grass(g, 5, 11.4, 1.1); board(g, 16, 11.6, 'coin'); }
  },
  // The lighthouse of the big map. The top has fallen in; restored, its lamp throws two beams.
  light(g, up) {
    if (up) { // its beams go round only while the game draws them, so these stand still
      const [u, v] = [0, -17.6];
      lighthouse(g, 2.6, 5.4, 0.62, { dry: true });
      for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,236,150,.4)'; g.fill(shape([u + s * 2.4, v - 0.8], [u + s * 21, v - 5], [u + s * 22.4, v, u + s * 21, v + 5], [u + s * 2.4, v + 0.8])); }
      glow(g, u, v, 12, '255,225,120', 0.8);
    } else {
      lighthouse(g, 2.6, 5.4, 0.62, { dry: true, ruin: true });
      board(g, 15.4, 8.4, 'hammer');
    }
  },
  // Roofless, with a jagged gable around an empty window, and the bell on the ground before it. Restored, the bell hangs in its tower again.
  chapel(g, up) {
    const [stone, roof] = ['#d3c7ad', '#5677b4'];
    raise(g, (S) => {
      if (up) {
        S.box(4.6, 0, -1, 17, 7.6, 9, stone);
        S.gable(4.6, 7.6, -1, 17, 9, 6, roof, { wall: stone, rows: 3, cols: 7, over: 1.3 });
        for (const a of [-3.4, 1.4, 6.2]) S.window(S.front(4.6, 0, 3.55), a, 2, 1.9, 3.6, { frame: '#a99c86' });
        S.stones(S.right(13.15, 0, -1), 8, 7, darker(stone, 0.4), 3, 4);
        S.box(-8.4, 0, 0, 9, 16.4, 9, stone); S.stones(S.front(-8.4, 0, 4.55), 8, 9, stone, 3, 2); S.stones(S.right(-3.85, 0, 0), 7, 15, darker(stone, 0.4), 2, 5);
        S.box(-8.4, 9.4, 0, 9.8, 0.9, 9.8, lighter(stone, 0.3), { line: 0.4 });
        const P = S.front(-8.4, 0, 4.55);
        S.door(P, 0, 4, 5.8);
        S.door(S.front(-8.4, 10.3, 4.6), 0, 6, 5.8, { dark: true, frame: null }); S.glow(-8.4, 13, 4.8, 6, '255,220,120', 0.7); bell(S, -8.4, 11, 4.4, 0.56);
        S.door(S.right(-3.8, 10.3, 0), 0, 5, 5.4, { dark: true, frame: null });
        S.put(loft([[[-14, 16.2, -5.6], [-14, 16.2, 5.6], [-2.8, 16.2, 5.6], [-2.8, 16.2, -5.6]], [[-8.6, 26, -0.2], [-8.6, 26, 0.2], [-8.2, 26, 0.2], [-8.2, 26, -0.2]]]), roof);
        S.shingles((a, b) => [-8.4 + (a * 2 - 1) * 5.6 * (1 - b), 16.2 + b * 9.8, 5.6 * (1 - b)], [0, 5.6, 9.8], roof, 4, 4, 2); S.shingles((a, b) => [-8.4 + 5.6 * (1 - b), 16.2 + b * 9.8, (1 - a * 2) * 5.6 * (1 - b)], [9.8, 5.6, 0], roof, 4, 4, 5);
        S.ball(-8.4, 27, 0, 1.3, GOLD);
      } else {
        const wall = (pts, z, e = 1.1) => S.put(loft([-e, e].map((o) => pts.map(([a, b]) => [a, b, z + o]))), stone);
        wall([[-7, 0], [-7, 5.4], [-2, 7], [3, 4.6], [8, 6.2], [12, 3.4], [12, 0]], -5); // the far wall
        for (const [a, h] of [[-4, 2.4], [4, 1.8]]) S.door(S.front(a, 0.6, -3.85), 0, 2, h + 1.4, { dark: true, frame: null });
        S.box(12, 0, 0, 2.2, 3, 9, darker(stone, 0.05)); S.box(6, 0, 4.8, 12, 2.6, 2, stone); S.box(8, 2.6, 4.8, 5, 1.4, 2, lighter(stone, 0.15));
        const P = S.right(-7.2, 0, 0); void P;
        const side = (out) => [[5.4, 0], [5.4, 8], [3.6, 10.4], [3, 13], [0.8, 14.6], [0, 17.4], [-1.6, 15], [-3, 14.4], [-3.4, 11], [-5.4, 9.4], [-5.4, 0]].map(([a, b]) => [-6 + a, b, 5.2 + out]);
        S.put(loft([side(-1.2), side(1.2)]), lighter(stone, 0.12)); // the gable with its window; the sky shows through
        const F = S.front(-6, 0, 6.45);
        S.stones(F, 10, 4, stone, 4, 6);
        S.face([[-2.4, 3.6], [-2.4, 8.4], [-1.4, 10.6], [0, 12], [1.4, 10.6], [2.4, 8.4], [2.4, 3.6]].map(([a, b]) => F(a, b, 0.05)), '#8ea63c', 0.5);
        S.stroke([F(0, 3.7, 0.1), F(0, 11.6, 0.1)], 1.1); S.stroke([F(0, 3.7, 0.1), F(0, 11.6, 0.1)], 0.6, stone); S.stroke([F(-2.3, 7.6, 0.1), F(2.3, 7.6, 0.1)], 1.1); S.stroke([F(-2.3, 7.6, 0.1), F(2.3, 7.6, 0.1)], 0.6, stone);
        for (const [a, b, r] of [[-4.4, 7.4, 1.5], [-4.6, 5.2, 1.8], [-4.2, 2.8, 1.5], [-3.8, 9.6, 1.1]]) { const [x, y] = S.at(F(a, b, 0.3)); ink(g, ellipse(x, y, r, r * 0.9), '#7fae22', 0.36, '#35690c'); } // ivy
        for (const [u, z, r] of [[-14, 5, 2.4], [14.4, 5, 2], [10, 9, 1.7]]) S.rock(u, 0, z, r, r * 0.9, stone, u);
        S.round(1.4, 0, 11, [[0, 0.8], [0.01, 0.8]], DARK, { line: 0 });
      }
    }, { ground: null, y: 4 });
    if (!up) { g.save(); g.translate(3.6, 11); g.rotate(1.1); raise(g, (S) => bell(S, 0, 0, 0, 1), { ground: null, yaw: 0, y: 0, shadow: null }); g.restore(); grass(g, -3, 9.6); grass(g, 9, 11, 0.8); board(g, 17, 11, 'hammer'); }
  },
  // A long barrow: a low door between slabs taller than a man, as at Wayland's Smithy, and two swords. When they are awake, a rider of blue light stands on top.
  tomb(g, up) {
    const [turf, stone] = ['#8aa636', '#b3aa9c'];
    raise(g, (S) => {
      S.round(1, 0, -3, [[0, 16.4], [3, 15], [6, 11], [8, 6], [8.8, 1]], turf, { n: 26 });
      const slab = (u, z, w, h, seed, lean = 0) => S.put(loft([[0, 1], [h * 0.55, 0.96], [h * 0.88, 0.7], [h, 0.34]].map(([t, q], i) => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [u + a * w * q + (hash(seed, i) - 0.5) * 0.9 + lean * t, t, z + b * 1.5 * (1 - i * 0.12)]))), stone);
      slab(-11.4, 7.6, 2.6, 8, 1, -0.06); slab(11, 7, 2.6, 7.4, 2, 0.06);
      const P = S.front(0, 0, 8);
      S.face([P(-3.8, 0), P(-3.8, 7.4), P(3.8, 7.4), P(3.8, 0)], up ? '#2c5a9c' : '#2a2226', 0.5);
      if (up) { S.face([P(-2.4, 0), P(-2.2, 6), P(2.2, 6), P(2.4, 0)], '#7cc4f4', 0); S.face([P(-1.2, 0), P(-1, 4.6), P(1, 4.6), P(1.2, 0)], '#e4f6ff', 0); S.glow(0, 3, 9, 11, '130,200,255', 0.7); } else S.box(0.2, 0, 9, 5.4, 5.6, 1.4, darker(stone, 0.1));
      slab(-6.2, 9, 3, 12.4, 3); slab(6.2, 9, 3, 11.6, 4);
      S.box(0, 7, 8.6, 8.6, 2.4, 4, lighter(stone, 0.2));
      for (const s of [-1, 1]) { // swords stuck in the ground
        const B = S.facing(s * 11.4, 0, 12); S.put(loft([-0.25, 0.25].map((o) => [[-0.9, 0], [-1, 8], [1, 8], [0.9, 0]].map(([a, b]) => B(a, b, o)))), STEEL); S.pole(B(-2.8, 8.4), B(2.8, 8.4), 0.75, GOLD); S.pole(B(0, 9), B(0, 11.6), 0.6, DARK); S.ball(...B(0, 12.4), 1, GOLD);
      }
      if (!up) S.round(1, 8.2, -3, [[0, 3.4], [2.2, 3.5], [4.4, 2.8], [6, 0.8]], '#98a1b0', { n: 16 }), S.stroke(Array.from({ length: 7 }, (_, i) => S.around(1, 8.2, -3, 3.5, -0.9 + i * 0.3)(0, 2, 0.1)), 1, '#3a4250');
    }, { ground: null, y: 4 });
    for (const [x, y] of [[-13, 2], [-9, -3], [13, 0]]) grass(g, x, y, 0.7);
    if (up) { g.save(); g.translate(0, -4.6); g.scale(1.25, 1.25); rider(g, 0); g.restore(); } else { grass(g, 4, 11.6); board(g, 17.4, 11.4, 'hammer'); }
  },
  // A throwing engine from an older war. Broken, the arm lies in the grass and a wheel is off; `thrown` shows it just after a shot.
  mangonel(g, up, thrown) {
    const [pale, wood] = ['#c89558', TIMBER];
    const arm = (S, foot, dir, load) => { // from the axle up to the bowl
      const P = (t) => foot.map((v, i) => v + dir[i] * t);
      S.pole(P(-3), P(17), 1.15, pale, { to: 0.9 });
      for (const t of [5, 10]) S.pole(P(t), P(t + 1), 1.35, DARK, { line: 0.34 });
      const [u, h, z] = P(18);
      if (load) S.rock(u, h + 0.4, z, 3.2, 5.4, '#b3ada6', 3, { flat: 0.6 });
      S.round(u, h - 1.6, z, [[0, 1.6], [1.4, 3.6], [2.8, 4]], darker(wood, 0.1), { n: 14 }); if (!load) S.face(ring(14, 3.2, h + 1.25).map(([a, b, c]) => [a + u, b, c + z]), '#4a2e20', 0.3);
    };
    raise(g, (S) => {
      const [side, h] = [5.4, 4];
      if (up) {
        for (const u of [-9.4, 9.4]) cartWheel(S, u, 4, -side - 2.4, 4);
        S.box(0, h, -side, 28, 2.6, 2.2, wood); S.pole([-5, h + 2, -side], [3.4, 19, -side], 1.05, wood); S.pole([10.6, h + 2, -side], [3.4, 19, -side], 1.05, wood);
        for (const u of [-12.6, 12.6]) S.box(u, h, 0, 2.2, 2.4, side * 2, wood);
        if (thrown) { S.pole([3.4, 18.6, -side - 1], [3.4, 18.6, side + 1], 1.3, DARK); S.pole([3.4, 18.6, -3], [3.4, 18.6, 3], 2.2, '#c8553a'); }
        arm(S, [-3, h + 2, 0], thrown ? [0.32, 0.95, 0] : [-0.84, 0.54, 0], !thrown);
        if (!thrown) { S.pole([3.4, 18.6, -side - 1], [3.4, 18.6, side + 1], 1.3, DARK); S.pole([3.4, 18.6, -3], [3.4, 18.6, 3], 2.2, '#c8553a'); } // the padded bar that stops the arm
        S.pole([-3, h + 2, -side], [-3, h + 2, side], 1.9, '#e6d3a6'); // the twisted rope
        S.pole([-5, h + 2, side], [3.4, 19, side], 1.05, wood); S.pole([10.6, h + 2, side], [3.4, 19, side], 1.05, wood);
        S.box(0, h, side, 28, 2.6, 2.2, wood);
        for (const u of [-9.4, 9.4]) cartWheel(S, u, 4.2, side + 1.4, 4.4);
        for (const [u, t, z] of [[16.4, 0, 8], [19.6, 0, 6], [18, 2, 7.4]]) S.rock(u, t, z, 2.1, 2.6, '#b3ada6', u);
      } else {
        cartWheel(S, -9.4, 4, -side - 2.4, 4);
        S.pole([-13, h, -side], [14, 1.4, -side], 1.2, wood); S.pole([-4, h, -side], [3, 15, -side], 1.05, wood); S.pole([10, 2, -side], [6, 11, -side + 1], 1, wood);
        S.box(-11.6, h - 1, 0, 2.2, 2.4, side * 2, wood);
        S.pole([-13.4, h + 0.6, side], [14, 1.2, side], 1.3, wood); S.pole([-3, h, side], [1, 9.4, side], 1.05, wood);
        for (const [u, t, z, r] of [[3, 12, -4, 2], [4.4, 9, -4, 2.4], [3.4, 6, -4, 2], [6, 11, -4, 1.5]]) shrub(S, u, t - 1, z, r * 0.9); // ivy
        cartWheel(S, -9.4, 4.2, side + 1.4, 4.4);
        arm(S, [-9, 1.4, 14], [0.99, 0, 0.1], false);
      }
    }, { ground: null, y: 3 });
    if (!up) { g.save(); g.translate(-17, 12); g.scale(1, 0.5); raise(g, (S) => cartWheel(S, 0, 0, 0, 4.6), { ground: null, yaw: 0, y: 0, shadow: null }); g.restore(); grass(g, -3, 12.6); grass(g, 6, 5.4, 0.8); board(g, 18, 9, 'hammer'); }
  },
  // A stump of basalt columns with straw on top. Untamed, the griffin sleeps with its beak in its feathers; tamed it sits up and watches the road.
  griffin(g, up, away) {
    clearing(g, '#a59a98');
    raise(g, (S) => {
      const columns = [[0, -5.6, 15], [-6, -4, 13], [6, -4, 13.4], [-11.4, -2, 7], [11.6, -1.6, 6.4], [-3, 0, 14], [3.2, 0, 14.4], [-8.6, 2.6, 9.6], [9, 3, 9], [-4.6, 5.4, 11.6], [1.2, 6, 12.4], [6.6, 6.2, 8], [-1.8, 11, 5.6], [-9.6, 8.4, 4.4], [4.6, 11, 3.6]];
      for (const [u, z, h] of columns.sort((a, b) => S.V.near([a[0], 0, a[1]]) - S.V.near([b[0], 0, b[1]]))) S.round(u, 0, z, [[0, 3.6], [h * 0.66, 3.5]], h > 12 ? '#8f869c' : '#7f768c', { n: 6, facets: true });
      S.round(-0.6, 8.6, -1, [[0, 7.4], [1.2, 8], [2.4, 6.4]], '#dcb95e', { n: 18 }); // straw
      for (let i = 0; i < 9; i++) { const P = S.around(-0.6, 8.6, -1, 7.8, -1.4 + i * 0.35); S.stroke([P(-1.4, hash(i, 2) * 2), P(1.4, hash(2, i) * 2)], 0.55, '#94702c'); }
    }, { ground: null, y: 4 });
    const y = -3.2;
    if (away) { g.save(); g.translate(1, y - 1); g.rotate(-0.3); ink(g, shape([-3.4, 0], [0, -1.5, 3.4, 0], [0, 1.1, -3.4, 0]), FEATHER[0], 0.35); line(g, [[-4.4, 0.2], [2, 0]], 0.3, '#fbf3df'); g.restore(); return; }
    g.save();
    if (up) { g.translate(-1, y); sitting(g); g.restore(); return; }
    g.translate(0, y + 5.4);
    const [wing, fur, white] = FEATHER;
    cel(g, shape([-10, -6], [-10.4, -13, -2, -13.4], [7, -13.4, 8.4, -6], [0, -4, -10, -6]), fur, 1.6); // curled up
    cel(g, shape([8, -7.4], [4.4, -10.8, 1, -9], [-2, -7.4, -1.6, -5.4], [3, -4.4, 8, -7.4]), white, 1); ink(g, shape([-1.8, -8], [-4.6, -6.6, -3.8, -4.4], [-1, -5.4]), '#ffb62e', 0.45); line(g, [[1.6, -7.4], [3.6, -7]], 0.6);
    cel(g, shape([-8.6, -8], [-8, -14.6, 0, -14.8], [7, -14, 9.4, -8.4], [6, -9.4], [4.6, -7.8], [2, -9.2], [-0.4, -7.4], [-3, -9], [-5.6, -7]), wing, 1.2);
    line(g, [[-10, -6.4], [-13, -4], [-12.4, 0.4]], 1.8); line(g, [[-10, -6.4], [-13, -4], [-12.4, 0.4]], 0.9, fur); ink(g, ellipse(-12.4, 1.2, 1.3, 1.8), wing, 0.4);
    g.restore();
    board(g, 15.4, 11.4, 'coin');
  },
  // Two posts on a dam, a gate board between them and a wheel to wind it up with. `open`: the fire runs out into the channel.
  sluice(g, up, open) {
    const stone = '#9a90a4';
    raise(g, (S) => {
      S.box(-13, 0, 0, 12.6, 10.4, 10, stone); S.stones(S.front(-13, 0, 5.05), 12, 9, stone, 4, 3); S.box(-13, 10.4, 0, 13.2, 1.1, 10.6, lighter(stone, 0.25), { line: 0.42 });
      S.box(0, 0, -3.4, 14, 9, 2, '#3a2630');
      const F = S.front(0, 0, 0);
      if (open) S.glow(0, 4, 4, 19, '255,140,40', 0.6);
      const lift = open ? 9 : 0;
      const planks = (us) => { for (const [u, h] of us) S.box(u, lift, 0, 3, h, 1.4, '#8a5a34', { line: 0.42 }); };
      if (up) { for (const u of [-3.4, 3.4]) S.stroke([[u, 11 + lift, 0], [u, 26, 0]], 0.9, '#565059'); planks([[-4.6, 11.4], [-1.5, 11.4], [1.6, 11.4], [4.7, 11.4]]); for (const t of [2.4, 8.4]) { S.box(0, t + lift, 1, 12.8, 1.5, 0.6, STEEL, { line: 0.4 }); for (const u of [-4.6, 0, 4.6]) S.ball(u, t + 0.75 + lift, 1.5, 0.45, IRON, false); } } else planks([[-4.6, 9], [-1.5, 6], [4.7, 8]]);
      if (open) { S.face([F(-6.4, 7, -1), F(6.4, 7, -1), F(6.6, 0.4, 2), F(10, 0, 11), F(6, 0, 15), F(-4, 0, 16), F(-9.4, 0, 12), F(-6.6, 0.4, 2)], '#ff7a1e', 0.5, '#8a2410'); S.face([F(-3.6, 7, -0.9), F(3.6, 7, -0.9), F(3.8, 0.4, 2.4), F(5, 0, 10.4), F(0, 0, 12.6), F(-5, 0, 10.4), F(-3.8, 0.4, 2.4)], '#ffd34a', 0); } else for (const [u, t] of [[-3, 2.6], [0.2, 3.6], [3.2, 2.2]]) S.face([F(u - 0.6, 0, 1.2), F(u, t, 0.9), F(u + 0.6, 0, 1.2)], '#ff8a1e', 0.2, '#8a2410'); // it seeps through the cracks
      S.box(13, 0, 0, 12.6, 10.4, 10, stone); S.stones(S.front(13, 0, 5.05), 12, 9, stone, 4, 6); S.stones(S.right(19.35, 0, 0), 9, 9, darker(stone, 0.4), 3, 2); S.box(13, 10.4, 0, 13.2, 1.1, 10.6, lighter(stone, 0.25), { line: 0.42 });
      const post = (u, h, lean = 0) => S.box(u, 11.4, 0, 2.8, h, 2.8, TIMBER, { skew: lean });
      const wheel = (P, r) => S.wheel(P, r, { rim: STEEL, spokes: 6, thick: 1.2, hub: IRON });
      if (up) {
        post(-8.4, 14); post(8.4, 14); S.box(0, 24.6, 0, 22, 3.2, 3.4, TIMBER); wheel(S.front(0, 26.2, 2), 4.8);
        for (const u of [-16, 16]) { S.round(u, 11.5, 1, [[0, 1], [1.4, 1], [2.6, 2.4]], GOLD, { n: 12 }); S.fire(u, 14, 1, 0.75); }
      } else { post(-8.4, 11, -0.6); post(8.4, 3.4, 1); S.pole([-10, 22, 1.6], [10, 12.4, 2], 1.5, TIMBER); }
    }, { ground: null, y: 5, yaw: -0.3 });
    if (!up) { g.save(); g.translate(-14.4, 12.4); g.scale(1, 0.5); raise(g, (S) => S.wheel(S.front(0, 0, 0), 5, { rim: STEEL, spokes: 6, thick: 1.4, hub: IRON }), { ground: null, yaw: 0, y: 0, shadow: null }); g.restore(); board(g, 17.4, 13.4, 'hammer'); }
  },
  // Crates and a striped awning with a scalloped edge. Until it is hired the wagon stands here too; then it is on the road.
  caravan(g, up) {
    raise(g, (S) => {
      const crate = (u, h, z, q) => { S.box(u, h, z, 5.4 * q, 4.8 * q, 5 * q, '#b9793c'); const P = S.front(u, h, z + 2.55 * q); S.stroke([P(-2.3 * q, 0.5 * q), P(2.3 * q, 4.3 * q)], 0.9, DARK); S.stroke([P(-2.5 * q, 4.5 * q), P(2.5 * q, 4.5 * q)], 0.6, '#e0b070'); };
      const sack = (u, z, color = '#e2cf9f') => { S.round(u, 0, z, [[0, 2.5], [1.6, 3.1], [3.8, 2.3], [4.9, 0.9], [5.8, 1.4]], color, { n: 14 }); S.stroke(Array.from({ length: 5 }, (_, i) => S.around(u, 0, z, 1, -1 + i * 0.5)(0, 4.9)), 0.6, '#8a5a30'); };
      for (const u of [-14, 2]) S.pole([u, 0, -5], [u, 15.4, -5], 0.7, TIMBER);
      crate(-11, 0, -2.4, 1); crate(-5, 0, -2.6, 1.05); crate(-8, 4.9, -2.6, 0.9); S.barrel(-0.4, 0, -2, 2.1, 4.8);
      S.box(-6, 0, 4.4, 15, 4.4, 3.4, '#a8713f'); S.box(-6, 4.4, 4.4, 16, 0.8, 4.2, '#d9a867', { line: 0.42 }); // the counter and what lies on it
      for (const [u, c] of [[-11.4, '#e0503a'], [-9, '#ffb92a'], [-10.2, '#e0503a']]) S.ball(u, 6, 4.4 + (c === '#ffb92a' ? 0.6 : 0), 1.1, c);
      S.round(-5.4, 5.2, 4.4, [[0, 1.2], [2, 1.6], [3.4, 0.8], [4, 1.1]], '#3f8fc0', { n: 12, line: 0.4 }); S.gold(-1, 5.2, 4.6, 1.5, 1.4);
      for (const u of [-14, 2]) S.pole([u, 0, 6.8], [u, 11.4, 6.8], 0.7, TIMBER);
      const stripe = (i, n = 6) => [-15 + (i / n) * 18, -15 + ((i + 1) / n) * 18];
      for (let i = 0; i < 6; i++) { const [a, b] = stripe(i); S.put(loft([[[a, 16.4, -6], [b, 16.4, -6], [b, 15.8, -6], [a, 15.8, -6]], [[a, 11.8, 8.4], [b, 11.8, 8.4], [b, 11.2, 8.4], [a, 11.2, 8.4]]]), i % 2 ? '#fbf0d8' : '#2f9f96', 0.42); }
      for (let i = 0; i < 6; i++) { const [a, b] = stripe(i); S.face([[a, 11.9], [b, 11.9], [b, 10.4], [a + (b - a) * 0.8, 9.2], [(a + b) / 2, 8.7], [a + (b - a) * 0.2, 9.2], [a, 10.4]].map(([u, t]) => [u, t, 8.5]), i % 2 ? '#fbf0d8' : '#2f9f96', 0.42); }
      if (up) { sack(8, 4); sack(12.4, 1, '#d8b988'); crate(9, 0, -4.4, 1); S.gold(11, 0, 7.4, 2.6, 2.2); S.flag(2, 15.4, -5, 5, '#2f8f8a'); }
    }, { ground: null, y: 3 });
    if (!up) { g.save(); g.translate(14, 8.4); g.scale(0.86, 0.86); cart(g, 0); g.restore(); board(g, -17, 11.4, 'coin'); }
  },
  // At anchor with its sails furled until it is paid; then under full sail, with the gun ports open.
  ship(g, up) {
    flat(g, ellipse(0, 6, 21, 5.6), '#c4eef0');
    flat(g, ellipse(1, 6.6, 17, 4), '#3f9fc0');
    g.save(); g.translate(-0.6, 4); g.scale(0.92, 0.92);
    const { pole, rope, hull, sail, flag: pennant, at } = yard(g, 1, 0.3);
    const [red, pale] = ['#e8553a', '#fbf0d8'];
    pole([12, 5.4, 0], [22.6, 11, 0], 1.1);
    hull(sheer(16, 3.4, 7.6, 12.6, 5.6, 0.8), '#8a5030', { belt: '#f0c060', planks: [0.44, 0.62, 0.8] });
    const P = (u, h, z = 5.5) => at([u, h, z]);
    ink(g, poly([P(-15.4, 10.4, 4.6), P(-8.6, 5.4, 5.3), P(-8.8, 7.8, 5.3), P(-15.6, 13, 4.6)]), '#a8633a', 0.6, LINE); // the gallery of the captain
    for (const u of [-13.6, -11]) ink(g, poly([P(u - 0.8, -u * 0.75 - 2.9), P(u + 0.8, -u * 0.75 - 3.9), P(u + 0.8, -u * 0.75 - 2.1), P(u - 0.8, -u * 0.75 - 1)]), '#ffd45a', 0.36, LINE);
    for (const u of [-5.6, -1, 3.6, 8]) { ink(g, poly([P(u - 1.1, -0.6, 4.9), P(u + 1.1, -0.6, 4.9), P(u + 1.1, 1.3, 5), P(u - 1.1, 1.3, 5)]), up ? '#1c1216' : '#6a3c24', 0.42, LINE); if (up) { const [x, y] = P(u, 0.2, 5); line(g, [[x, y], [x - 0.8, y + 1.5]], 1.7, LINE); line(g, [[x, y], [x - 0.8, y + 1.3]], 0.9, '#767f92'); } }
    const mast = (u, h, w, base) => {
      pole([u, 3, 0], [u, h, 0], 1.2);
      for (const [lo, hi, k, color] of [[base, base + (h - base) * 0.52, 1, pale], [base + (h - base) * 0.58, h - 1.6, 0.74, red]]) {
        if (up) { sail([[u - w * k, lo, 0], [u + w * k, lo, 0], [u + w * k * 0.86, hi, 0], [u - w * k * 0.86, hi, 0]], color, { belly: 4, width: 0.8 }); if (color === pale && u > 0) { const [x, y] = at([u + 1.6, (lo + hi) / 2, 3.4]); flat(g, ellipse(x, y - 0.8, 2, 1.8), '#2b1a14'); flat(g, rect(x - 1, y + 0.4, 2, 1.5, 0.4), '#2b1a14'); for (const s of [-1, 1]) flat(g, ellipse(x + s * 0.8, y - 0.8, 0.5), pale); } } else { const roll = [[u - w * k, hi, 0.6], [u - w * k * 0.4, hi - 1, 0.6], [u + w * k * 0.4, hi - 1, 0.6], [u + w * k, hi, 0.6]].map(at); line(g, roll, 3, LINE); line(g, roll, 1.9, '#e9dcc0'); }
        pole([u - w * k, hi, 0.6], [u + w * k, hi, 0.6], 0.7);
      }
    };
    mast(-7, 25, 5.4, 9); mast(5, 28, 6.4, 6);
    if (up) sail([[9.4, 8, 0], [21.6, 10.8, 0], [6.4, 25, 0], [6.2, 24.6, 0]], pale, { belly: 1, width: 0.5 }); else rope([5, 28, 0], [22.4, 11, 0]);
    pennant([5, 28.4, 0], up ? '#2b1a14' : red, 6); pennant([-7, 25.4, 0], red, 5);
    g.restore();
    if (!up) { line(g, [[13.4, -1.6], [17.4, 7]], 0.5, '#5a4a44'); board(g, 15.4, 12, 'coin'); }
  },
};

// A covered cart on two wheels, the axle over 0,0.
function cart(g, turn) {
  const wheel = (x, y) => { cel(g, ellipse(x, y, 4), WOOD, 0.9, 0.5); ink(g, ellipse(x, y, 2.6), '#e9d3a0', 0.35); for (let k = 0; k < 3; k++) { const a = turn + (k * Math.PI) / 3; line(g, [[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], 0.8, darker(WOOD, 0.2)); } ink(g, ellipse(x, y, 0.9), '#6b4226', 0.3); };
  cel(g, shape([-8, -3], [-8.6, -7], [8, -7], [7.4, -3]), WOOD, 0.9, 0.5);
  cel(g, shape([-8.2, -6.6], [-9.8, -15, -4, -15.6], [0, -16.6, 4.4, -15.6], [9.4, -15, 7.8, -6.6], [0, -5.8, -8.2, -6.6]), '#f3e8d0', 1.2, 0.65);
  for (const x of [-4, 0.6, 5]) line(g, [[x, -15.6], [x + 0.5, -6.4]], 0.5, '#b9a27a');
  ink(g, shape([-8, -10.6], [0, -9.6, 8.4, -10.6], [8.2, -8.8], [0, -7.8, -8, -8.8]), '#2f8f8a', 0.35);
  wheel(0, -3.4);
}
/** The merchants on the road, looking right: an ox before a covered cart. `beat` runs from 0 to 1 through a stride. */
export function caravan(g, beat) {
  const s = Math.sin(beat * Math.PI * 2);
  const hide = '#b9683c';
  shadow(g, 0, 0.4, 17, 3.6);
  const leg = (x, k, color) => cel(g, shape([x - 1.1, -5], [x + 1.1, -5], [x + 0.9 + k * 1.3, 0], [x - 0.9 + k * 1.3, 0]), color, 0.4, 0.45);
  line(g, [[-2, -5.4], [9, -6.6]], 1.9); line(g, [[-2, -5.4], [9, -6.6]], 1, '#c08a50');
  leg(7, -s, darker(hide, 0.22)); leg(13, s, darker(hide, 0.22));
  cel(g, shape([5, -4], [4.2, -10, 8, -10.4], [11, -12, 13.4, -10.4], [16.4, -9, 15, -4], [10, -2.6, 5, -4]), hide, 1, 0.6);
  leg(6.2, s, hide); leg(14, -s, hide);
  cel(g, shape([13.6, -10], [15, -12.4, 17.6, -11.4], [20, -10, 20.4, -7], [19.6, -5.4, 17.6, -6], [15.4, -7, 13.6, -10]), hide, 0.7, 0.55);
  ink(g, shape([16.4, -11.4], [16.6, -14.6, 19.4, -15.4], [18.2, -13.4, 18.2, -11]), '#f3e8d0', 0.4); ink(g, ellipse(18, -9, 0.6), INK, 0);
  ink(g, shape([12.2, -11.6], [14.4, -12], [15.2, -5.4], [13.2, -4.8]), '#c08a50', 0.4); // the yoke
  g.save(); g.translate(-7.4, -0.4 - Math.abs(s) * 0.3); cart(g, beat * Math.PI * 0.66); g.restore();
}

/** A dead knight on his horse, looking right, hooves on 0,0. `beat` runs from 0 to 1 through a stride. */
export function rider(g, beat) {
  const [line1, deep, pale, white] = ['#1f3f78', '#4f8fd8', '#a9dcfb', '#f2fbff'];
  const s = Math.sin(beat * Math.PI * 2);
  const part = (path, color, w = 0.45) => ink(g, path, color, w, line1);
  const limb = (x, y, a, b, color) => part(shape([x - 0.8, y], [x + 0.8, y], [x + a + 0.5, y + b], [x + a - 0.6, y + b]), color);
  limb(3, -3.4, 2.6 + s * 1.6, 3.4 - Math.abs(s) * 0.8, deep); limb(-3, -3.4, -2 - s * 1.6, 3.4, deep);
  part(shape([-4.6, -5.4], [-8, -6.4 - s * 0.6, -9.4, -3.4 + s], [-6.6, -4, -4.4, -3.6]), white); // tail
  part(shape([-5, -3.4], [-5.4, -6.8, -2.4, -6.8], [2.4, -6.8], [4, -10.6], [6, -11.6], [6.2, -10.6], [9.4, -8.4], [8.8, -7], [6.4, -7.6], [5.2, -3.8], [2, -2.4, -5, -3.4]), pale);
  part(shape([1.8, -6.6], [2.6, -9.6], [4.4, -11.2], [4.6, -9.6], [3.4, -6.4]), white, 0.3); // mane
  limb(3.6, -3.2, 3.4 - s * 1.8, 2.8, pale); limb(-3.8, -3.2, -1 + s * 2, 3.2 - Math.abs(s) * 0.6, pale);
  part(shape([-0.6, -6], [1.4, -6.4], [2.4, -3.2], [0.6, -2.8]), deep); // his leg
  part(shape([-2.6, -6.4], [-6.4, -9, -7, -12], [-3.4, -11.6, -0.6, -12.2]), deep); // cape
  part(shape([-2, -6.2], [-2.4, -11.4, 0, -11.6], [2.2, -11.4, 1.8, -6.2]), pale);
  part(shape([-1.4, -11.4], [-1.8, -15.4, 0.6, -15.4], [2.6, -15.2, 2.6, -13.4], [2.4, -11.4]), white);
  line(g, [[0.6, -13.6], [2.6, -13.4]], 0.7, line1);
  part(shape([0, -15.2], [-2.6, -17.4, -4.6, -15], [-2.4, -15.4, -1, -14.4]), deep, 0.35); // plume
  line(g, [[-3.4, -9.6], [14, -8.6]], 1.4, line1); line(g, [[-3.4, -9.6], [14, -8.6]], 0.6, white);
  part(shape([1.8, -10.8], [4, -9.2], [1.8, -7.8]), deep, 0.35);
}

const FEATHER = ['#b4503a', '#e0a040', '#fbf3df']; // the griffin's wings, fur and head
// The head of an eagle, its neck at 0,0, looking right.
function eagle(g, k = 1) {
  const white = FEATHER[2];
  g.save();
  g.scale(k, k);
  cel(g, shape([-4.4, 3], [-5.4, -3], [-7, -5.4], [-4, -6], [-4, -9.4], [-0.6, -8], [3, -8.6, 4.6, -5.4], [4.6, -2, 2.6, -0.4], [4.4, 1.6], [2, 2], [1.6, 4.6], [-1, 3], [-2.4, 5.4]), white, 1.2);
  ink(g, shape([3.6, -6.4], [8, -6.4, 8.6, -1.4], [6.6, -3, 3.6, -2]), '#ffb62e', 0.5); line(g, [[4, -3.4], [6.4, -3.8]], 0.4, '#8a5a10');
  ink(g, ellipse(2, -4.6, 0.9), '#ffb62e', 0.35); flat(g, ellipse(2.2, -4.6, 0.45), INK); line(g, [[0.2, -6.4], [3.6, -5.6]], 0.9);
  g.restore();
}
// Upright like a cat, one wing half open behind it.
function sitting(g) {
  const [wing, fur, white] = FEATHER;
  line(g, [[-7, 0], [-13, 1], [-14.6, -5], [-12.4, -8]], 2.2); line(g, [[-7, 0], [-13, 1], [-14.6, -5], [-12.4, -8]], 1.2, fur); ink(g, shape([-12.8, -7], [-15, -10, -12, -13], [-9.6, -10, -12.8, -7]), wing, 0.5);
  cel(g, shape([-1, -8], [-7, -13], [-9, -25], [-6, -22], [-5, -27.4], [-2, -22.6], [0.6, -26.4], [1.6, -20], [4, -21.4], [4, -8]), darker(wing, 0.25), 1.2); // the far wing
  cel(g, shape([-8, 1.4], [-10, -5, -5, -8], [-3, -13, 1, -14.6], [6, -14, 6.6, -8], [6.4, -3], [7.6, 1.6], [3.4, 1.6], [2.4, -2], [1.4, 1.6], [-8, 1.4]), fur, 1.6);
  cel(g, shape([-1, -15], [6.6, -14.6], [8, -9, 5.4, -5.4], [4.2, -7.4], [2.6, -5], [1.2, -7.6], [-0.6, -6.6], [-1, -15]), white, 0.9); // the breast
  for (const x of [2.2, 6.4]) ink(g, shape([x - 1.6, 1.8], [x - 1, 0.2], [x + 1.4, 0.2], [x + 2.4, 1.8]), '#ffb62e', 0.4);
  cel(g, shape([1.4, -12.6], [-4, -16, -9.4, -14], [-14, -11], [-10.6, -10.4], [-13, -7], [-8.6, -7.6], [-9.4, -3.6], [-4.6, -5.6], [-1, -4, 1.4, -12.6]), wing, 1.4); // the near wing, folded
  line(g, [[-9, -12], [-3, -10.4], [0, -11]], 0.6, darker(wing, 0.5)); line(g, [[-8, -8.6], [-3.4, -8]], 0.6, darker(wing, 0.5));
  g.save(); g.translate(3, -15); eagle(g); g.restore();
}
/** On the wing, seen from straight above and heading right like the dragon, to be turned the way it flies. `beat` is 0 to 3. */
export function griffin(g, beat = 0) {
  const [wing, fur, white] = FEATHER;
  const [span, sweep] = [[1, 2.4], [0.86, 0.8], [0.64, -3], [0.84, -0.8]][beat];
  line(g, [[-8, 0], [-14, 1.4], [-20, -0.6]], 2.4); line(g, [[-8, 0], [-14, 1.4], [-20, -0.6]], 1.3, fur); ink(g, shape([-19.4, -0.6], [-21, -3.4, -25, -1.2], [-22, 1.8, -19.4, -0.6]), wing, 0.5); // a tail with a tuft
  for (const s of [-1, 1]) {
    ink(g, shape([-6, s * 1.6], [-10.6, s * 4.8], [-14.4, s * 4.2], [-14.6, s * 6], [-10, s * 7], [-4, s * 4]), fur, 0.5); // hind legs trail behind
    const at = (x, y) => [x + (y / 25) * sweep, s * y * span];
    const tips = [[9, 22], [4.6, 25], [-0.4, 24.4], [-4.8, 21.4], [-8, 17], [-9.4, 11.6]];
    const notch = (a, b) => at((a[0] + b[0]) / 2 + 2.2, (a[1] + b[1]) / 2 - 2.6);
    ink(g, shape([6, s * 1.8], [...at(11.4, 7), ...at(11.6, 14)], at(...tips[0]), ...tips.slice(1).flatMap((t, i) => [notch(tips[i], t), at(...t)]), [-5, s * 2.6]), darker(wing, 0.25), 0.7);
    ink(g, shape([6, s * 1.8], [...at(11.4, 7), ...at(11.6, 14)], at(9.4, 20), [...at(4, 17), ...at(-1.6, 13)], [...at(-3, 8), -4, s * 2.4]), wing, 0);
    for (const [u, v] of [[8.8, 16], [6.6, 11], [4.4, 6.4]]) line(g, [at(u, v), at(u - 5.6, v + 0.6)], 0.6, darker(wing, 0.5));
    ink(g, shape([8, s * 2.6], [11.4, s * 4], [14, s * 3.4], [12.6, s * 4.8], [13.4, s * 6], [10.6, s * 5.4], [7, s * 4.2]), '#ffb62e', 0.4); // talons tucked in
  }
  ink(g, shape([-9.4, 0], [-8.6, -3.8, -3, -3.6], [2, -4.6, 6, -3.4], [9, -2, 9, 0], [9, 2, 6, 3.4], [2, 4.6, -3, 3.6], [-8.6, 3.8, -9.4, 0]), fur, 0.7);
  ink(g, shape([1.4, 0], [3.4, -1.6], [2.6, -3.8], [6, -3.8], [8.4, -4.4], [10.6, -3.2], [15, -2.8, 16.4, -1.2], [16.4, 1.2], [15, 2.8, 10.6, 3.2], [8.4, 4.4], [6, 3.8], [2.6, 3.8], [3.4, 1.6]), white, 0.6); // the ruff and the head
  ink(g, shape([15.4, -1.7], [18.6, -1.6, 20.6, 0], [18.6, 1.6, 15.4, 1.7]), '#ffb62e', 0.5);
  for (const s of [-1, 1]) { ink(g, shape([10.6, s * 2.8], [7.4, s * 5.6], [12.4, s * 3]), white, 0.4); line(g, [[12.6, s * 1.9], [15, s * 1.4]], 0.8, INK); }
}

/** A dragon in flight with its rider, seen from straight above and heading right, to be turned the way it flies. `beat` is 0 to 3. */
export function flier(g, beat) {
  const [scale, dark, skin, bone] = ['#d8453a', '#8f2436', '#ef8a4a', '#ffdca0'];
  const [span, sweep, sway] = [[1, 3, 1.6], [0.88, 1, 0.4], [0.66, -4, -1.6], [0.84, -1, -0.4]][beat];
  for (const s of [-1, 1]) {
    ink(g, shape([-9, s * 2], [-13, s * 6.4], [-17, s * 6.6], [-18.6, s * 8.6], [-16.4, s * 8], [-16.6, s * 9.6], [-13.6, s * 8], [-7, s * 4]), dark, 0.6); // hind legs trail behind
    const at = (x, y) => [x + (Math.abs(y) / 30) * sweep, s * y * span];
    const [wrist, ...tips] = [at(12, 15), at(4, 31), at(-6, 27), at(-13, 17)];
    const hip = [-9, s * 2.4];
    const skinOf = (k) => { // sagging between the fingers
      const pull = (a, b) => [((a[0] + b[0]) / 2) * k + wrist[0] * (1 - k), ((a[1] + b[1]) / 2) * k + wrist[1] * (1 - k)];
      return shape([5, s * 2.4], [9, s * 7, ...wrist], [...pull(wrist, tips[0]).map((v, n) => v + (n ? 0 : 2.4)), ...tips[0]], [...pull(tips[0], tips[1]), ...tips[1]], [...pull(tips[1], tips[2]), ...tips[2]], [...pull(tips[2], hip), ...hip]);
    };
    ink(g, skinOf(0.8), dark, 0.9);
    g.save();
    g.clip(skinOf(0.8));
    ink(g, shape([5, s * 2.4], wrist, tips[0], [(tips[0][0] + tips[1][0]) / 2, (tips[0][1] + tips[1][1]) / 2], [2, s * 9 * span], hip), skin, 0); // the front half catches the light
    g.restore();
    for (const to of tips) line(g, [wrist, to], 1, dark);
    for (const [w, c] of [[3.6, INK], [2.2, scale]]) line(g, [[4, s * 2.6], [9.4, s * 8 * span], wrist], w, c); // the arm
    line(g, [wrist, tips[0]], 1.9, INK); line(g, [wrist, tips[0]], 0.9, scale);
    ink(g, shape([wrist[0] - 1.2, wrist[1]], [wrist[0] + 4.4, wrist[1] + s * 1.6], [wrist[0] + 1, wrist[1] - s * 1.4]), bone, 0.5);
  }
  ink(g, shape([-7, -2.8], [-16, -2.4 - sway, -23, 1.4 - sway], [-29, 4 - sway, -34, 1 + sway], [-29, 6.2 - sway, -22, 3.8 - sway], [-15, 1.4, -7, 2.8]), scale, 0.9); // the tail
  ink(g, shape([-32.6, 1.4 + sway], [-34.4, -2.8 + sway], [-42, 0.8 + sway], [-35, 5 + sway]), bone, 0.6);
  ink(g, shape([-10, 0], [-9, -3.6, -2, -4.4], [5, -5, 8, -2.6], [13, -1.6, 17, -1.9], [17, 1.9], [13, 1.6, 8, 2.6], [5, 5, -2, 4.4], [-9, 3.6, -10, 0]), scale, 0.9); // body and neck
  for (const s of [-1, 1]) ink(g, shape([18.6, s * 2], [14, s * 3, 11.4, s * 6], [16, s * 5.4, 20.4, s * 2.6]), bone, 0.6); // horns laid back
  ink(g, shape([15.6, -2], [18, -4.2, 21, -3.2], [24, -2.2, 27.4, -1.7], [28.6, 0, 27.4, 1.7], [24, 2.2, 21, 3.2], [18, 4.2, 15.6, 2]), scale, 0.9);
  ink(g, shape([17.6, 0], [21, -1.3], [26.6, 0], [21, 1.3]), skin, 0);
  for (const s of [-1, 1]) { ink(g, shape([20, s * 2.9], [22.8, s * 1.4], [23.4, s * 2.5]), '#fff06a', 0.35); g.fillStyle = INK; g.fill(ellipse(27, s * 0.8, 0.4)); }
  for (const [x, r] of [[13.4, 1.2], [10, 1.5], [-6.4, 1.7], [-10.4, 1.5], [-14.6, 1.2], [-18.6, 1]]) ink(g, shape([x + r, 0], [x, -r * 0.7], [x - r * 1.9, 0], [x, r * 0.7]), bone, 0.4); // spines
  line(g, [[-3, 4.4], [16, 6.4]], 1.8, INK); line(g, [[-3, 4.4], [16, 6.4]], 0.8, '#c98a4a'); ink(g, shape([15.4, 5], [20.6, 7], [15.2, 7.8]), '#eef2f8', 0.5); // his lance
  ink(g, shape([1.4, -3], [-5, -3, -11.4, -4.6 - sway], [-9.8, -1.6 - sway], [-12.4, 0.6 - sway], [-9.8, 2.2 - sway], [-11, 4.6 - sway], [-5, 3, 1.4, 3]), worn('#2b57ad'), 0.7); // a cape in the wind
  ink(g, shape([-0.8, -4.8], [2, -5, 3, -3], [2.6, 0], [3, 3], [2, 5, -0.8, 4.8], [-1.8, 0]), worn('#4b8cf2'), 0.6); // shoulders
  ink(g, shape([-2.4, 0], [-0.6, -2.2, 2, -1.7], [3.6, 0], [2, 1.7], [-0.6, 2.2, -2.4, 0]), '#eef2f8', 0.6); // helmet
}

// It sits up in the nest and looks right: a long neck, a wedge of a head swept back into horns, one wing raised behind.
function dragon(g) {
  const [scale, dark, belly] = ['#2fa39a', '#1d6b70', '#ffd27a'];
  cel(g, shape([-3, -8], [-9, -13], [-17, -23], [-15.6, -15.4], [-20, -14], [-15, -9.6], [-16.6, -6.4], [-8, -5]), dark, 1.2); // wing
  for (const to of [[-16.4, -22], [-19, -14], [-15.8, -6.8]]) line(g, [[-5, -8.4], to], 0.7, '#123f44');
  cel(g, shape([-8, -3.4], [-9, -9.4, -3, -11.4], [2, -13, 5.4, -9], [7.6, -5.4, 6.4, -3], [0, -1.4, -8, -3.4]), scale, 1.8); // body
  cel(g, shape([-1.4, -10], [-1.8, -17, 3.6, -20.6], [7.4, -20, 8, -17.4], [3.4, -15.4, 5.6, -9.6], [6, -6, 3.8, -3.4], [0, -5, -1.4, -10]), scale, 1.3); // neck
  ink(g, shape([4, -16.6], [2.4, -13, 4.6, -9.6], [6, -6, 3.8, -3.2], [6.8, -4, 6.8, -8], [6.4, -12, 5.4, -15.4]), belly, 0.4);
  for (const [x, y] of [[-1.2, -12.6], [-0.4, -16.2], [2, -19.4]]) cel(g, shape([x + 0.6, y - 1.8], [x - 3, y - 1.8], [x - 0.2, y + 1.4]), belly, 0.4, 0.4); // spines
  for (const [dx, dy] of [[0, 0], [1.6, 1]]) cel(g, shape([4.4 + dx, -20.6 + dy], [0.6 + dx, -23.4 + dy, -2.6 + dx, -23.4 + dy], [1 + dx, -20.6 + dy, 3.4 + dx, -18.4 + dy]), belly, 0.5); // horns
  cel(g, shape([2.8, -19.4], [4.6, -22.6, 8.6, -21.8], [11, -20.6], [15.4, -19.4], [15.8, -17.6], [11.4, -17], [9.8, -15.4, 5.4, -15.4], [2.6, -16.6, 2.8, -19.4]), scale, 1); // head
  line(g, [[15.4, -17.7], [11.4, -17.9], [8.8, -16.9]], 0.5, '#123f44');
  ink(g, shape([12, -17.3], [12.8, -15.8], [13.4, -17.4]), '#fff6e0', 0.25);
  ink(g, shape([7.4, -19.8], [10.4, -19.4], [8.6, -18.3]), '#fff06a', 0.35); line(g, [[9, -19.4], [8.9, -18.6]], 0.5);
  flat(g, ellipse(14.2, -19, 0.35), INK);
  cel(g, shape([1, -4.2], [2.6, -6.4, 5.4, -5.4], [7.8, -4, 7.4, -2.2], [1.4, -1.8]), dark, 0.6); // a claw on the rim
}
