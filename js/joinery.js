// The parts all buildings are made of: walls, shingled roofs, round towers, doors, beams. Solid and seen from above at a slant, on js/solids.js.
// A place is [u, h, z]: along the front of the building, up from the ground, and towards us.
import { beat, earth, fire } from './craft.js';
import { darker, ellipse, glow as shine, hash, ink, lighter, line, shape } from './paint.js';
import { LINE, lit, loft, poly, seen, shade, solid, toned, tube, view } from './solids.js';

export const TIMBER = '#a8713f';
export const DARK = '#6f4528';
export const STONE = '#d8c8a6';
export const SLATE = '#8d8a98';
export const IRON = '#767f92';
export const STEEL = '#b9c2d0';
export const GOLD = '#f2b838';
export const PLASTER = '#f3e2bb';

/** The 8 ways a building can look: an eighth of a full turn apart, and none of them straight, so that two of its walls always show. 0 and 1 show its front, 4 and 5 its back. */
export const TURNS = Array.from({ length: 8 }, (_, i) => (i - 0.5) * (Math.PI / 4));
/** Which of them looks along `dx`, `dy` on the map. */
export const facingTo = (dx, dy) => { const a = Math.atan2(dx, dy / 0.46); return ((Math.round(a / (Math.PI / 4) + 0.5) % 8) + 8) % 8; };

const nothing = new Proxy(() => nothing, { get: () => nothing, set: () => true, apply: () => nothing }); // a canvas that paints nothing
const turned = (n, r, h, rz = r, a0 = 0) => Array.from({ length: n }, (_, j) => { const a = a0 + (j / n) * Math.PI * 2; return [Math.cos(a) * r, h, Math.sin(a) * rz]; });
export const ring = turned;

