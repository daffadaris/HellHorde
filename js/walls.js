// The wall around a town, its gates, the towers at its corners, and the soul crystal it protects. Sections are in map coordinates; the towers and the crystal stand with their middle on x, y or 0,0.
import { hash, darker, lighter, ellipse, shape, ink, cel, line } from './paint.js';
import { SIGNS, defender, scarfOf } from './garrison.js';
import { kingdom, worn } from './kingdom.js';
import { CORES } from './data.js';
import { DARK, GOLD, IRON, STEEL, TIMBER, raise, ring } from './joinery.js';
import { loft, poly } from './solids.js';

export const WALL_TOP = [7, 9, 11]; // height per level
const STONES = [TIMBER, '#c6b692', '#9a93ac'];
const PALE = [TIMBER, '#dfd2b0', '#bab3c9']; // the same stone where it is dressed: walks, breastworks, crowns
const DEEP = 0.46; // how much of its depth on the ground shows on the map
const UP = 0.89; // how much of its height
const steps = ({ a, b }, gap, from = 5) => { // points along a section, from the back to the front
  if (a.y > b.y) [a, b] = [b, a];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.round((len - from * 2) / gap);
  return Array.from({ length: n + 1 }, (_, i) => { const t = (from + (i / n) * (len - from * 2)) / len; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t, i }; });
};
const outward = ({ a, b }) => { const len = Math.hypot(b.x - a.x, b.y - a.y); return [-(b.y - a.y) / len, (b.x - a.x) / len]; }; // away from the town


// A wall from `a` to `b` on the map as something solid: where a place on it is, `s` along it, `t` up and `o` out of it, away from the town.
export function along({ a, b }) {
  const [dx, dz] = [b.x - a.x, (b.y - a.y) / DEEP];
  const long = Math.hypot(dx, dz);
  const [cx, cz] = [dx / long, dz / long];
  const out = [-cz, cx];
  const P = (s, t, o = 0) => [a.x + cx * s + out[0] * o, t, a.y / DEEP + cz * s + out[1] * o];
  const side = out[1] >= 0 ? 1 : -1; // the face that we see
  return { long, P, side, face: (half) => (s, t, o = 0) => P(s, t, side * (half + o)), nearer: (s, o) => P(s, 0, o)[2], flat: Math.abs(out[1]) };
}
/** A piece of it from `s0` to `s1`, `t0` to `t1` up and `o0` to `o1` out. */
export const bar = (S, P, s0, s1, t0, t1, o0, o1, color, width) => S.put(loft([[t0, 1], [t1, 1]].map(([t]) => [P(s0, t, o0), P(s1, t, o0), P(s1, t, o1), P(s0, t, o1)])), color, width);

/** One section between its two corner towers, in map coordinates. */
export function wallSection(g, s, level, broken) {
  const way = along(s);
  raise(g, (S) => { if (broken) rubble(S, s, level, way); else if (level === 1) palisade(S, s, way); else masonry(S, s, level, way); }, { ground: null, yaw: 0, y: 0, shadow: broken ? null : undefined });
}

function palisade(S, s, way) { // pointed logs of one height, bound by two beams
  const h = WALL_TOP[0] / UP;
  const all = steps(s, 2.6, 4).filter(({ t }) => !s.gate || Math.abs(t - 0.5) * Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) > 9);
  const half = Math.min(4, 1.3 * way.long / (all.length || 1) * 0.5);
  for (const { t, i } of all) {
    const at = t * way.long * (s.a.y > s.b.y ? -1 : 1) + (s.a.y > s.b.y ? way.long : 0);
    const [u, , z] = way.P(at, 0);
    log(S, u, z, 1.6, h + hash(i, s.a.x) * 1.2, i % 3 ? TIMBER : '#bd8549');
    if (way.flat > 0.35) for (const v of [0.3, 0.72]) S.stroke([way.P(at - half, h * v, way.side * 1.7), way.P(at + half, h * v, way.side * 1.7)], 0.85, DARK);
  }
  if (s.gate) gateway(S, s, 1, way);
}
const log = (S, u, z, r, h, color) => S.round(u, 0, z, [[0, r], [h, r * 0.94], [h + 3, 0.15]], color, { n: 8, line: 0.42 });

