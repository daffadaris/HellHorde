// Makes the land of the big map out of a seed: continents, the road with its 22 places, countries, rivers, mountains, woods.
// Run `node art/world.js <seed>` to write js/world.js; the game only loads that file.
// Everything is a function of the seed, so the same seed always gives the same land. Units are those of js/realm.js.
import { hash, fbm } from '../js/paint.js';
import { TILES, around as beside, middle, path, pieces, tileAt } from '../js/tiles.js';

const BOX = { x0: -200, y0: -200, x1: 1160, y1: 740 }; // LAND and EDGE around it, as in js/realm.js
const STEP = 4;
const [GW, GH] = [(BOX.x1 - BOX.x0) / STEP + 1, (BOX.y1 - BOX.y0) / STEP + 1];
// The road has 22 places: one at the front of each of the seven landmarks, and 21 steps from the first to the last. The three longest legs take four steps, the others three.
const APART = 50; // units between two places at least
// The landmarks: how far to the sides and up or down nothing else may stand. The harbor (2) lies in the sea, the Mouth (5) breathes a river.
const ROOMS = [[45, 31], [43, 27], [39, 30], [53, 30], [70, 27], [68, 54], [38, 39]];
const [HARBOR, MOUTH, FIRE, HOME] = [2, 5, 6, 7];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const curve = (pts) => pts.slice(0, -1).flatMap((b, i) => { // as in js/realm.js: ten steps from each point to the next
  const [a, c, d] = [pts[Math.max(0, i - 1)], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
  return Array.from({ length: 10 }, (_, n) => { const t = n / 10; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); });
}).concat([pts.at(-1).slice(0, 2)]);
const alongside = (pts, gap) => { // the same line with a point every `gap` units or so
  const total = pts.slice(1).reduce((sum, p, i) => sum + far(p, pts[i]), 0);
  return at(pts, Array.from({ length: Math.max(1, Math.round(total / gap)) + 1 }, (_, i, all) => (i / (Math.max(1, Math.round(total / gap)))) * total));
};
const length = (pts) => pts.slice(1).reduce((sum, p, i) => sum + far(p, pts[i]), 0);
function at(pts, stops) { // the points that lie so far along the line
  let [i, gone] = [1, 0];
  return stops.map((s) => {
    while (i < pts.length - 1 && gone + far(pts[i], pts[i - 1]) < s) { gone += far(pts[i], pts[i - 1]); i++; }
    const t = clamp((s - gone) / (far(pts[i], pts[i - 1]) || 1), 0, 1);
    return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)];
  });
}
const toPolygon = (poly, x, y) => { // distance to the edge, positive inside
  let [best, inside] = [1e9, false];
  poly.forEach(([bx, by], i) => {
    const [ax, ay] = poly.at(i - 1);
    const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside ? best : -best;
};

// ---------- fields: one number for every point of a grid ----------

const field = (value) => { const v = new Float32Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) v[j * GW + i] = value(BOX.x0 + i * STEP, BOX.y0 + j * STEP); return look(v); };
const look = (v) => Object.assign((x, y) => { // between the points of the grid
  const [u, w] = [clamp((x - BOX.x0) / STEP, 0, GW - 1.001), clamp((y - BOX.y0) / STEP, 0, GH - 1.001)];
  const [i, j] = [Math.floor(u), Math.floor(w)];
  const k = j * GW + i;
  return lerp(lerp(v[k], v[k + 1], u - i), lerp(v[k + GW], v[k + GW + 1], u - i), w - j);
}, { v });
/** Distance to the nearest point of the grid for which `hit(k)` holds (two passes with steps of 1 and 1.4). */
function distance(hit) {
  const d = Float32Array.from({ length: GW * GH }, (_, k) => (hit(k) ? 0 : 1e6));
  const pass = (from, to, by, near) => { for (let k = from; k !== to; k += by) for (const [n, c] of near) { const q = k + n; if (q >= 0 && q < d.length && Math.abs((q % GW) - (k % GW)) < 2 && d[q] + c < d[k]) d[k] = d[q] + c; } };
  const [s, z] = [STEP, STEP * Math.SQRT2];
  pass(0, d.length, 1, [[-1, s], [-GW, s], [-GW - 1, z], [-GW + 1, z]]);
  pass(d.length - 1, -1, -1, [[1, s], [GW, s], [GW + 1, z], [GW - 1, z]]);
  return look(d);
}
const cell = (x, y) => clamp(Math.round((y - BOX.y0) / STEP), 0, GH - 1) * GW + clamp(Math.round((x - BOX.x0) / STEP), 0, GW - 1);
const toLines = (lines) => { const hit = new Set(lines.flatMap((l) => (l.length > 1 ? alongside(l, 3) : l)).map(([x, y]) => cell(x, y))); return distance((k) => hit.has(k)); };

/** The cheapest ways from a to everywhere, over cells of 8 units. `cost(x, y)` per unit, Infinity where there is no way. Returns the way to b, which may be a test for a point: then to the cheapest that passes. */
function ways(a, cost) {
  const [w, h, s] = [120, 68, 8];
  const id = ([x, y]) => clamp(Math.floor(y / s), 0, h - 1) * w + clamp(Math.floor(x / s), 0, w - 1);
  const spot = (k) => [(k % w) * s + s / 2, Math.floor(k / w) * s + s / 2];
  const price = Float32Array.from({ length: w * h }, (_, k) => cost(...spot(k)));
  const [best, from] = [new Float32Array(w * h).fill(Infinity), new Int32Array(w * h).fill(-1)];
  let ring = [id(a)];
  best[ring[0]] = 0;
  while (ring.length) { // again and again over the cells that got cheaper
    const next = new Set();
    for (const k of ring) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const [i, j] = [(k % w) + u, Math.floor(k / w) + v];
      if (i < 0 || j < 0 || i >= w || j >= h) continue;
      const q = j * w + i;
      const d = best[k] + price[q] * s * Math.hypot(u, v);
      if (d < best[q] - 1e-3) { best[q] = d; from[q] = k; next.add(q); }
    }
    ring = [...next];
  }
  return Object.assign((b) => {
    let k = -1;
    if (typeof b === 'function') { for (let q = 0; q < best.length; q++) if (best[q] < (best[k] ?? Infinity) && b(...spot(q))) k = q; } else k = id(b);
    if (k < 0 || best[k] === Infinity) return null;
    const cells = [];
    const end = typeof b === 'function' ? spot(k) : b;
    const price = best[k];
    for (k = from[k]; k >= 0 && from[k] >= 0; k = from[k]) cells.unshift(spot(k));
    return Object.assign([a, ...cells, end], { price });
  }, { price: (p) => best[id(p)] });
}