/** What you build with. Each part paints at once, so put up what stands behind first. `yaw` below 0 shows the front in the light and the right side in the shade. */
function site(g, { yaw = -0.42, x = 0, y = 0, k = 1, width = 0.5 }, casts) {
  const V = view(x, y, yaw, 0, k);
  const { at } = V;
  const put = (form, color, w = width, W = V) => { casts.push([W, form]); solid(g, W, form, color, w * k); return form; };
  const face = (pts, color, w = 0.36, edge = LINE) => ink(g, poly(pts.map(at)), color, w * k, edge);
  const stroke = (pts, w, color = LINE) => line(g, pts.map(at), w * k, color);
  const move = (u, h, z) => ([a, b, c]) => [a + u, b + h, c + z];
  const S = {
    g, V, at, k, put, face, stroke,
    /** A block: `w` along the front, `tall`, `d` deep, its foot in the middle at u, h, z. `top` narrows it, `skew` pushes its top aside. */
    box(u, h, z, w, tall, d, color, { top = 1, skew = 0, line: lw } = {}) {
      const r = (q, e, o) => [[-w / 2 * q + o, h + e, -d / 2 * q], [-w / 2 * q + o, h + e, d / 2 * q], [w / 2 * q + o, h + e, d / 2 * q], [w / 2 * q + o, h + e, -d / 2 * q]].map(([a, b, c]) => [a + u, b, c + z]);
      put(loft([r(1, 0, 0), r(top, tall, skew)]), color, lw);
    },
    /** A round body through `rings` of [height, radius], around u, z. */
    round(u, h, z, rings, color, { n = 22, facets = false, line: lw } = {}) { return put(loft(rings.map(([e, r, du = 0, dz = 0]) => turned(n, r, e, r, n < 10 ? Math.PI / n : 0).map(move(u + du, h, z + dz))), !facets), color, lw); },
    /** A walk over a wall: (s, t, out) is `s` to the right along it, `t` up and `out` of it. */
    front: (u, h, z) => (s, t, out = 0) => [u + s, h + t, z + out],
    right: (u, h, z) => (s, t, out = 0) => [u + out, h + t, z - s],
    left: (u, h, z) => (s, t, out = 0) => [u - out, h + t, z + s],
    /** One of the four walls of a block `w` by `d` with its foot at u, h, z: 0 the front, then on to the right, 2 the back, 3 the left. A walk over it like those above, with `s` to the right for who stands before it. What `paint` puts on it shows only where we see that wall. */
    wall(i, u, h, z, w, d, paint) {
      const n = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][i];
      if (!seen(V, n)) return null;
      const far = (i % 2 ? w : d) / 2;
      const P = (s, t, out = 0) => [u + n[0] * (far + out) + n[2] * s, h + t, z + n[2] * (far + out) - n[0] * s];
      paint(P, i % 2 ? d : w, lit(V, n) < 0.46); // the last one: whether it lies in the shade
      return P;
    },
    sees: (n) => seen(V, n),
    /** A place on a round wall that belongs to the building, `a` from its front to the right of who stands inside. It shows only where we see it. */
    curve(u, h, z, r, a, paint) { if (V.near([Math.sin(a), 0, Math.cos(a)]) > 0.3) paint((s, t, out = 0) => { const b = a + s / r; return [u + Math.sin(b) * (r + out), h + t, z + Math.cos(b) * (r + out)]; }); },
    /** Paints parts from the back to the front, whichever way the building is turned: a list of [u, z, paint] with the middle of each. */
    sorted(parts) { for (const [, , paint] of [...parts].sort((a, b) => V.near([a[0], 0, a[1]]) - V.near([b[0], 0, b[1]]))) paint(); },
    /** Courses of blocks on a wall `w` wide, from `t0` to `t1` up. `s` runs from 0 to `w` in `P`. */
    blocks(P, w, t0, t1, high, wide, seed = 1) {
      const rows = Math.max(1, Math.round((t1 - t0) / high)); const step = (t1 - t0) / rows; const n = Math.max(1, Math.round(w / wide));
      for (let i = 0; i < rows; i++) for (let j = -1; j < n; j++) {
        const edge = (q) => Math.max(0, Math.min(w, ((q + (i % 2) * 0.5 + (hash(q + 3, i * 5 + seed) - 0.5) * 0.3) / n) * w));
        const [a, b] = [j < 0 ? 0 : edge(j), j === n - 1 && i % 2 === 0 ? w : edge(j + 1)];
        if (b - a < w / n / 5) continue;
        const t = t0 + i * step; const m = [0, 0.5, 1].map((q) => a + (b - a) * q);
        const pts = poly([...m.map((x) => P(x, t)), ...m.reverse().map((x) => P(x, t + step))].map(at));
        const h = hash(j + 11, i * 3 + seed);
        if (h > 0.66 || h < 0.3) { g.fillStyle = h > 0.66 ? 'rgba(255,246,222,.3)' : 'rgba(92,60,24,.17)'; g.fill(pts); }
        g.strokeStyle = 'rgba(74,48,30,.5)'; g.lineWidth = 0.17 * k; g.stroke(pts);
      }
    },
    /** The same around a round wall of radius `r(t)`, `a` is the middle of it, 0 towards us as we look at it. */
    around: (u, h, z, r, a) => (s, t, out = 0) => { const q = typeof r === 'function' ? r(t) : r; const b = Math.PI / 2 + yaw - a - s / q; return [u + Math.cos(b) * (q + out), h + t, z + Math.sin(b) * (q + out)]; },
    /** A flat thing that looks straight at us, whichever way the building is turned. */
    facing: (u, h, z) => (s, t, out = 0) => [u + s * Math.cos(yaw) - out * Math.sin(yaw), h + t, z + s * Math.sin(yaw) + out * Math.cos(yaw)],
    /** A few stones that show in the plaster or the masonry. */
    stones(P, w, tall, color, n, seed = 1) {
      for (let i = 0; i < n; i++) {
        const long = 1.5 + hash(i, seed) * 1.1;
        const [s, t] = [(((i + 0.5) / n) - 0.5) * (w - long) , tall * (0.12 + hash(seed * 7, i) * 0.7)];
        const c = i % 3 ? darker(color, 0.16) : lighter(color, 0.3);
        face([P(s - long / 2, t), P(s - long / 2, t + 0.95), P(s + long / 2, t + 0.95), P(s + long / 2, t)], c, 0.14, darker(color, 0.5));
      }
    },
    door(P, s, w, tall, { color = '#8a5230', frame = '#b7aa98', dark = false, arch = true } = {}) {
      const edge = (e) => { const [l, r, top] = [s - w / 2 - e, s + w / 2 + e, tall + e]; return arch ? [[l, 0], [l, top * 0.58], [l + (w / 2 + e) * 0.3, top * 0.88], [s, top], [r - (w / 2 + e) * 0.3, top * 0.88], [r, top * 0.58], [r, 0]] : [[l, 0], [l, top], [r, top], [r, 0]]; };
      if (frame) face(edge(0.85).map(([a, b]) => P(a, b, 0.1)), frame, 0.36);
      face(edge(0).map(([a, b]) => P(a, b, 0.1)), dark ? '#2a171b' : color, 0.3);
      if (dark) return;
      for (const q of [-0.2, 0.2]) stroke([P(s + q * w, 0.1, 0.1), P(s + q * w, tall * 0.86, 0.1)], 0.3, darker(color, 0.55));
      for (const t of [0.22, 0.58]) stroke([P(s - w * 0.44, tall * t, 0.1), P(s + w * 0.44, tall * t, 0.1)], 0.55, '#4a4450');
    },
    window(P, s, t, w, tall, { light = '#ffd35a', frame = DARK, cross = true } = {}) {
      const box = (e) => [[s - w / 2 - e, t - e], [s - w / 2 - e, t + tall + e], [s + w / 2 + e, t + tall + e], [s + w / 2 + e, t - e]].map(([a, b]) => P(a, b, 0.1));
      if (frame) face(box(0.5), frame, 0.3);
      face(box(0), light, frame ? 0.16 : 0.32);
      if (cross) { stroke([P(s, t, 0.1), P(s, t + tall, 0.1)], 0.34, frame || LINE); }
    },
    slit: (P, s, t, tall = 2.4) => face([P(s - 0.5, t), P(s - 0.5, t + tall), P(s + 0.5, t + tall), P(s + 0.5, t)], '#3a2730', 0.3),
    /** A beam that lies on a wall from `a` to `b`, both [s, t]. */
    brace(P, a, b, w = 1.1, color = DARK) { const q = [P(...a, 0.15), P(...b, 0.15)]; stroke(q, w + 0.62); stroke(q, w, color); },
    /** A round pole from one place to another. */
    pole(a, b, r = 0.7, color = TIMBER, { to = r, n = 8, line: lw } = {}) { put(tube([a, b], (t) => r + (to - r) * t, n), color, lw); },
    bent(pts, wide, color, { n = 10, line: lw } = {}) { put(tube(pts, typeof wide === 'function' ? wide : () => wide, n), color, lw); },
    /** Rows of shingles over a sheet: `P(a, b)` with `a` along the eave and `b` from the eave to the ridge, both 0 to 1, and `n` where it looks. */
    shingles(P, n, color, rows, cols, seed = 1) {
      if (!seen(V, n)) return;
      const c = toned(color, Math.min(0.8, lit(V, n))); // a roof keeps its color, also in full light
      const edge = darker(c, 0.5);
      for (let i = 0; i < rows; i++) for (let j = -1; j < cols; j++) {
        const [a0, a1] = [j + (i % 2) * 0.5, j + 1 + (i % 2) * 0.5].map((v) => Math.max(0, Math.min(1, v / cols)));
        if (a1 - a0 < 0.2 / cols) continue;
        const [b0, b1] = [i / rows, (i + 1) / rows];
        const e = (a1 - a0) * 0.2;
        const h = hash(j + 9, i * 7 + seed);
        face([P(a0, b1), P(a0, b0 + 0.25 / rows), P(a0 + e, b0), P(a1 - e, b0), P(a1, b0 + 0.25 / rows), P(a1, b1)], h > 0.72 ? lighter(c, 0.16) : h < 0.22 ? darker(c, 0.12) : c, 0.13, edge);
      }
    },
    /** A roof with two slopes over a house `w` by `d` whose walls end at h. Its ridge runs along 'u', or along 'z' so that the gable looks at us. `wall` fills the gables. */
    gable(u, h, z, w, d, rise, color, { axis = 'u', wall = PLASTER, over = 1.3, ends = 0.9, thick = 0.75, rows = 3, cols = 5, trim = lighter(color, 0.5), sag = 0 } = {}) {
      const [long, half] = axis === 'u' ? [w, d / 2] : [d, w / 2];
      const M = axis === 'u' ? (p, q, r) => [u + p, h + q, z + r] : (p, q, r) => [u + r, h + q, z + p];
      const slope = rise / half;
      const edge = long / 2 + ends;
      const sides = [-1, 1].map((s) => {
        const n = axis === 'u' ? [0, half, s * rise] : [s * rise, half, 0];
        const P = (a, b) => M(-edge + a * edge * 2, -over * slope + thick + b * (rise + over * slope) - Math.sin(a * Math.PI) * sag * b, s * (half + over) * (1 - b));
        return { s, n, P, near: V.near(axis === 'u' ? [0, 0, s] : [s, 0, 0]) };
      }).sort((a, b) => a.near - b.near);
      const slab = ({ P, n, s }) => {
        const low = (p) => [p[0], p[1] - thick, p[2]];
        const rim = [P(0, 0), P(1, 0), P(1, 1), P(0.5, 1), P(0, 1)];
        put(loft([rim, rim.map(low)]), color);
        S.shingles(P, n, color, rows, cols, s + 3);
        for (const a of [0, 1]) { const o = axis === 'u' ? [a * 2 - 1, 0, 0] : [0, 0, a * 2 - 1]; if (seen(V, o)) { const b = [P(a, 0), P(a, 1)]; stroke(b, 1.5); stroke(b, 0.85, trim); } } // the board along the gable
      };
      slab(sides[0]);
      if (wall) put(loft([-long / 2, long / 2].map((p) => [M(p, -0.2, -half), M(p, -0.2, half), M(p, rise - 0.3, 0)])), wall);
      slab(sides[1]);
      const top = [M(-edge, rise + thick * 0.9, 0), M(0, rise + thick * 0.9 - sag, 0), M(edge, rise + thick * 0.9, 0)];
      stroke(top, 1.9); stroke(top, 1.15, trim);
      return { ridge: rise + thick, M };
    },
    /** A pointed roof on a round tower. `curl` bends its tip, `flare` makes its foot wider. */
    spire(u, h, z, r, tall, color, { rows = 3, curl = 0, flare = 0.14, n = 22, knob = GOLD } = {}) {
      const R = (t) => r * ((1 - t) * (1 - flare) + flare * (1 - t) ** 3) + 0.14;
      const aside = (t) => curl * t ** 2.4;
      const rise = (t) => tall * (t - Math.abs(curl) * 0.012 * t ** 6);
      const rings = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return turned(n, R(t), h + rise(t)).map(([a, b, c]) => [a + u + aside(t) * Math.cos(yaw), b, c + z - aside(t) * Math.sin(-yaw)]); });
      put(loft([turned(n, r * 0.8, h - 0.5).map(([a, b, c]) => [a + u, b, c + z]), ...rings], true), color);
      for (let i = 1; i <= rows; i++) { // the lower edges of its shingles
        const t = (i - 0.35) / (rows + 0.5);
        const q = R(t);
        const count = Math.max(5, Math.round(q * 1.9));
        const pts = [];
        for (let j = 0; j <= count * 2; j++) { const b = Math.PI / 2 + yaw - 1.42 + (j / (count * 2)) * 2.84; const e = j % 2 ? 0 : 0.055; pts.push([u + aside(t) * Math.cos(yaw) + Math.cos(b) * R(t + e), h + rise(t + e), z - aside(t) * Math.sin(-yaw) + Math.sin(b) * R(t + e)]); }
        stroke(pts, 0.34, darker(color, 0.5));
      }
      const tip = [u + aside(1) * Math.cos(yaw), h + rise(1), z - aside(1) * Math.sin(-yaw)];
      if (knob) S.ball(...tip, 0.85, knob);
      return tip;
    },
    ball(u, h, z, r, color, light = true) { const [a, b] = at([u, h, z]); ink(g, ellipse(a, b, r * k), color, 0.36 * k, LINE); if (light) { g.fillStyle = lighter(color, 0.65); g.fill(ellipse(a - r * 0.3 * k, b - r * 0.32 * k, r * 0.34 * k)); } },
    /** A round tower of stone, wider at its foot. */
    tower(u, h, z, r, tall, color, { top = r * 0.9, stones = 7, skirt = true, seed = 1 } = {}) {
      S.round(u, h, z, skirt ? [[0, r * 1.12], [tall * 0.12, r * 1.08], [tall * 0.17, r], [tall, top]] : [[0, r], [tall, top]], color);
      const P = (a) => S.around(u, h, z, (t) => r + (top - r) * (t / tall), a);
      for (let i = 0; i < stones; i++) { const a = -1.15 + ((i + 0.5) / stones) * 2.3; S.stones(P(a), 1.9, tall * 0.9, darker(color, a > 0.4 ? 0.26 : a > -0.2 ? 0.08 : 0), 1, seed * 13 + i); }
      return P;
    },
    /** A crown of battlements that leans out over a round tower. `only` paints its 'back' or 'front', for those who stand in it. */
    crown(u, h, z, r, color, { n = 9, high = 1.9, only = null, floor = '#8a6a48', cap = null } = {}) {
      if (only !== 'front') { S.round(u, h, z, [[0, r * 0.9], [1.3, r * 1.14], [2.5, r * 1.14]], color); face(turned(20, r * 0.92, h + 2.5).map(([a, b, c]) => [a + u, b, c + z]), darker(floor, 0.25), 0.3); }
      const all = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + 0.2).map((a) => ({ a, near: V.near([Math.cos(a), 0, Math.sin(a)]) })).sort((p, q) => p.near - q.near);
      for (const { a, near } of all) {
        if (only && (only === 'front') !== (near > 0)) continue;
        const half = (Math.PI / n) * 0.62;
        const cut = (e) => [[a - half, r * 1.14], [a + half, r * 1.14], [a + half, r * 0.84], [a - half, r * 0.84]].map(([b, q]) => [u + Math.cos(b) * q, h + 2.4 + e, z + Math.sin(b) * q]);
        put(loft([cut(0), cut(high)]), color, 0.42);
        if (cap) put(loft([cut(high), cut(high + 0.5)]), cap, 0.3);
      }
    },
    /** Battlements along the edges of a flat square roof. */
    parapet(u, h, z, w, d, color, { size = 2, gap = 1.5, high = 1.8, only = null, cap = null } = {}) {
      const spots = [];
      const row = (len) => { const n = Math.max(2, Math.round((len + gap) / (size + gap))); return Array.from({ length: n }, (_, i) => -len / 2 + size / 2 + (i * (len - size)) / (n - 1)); };
      for (const s of row(w)) spots.push([s, -d / 2 + 0.6], [s, d / 2 - 0.6]);
      for (const s of row(d).slice(1, -1)) spots.push([-w / 2 + 0.6, s], [w / 2 - 0.6, s]);
      for (const [a, c] of spots.sort((p, q) => V.near([p[0], 0, p[1]]) - V.near([q[0], 0, q[1]]))) {
        if (only && (only === 'front') !== (V.near([a, 0, c]) > 0)) continue;
        S.box(u + a, h, z + c, size, high, 1.3, color, { line: 0.42 });
        if (cap) S.box(u + a, h + high, z + c, size + 0.2, 0.5, 1.5, cap, { line: 0.3 });
      }
    },
    /** A rock with facets. */
    rock(u, h, z, r, tall, color, seed = 1, { n = 7, flat = 0.55 } = {}) {
      const j = (i, s) => 0.84 + hash(i, seed * 5 + s) * 0.32;
      put(loft([[-0.2, 1], [tall * 0.5, 0.94], [tall, flat]].map(([e, q], s) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + seed; const d = r * q * j(i, s); return [u + Math.cos(a) * d, h + e * (s === 2 ? 0.86 + hash(seed, i) * 0.26 : 1), z + Math.sin(a) * d]; }))), color);
    },
    barrel(u, h, z, r = 1.5, tall = 3.4, color = '#b0713a', hoop = '#5f6678') {
      S.round(u, h, z, [[0, r * 0.84], [tall * 0.5, r], [tall, r * 0.84]], color, { n: 14 });
      for (const t of [0.24, 0.76]) { const q = r * (0.84 + Math.sin(t * Math.PI) * 0.18); stroke(Array.from({ length: 9 }, (_, i) => { const b = Math.PI / 2 + yaw - 1.4 + (i / 8) * 2.8; return [u + Math.cos(b) * q, h + tall * t, z + Math.sin(b) * q]; }), 0.62, hoop); }
      face(turned(14, r * 0.68, h + tall).map(([a, b, c]) => [a + u, b, c + z]), darker(color, 0.25), 0.2);
    },
    /** A heap of gold, `r` wide to each side. */
    gold(u, h, z, r, tall = r * 0.8, seed = 1) {
      S.round(u, h, z, [[0, r], [tall * 0.45, r * 0.8], [tall * 0.85, r * 0.42], [tall, r * 0.12]], '#f6b52c', { n: 14 });
      for (let i = 0; i < r * 4; i++) { const b = Math.PI / 2 + yaw - 1.3 + hash(i, seed) * 2.6; const t = hash(seed, i) * 0.8; const q = r * (1 - t * 0.78); const [a, c] = at([u + Math.cos(b) * q * 0.94, h + tall * t + 0.3, z + Math.sin(b) * q * 0.94]); ink(g, ellipse(a, c, 0.78 * k, 0.5 * k), i % 3 ? '#ffe27a' : '#fff3b8', 0.17 * k, '#8a5208'); }
    },
    flag(u, h, z, tall, color, { long = 5.4, knob = GOLD, pole = '#c08a50' } = {}) {
      const [a, b] = at([u, h, z]);
      line(g, [[a, b], [a, b - tall * k]], 1.15 * k, LINE); line(g, [[a, b], [a, b - tall * k]], 0.55 * k, pole);
      const w = beat.v * 0.8;
      const P = (q, v) => [a + q * long * k, b + (-tall + 0.5 + v + Math.sin(q * 3.6) * (0.5 + w * 0.3) + q * q * w) * k];
      const [up, down] = [[0, 0.33, 0.66, 1].map((q) => P(q, 0)), [1, 0.66, 0.33, 0].map((q) => P(q, 3.3 - q * 0.4))];
      const cut = P(0.74, 1.6);
      ink(g, poly([...up, cut, ...down]), color, 0.42 * k, LINE);
      g.fillStyle = darker(color, 0.28); g.fill(poly([P(0.33, 0.3), P(0.56, 0.3), P(0.56, 3), P(0.33, 3)]));
      if (knob) S.ball(u, h + tall / 0.89 + 0.3, z, 0.7, knob);
    },
    /** A railing along a wall walk with crossed bars, `w` long. */
    rail(P, w, high, n, color) {
      const bar = (a, b, t) => { stroke([P(...a), P(...b)], t + 0.5); stroke([P(...a), P(...b)], t, color); };
      for (let i = 0; i < n; i++) { const [a, b] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n]; bar([a, 0.3], [b, high - 0.3], 0.5); bar([a, high - 0.3], [b, 0.3], 0.5); }
      for (let i = 0; i <= n; i++) bar([-w / 2 + (i * w) / n, 0], [-w / 2 + (i * w) / n, high], 0.8);
      bar([-w / 2 - 0.4, high], [w / 2 + 0.4, high], 0.9);
    },
    /** A cloth that hangs on a wall, with a point at its foot. */
    banner(P, s, t, w, tall, color, trim = GOLD) {
      face([P(s - w / 2, t, 0.3), P(s + w / 2, t, 0.3), P(s + w / 2, t - tall * 0.76, 0.3), P(s, t - tall, 0.3), P(s - w / 2, t - tall * 0.76, 0.3)], color, 0.36);
      face([P(s + w * 0.12, t - 0.3, 0.3), P(s + w / 2, t - 0.3, 0.3), P(s + w / 2, t - tall * 0.76, 0.3), P(s + w * 0.12, t - tall * 0.94, 0.3)], darker(color, 0.2), 0);
      stroke([P(s - w / 2 - 0.5, t, 0.4), P(s + w / 2 + 0.5, t, 0.4)], 1.15); stroke([P(s - w / 2 - 0.5, t, 0.4), P(s + w / 2 + 0.5, t, 0.4)], 0.6, trim);
    },
    chimney(u, h, z, tall, { w = 2.6, color = '#a8968c', hot = false } = {}) {
      S.box(u, h, z, w, tall, w, color); S.box(u, h + tall, z, w + 0.9, 0.9, w + 0.9, lighter(color, 0.15));
      face([[u - w * 0.3, h + tall + 0.9, z - w * 0.3], [u - w * 0.3, h + tall + 0.9, z + w * 0.3], [u + w * 0.3, h + tall + 0.9, z + w * 0.3], [u + w * 0.3, h + tall + 0.9, z - w * 0.3]], hot ? '#ffb02e' : '#3a2a2e', 0.2);
      if (hot) shine(g, ...at([u, h + tall + 1.4, z]), 4 * k, '255,120,30', 0.8);
    },
    fire(u, h, z, size = 1) { const [a, b] = at([u, h, z]); shine(g, a, b - 2.4 * size * k, 6.4 * size * k, '255,140,40', 0.55); fire(g, a, b, size * k, beat.v * 0.25); },
    glow(u, h, z, r, color, strong = 0.7) { shine(g, ...at([u, h, z]), r * k, color, strong); },
    /** A cut crystal standing on its foot, leaning by `du`. */
    crystal(u, h, z, r, tall, color, du = 0) { put(loft([[0, 0.5, 0], [tall * 0.18, 1, 0.1], [tall * 0.68, 0.86, 0.66], [tall, 0.06, 1]].map(([e, q, o]) => turned(6, r * q, e, r * q, 0.3).map(move(u + du * o, h, z)))), color, 0.45); },
    spike(a, b, r, color = STEEL) { put(tube([a, b], (t) => Math.max(0.06, r * (1 - t)), 8), color, 0.4); },
    /** A wheel that looks at us: `r` wide, in the plane of the front. */
    wheel(P, r, { rim = TIMBER, spokes = 6, turn = 0, thick = 1.4, hub = IRON, inner = 0.76 } = {}) {
      const edge = (q, out) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(Math.cos(a) * r * q, Math.sin(a) * r * q, out); });
      const path = (q, out) => poly(edge(q, out).map(at));
      const hoop = new Path2D(path(1, thick)); hoop.addPath(path(inner, thick));
      ink(g, path(1, 0), darker(rim, 0.4), 0.5 * k, LINE);
      g.fillStyle = darker(rim, 0.4); g.fill(poly([...edge(1, 0).slice(12), ...edge(1, thick).slice(12).reverse()].map(at)));
      if (spokes) g.save(), g.clip(path(1, thick)), g.fillStyle = '#3a2622', g.fill(path(inner, 0)), g.restore();
      for (let i = 0; i < spokes; i++) { const a = turn + (i / spokes) * Math.PI * 2; const q = [P(0, 0, thick * 0.8), P(Math.cos(a) * r * (inner + 0.06), Math.sin(a) * r * (inner + 0.06), thick * 0.8)]; stroke(q, 1.35); stroke(q, 0.75, rim); }
      g.lineWidth = 0.9 * k; g.strokeStyle = LINE; g.stroke(hoop); g.fillStyle = rim; g.fill(hoop, 'evenodd');
      const lightOn = edge(0.93, thick).slice(6, 15); stroke(lightOn, 0.5, lighter(rim, 0.5));
      const [a, b] = at(P(0, 0, thick)); ink(g, ellipse(a, b, r * 0.2 * k), hub, 0.34 * k, LINE);
    },
  };
  return S;
}

/** Puts a building up around 0, 0: its trodden ground, its shadow, then `paint(S)`. `ground` is null where something else lies under it. */
export function raise(g, paint, { ground = 1, shadow = 'rgba(28,12,20,.34)', ...o } = {}) {
  const casts = [];
  paint(site(nothing, { y: 3, ...o }, casts)); // once for its shadow only
  if (ground) earth(g, ground);
  if (shadow) shade(g, casts, shadow);
  paint(site(g, { y: 3, ...o }, []));
}
export { beat, shape };