// A town wall of blocks: a wide foot, a paved walk, and on its outer edge a breastwork with merlons that covers the men behind it. The last one leans on buttresses and is set with iron.
function masonry(S, s, level, way) {
  const [color, pale, half] = [STONES[level - 1], PALE[level - 1], [0, 3.6, 4.2][level - 1]];
  const h = WALL_TOP[level - 1] / UP;
  const { long, P, side } = way;
  const look = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) / long; // how long a step along it looks
  const gate = s.gate ? 6.4 / look : 0;
  const parts = gate ? [[2, long / 2 - gate], [long / 2 + gate, long - 2]] : [[2, long - 2]];
  if (s.a.y > s.b.y) parts.reverse(); // from the back to the front
  const draw = ([from, to]) => {
    const wide = to - from;
    const F = way.face(half);
    bar(S, P, from, to, 0, h * 0.2, -half - 0.8, half + 0.8, darker(color, 0.14));
    bar(S, P, from, to, h * 0.2, h, -half, half, color);
    if (way.flat > 0.2) S.blocks((a, t) => F(from + a, t, 0.05), wide, h * 0.2, h, 2.7, 5.4 / look, Math.round(s.a.x + s.b.y));
    if (level === 3 && side > 0 && way.flat > 0.35) for (let i = 0, n = Math.round(wide * look / 11); i < n; i++) { const m = from + ((i + 0.5) / n) * wide; S.put(loft([[0, 2.8], [h * 0.62, 1.5], [h * 0.8, 0.1]].map(([t, e]) => [P(m - 1.4, t, half - 0.4), P(m + 1.4, t, half - 0.4), P(m + 1.4, t, half + e), P(m - 1.4, t, half + e)])), lighter(color, 0.12), 0.42); }
    S.face([P(from, h, -half), P(to, h, -half), P(to, h, half), P(from, h, half)], lighter(pale, 0.16), 0.4);
    for (let a = from + 3; a < to - 1; a += 4.6 / look) S.stroke([P(a, h, -half + 0.3), P(a, h, half - 2)], 0.2, darker(pale, 0.3));
    const curb = () => bar(S, P, from, to, h - 0.2, h + 0.9, -half - 0.3, -half + 0.9, pale, 0.36);
    const count = Math.max(1, Math.round((wide * look) / 5.6)); // merlons; those of a wall that runs towards us stand further apart, or they would hide each other
    const gap = wide / count; const m = Math.min(gap * 0.31, 1.75 / Math.max(0.62, look));
    const teeth = Array.from({ length: count }, (_, i) => from + (i + 0.5) * gap).sort((a, b) => way.nearer(a, 0) - way.nearer(b, 0));
    const spike = (at) => S.spike(P(at, side < 0 ? h + 0.8 : h - 1.4, half), P(at, side < 0 ? h + 1.8 : h - 0.2, half + 5.2), 1.05, STEEL);
    if (side > 0) curb();
    if (level === 3 && side < 0) for (const a of teeth.slice(1)) spike(a - gap / 2);
    bar(S, P, from, to, h - 0.2, h + 2, half - 1.9, half + 0.35, pale, 0.4);
    for (const a of teeth) {
      bar(S, P, a - m, a + m, h + 2, h + 4.4, half - 1.9, half + 0.35, lighter(pale, 0.16), 0.4);
      if (level === 3) bar(S, P, a - m - 0.1, a + m + 0.1, h + 4.4, h + 5, half - 2, half + 0.45, IRON, 0.3);
    }
    if (level === 3 && side > 0) for (const a of teeth.slice(1)) spike(a - gap / 2);
    if (side < 0) curb();
  };
  draw(parts[0]);
  if (gate) { gateway(S, s, level, way); draw(parts[1]); gateway(S, s, level, way, true); }
}