// ---------- the land ----------

/** Seven landmarks thrown down at random and pushed apart until each has room, the best of many throws. */
function scatter(dice, groups) {
  let best = null;
  const apart = (i, j) => (groups.some((g) => g.includes(i) && g.includes(j)) ? 0 : 40); // a strait
  for (let n = 0; n < 260; n++) {
    const p = ROOMS.map(([a, b]) => [lerp(a + 20, 940 - a, dice()), lerp(b + 60, 470 - b, dice())]);
    for (let turn = 0; turn < 160; turn++) for (let i = 0; i < 7; i++) for (let j = 0; j < i; j++) {
      const [rx, ry] = [ROOMS[i][0] + ROOMS[j][0] + 34 + apart(i, j), ROOMS[i][1] + ROOMS[j][1] + 38 + apart(i, j)];
      const [dx, dy] = [(p[j][0] - p[i][0]) / rx, (p[j][1] - p[i][1]) / ry];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= 1) continue;
      for (const [q, s] of [[i, -1], [j, 1]]) { p[q] = [p[q][0] + ((s * dx * (1 - d)) / d) * rx * 0.3, p[q][1] + ((s * dy * (1 - d)) / d) * ry * 0.3]; }
      for (const q of [i, j]) { const [a, b] = ROOMS[q]; p[q] = [clamp(p[q][0], a + 16, 944 - a), clamp(p[q][1], Math.max(b + 12, q === MOUTH ? 166 : 88), (q === HARBOR ? 440 : 476) - b)]; }
    }
    const tight = p.reduce((sum, a, i) => sum + p.slice(0, i).reduce((s, b, j) => s + Math.max(0, 1 - Math.hypot((a[0] - b[0]) / (ROOMS[i][0] + ROOMS[j][0] + 34), (a[1] - b[1]) / (ROOMS[i][1] + ROOMS[j][1] + 38))), 0), 0);
    const corner = p.reduce((s, [x, y], i) => s + (x + ROOMS[i][0] > 810 && y + ROOMS[i][1] > 470 ? 1 : 0), 0); // the button of the tech tree
    const legs = p.slice(1).map((b, i) => [p[i], b]);
    const stride = legs.reduce((s, [a, b]) => s + Math.max(0, 215 - far(a, b)) * 2 + Math.max(0, far(a, b) - 300), 0); // room for three or four places on every leg
    const tangle = legs.reduce((s, [a, b], i) => s + p.reduce((t, q, j) => t + (j === i || j === i + 1 ? 0 : Math.max(0, 95 - Math.min(...[0.2, 0.35, 0.5, 0.65, 0.8].map((u) => far(q, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]))))), 0), 0); // no leg past another landmark
    const score = tight * 4000 + corner * 300 + stride + tangle * 3;
    if (!best || score < best.score) best = { score, p, tight };
  }
  return best.tight < 0.12 ? best.p : null;
}

