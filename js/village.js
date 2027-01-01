// The small buildings that stand about on the maps: houses, slim towers, mills, and what hell leaves of them. Each stands with its middle on x, y.
import { darker, hash, lighter } from './paint.js';
import { GOLD, TURNS, raise } from './joinery.js';
import { loft } from './solids.js';
import { along, bar } from './walls.js';

const SCORCHED = { wall: '#6d6065', roof: '#43373f', stone: '#6f6370', light: '#ff8b2b' };
const up = (g, x, y, k, paint, o = {}) => raise(g, paint, { ground: null, x, y, k, ...o });

const ROOFS = ['#c9573a', '#4a78b8', '#b0483a'];
const FIELD_STONE = '#b0a394';
/** The kinds of houses. Each is [w, d, height of its walls, rise of its roof, whether its ridge runs along the front]. */
const KINDS = [
  [7, 6.6, 4.5, 4.9, false], // plain, a chimney in its roof, and a shed for wood at its back
  [8.6, 5.4, 5.2, 4, true], // long, with a thick chimney of field stones at one end
  [6.2, 6, 4.9, 4.5, false], // with a round stair tower at a back corner
  [6.8, 6.2, 4.5, 4.7, false], // with a porch over its hay
  [6.4, 6, 7.4, 4.6, false], // of two floors, the upper one of beams and leaning out over the lower
];
export const HOUSE_KINDS = KINDS.length;
/** A house of `kind`, standing with its middle on x, y and turned one of 8 ways (`TURNS`). All four sides of it are built: its door at the front, and at the back what one keeps there. */
export function house(g, x, y, kind, turn, { k = 1, roof = '#c9573a', wall = '#f0dfb6', light = '#ffd35a', beam = '#a06a3c', seed = 1, burnt = false } = {}) {
  const [w, d, tall, rise, along] = KINDS[kind];
  const stone = burnt ? SCORCHED.stone : '#b3a796';
  const glass = (i) => (burnt ? light : hash(seed, i) > 0.4 ? light : '#6d93b0');
  raise(g, (S) => {
    const upper = lighter(wall, 0.1);
    const posts = (P, wide, h = tall) => { for (const s of [-1, 1]) S.brace(P, [s * (wide / 2 - 0.35), 0.2], [s * (wide / 2 - 0.35), h - 0.2], 0.62, beam); };
    const slopes = [-1, 1].map((s) => ({ s, seen: S.sees(along ? [0, d / 2, s * rise] : [s * rise, w / 2, 0]) }));
    const body = () => {
      S.box(0, 0, 0, w + 0.6, 1, d + 0.6, stone, { line: 0.4 });
      if (kind === 4) {
        S.box(0, 1, 0, w - 0.4, 2.9, d - 0.4, '#d8c6a0');
        S.wall(0, 0, 1, 0, w - 0.4, d - 0.4, (P) => { S.door(P, -1.2, 2.1, 2.7, { frame: null, arch: false }); S.window(P, 1.4, 0.9, 1.5, 1.2, { light: glass(1), frame: beam, cross: false }); });
        S.wall(1, 0, 1, 0, w - 0.4, d - 0.4, (P) => S.window(P, 0, 0.9, 1.5, 1.2, { light: glass(2), frame: beam, cross: false }));
        S.wall(2, 0, 1, 0, w - 0.4, d - 0.4, (P) => S.door(P, 1.2, 1.9, 2.5, { frame: null, arch: false }));
        S.box(0, 3.9, 0, w + 0.9, 0.7, d + 0.9, lighter(beam, 0.1), { line: 0.36 });
        S.box(0, 4.6, 0, w + 0.6, tall - 4.6, d + 0.6, wall);
        for (let i = 0; i < 4; i++) S.wall(i, 0, 4.6, 0, w + 0.6, d + 0.6, (P, wide) => { posts(P, wide, 2.9); for (const s of [-1, 1]) S.brace(P, [s * (wide / 2 - 0.6), 0.2], [s * 1.2, 2.6], 0.5, beam); if (i % 2 === 0) S.window(P, 0, 0.6, 1.3, 1.5, { light: glass(i + 3), frame: beam, cross: false }); else S.brace(P, [0, 0.2], [0, 2.7], 0.5, beam); });
      } else {
        S.box(0, 1, 0, w, tall - 1, d, wall);
        S.wall(0, 0, 0, 0, w, d, (P) => {
          if (along) { S.door(P, -1.5, 2.4, 3.9, { frame: beam, arch: false }); S.window(P, 1.5, 1.6, 1.9, 1.8, { light: glass(1), frame: beam }); } else S.door(P, kind === 3 ? 0.9 : 0, 2.5, 3.8, { frame: null });
          if (kind % 2) posts(P, w);
        });
        S.wall(1, 0, 0, 0, w, d, (P) => { if (kind === 3) { S.window(P, -1.3, 1.7, 1.4, 1.7, { light: glass(2), frame: beam, cross: false }); S.window(P, 1.3, 1.7, 1.4, 1.7, { light: glass(2), frame: beam, cross: false }); } else if (!along) S.window(P, 0.4, 1.7, 1.8, 1.8, { light: glass(2), frame: beam }); });
        S.wall(2, 0, 0, 0, w, d, (P) => { // the back: small windows, and no door but the one to the yard
          if (along) { S.window(P, -2.2, 2, 1.5, 1.5, { light: glass(4), frame: beam, cross: false }); S.window(P, 0.4, 2, 1.5, 1.5, { light: glass(5), frame: beam, cross: false }); } else if (kind) S.window(P, kind === 2 ? -0.6 : -1.4, 1.9, 1.5, 1.6, { light: glass(4), frame: beam, cross: false });
          if (kind === 3) S.door(P, 1.5, 1.9, 3.2, { frame: null, arch: false }); if (kind % 2) posts(P, w);
        });
        S.wall(3, 0, 0, 0, w, d, (P) => { if (kind !== 3) S.window(P, -0.4, 1.7, 1.8, 1.8, { light: glass(3), frame: beam }); });
      }
      const top = tall + rise;
      const stack = kind === 0 ? [1.9, -1.2] : kind === 4 ? [-1.9, 1.2] : null; // a chimney that comes out of a slope of the roof
      const [cw, over] = [1.8, 0.9];
      const chimney = () => {
        const on = (a) => tall + 0.9 + rise * (1 - Math.abs(a) / (w / 2)); const [u, z] = stack;
        const c = (h) => [[u - cw / 2, z - 1], [u - cw / 2, z + 1], [u + cw / 2, z + 1], [u + cw / 2, z - 1]].map(([m, n]) => [m, h ?? on(m) - 0.6, n]);
        S.put(loft([c(), c(top + over)]), burnt ? SCORCHED.stone : FIELD_STONE); S.box(u, top + over, z, 2.5, 0.8, 2.6, burnt ? SCORCHED.stone : '#c8bcaa', { line: 0.4 });
      };
      const shows = stack && slopes.find((o) => o.s === Math.sign(stack[0])).seen; // else it stands behind the ridge
      if (stack && !shows) chimney();
      const e = kind === 4 ? 0.6 : 0;
      S.gable(0, tall, 0, w + e, d + e, rise, roof, { axis: along ? 'u' : 'z', wall: upper, over: 1.3, ends: 1, thick: 0.7, rows: 3, cols: along ? 4 : 3, sag: 0.7, trim: lighter(beam, 0.24) });
      if (!along) for (const i of [0, 2]) S.wall(i, 0, tall, 0, w + e, d + e, (P) => {
        S.brace(P, [-w / 2 + 0.3, 0], [w / 2 - 0.3, 0], 0.56, lighter(beam, 0.14));
        if (kind > 2) S.brace(P, [0, 0.4], [0, rise - 1.3], 0.6, beam); else if (i === 0) S.window(P, 0, 0.8, 1.3, 1.5, { light: '#ffd35a', frame: beam, cross: false }); else S.slit(P, 0, 1, 1.3);
      });
      if (shows) chimney();
    };
    const parts = [[0, 0, body]];
    if (kind === 0) { // logs under a low roof of their own
      const z = -d / 2 - 1.5;
      parts.push([-0.6, z, () => {
        for (const [a, h] of [[-1.9, 0.6], [-0.6, 0.6], [0.7, 0.6], [-1.2, 1.7], [0, 1.7]]) S.pole([a - 0.6, h, z - 0.9], [a - 0.6, h, z + 1], 0.62, '#a8713f', { line: 0.3 });
        for (const a of [-2.9, 1.7]) S.box(a, 0, z - 1, 0.7, 2.7, 0.7, beam, { line: 0.34 });
        lean(S, [-0.6, z], 2.9, [[z - 1.7, 2.7], [z + 1.5, 4]], roof, 'z');
      }]);
    }
    if (along) {
      const u = w / 2 + 0.9;
      parts.push([u, 0, () => {
        S.box(u, 0, 0, 2.2, 3.6, 3.8, burnt ? SCORCHED.stone : FIELD_STONE, { top: 0.96 }); S.box(u, 3.6, 0, 2.1, 1.6, 3.6, burnt ? SCORCHED.stone : FIELD_STONE, { top: 0.72 });
        for (const i of [0, 1, 2]) S.wall(i, u, 0, 0, 2.1, 3.7, (P, wide) => { for (const [m, t, q] of [[-0.9, 0.5, 1.1], [0.1, 1.9, 1.1], [0.3, 0.4, 0.8]]) if (Math.abs(m + q / 2) < wide / 2) S.face([P(m, t), P(m, t + 0.9), P(m + q, t + 0.9), P(m + q, t)], m < 0 ? '#8f8375' : '#cfc4b2', 0.14, '#5d5349'); });
        S.chimney(u - 0.1, 5.2, 0, 5, { w: 1.7, color: burnt ? SCORCHED.stone : FIELD_STONE });
      }]);
    }
    if (kind === 2) {
      const [u, z] = [w / 2 - 0.2, -d / 2 + 0.5];
      parts.push([u + 0.8, z - 0.8, () => {
        S.round(u, 0, z, [[0, 2.5], [0.9, 2.5], [1, 2.2], [7.4, 2.1]], lighter(wall, 0.1), { line: 0.44 });
        for (const [a, t] of [[2.2, 4.8], [0.4, 2.6], [3.9, 3]]) S.curve(u, t, z, 2.16, a, (P) => S.window(P, 0, 0, 1, 1.5, { light: glass(6), frame: null, cross: false }));
        S.spire(u, 7.2, z, 3.1, 5.2, roof, { rows: 2, flare: 0.24, knob: burnt ? null : GOLD });
      }]);
    }
    if (kind === 3) {
      const u = -w / 2 - 1.5;
      parts.push([u, 0.2, () => {
        S.ball(u + 0.3, 1, -0.9, 1.3, '#f0bd3c'); S.ball(u - 0.1, 0.8, 1.2, 1.05, '#e8ad2c');
        for (const z of [-2.6, 3]) S.box(u - 1, 0, z, 0.75, 2.9, 0.75, beam, { line: 0.34 });
        lean(S, [0.2, u], 3.5, [[u - 1.7, 2.7], [u + 1.5, 4.4]], roof, 'u');
      }]);
    }
    S.sorted(parts);
  }, { ground: null, x, y, yaw: TURNS[turn], k, width: 0.48 });
}
// A roof with one slope against a wall. `half` is half its length around `at[0]`; `slope` is its low and its high edge, across.
function lean(S, [m], half, slope, color, across) {
  const [[a, h], [b, t]] = slope;
  const M = across === 'z' ? (s, e, q) => [m + s, e, q] : (s, e, q) => [q, e, m + s];
  S.put(loft([0, -0.7].map((o) => [M(-half, h + o, a), M(half, h + o, a), M(half, t + o, b), M(-half, t + o, b)])), color);
  S.shingles((i, j) => M(-half + i * half * 2, h + (t - h) * j + 0.02, a + (b - a) * j), across === 'z' ? [0, b - a, h - t] : [h - t, b - a, 0], color, 2, 3, 6);
}
/** A house of the big map; `roof` is a number or a color. Its kind and the way it looks follow from where it stands. */
export function cottage(g, x, y, roof, burnt, k = 1) {
  const pick = (salt, n) => Math.floor(hash(Math.round(x) + 40, Math.round(y) * 3 + salt) * n);
  const small = k < 1; // in a cluster of many only plain ones, or it turns into a heap
  house(g, x, y - 1.6 * k, small ? pick(1, 2) : pick(1, KINDS.length), pick(2, 8), { k: (small ? 1.4 : 1.5) * k, wall: burnt ? SCORCHED.wall : undefined, roof: burnt ? SCORCHED.roof : ROOFS[roof] ?? roof, light: burnt ? SCORCHED.light : undefined, beam: burnt ? '#3a2c30' : undefined, burnt, seed: Math.round(x) });
}
/** A round tower `h` high with a pointed roof, `r` wide to each side. `turn` is the way its door looks. */
export function turret(g, x, y, h, burnt, roof = '#4a78b8', r = 7.4, k = 1.5, turn = Math.floor(hash(Math.round(x), Math.round(y)) * 8)) {
  up(g, x, y - 1, k, (S) => {
    const [stone, q, tall] = [burnt ? SCORCHED.stone : '#d2c19b', r / k, h / k / 0.89];
    S.round(0, 0, 0, [[0, q * 1.02], [tall * 0.1, q * 0.95]], darker(stone, 0.14)); S.round(0, tall * 0.1, 0, [[0, q * 0.88], [tall * 0.9 - 2, q * 0.8]], stone);
    const P = S.around(0, 0, 0, q * 0.86, 0); S.blocks((s, t) => P(s - q, t, 0.05), q * 2, tall * 0.1, tall - 2, 2, 3.2, Math.round(x));
    S.curve(0, 0, 0, q * 0.9, 0, (D) => S.door(D, 0, 1.9, 3, { frame: null }));
    for (const a of [0.1, 1.7, 3.2, 4.7]) S.curve(0, 0, 0, q * 0.86, a, (D) => S.slit(D, 0, tall * 0.5, 2));
    S.round(0, tall - 2.6, 0, [[0, q * 0.8], [0.8, q], [3, q]], lighter(stone, 0.16));
    S.spire(0, tall + 0.2, 0, q * 1.3, q * 2, burnt ? SCORCHED.roof : roof, { rows: 2, knob: burnt ? null : GOLD });
  }, { yaw: TURNS[turn] });
}
/** A slim square tower of an old family, as in San Gimignano; `roof` gives it a pointed roof instead of battlements. Its door is in front, a wooden balcony hangs on its right side. */
export function slimTower(g, x, y, w, h, stone, { burnt = false, roof = null, k = 1, seed = 1, turn = 0 } = {}) {
  up(g, x, y, k, (S) => {
    const [q, tall, color] = [w / k * 0.8, h / k / 0.89, burnt ? SCORCHED.stone : stone];
    const wood = burnt ? '#3a2c30' : '#a06a3c';
    const open = tall - 4.2; // the arches under its top
    const out = Math.round(tall * 0.5);
    const balcony = () => {
      const u = q / 2 + 0.8;
      for (const z of [-1, 1]) S.pole([q / 2, out - 1.5, z * q * 0.28], [u + 0.6, out, z * q * 0.28], 0.3, wood, { line: 0.28 });
      S.box(u, out, 0, 1.7, 0.5, q * 0.86, wood, { line: 0.3 }); S.box(u + 0.6, out + 0.5, 0, 0.5, 1.2, q * 0.86, lighter(wood, 0.16), { line: 0.3 });
    };
    const body = () => {
      S.box(0, 0, 0, q + 0.7, 1.2, q + 0.7, darker(color, 0.12), { line: 0.36 });
      S.box(0, 1.2, 0, q, tall - 1.2, q, color);
      for (let i = 0; i < 4; i++) S.wall(i, 0, 0, 0, q, q, (P, wide) => {
        S.blocks((s, t) => P(s - wide / 2, t, 0.02), wide, 1.2, tall, 1.9, 2.8, seed + i);
        if (i === 0) S.door(P, 0, q * 0.36, 2.8, { dark: burnt, frame: lighter(color, 0.3) });
        if (i === 1) S.door((s, t, o) => P(s, t + out + 0.4, o), 0, q * 0.3, 2.5, { dark: true, frame: null });
        for (let t = tall * (i === 1 ? 0.24 : 0.36) + i, n = 0; t < tall - 5; t += tall * (i % 2 ? 0.5 : 0.27), n++) S.slit(P, n % 2 ? 0.8 : -0.4, t, 1.7);
        S.door((s, t, o) => P(s, t + open, o), 0, q * 0.4, 2.8, { dark: true, frame: lighter(color, 0.3) });
      });
    };
    S.sorted([[0, 0, body], [q / 2 + 1, 0, balcony]]);
    if (roof && !burnt) {
      S.box(0, tall, 0, q + 1, 0.9, q + 1, lighter(color, 0.2), { line: 0.4 });
      const e = q / 2 + 0.9; const h0 = tall + 0.9;
      S.put(loft([[[-e, h0, -e], [-e, h0, e], [e, h0, e], [e, h0, -e]], [[-0.1, h0 + q, -0.1], [-0.1, h0 + q, 0.1], [0.1, h0 + q, 0.1], [0.1, h0 + q, -0.1]]]), roof);
      for (let i = 0; i < 4; i++) { const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][i]; S.shingles((a, b) => { const [r, s] = [e * (1 - b), (a * 2 - 1) * e * (1 - b)]; return [n[0] * r + n[1] * s, h0 + q * b, n[1] * r - n[0] * s]; }, [n[0] * q, e, n[1] * q], roof, 3, 3, i); }
    } else { S.box(0, tall, 0, q + 1.2, 1.2, q + 1.2, lighter(color, 0.16), { line: 0.4 }); S.parapet(0, tall + 1.2, 0, q + 1.2, q + 1.2, lighter(color, 0.1), { size: q * 0.34, gap: q * 0.2, high: 1.5 }); }
  }, { yaw: TURNS[turn] });
}
/** A town wall from a to b, `h` high, with battlements on its outer side. */
export function rampart(g, [ax, ay], [bx, by], h, stone, k = 1.4) {
  const way = along({ a: { x: ax, y: ay }, b: { x: bx, y: by } });
  raise(g, (S) => {
    const tall = h / 0.89;
    bar(S, way.P, 0, way.long, 0, tall, -2.2 * k, 2.2 * k, stone, 0.5 * k);
    const n = Math.max(2, Math.round(way.long / 8.4));
    const F = way.face(2.2 * k);
    for (let i = 0; i < n; i++) { const m = ((i + 0.2 + hash(i, way.long) * 0.6) / n) * way.long; const t = tall * (0.2 + hash(i, 3) * 0.45); S.face([F(m - 1.6, t, 0.05), F(m - 1.6, t + 1.7, 0.05), F(m + 1.6, t + 1.7, 0.05), F(m + 1.6, t, 0.05)], i % 3 ? darker(stone, 0.2) : lighter(stone, 0.3), 0.2, darker(stone, 0.5)); }
    for (let i = 0; i < n; i++) { const m = ((i + 0.5) / n) * way.long; bar(S, way.P, m - 2.3, m + 2.3, tall, tall + 3.4, 1, 2.2 * k, lighter(stone, 0.14), 0.5 * k); }
  }, { ground: null, yaw: 0, y: 0 });
}
/** A windmill without its sails: white and tapered, with a cap of shingles. */
export function millHouse(g, x, y) {
  up(g, x, y - 1, 1.15, (S) => {
    S.round(0, 0, 0, [[0, 5.4], [1, 5.3], [1.6, 4.8], [13.6, 3.5], [14.4, 4], [15, 4]], '#f6e8c8');
    const P = S.around(0, 0, 0, 5, -0.15);
    S.door(P, 0, 2.4, 3.8, { frame: '#b7aa98' }); S.window(S.around(0, 0, 0, 4.5, 0.6), 0, 6, 1.5, 1.8);
    S.spire(0, 14.8, 0, 5, 6.4, '#c9573a', { rows: 2 });
  });
}
/** What is left of a farm: its chimney, three broken walls and the beams of its roof. */
export function farmRuin(g, x, y, k = 1.4, turn = 0, fire = true) {
  up(g, x, y - 1, k, (S) => {
    const jag = (along, at, pts) => S.put(loft([-0.45, 0.45].map((o) => pts.map(([a, b]) => (along ? [a, b, at + o] : [at + o, b, a])))), SCORCHED.wall);
    S.face([[-5, 0.05, -3], [5, 0.05, -3], [5, 0.05, 3], [-5, 0.05, 3]], '#3d3034', 0.3);
    S.sorted([
      [0, -3.2, () => jag(true, -3.2, [[-5.4, 0], [-5.4, 5], [-3, 3.4], [-1, 6], [1.6, 2.6], [5.4, 3.6], [5.4, 0]])],
      [-5.2, 0, () => { jag(false, -5.2, [[-2.6, 0], [-2.6, 4.8], [-1, 6.8], [0.6, 4.2], [2.6, 5.4], [2.6, 0]]); for (const i of [1, 3]) S.wall(i, -5.2, 0, 0, 0.9, 5, (P) => S.window(P, 0.4, 1.6, 1.4, 1.7, { light: fire ? SCORCHED.light : '#3a2a2e', frame: null, cross: false })); }],
      [0, 0, () => { S.pole([-3.4, 0.4, 1.6], [1.6, 6.2, -2], 0.5, '#3a2c30'); S.pole([2, 0.4, 2.2], [3.4, 5.4, -2], 0.5, '#3a2c30'); if (fire) S.fire(1.2, 0.2, -0.4, 0.62); }],
      [3.9, -0.4, () => { S.box(3.9, 0, -0.4, 2.6, 3.4, 2.6, SCORCHED.stone, { top: 0.9 }); S.box(3.9, 3.4, -0.4, 1.7, 5.2, 1.7, SCORCHED.stone, { line: 0.4 }); }],
      [-2.4, 3.2, () => { jag(true, 3.2, [[-5.4, 0], [-5.4, 6.4], [-4.2, 5], [-3, 5.6], [-1.6, 2.4], [0.4, 1.6], [0.4, 0]]); S.wall(0, -2.4, 0, 3.2, 6, 0.9, (P) => S.window(P, -1.3, 1.8, 1.5, 2, { light: fire ? SCORCHED.light : '#3a2a2e', frame: null, cross: false })); }],
      [4, 3, () => S.rock(4, 0, 3, 1, 1.2, SCORCHED.stone, 3)],
    ]);
  }, { yaw: TURNS[turn] });
}
/** A saint by the roadside under a small roof, with flowers before it. */
export function shrine(g, x, y, k = 1, turn = 0) {
  up(g, x, y, k, (S) => {
    S.box(0, 0, 0, 7, 1.6, 6, '#b3a796'); S.box(0, 1.6, 0, 4.6, 7.6, 3.8, '#efe2c4');
    S.wall(0, 0, 1.6, 0, 4.6, 3.8, (P) => { S.door(P, 0, 2.9, 5.6, { dark: false, color: '#3d6fa8', frame: '#c9b48e' }); const [a, b] = [(s, t) => P(s, t, 0.15), 1]; S.face([a(-1, 0.6), a(0, 4), a(1, 0.6)], '#fbf4e4', 0.2); S.ball(...a(0, 4 * b), 0.62, '#f3d9b8', false); });
    for (const i of [1, 3]) S.wall(i, 0, 1.6, 0, 4.6, 3.8, (P) => S.window(P, 0, 2.6, 1, 2, { light: '#3d6fa8', frame: null, cross: false }));
    S.wall(2, 0, 1.6, 0, 4.6, 3.8, (P, wide) => S.stones(P, wide, 6, '#e0cfa8', 3, 4));
    S.gable(0, 9.2, 0, 4.6, 3.8, 2.8, '#c9573a', { axis: 'z', wall: '#efe2c4', over: 1, ends: 0.8, thick: 0.6, rows: 2, cols: 2 });
    for (const [u, z] of [[-2.6, 3.4], [-1, 3.9], [1.6, 3.8], [3, 3.2]]) if (S.V.near([0, 0, 1]) > 0) S.ball(u, 0.6, z, 0.85, '#e8452e');
  }, { yaw: TURNS[turn] });
}
/** A tent of cloth over a ridge pole, open in front. */
export function tent(g, x, y, k = 1, turn = 0, cloth = '#e3d2ac') {
  up(g, x, y, k, (S) => {
    const [w, d, h] = [6, 6.4, 9.4];
    S.pole([0, 0, -d], [0, h + 2, -d], 0.45, '#8a5a34');
    S.put(loft([-d, d].map((z) => [[-w, 0, z], [-0.2, h, z], [0.2, h, z], [w, 0, z]])), cloth);
    S.wall(0, 0, 0, 0, w * 2, d * 2, (P) => { S.face([P(-2.6, 0, 0.1), P(0, h * 0.86, 0.1), P(2.6, 0, 0.1)], '#3a2620', 0.4); S.face([P(1.4, 0, 0.15), P(0, h * 0.86, 0.15), P(4.4, 0, 0.3)], lighter(cloth, 0.3), 0.36); });
    S.wall(2, 0, 0, 0, w * 2, d * 2, (P) => S.stroke([P(0, 0.2, 0.1), P(0, h * 0.9, 0.1)], 0.3, darker(cloth, 0.5)));
    for (const s of [-1, 1]) if (S.sees([s * h, w, 0])) { S.face([[-1, 0.3], [1.4, 0.3], [1.4, 0.56], [-1, 0.6]].map(([z, t]) => [s * w * (1 - t), h * t + 0.1, z]), '#8a9ab0', 0.26); for (const z of [-3.4, 3.4]) S.stroke([[s * w, 0, z], [s * 0.3, h * 0.95, z]], 0.24, darker(cloth, 0.4)); }
    S.pole([0, h * 0.9, d], [0, h + 2, d], 0.45, '#8a5a34');
  }, { yaw: TURNS[turn] });
}