/** A round tower of blocks with its foot at u, 0, z: a fighting floor sunk behind a breastwork that stands out on brackets, and merlons around it. `on` paints what hangs on its wall before the crown covers it, with a place on it as `(a) => (s, t, out)`; `a` is 0 towards us. */
function keep(S, u, z, r, h, color, pale, { seed = 1, teeth = 9, on = null } = {}) {
  const lip = r * 1.19;
  const R = (t) => r * (1 - 0.06 * (t / h));
  S.round(u, 0, z, [[0, r * 1.16], [h * 0.11, r * 1.07]], darker(color, 0.14));
  S.round(u, h * 0.11, z, [[0, r], [h * 0.89, r * 0.94]], color);
  const P = S.around(u, 0, z, R, 0);
  const wide = 2.5 * r;
  S.blocks((s, t) => P(s - wide / 2, t, 0.02), wide, h * 0.11, h, Math.max(2.1, r * 0.36), r * 0.66, seed);
  on?.((a) => S.around(u, 0, z, R, a));
  for (let i = -4; i <= 4; i++) { // its brackets
    const [a, w] = [i * 0.34, r * 0.1 * Math.max(0.35, Math.cos(i * 0.34))];
    const [A, B] = [S.around(u, 0, z, r * 0.95, a), S.around(u, 0, z, lip, a)];
    S.face([A(-w * 0.6, h - r * 0.3), A(w * 0.6, h - r * 0.3), B(w, h + r * 0.1), B(-w, h + r * 0.1)], i > 1 ? darker(pale, 0.34) : i > -2 ? darker(pale, 0.1) : pale, 0.28);
  }
  const top = h + r * 0.56;
  S.round(u, h + r * 0.08, z, [[0, lip * 0.97], [r * 0.08, lip], [r * 0.48, lip]], pale);
  const round = (k, t) => ring(24, k, t).map(([a, b, c]) => [a + u, b, c + z]);
  const hole = poly(round(lip * 0.8, top).map(S.at));
  const floor = top - r * 0.34;
  S.g.save(); S.g.clip(hole); S.g.fillStyle = darker(color, 0.3); S.g.fill(hole); S.face(round(lip * 0.8, floor), '#b57d48', 0.3); S.g.clip(poly(round(lip * 0.8, floor).map(S.at)));
  for (let d = -0.9; d < 1; d += 0.3) S.stroke([[u + d * r, floor, z - lip], [u + d * r, floor, z + lip]], 0.2, '#7d5430');
  S.g.restore();
  S.face(round(lip * 0.8, top), 'rgba(0,0,0,0)', 0.32);
  const merlons = Array.from({ length: teeth }, (_, i) => ((i + 0.5) / teeth) * Math.PI * 2).sort((a, b) => Math.sin(a) - Math.sin(b));
  const merlon = (a) => S.put(loft([-1, 1].map((d) => { const b = a + d * 1.9 / teeth; const q = (k, t) => [u + Math.cos(b) * k, t, z + Math.sin(b) * k]; return [q(lip * 0.79, top), q(lip, top), q(lip, top + r * 0.38), q(lip * 0.79, top + r * 0.38)]; })), lighter(pale, 0.16), 0.36);
  return { top, far: () => merlons.filter((a) => Math.sin(a) < 0).forEach(merlon), near: () => merlons.filter((a) => Math.sin(a) >= 0).forEach(merlon) };
}