export function makeWorld(seed) {
  let thrown = 0;
  const dice = () => hash(++thrown, seed * 7919 + 17); // the only source of chance besides `n` below
  const n = (x, y, size, salt = 0) => fbm(x + seed * 613 + salt * 97, y + salt * 311, size) - 0.5;
  let marks, front, legs, places;
  const no = (why) => ({ seed, why, marks, front, legs, places });

  // 1. Where the landmarks stand, and the continents under them.
  const groups = [[[2, 3, 4, 5], [0, 1], [6]], [[1, 2, 3, 4], [5, 6], [0]], [[3, 4, 5, 6], [0, 1], [2]], [[0, 1, 2, 3], [5, 6], [4]], [[1, 2, 3, 4, 5], [0], [6]], [[2, 3, 4, 5, 6], [0], [1]]][Math.floor(dice() * 6)]; // the landmarks of the big continent, then those of two smaller lands
  marks = scatter(dice, groups);
  if (!marks) return no('no room for the landmarks');
  const s = marks[0][0] > 480 ? 1 : -1; // the free land lies past the edge of the picture, beside the first landmark
  const home = [[0, 0], [50, -60], [50, 50]].map(([x, y]) => [480 + s * (535 + x), marks[0][1] + y]);
  const inRoom = (i, x, y, more = 0) => Math.hypot((x - marks[i][0]) / (ROOMS[i][0] + more), (y - marks[i][1]) / (ROOMS[i][1] + more)) < 1;
  const plan = field((x, y) => { // the continents before the road is known
    const [u, v] = [x + n(x, y, 120, 30) * 130, y + n(x, y, 120, 31) * 130]; // bends everything, for gulfs and headlands
    const near = groups.map((g) => Math.min(...g.map((i) => (Math.hypot((u - marks[i][0]) / ROOMS[i][0], (v - marks[i][1]) / ROOMS[i][1]) - 1) * ROOMS[i][1]),
      ...g.flatMap((i, k) => g.slice(0, k).flatMap((j) => (far(marks[i], marks[j]) > 420 ? [] : [0.25, 0.5, 0.75].map((t) => far([u, v], [lerp(marks[j][0], marks[i][0], t), lerp(marks[j][1], marks[i][1], t)]) - 52)))))); // everything between them is land too, so that it is one mass
    near.push(Math.min(...home.map((p) => far(p, [u, v]) - 34)));
    near[0] -= 16; // the continent reaches further than the rest
    const [a, b] = [...near].sort((p, q) => p - q);
    return Math.min(44 + n(x, y, 150, 32) * 130 - a, (b - a) / 2 - 24) - Math.max(0, 46 - y, y - 494) * 0.8 - Math.max(0, Math.min(34 - x, x + 60), Math.min(x - 926, 1020 - x)) * 0.6;
  });
  // The crust is broken into plates that drift. Where two push together the ground folds up: those lines are the mountain ranges.
  const plates = Array.from({ length: 14 }, () => { const a = dice() * Math.PI * 2; return [lerp(-120, 1080, dice()), lerp(-80, 620, dice()), Math.cos(a), Math.sin(a)]; });
  const spine = field((x, y) => { // distance to the nearest fold
    const p = [x + n(x, y, 90, 33) * 90, y + n(x, y, 90, 34) * 90];
    let [a, b] = [null, null]; // the two nearest plates
    for (const q of plates) if (!a || far(q, p) < far(a, p)) [a, b] = [q, a]; else if (!b || far(q, p) < far(b, p)) b = q;
    const gap = far(a, b);
    const push = ((a[2] - b[2]) * (b[0] - a[0]) + (a[3] - b[3]) * (b[1] - a[1])) / gap;
    return push > 0.3 ? (far(b, p) ** 2 - far(a, p) ** 2) / (2 * gap) : 99;
  });

  // 2. The road: from landmark to landmark, over land where it can, with room for the places between.
  front = [];
  marks.forEach((m, i) => { // the side of a landmark its battle stands on: far enough from the last one for the places between
    const sides = Array.from({ length: 24 }, (_, k) => (k / 24) * Math.PI * 2).filter((a) => (i === HARBOR ? Math.sin(a) < -0.45 : Math.sin(a) > -0.3));
    const [a, b] = ROOMS[i];
    const last = front[i - 1];
    const spots = sides.map((t) => [m[0] + Math.cos(t) * (a + 17), m[1] + Math.sin(t) * (b + 17)]).filter((p) => p[0] > 44 && p[0] < 916 && p[1] > 104 && p[1] < 474 && (p[0] < 800 || p[1] < 440) && marks.every((_, j) => j === i || !inRoom(j, ...p, 14)) && front.every((q) => q && far(p, q) > 80));
    const cost = (p) => (last ? Math.max(0, 140 - far(p, last)) * 2 + Math.max(0, far(p, last) - 190) : 0) + (marks[i + 1] ? far(p, marks[i + 1]) * 0.5 : 0) - Math.min(20, plan(...p)) * 5;
    front.push(spots.sort((p, q) => cost(p) - cost(q))[0]);
  });
  if (front.some((p) => !p)) return no('a landmark has no front');
  legs = [];
  const stood = [front[0]]; // the places so far
  const rough = field((x, y) => 1 + Math.max(0, n(x, y, 50, 1)) * 5 + (plan(x, y) < 0 ? 2.6 : plan(x, y) < 12 ? 0.8 : 0) + (y < 100 || y > 470 || x < 34 || x > 926 || (x > 810 && y > 440) ? 4 : 0));
  for (let i = 0; i < 6; i++) {
    const taken = legs.length ? toLines(legs) : () => 1e6;
    const cost = (x, y) => (marks.some((_, j) => inRoom(j, x, y, 9)) || y < 72 || y > 486 ? Infinity : rough(x, y) + (taken(x, y) < 40 && far([x, y], front[i]) > 44 ? 9 : 0) + front.reduce((s, p, j) => s + (j > i + 1 && far(p, [x, y]) < 44 ? 8 : 0), 0));
    const need = APART * 3;
    const [a, b] = [front[i], front[i + 1]];
    const [out, back] = [ways(a, cost), ways(b, cost)];
    const soften = (leg) => [a, ...leg.slice(1, -1).map((_, k) => [0, 1].map((c) => { const part = leg.slice(Math.max(0, k - 1), k + 4); return part.reduce((s, q) => s + q[c], 0) / part.length; })), b];
    const steps = (l) => { const many = l < APART * 4 ? 3 : 4; return Array.from({ length: many + 1 }, (_, k) => (k / many) * l); };
    const fits = (leg) => { // long enough, and nowhere beside itself
      const l = length(leg);
      if (l < need || l > need * 3.4) return false;
      const all = [...stood, ...at(leg, steps(l)).slice(1)];
      if (all.some((p, k) => all.some((q, m) => m < k && far(p, q) < 45))) return false;
      return !leg.some((p, k) => leg.some((q, m) => m > k + 9 && far(p, q) < 34));
    };
    const straight = out(b);
    if (!straight) return no(`no road from ${i}`);
    let leg = fits(soften(straight)) ? soften(straight) : null;
    if (!leg) { // too short for its places: around by somewhere else
      let least = Infinity;
      for (let y = 100; y < 480; y += 14) for (let x = 40; x < 930; x += 14) {
        const direct = far([x, y], a) + far([x, y], b);
        if (direct > need * 1.6 || direct < need * 0.7) continue;
        if (!(out.price([x, y]) + back.price([x, y]) < least)) continue;
        const [p, q] = [out([x, y]), back([x, y])];
        const all = soften([...p, ...[...q].reverse().slice(1)]);
        if (fits(all)) [least, leg] = [p.price + q.price, all];
      }
    }
    if (!leg) return no(`the road from ${i} is too short`);
    legs.push(leg);
    stood.push(...at(leg, steps(length(leg))).slice(1));
  }
  const longest = legs.map((l, i) => [length(l), i]).sort((p, q) => q[0] - p[0]);
  if (longest[2][0] < APART * 4) return no('the road is too short for 22 places');
  const PLACES = legs.map((_, i) => (longest.findIndex((l) => l[1] === i) < 3 ? 4 : 3));
  // Two legs leave the land: their last two places before the next landmark stand on islands, with bridges between.
  const abroad = (i) => !groups.some((g) => g.includes(i) && g.includes(i + 1)); // the leg leads to another land
  const isle = (x, y) => n(x, y, 74, 4) * 210 - 26; // where islands rise by themselves
  const [hx, hy] = marks[HARBOR];
  const dryStops = legs.flatMap((leg, i) => at(leg, Array.from({ length: PLACES[i] }, (_, k) => (k / PLACES[i]) * length(leg)))).concat([front[6]]);
  const toDry = toLines(legs); // the road before it takes to the sea: its ground stays, so the lands keep their shape
  const hops = legs.map((leg, i) => {
    const stops = at(leg, Array.from({ length: PLACES[i] + 1 }, (_, k) => (k / PLACES[i]) * length(leg)));
    const [from, to] = [stops.at(-4), stops.at(-1)];
    const others = legs.flatMap((l, j) => (j === i ? [] : alongside(l, 12))).concat(alongside(leg, 12).slice(0, Math.round((length(leg) * (PLACES[i] - 3)) / PLACES[i] / 12) + 1));
    const free = ([x, y], gap) => others.every((q) => far(q, [x, y]) > gap || far(q, from) < 34 || far(q, to) < 34) && marks.every((_, j) => !inRoom(j, x, y, 12));
    const spots = [];
    for (let y = 98; y < 466; y += 9) for (let x = 48; x < 914; x += 9) if (plan(x, y) < -44 && toDry(x, y) > 60 && !(x > 800 && y > 430) && !(Math.abs(x - hx) < 50 && Math.abs(y - hy) < 90) && far([x, y], from) > 58 && far([x, y], to) > 58 && free([x, y], 48)) spots.push([x, y]);
    let best = null;
    for (const p of spots) if (far(p, from) < 142) for (const q of spots) {
      const steps = [far(from, p), far(p, q), far(q, to)];
      if (steps[1] < 62 || Math.max(...steps) > 142) continue;
      const score = steps.reduce((sum, d) => sum + d + Math.abs(d - 95), 0) - clamp(isle(...p), -20, 20) - clamp(isle(...q), -20, 20);
      if (best && score >= best.score) continue;
      if ([[from, p], [p, q], [q, to]].every(([a, b]) => [0.25, 0.5, 0.75].every((t) => free([lerp(a[0], b[0], t), lerp(a[1], b[1], t)], 24)))) best = { score, i, stops: [...stops.slice(0, -3), p, q, to] };
    }
    return best;
  }).filter(Boolean).sort((p, q) => abroad(q.i) - abroad(p.i) || p.score - q.score).slice(0, 2);
  const isles = hops.flatMap((hop) => hop.stops.slice(-3, -1));
  const wayPoints = legs.flatMap((leg, i) => { // a place, then one or more bends, then a place
    const hop = hops.find((h) => h.i === i);
    if (hop) { // the old way up to the last place on land, then from island to island in light bows
      const whole = PLACES[i] - 3; // steps that stay as they were
      const old = Array.from({ length: whole * 3 }, (_, k) => [...at(leg, [(k / 3 / PLACES[i]) * length(leg)])[0], ...(k % 3 ? [] : [1])]);
      const over = hop.stops.slice(-4, -1).flatMap((a, k) => { const b = hop.stops.slice(-3)[k]; const bow = (k % 2 ? -1 : 1) * 0.07; return [[...a, 1], ...[1 / 3, 2 / 3].map((t) => [lerp(a[0], b[0], t) - (b[1] - a[1]) * bow, lerp(a[1], b[1], t) + (b[0] - a[0]) * bow])]; });
      legs[i] = [...old, ...over, hop.stops.at(-1)].map(([x, y]) => [x, y]);
      return [...old, ...over];
    }
    const bends = Math.max(2, Math.round(length(leg) / PLACES[i] / 24));
    const stops = Array.from({ length: PLACES[i] * bends }, (_, k) => (k / (PLACES[i] * bends)) * length(leg));
    return at(leg, stops).map((p, k) => (k % bends ? p : [...p, 1]));
  }).concat([[...front[6], 1]]).map(([x, y, stop]) => [Math.round(x), Math.round(y), ...(stop ? [1] : [])]);
  const way = curve(wayPoints);
  places = wayPoints.filter((p) => p[2]);
  for (let i = 0; i < places.length; i++) for (let j = 0; j < i; j++) if (far(places[i], places[j]) < 43) return no(`places ${j + 1} and ${i + 1} are too close`);
  if (way.some(([x, y]) => marks.some((_, j) => inRoom(j, x, y, 1)))) return no('the road runs through a landmark');
  if (places.some(([x, y]) => y < 92 || y > 478 || x < 38 || x > 922 || (x > 815 && y > 462))) return no('a place lies under a button');
  const toWay = toLines([way]);

  // 3. The coast: the plan with ragged edges, and firm ground wherever something stands.
  const rag = (x, y) => n(x, y, 62, 2) * 58 + n(x, y, 17, 3) * 17;
  const land = field((x, y) => {
    const e = rag(x, y);
    let v = plan(x, y) + e;
    for (const p of dryStops) v = Math.max(v, 31 - far(p, [x, y]) + e * 0.35);
    for (const p of isles) v = Math.max(v, 32 - Math.hypot(p[0] - x, (p[1] - y) * 1.15) + e * 0.6);
    marks.forEach(([mx, my], i) => { if (i !== HARBOR) v = Math.max(v, (1.2 - Math.hypot((x - mx) / ROOMS[i][0], (y - my - 4) / ROOMS[i][1])) * ROOMS[i][1] + e * 0.3); });
    if (plan(x, y) > -14) v = Math.max(v, 17 - Math.min(toDry(x, y), toWay(x, y)) + e * 0.2);
    if (plan(x, y) < -24 && toWay(x, y) > 30) v = Math.max(v, Math.min(isle(x, y) + n(x, y, 17, 3) * 17, -plan(x, y) - 24)); // islands of all sizes
    // the bay of the harbor, open to the south
    const bay = Math.max((1 - Math.hypot((x - hx) / 49, (y - hy - 3) / 34)) * 34, y > hy ? 46 - Math.abs(x - hx - n(x, y, 60, 5) * 40) - Math.max(0, y - hy - 110) : -99);
    const kept = Math.min(...marks.map(([mx, my], i) => (i === HARBOR ? 99 : (Math.hypot((x - mx) / (ROOMS[i][0] * 1.12), (y - my) / (ROOMS[i][1] * 1.12)) - 1) * 50)), ...places.map((p) => far(p, [x, y]) - 22));
    for (const p of isles) if (places.every((q) => far(q, [x, y]) > 25)) v = Math.min(v, Math.abs(Math.hypot(p[0] - x, (p[1] - y) * 1.15) + e * 0.3 - 47) - 9); // water all around, so that it stays an island
    return Math.min(v, -Math.min(bay + e * 0.25, kept));
  });
  const toSea = distance((k) => land.v[k] <= 0);
  const wet = places.findIndex((p) => toSea(...p) < 9);
  if (wet >= 0) return no(`place ${wet + 1} lies in the sea`);

  // 4. Heights: up from the coast (after Amit Patel), highest where neither road nor landmark lies, so ranges form there and the road keeps to the valleys.
  const toMark = (x, y) => Math.min(...marks.map(([mx, my], i) => (Math.hypot((x - mx) / ROOMS[i][0], (y - my) / ROOMS[i][1]) - 1) * Math.min(...ROOMS[i])));
  const placeGap = toLines(places.map((p) => [p]));
  const height = field((x, y) => {
    if (land(x, y) <= 0) return 0;
    const lonely = Math.min(toSea(x, y), toWay(x, y), toMark(x, y));
    const e = clamp(toSea(x, y) / 90, 0, 1);
    return (1 - (1 - e) ** 2) * 0.4 + clamp(lonely / 46, 0, 1) * 0.5 + clamp(1 - spine(x, y) / 40, 0, 1) * 0.3 + n(x, y, 38, 8) * 0.4
      + clamp(1 - placeGap(x, y) / 30, 0, 1) * 0.7 + clamp(1 - toWay(x, y) / 13, 0, 1) * 0.12 + (toMark(x, y) < 3 ? 1.2 : 0) + 0.05;
  });

  // 5. Rivers: rain falls everywhere and runs downhill; where enough has gathered there is a river (after Martin O'Leary).
  const { down, flux } = drain(height.v, land.v);
  const rivers = [];
  const wetted = new Set();
  const follow = (k) => { const run = []; for (; k >= 0; k = down[k]) { run.push(k); if (land.v[k] <= -6 || wetted.has(k)) break; } return run; };
  const spotOf = (k) => [BOX.x0 + (k % GW) * STEP, BOX.y0 + Math.floor(k / GW) * STEP];
  const pour = (run, w0, w1, head) => {
    for (const k of run) for (const d of [-1, 0, 1]) for (const e of [-GW, 0, GW]) wetted.add(k + d + e);
    let pts = run.map(spotOf);
    for (let i = 0; i < 6; i++) pts = pts.map((p, k) => (k && k < pts.length - 1 ? [0, 1].map((c) => (pts[k - 1][c] + p[c] * 2 + pts[k + 1][c]) / 4) : p));
    pts = curve([...head, ...alongside(pts, 22)]);
    rivers.push(pts.map(([x, y], k) => [x, y, lerp(w0, w1, Math.sqrt(k / pts.length))])); // wider with the root of the water in it
  };
  for (const [i, dx, dy, w0, w1] of [[MOUTH, 0, 14, 6.5, 10], [1, -10, 20, 2.6, 5.6]]) {
    const [x, y] = [marks[i][0] + dx, marks[i][1] + ROOMS[i][1] + 6];
    let start = -1; // the lowest ground before the landmark
    for (let u = -48; u <= 48; u += STEP) { const k = cell(x + u, y + 4); if (land.v[k] > 0 && (start < 0 || height.v[k] + Math.abs(u) * 0.012 < height.v[start] + Math.abs(spotOf(start)[0] - x) * 0.012)) start = k; }
    const run = start < 0 ? [] : follow(start);
    if (run.length < 4) return no('a river has no way to the sea');
    pour(run, w0, w1, [[marks[i][0] + dx, marks[i][1] + dy]]);
  }
  const heads = [...flux.keys()].filter((k) => land.v[k] > 0 && height.v[k] > 0.62 && toMark(...spotOf(k)) > 10 && toWay(...spotOf(k)) > 18).sort((p, q) => flux[q] - flux[p]);
  for (const k of heads) {
    if (rivers.length > 6) break;
    const [x, y] = spotOf(k);
    if (y < 40 || y > 500 || rivers.some((r) => r.some((p) => far(p, [x, y]) < 60))) continue;
    const run = follow(k);
    if (run.length < 15) continue;
    pour(run, 0.3, wetted.has(run.at(-1)) && land.v[run.at(-1)] > 0 ? 2.2 : 3.8, []);
  }
  for (let i = rivers.length - 1; i > 1; i--) { // one that ends where another springs is the same river
    const j = rivers.findIndex((r) => r[0][2] < 1 && r !== rivers[i] && far(r[0], rivers[i].at(-1)) < 9);
    if (j < 0) continue;
    const all = [...rivers[i], ...rivers[j]];
    rivers[j] = all.map(([x, y], k) => [x, y, lerp(0.3, rivers[j].at(-1)[2], Math.sqrt(k / all.length))]);
    rivers.splice(i, 1);
  }

  // 6. Countries spread from their places. Climbing, crossing a river and crossing the sea cost extra, so borders come to lie on ridges and rivers.
  const spots = PLACES.reduce((all, n) => [...all, all.at(-1) + n], [1]); // the places before the landmarks, counted from 1
  const holder = places.map((_, i) => { const c = spots.findLastIndex((n) => i + 1 >= n); return i + 1 - spots[c] > PLACES[c] / 2 ? c + 1 : c; }); // the road between two landmarks is shared
  const seats = places.map((p, i) => [p[0], p[1], holder[i]]);
  marks.forEach(([x, y], i) => { for (const [u, v] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.7], [0, -0.7], [0.55, -0.55], [-0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]]) seats.push([x + u * ROOMS[i][0], y + v * ROOMS[i][1], i]); });
  legs.forEach((leg, i) => { // along the road and up to the landmark, so that no country falls apart
    const along = alongside(leg, 6);
    const own = Math.ceil(((Math.floor(PLACES[i] / 2) + 0.5) / PLACES[i]) * along.length);
    along.forEach(([x, y], k) => seats.push([x, y, k < own ? i : i + 1]));
  });
  marks.forEach((m, i) => { for (const [x, y] of alongside([front[i], m], 6)) seats.push([x, y, i]); });
  for (const [x, y] of home) seats.push([x, y, HOME]);
  const inWater = new Set(rivers.flatMap((r) => alongside(r, 3)).map(([x, y]) => cell(x, y)));
  const labels = spread(seats, (k, q) => 1 + Math.max(0, height.v[q] - height.v[k]) * 14 + (inWater.has(q) ? 5 : 0) + (land.v[q] <= 0 ? 90 : 0) + Math.max(0, n(...spotOf(q), 44, 6) + 0.08) * 40);

  // 7. Now all of it becomes tiles. First which are land: more than half of a tile must be.
  const ground = new Set();
  const ring = Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3 + 0.5) * 8, Math.sin((k * Math.PI) / 3 + 0.5) * 8]);
  for (let t = 0; t < TILES; t++) { const [x, y] = middle(t); if ([[0, 0], ...ring].filter(([u, v]) => land(x + u, y + v) > 0).length > 3) ground.add(t); }
  marks = marks.map((m) => middle(tileAt(...m)));
  const within = (i, t, k) => Math.hypot((middle(t)[0] - marks[i][0]) / ROOMS[i][0], (middle(t)[1] - marks[i][1]) / ROOMS[i][1]) < k;
  for (let t = 0; t < TILES; t++) marks.forEach((_, i) => { if (within(i, t, 0.92)) ground[i === HARBOR ? 'delete' : 'add'](t); });
  const stops = places.map(([x, y]) => tileAt(x, y));
  if (new Set(stops).size < stops.length || stops.some((t) => beside(t).some((q) => stops.includes(q)))) return no('two places share a tile');
  const isleStops = isles.map((p) => tileAt(...p));
  for (const t of isleStops) for (const q of beside(t)) for (const z of beside(q)) if (z !== t && !beside(t).includes(z)) ground.delete(z); // water around the islands
  for (const t of isleStops) { const more = beside(t); more.forEach((q, k) => { if (hash(q, seed) > 0.3 || k === t % 6) ground.add(q); else ground.delete(q); }); }
  const mainland = (t) => groups[0].includes(labels[cell(...middle(t))]);
  for (const t of [...ground]) if (!mainland(t) && !beside(t).some((q) => isleStops.includes(q)) && beside(t).some((q) => ground.has(q) && mainland(q))) ground.delete(t); // the continent touches no other land
  for (const t of stops) ground.add(t);
  for (const lone of pieces((t) => ground.has(t))) if (lone.length < 4 && !lone.some((t) => stops.includes(t))) for (const t of lone) ground.delete(t);
  for (const pond of pieces((t) => !ground.has(t))) if (pond.length < 3) for (const t of pond) ground.add(t);
  const lands = pieces((t) => ground.has(t));
  if (isleStops.some((t) => lands.find((l) => l.includes(t)).length > 7)) return no('an island hangs on the shore');

  // The road and the rivers run from the middle of one tile to the next, close to where they ran before.
  const inRooms = (t) => marks.some((_, i) => within(i, t, 1));
  const trodden = new Set(stops);
  const tileWay = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const run = path(stops[i], (t) => t === stops[i + 1], (t) => 1 + toWay(...middle(t)) / 8 + (ground.has(t) ? 0 : 1.5) + (inRooms(t) ? 40 : 0) + (trodden.has(t) && t !== stops[i + 1] ? 12 : 0));
    for (const t of run) trodden.add(t);
    tileWay.push([...middle(run[0]), 1], ...run.slice(1, -1).map(middle));
  }
  tileWay.push([...middle(stops.at(-1)), 1]);
  const eased = (pts) => pts.map((p, i) => (p[2] || !i || i === pts.length - 1 ? p : [0, 1].map((c) => p[c] / 2 + (pts[i - 1][c] + pts[i + 1][c]) / 4))); // less of a zigzag
  const flooded = new Set();
  const streams = rivers.map((r) => {
    const own = toLines([r]);
    const joins = land(...r.at(-1)) > 0 && flooded.size > 0; // runs into another river
    const run = path(tileAt(...r[0]), (t) => (joins ? flooded.has(t) : !ground.has(t)), (t) => 1 + own(...middle(t)) / 6 + (stops.includes(t) ? 60 : trodden.has(t) ? 5 : 0) + (inRooms(t) ? 3 : 0));
    for (const t of run) if (ground.has(t)) flooded.add(t);
    const line = curve([...(r[0][2] > 1 ? [r[0].slice(0, 2)] : []), ...eased(run.slice(r[0][2] > 1 ? 1 : 0).map(middle))]);
    return line.map(([x, y], k) => [x, y, lerp(r[0][2], r.at(-1)[2], Math.sqrt(k / line.length))]);
  });
  const track = eased(tileWay);
  const tiled = curve(track);
  const bridges = [];
  tiled.forEach(([x, y], i) => {
    if (ground.has(tileAt(x, y)) && !streams.some((r) => r.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2]))) return;
    if (bridges.length && i - bridges.at(-1)[1] < 5) bridges.at(-1)[1] = i; else bridges.push([i, i]);
  });
  if (bridges.some(([a, b]) => length(tiled.slice(a, b + 1)) > 150)) return no('a bridge is too long');

  // Who owns a tile. The islands on the road go with their place.
  const owners = Array.from({ length: TILES }, (_, t) => labels[cell(...middle(t))]);
  stops.forEach((t, i) => { for (const q of isleStops.includes(t) ? [t, ...beside(t)] : [t]) owners[q] = holder[i]; });

  for (const lot of pieces((t) => ground.has(t))) { // no country reaches over the sea to a land its road does not cross
    const here = new Set(stops.flatMap((t, i) => (lot.includes(t) ? [holder[i]] : [])));
    if (!here.size) continue;
    let known = lot.filter((t) => here.has(owners[t]));
    const settled = new Set(known);
    while (known.length) known = known.flatMap((t) => beside(t).filter((q) => ground.has(q) && !settled.has(q)).map((q) => { settled.add(q); owners[q] = owners[t]; return q; }));
  }

  // 8. What each tile is: ~ sea, i ice, p open ground, t wood, h hills, m mountain, a taken by a small scene; in capitals under snow.
  const busy = (t) => trodden.has(t) || flooded.has(t) || inRooms(t);
  const shore = (t) => beside(t).some((q) => q < 0 || !ground.has(q));
  const kinds = Array.from({ length: TILES }, (_, t) => {
    const [x, y] = middle(t);
    if (!ground.has(t)) return 26 - y + n(x, y, 60, 11) * 90 > 0 && hash(t, seed) > 0.34 && beside(t).every((q) => !ground.has(q) && !trodden.has(q)) ? 'i' : '~';
    const snow = 62 - y + n(x, y, 40, 10) * 60 > 0;
    const below = beside(t)[4]; // a mountain would hide a road behind it
    const kind = busy(t) ? 'p' : spine(x, y) < 19 && !shore(t) && !trodden.has(below) && !inRooms(below) ? 'm' : spine(x, y) < 34 && hash(seed, t) > 0.35 ? 'h' : n(x, y, 54, 15) * 2.4 + n(x, y, 13, 16) * 0.5 > 0.1 ? 't' : 'p';
    return snow ? kind.toUpperCase() : kind;
  });
  const sites = Array.from({ length: HOME + 1 }, (_, c) => { // small scenes on open ground, spread out: x, y
    const open = (t) => t >= 0 && kinds[t] === 'p' && !busy(t) && owners[t] === c && !stops.some((q) => beside(q)[4] === t || beside(q)[1] === t); // not behind a flag
    const out = [];
    for (const t of Array.from({ length: TILES }, (_, t) => t).filter(open).sort((p, q) => hash(p, seed + 3) - hash(q, seed + 3))) {
      if (out.length > 5 || !open(t) || beside(t).some((q) => kinds[q] === 'a') || out.some((p) => far(p, middle(t)) < 60)) continue;
      kinds[t] = 'a';
      out.push(middle(t));
    }
    return out;
  });

  // 9. The sea.
  const toLand = distance((k) => ground.has(tileAt(...spotOf(k))));
  const afloat = [];
  const float = (count, gap, from, to, side = 110) => { const out = []; for (let k = 0; k < 900 && out.length < count; k++) { const p = [lerp(40 - side, 920 + side, dice()), lerp(50, side ? 540 : 480, dice())]; const d = toLand(...p); if (d > from && d < to && kinds[tileAt(...p)] === '~' && beside(tileAt(...p)).every((q) => kinds[q] !== 'i') && toWay(...p) > 24 && toMark(...p) > 8 && !(p[0] > 820 && p[1] > 470) && afloat.every((q) => far(p, q) > gap)) { out.push(p); afloat.push(p); } } return out; };
  const light = float(1, 40, 24, 70, 0)[0];
  const [monster] = float(1, 60, 26, 90, 0);
  const boats = float(7, 72, 22, 90, 60);
  const rocks = float(9, 44, 7, 18);
  if (!light || !monster) return no('the sea is too narrow');

  return {
    seed, spots, way: track.map((p) => p.map(tenth)), marks: marks.map((m) => m.map(tenth)), rivers: streams.map((r) => r.map((p) => p.map(tenth))), bridges,
    owners: owners.join(''), kinds: kinds.join(''),
    sites: sites.map((all) => all.map(whole2)), light: whole2(light), monster: whole2(monster), boats: boats.map(whole2), rocks: rocks.map(whole2),
    share: [...ground].filter((t) => { const [x, y] = middle(t); return x >= 0 && x <= 960 && y >= 0 && y <= 540; }).length / ((960 * 540) / (13 * 13 * 1.5 * Math.sqrt(3))),
  };
}
const tenth = (v) => Math.round(v * 10) / 10;
const whole2 = (p) => p.map(Math.round);
const around = (k) => [-GW - 1, -GW, -GW + 1, -1, 1, GW - 1, GW, GW + 1].map((d) => k + d).filter((q) => q >= 0 && q < GW * GH && Math.abs((q % GW) - (k % GW)) < 2);
/** A heap: the lowest comes out first. */
function heap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(v, k) { let i = a.push([v, k]) - 1; while (i && a[(i - 1) >> 1][0] > a[i][0]) { const p = (i - 1) >> 1; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
    pop() {
      const [first, last] = [a[0], a.pop()];
      if (a.length) { a[0] = last; for (let i = 0; ;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < a.length && a[c][0] < a[m][0]) m = c; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
      return first;
    },
  };
}
/** Where water runs from every cell, and how much. Starting at the sea the land is entered over its lowest cells, so hollows fill up and all water finds a way out. */
function drain(height, land) {
  const [down, seen, order, open] = [new Int32Array(height.length).fill(-1), new Uint8Array(height.length), [], heap()];
  for (let k = 0; k < height.length; k++) if (land[k] <= 0) { seen[k] = 1; if (around(k).some((q) => land[q] > 0)) open.push(0, k); }
  while (open.size) { const [v, k] = open.pop(); order.push(k); for (const q of around(k)) if (!seen[q]) { seen[q] = 1; down[q] = k; open.push(Math.max(v + 1e-4, height[q]), q); } }
  const toCoast = land.map((v, k) => (v <= 0 ? k : -1)); // out of the river's mouth, a few cells into the sea
  for (const k of order) if (toCoast[k] >= 0) { const out = around(k).filter((q) => land[q] < land[k]).sort((p, q) => land[p] - land[q])[0]; down[k] = out ?? -1; }
  const flux = new Float32Array(height.length).fill(1);
  for (let i = order.length - 1; i >= 0; i--) if (land[order[i]] > 0) flux[down[order[i]]] += flux[order[i]];
  return { down, flux };
}
/** Gives every cell to the seat it is cheapest to reach from. `cost(k, q)` for a step from one cell to the next. */
function spread(seats, cost) {
  const [labels, best, open] = [new Int8Array(GW * GH), new Float64Array(GW * GH).fill(Infinity), heap()];
  for (const [x, y, c] of seats) { const k = cell(x, y); best[k] = 0; labels[k] = c; open.push(0, k); }
  while (open.size) { const [v, k] = open.pop(); if (v > best[k]) continue; for (const q of [k - 1, k + 1, k - GW, k + GW]) { if (q < 0 || q >= labels.length || Math.abs((q % GW) - (k % GW)) > 1) continue; const d = v + cost(k, q); if (d < best[q] - 1e-4) { best[q] = d; labels[q] = labels[k]; open.push(d, q); } } }
  return labels;
}

/** The text of js/world.js for a land. */
export const worldFile = (w) => `// The land of the big map, made by art/world.js from seed ${w.seed}. Do not edit: run \`node art/world.js ${w.seed}\` again.\nexport const WORLD = {\n${Object.entries(w).filter(([k]) => k !== 'share').map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`;

if (globalThis.process?.argv[1]?.endsWith('world.js') && process.argv[2]) {
  const { writeFileSync } = await import('node:fs');
  const w = makeWorld(Number(process.argv[2]));
  if (w.why) { console.error(`Seed ${w.seed} gives no good land: ${w.why}`); process.exit(1); }
  writeFileSync(new URL('../js/world.js', import.meta.url), worldFile(w));
  console.log(`js/world.js: seed ${w.seed}, ${Math.round(w.share * 100)}% land, ${w.kinds.replace(/[~i]/g, '').length} tiles, ${w.kinds.replace(/[^mM]/g, '').length} mountains`);
}