// Two towers with the closed gate between them. `front` paints the nearer tower once more, over the wall that ends in it.
function gateway(S, s, level, way, front = false) {
  const color = level === 1 ? '#8d5d38' : STONES[level - 1];
  const h = WALL_TOP[level - 1] / UP;
  const reach = 7.2 * way.long / Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
  const mid = way.long / 2;
  const post = (at) => {
    const [u, , z] = way.P(at, 0);
    if (level === 1) { // three logs bound with iron
      for (const [a, b, r, t] of [[-1.5, -1.2, 1.9, 6.4], [1.6, -0.9, 1.9, 5.6], [0, 1, 2.2, 7.4]]) log(S, u + a, z + b, r, h + t, b > 0 ? TIMBER : '#8d5d38');
      for (const t of [h * 0.3, h * 0.95]) S.round(u, t, z + 1, [[0, 2.35], [0.8, 2.35]], IRON, { n: 12, line: 0.28 });
      return;
    }
    const top = keep(S, u, z, 4.3, h + 5.4, color, PALE[level - 1], { seed: Math.round(at), teeth: 7, on: (P) => S.slit(P(0.1), 0, h * 0.72, 2.6) });
    top.far(); top.near();
  };
  const [back, near] = s.a.y > s.b.y ? [mid + reach, mid - reach] : [mid - reach, mid + reach];
  if (front) { post(near); return; }
  post(back);
  bar(S, way.P, mid - reach, mid + reach, 0, h + 2, -2, 2, level === 1 ? TIMBER : color);
  const F = way.face(2);
  if (way.flat > 0.35) { S.door(F, mid, 7.6, h * 0.86, { color: '#a06a3c', frame: level === 3 ? GOLD : level === 2 ? '#efe5cf' : DARK }); S.stroke([F(mid - 3.4, h * 0.3, 0.2), F(mid + 3.4, h * 0.3, 0.2)], 0.9, IRON); }
  else bar(S, way.P, mid - reach * 0.7, mid + reach * 0.7, h + 2, h + 2.8, -1, 1, level === 3 ? GOLD : IRON, 0.36);
  post(near);
}

function rubble(S, s, level, way) { // what is left of it, still burning
  const color = STONES[level - 1];
  const list = Array.from({ length: Math.round(way.long / 3) }, (_, i) => { const [u, , z] = way.P(4 + hash(i, s.a.y) * (way.long - 8), 0, (hash(s.a.y, i) - 0.5) * 11); return [u, z, i]; }).sort((a, b) => a[1] - b[1]);
  S.g.fillStyle = 'rgba(40,24,24,.34)';
  for (const [u, z] of list) { const [x, y] = S.at([u, 0, z]); S.g.fill(ellipse(x + 0.6, y + 0.8, 4.2, 2.2)); }
  for (const [u, z, i] of list) {
    if (level > 1) { if (i % 3) S.rock(u, 0, z, 1.5 + hash(i, 5) * 1.3, 1.6 + hash(i, 6) * 2, color, i, { n: 6 }); else S.box(u, 0, z, 3, 2.4, 2.6, lighter(color, 0.12), { line: 0.42 }); continue; }
    const a = hash(i, 3) * 3.1;
    S.pole([u - Math.cos(a) * 3, 0.9, z - Math.sin(a) * 3], [u + Math.cos(a) * 3, 1 + hash(i, 4) * 2.6, z + Math.sin(a) * 3], 1.1, i % 3 ? TIMBER : DARK, { line: 0.4 });
  }
  for (const [u, z, i] of list) if (i % 7 === 2) S.fire(u, 1, z, 0.55);
}

/** A unit `kind` standing on a section, facing the field. Their banner is drawn apart, so that no tower hides it. */
export function garrison(g, s, kind, level, form) {
  const n = 2 + Math.min(level, 3);
  const top = WALL_TOP[(s.level ?? 1) - 1];
  const places = steps(s, 1, 8);
  const side = outward(s)[0] > 0.1 ? 1 : -1;
  const at = Array.from({ length: n }, (_, j) => places[Math.round((j / (n - 1)) * (places.length - 1))]).filter(({ t }) => !s.gate || Math.abs(t - 0.5) >= 0.3);
  for (const { x, y } of at) {
    g.save();
    g.translate(x + 0.6, y - top + 0.4);
    g.scale(side * 1.25, 1.25);
    defender(g, kind, level, form);
    g.restore();
  }
}
/** Where the banner of a section hangs: near its middle, but clear of the tower at its nearer end. */
export function bannerAt(s) {
  const top = WALL_TOP[(s.level ?? 1) - 1];
  const hidden = ({ x, y }) => Math.max(0, ...[s.a, s.b].map((e) => (e.y > y && Math.abs(e.x - x) < 15 ? y - top - 5 - (e.y - 38) : 0)));
  const { x, y } = steps(s, 1, 8).map((p) => ({ ...p, bad: hidden(p) + Math.abs(p.t - 0.5) * 8 })).reduce((best, p) => (p.bad < best.bad ? p : best));
  const aside = Math.abs(s.b.x - s.a.x) > Math.abs(s.b.y - s.a.y) ? 1.6 : 9; // on the town side where the wall runs down, so that it doesn't look like the flag of the tower behind it
  return { x: x - (outward(s)[0] > 0.1 ? aside : -aside), y };
}
const cloak = () => worn('#3f7fd8');
/** The banner of a unit `kind`, hung from a crossbar. A wall without one has nobody on it. */
export function banner(g, x, y, kind, level, form) {
  const color = cloak();
  line(g, [[x, y + 1], [x, y - 18]], 1.7); line(g, [[x, y + 1], [x, y - 18]], 0.8, '#c08a50');
  ink(g, ellipse(x, y - 18.6, 1.1), GOLD, 0.35);
  cel(g, shape([x - 3.8, y - 16.6], [x + 3.8, y - 16.6], [x + 3.8, y - 8], [x, y - 5.4], [x - 3.8, y - 8]), color, 0.8, 0.45);
  ink(g, shape([x - 3.8, y - 9.4], [x, y - 6.8], [x + 3.8, y - 9.4], [x + 3.8, y - 7.8], [x, y - 5.2], [x - 3.8, y - 7.8]), scarfOf(level, form), 0.4);
  line(g, [[x - 4.4, y - 16.8], [x + 4.4, y - 16.8]], 1.6); line(g, [[x - 4.4, y - 16.8], [x + 4.4, y - 16.8]], 0.7, GOLD);
  g.save(); g.translate(x, y - 11.6); SIGNS[kind](g, kingdom === 'white' ? '#4a4654' : '#fff6dc'); g.restore();
}

/** Iron points along the outer face of a section, once the masons have put them there. */
export function thorns(g, s, level = 1) {
  const way = along(s);
  raise(g, (S) => {
    const n = Math.round((way.long - 12) / (way.flat > 0.85 ? 4 : 9)); // those of a slanting wall would lie on top of each other
    const list = Array.from({ length: n + 1 }, (_, i) => 6 + (i / n) * (way.long - 12)).filter((at) => !s.gate || Math.abs(at / way.long - 0.5) > 0.2).sort((a, b) => way.nearer(a, 0) - way.nearer(b, 0));
    const low = way.side < 0 ? WALL_TOP[level - 1] / UP - 1 : 2.4; // behind a wall that we see from the town only their tips stick out
    for (const at of list) S.spike(way.P(at, low, 3), way.P(at, low + 1.2, way.flat > 0.85 ? 9.4 : 8), 1.3, '#dfe6ef');
  }, { ground: null, yaw: 0, y: 0, shadow: null });
}

// The towers at the ends of a wall. `look` is where the town lies from there, 0 towards us and then to the right, like the yaw of a building: on that side they have their door, and arrow slits on the others.
/** That of a tower at x, y. */
export const townward = (x, y) => { const c = CORES.reduce((best, o) => (Math.hypot(o.x - x, o.y - y) < Math.hypot(best.x - x, best.y - y) ? o : best)); return Math.atan2(c.x - x, (c.y - y) / DEEP); };
const END = { r: 8, h: 23 };
/** A free place on a corner of the wall: a low bastion of the same stone, `level` that of the wall beside it. Its floor is level with the free places elsewhere. */
export function bastion(g, level) {
  const [color, pale] = [STONES[Math.max(1, level - 1)], PALE[Math.max(1, level - 1)]];
  raise(g, (S) => { const top = keep(S, 0, 0, 9.4, 5.6, color, pale, { seed: level, teeth: 11 }); top.far(); top.near(); }, { ground: null, yaw: 0, y: 2.4, shadow: null });
}
/** What of it wears the color of the kingdom is a picture of its own: `cornerFlag`. */
export function cornerWall(g, x, y, look = 0.5, cast = true) {
  raise(g, (S) => {
    const top = keep(S, 0, 0, END.r, END.h, STONES[1], PALE[1], { seed: Math.round(look * 9), on: (P) => {
      if (Math.cos(look) > 0.2) { S.door(P(look), 0, 3.8, 6, { frame: PALE[1] }); S.slit(P(look), 0, END.h * 0.56, 2.8); }
      for (const a of [-1, -0.35, 0.35, 1]) if (Math.abs(a - Math.atan2(Math.sin(look), Math.cos(look))) > 0.75 && Math.abs(a - clothAt(look)) > 0.5) S.slit(P(a), 0, END.h * (a > 0 ? 0.36 : 0.52), 2.8);
    } });
    top.far(); top.near();
  }, { ground: null, yaw: 0, x, y: y + 2, shadow: cast ? undefined : null });
}
const clothAt = (look) => { const a = Math.atan2(Math.sin(look), Math.cos(look)); return Math.cos(a) < 0.2 ? 0 : a > 0 ? a - 1.05 : a + 1.05; }; // beside the door, where we see it
/** The flag and the cloth of such a tower: also drawn over the map, in the color of the kingdom. */
export function cornerFlag(g, x, y, look = 0.5, cloth = worn('#4b8cf2')) {
  raise(g, (S) => {
    S.banner(S.around(0, 0, 0, END.r * 0.98, clothAt(look)), 0, END.h - 2.8, 3.8, 8, cloth);
    S.flag(0, END.h + 5.4, 0, 9.4, cloth);
  }, { ground: null, yaw: 0, x, y: y + 2, shadow: null });
}

/** The soul crystal in the middle of the town. */
export function core(g) {
  raise(g, (S) => {
    S.round(0, 0, 0, [[0, 15.4], [2.6, 14.8]], '#b3a6bf', { n: 8, facets: true });
    S.round(0, 2.6, 0, [[0, 12], [2.6, 11.4]], '#9b8db0', { n: 8, facets: true });
    const P = S.facing(0, 0, 0);
    for (const s of [-1, 1]) { const [u, , z] = P(s * 13, 0, 1); S.round(u, 0, z, [[0, 2.6], [1.4, 2.6], [2, 1.9], [7.4, 1.6], [8.2, 2.7], [9.6, 2.9]], '#b3a6bf', { n: 12 }); S.fire(u, 9.6, z, 0.72); }
    S.round(0, 5.2, 0, [[0, 8], [2.6, 7.4]], '#75649a', { n: 8, facets: true });
    S.face(ring(8, 6.2, 7.85, 6.2, Math.PI / 8), '#d8a6ff', 0.4);
    const C = (s, t, o = 0) => P(s, t, 11.8 + o); // the cloth of the kingdom, over the steps
    const cloth = worn('#4b8cf2');
    S.face([C(-3.2, 5.4), C(3.2, 5.4), C(3.2, 0.6, 3), C(0, -1, 3.6), C(-3.2, 0.6, 3)], cloth, 0.45);
    S.face([C(0.9, 5.2), C(3.2, 5.2), C(3.2, 0.6, 3), C(0.9, -0.5, 3.4)], darker(cloth, 0.22), 0);
    S.stroke([C(-3.9, 5.5), C(3.9, 5.5)], 1.6); S.stroke([C(-3.9, 5.5), C(3.9, 5.5)], 0.9, GOLD);
    S.glow(0, 18, 0, 17, '190,90,255', 0.75);
    S.crystal(-3.6, 7.4, -2.6, 2.6, 13, '#a552ee', -4); S.crystal(4, 7.4, -2, 2.5, 11, '#a552ee', 4.4);
    S.crystal(0, 7.4, 0, 4.6, 22.6, '#b566fa', 0);
    S.crystal(-4, 7.4, 2, 2, 7.4, '#c98aff', -2.6); S.crystal(3.4, 7.4, 3, 1.9, 6.6, '#c98aff', 2);
  }, { ground: null, y: 4.6 });
}
