// PROTOTYPE - NOT FOR PRODUCTION
// A copy of js/sim.js without waves: gates of hell that can be closed, outposts to take, mines that pay by the second, and squads from the base.
// What is new stands at the end, and wherever C is used.
import { HOLDS, DIGS } from './world.js';
import { C } from './config.js';
import { MAP, PORTALS, FIELD, sunk, gatesAt, BONES, cliffs, along, onBridge, TIDAL, highTide, gapTo, RIFT, BRIDGES, ROCKS, PITS, RAVINES, OUTPOSTS, CLIMB, ROADS, STREETS, HOUSES, CORE, CORES, CORNERS, SECTIONS, SLOTS, KINDS, HEROES, FORM_LEVEL, LURE, gear, WALL, GUARD, POWERS, MANA, POWER_GROWTH, ENEMIES, MEN, LAST_WAVE, START_GOLD, REFUND, HP_GROWTH, LATE_GROWTH, EARLY_BONUS, HARD, SPARED, waveBonus, waveGroups, curve, highGround, outside } from '../../js/data.js';
import { GAIN, KIT, SOULS, canUse, improved, isKnown, powerOf, rank } from '../../js/tech.js';

// The same fields in the same order for every type keeps the horde's code fast.
const TRAITS = Object.fromEntries(Object.entries(ENEMIES).map(([type, { hp, speed, atk, bounty, size, takes = {}, raids = false, hunts = false, king = false, flies = 0, heals = 0, blast = 0, reach = 0, brood = 0, trick = null, digs = false, raises = 0, hurls = 0, every = 1, swims = false }]) => [type, { hp, speed, atk, bounty, size, takes, raids, hunts, king, flies, heals, blast, reach, brood, trick, digs, raises, hurls, every, swims }]));
export const STEP = 1 / 30; // drawing smooths the moves in between

/** `tech` holds the ranks researched in the tech tree (null: all is open, nothing improved), `hard` makes it the battle's hard trial. */
export function createGame(seed = 1, { tech = null, hard = false, kit = null } = {}) {
  const level = rank({ tech }, 'quarry') ? 2 : 1;
  const game = {
    tech, hard, kit, low: coreMax({ tech }), lost: 0, paid: 0, stood: false, founded: false, // the core's worst moment and the town buildings that fell, for the stars
    rng: seed >>> 0, time: 0, phase: 'fight', wave: 1, ...C.start, coreHp: coreMax({ tech }), kills: 0, zapIn: 0, mana: MANA.start + rank({ tech }, 'pool') * GAIN.pool + rank({ tech }, 'vials') * GAIN.vials,
    built: SLOTS.map(() => null), walls: SECTIONS.map(() => ({ level, hp: wallMax({ tech }, level) })),
    enemies: [], shots: [], fires: [], strikes: [],
    queue: [], events: [], payout: null, edge: 1, thorns: 0, tithes: [], troops: [], hatched: [], bodies: [], rocks: [],
    aid: { sight: 0 }, alarm: 0, charge: 0, fell: [], // what the town's buildings do for the rest, see workHouses
    gates: PORTALS.map(() => ({ hp: C.gate.hp, hit: 0, spit: C.gate.spit, woke: 4 })),
    holds: HOLDS.map(() => ({ own: false, flag: 0, hp: C.post.hp, waits: false, burning: false, told: 0 })), // `waits`: squads gather here instead of going on
    squads: { ready: 1, in: C.squad.every, count: 0, to: null }, grow: C.calm + C.step, due: {},
  };
  HOLDS.forEach((_, i) => garrison(game, i, 1));
  return game;
}

// Numbers with some of them multiplied, made once for each: asked for every tower in every step.
const lifted = new WeakMap();
function lift(numbers, k, keys) {
  if (!k || !numbers) return numbers;
  if (!lifted.has(numbers)) lifted.set(numbers, new Map());
  const done = lifted.get(numbers);
  if (!done.has(k)) done.set(k, { ...numbers, ...Object.fromEntries(keys.filter((key) => numbers[key]).map((key) => [key, numbers[key] * (1 + k)])) });
  return done.get(k);
}
/** The numbers of what stands on a slot, with everything researched for it, and a Watchtower for towers and archers. */
export function armsOf(game, b) {
  const { place } = KINDS[b.kind];
  const own = improved(game, b.kind, gear(b));
  return place === 'tower' || place === 'wall' ? lift(own, game.aid?.sight, ['range']) : own;
}
export const coreMax = (game) => CORE.hp + rank(game, 'heart') * 10;
export const wallMax = (game, level) => Math.round(WALL.hp[level - 1] * (1 + rank(game, 'mortar') * 0.08));
export const manaMax = (game) => MANA.max + rank(game, 'pool') * GAIN.pool;

function random(game) { // mulberry32
  let t = (game.rng = (game.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- the ground, as a grid of cells ----------

const CELL = 4;
const COLS = FIELD.w / CELL;
const ROWS = FIELD.h / CELL;
const cellAt = (x, y) => Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
const middle = (c) => ({ x: (c % COLS) * CELL + CELL / 2, y: Math.floor(c / COLS) * CELL + CELL / 2 });
const cells = Array.from({ length: COLS * ROWS }, (_, c) => middle(c));
const river = curve(RIFT);
const ravines = RAVINES.flatMap(curve);
const within = (p, list) => list.some(([x, y, rx, ry]) => ((p.x - x) / (rx + 1)) ** 2 + ((p.y - y) / (ry + 1)) ** 2 < 1);
const roads = [...ROADS, ...STREETS].flatMap(curve);
// Every cell asks this of every point while the page loads; with Math.hypot that took seconds.
const nearAny = (p, list, far) => list.some((o) => (p.x - o.x) ** 2 + (p.y - o.y) ** 2 < (far + (o.w ?? 0)) ** 2);
const LAVA = Uint8Array.from(cells, (p) => !BRIDGES.some((b) => onBridge(p, b)) && (within(p, PITS) || nearAny(p, river, 3))); // where Salamanders swim
const DEEP = Uint8Array.from(cells, (p, c) => LAVA[c] || (!BRIDGES.some((b) => onBridge(p, b)) && nearAny(p, ravines, 1))); // where a swing can throw them
const RELICS = SLOTS.filter((s) => MAP.relics.some(([kind]) => kind === s.place));
const someone = (trait) => Array.from({ length: LAST_WAVE }, (_, w) => waveGroups(w + 1)).flat().some(({ type }) => ENEMIES[type][trait]);
const SWIMMING = someone('swims');
const RAISING = someone('raises'); // whether anyone on this map has a use for the dead
const TIDE_LAND = Uint8Array.from(cells, (p) => TIDAL.some((b) => onBridge(p, b))); // under water at high tide
const RISE = Float32Array.from(cells, (p) => highGround(p.x, p.y)); // slow, so only once
const HIGH = Uint8Array.from(RISE, (h) => h > 0);
// Cost of walking on a cell; Infinity where nobody can.
const GROUND = Float64Array.from(cells, (p, c) => {
  if (BRIDGES.some((b) => onBridge(p, b))) return 1;
  const [top, bottom] = cliffs(p.x);
  if (p.y < top || p.y > bottom) return Infinity;
  if (DEEP[c] || within(p, ROCKS) || within(p, BONES)) return Infinity;
  const near = (list, r) => list.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < r);
  if (near(CORNERS, 8) || near(OUTPOSTS, 13) || near(RELICS, 13)) return Infinity; // towers never fall
  if (HOUSES.some(([x, y, w, h, a]) => {
    const [dx, dy] = [p.x - x, p.y - y];
    return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < w / 2 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < h / 2;
  })) return Infinity;
  if (HIGH[c]) return 1.2 / CLIMB;
  return nearAny(p, roads, 9) ? 1 : 1.1;
});
const WILD = 1000; // so much dearer is a hill to the horde: no danger on the roads is worth making a way of its own
const BROAD = Uint8Array.from(RISE, (h) => h < -6); // well inside a valley: on a road, where roads meet, before the walls and in town
// What the horde reckons with when it picks its way: it keeps to the roads. Soldiers go by GROUND alone.
const TRACK = GROUND.map((cost, c) => (HIGH[c] ? cost * WILD : BROAD[c] ? cost : cost * 1.5));
const WAY_UP = SLOTS.map(({ place, x, y }) => (place === 'claim' ? highGround(x, y) + 8 : 0)); // camps stand on hills: from this close there is a way up, for those who come for the camp
const WALL_AT = Int8Array.from(cells, (p) => SECTIONS.findIndex((s) => gapTo(p, s.a, s.b) < 5));
const TUNNEL_AT = Int8Array.from(cells, (p) => SECTIONS.findIndex((s) => gapTo(p, s.a, s.b) < 12)); // where diggers are under the ground

// Walking distance from every cell to the nearest of `goals`, and the cell to step to next (a flow field).
const heap = new Int32Array(cells.length * 8); // a cell is pushed at most once by each neighbor
const keys = new Float32Array(heap.length); // the distance each entry was pushed with: `dist` may shrink while it waits, and that would put the heap out of order
function flow(goals, cost) {
  const dist = new Float32Array(cells.length).fill(Infinity);
  const next = new Int32Array(cells.length).fill(-1);
  // This runs up to three times whenever a wall breaks, so it sticks to plain loops over typed arrays.
  let size = 0;
  const push = (c) => {
    const d = dist[c];
    let i = size++;
    while (i && keys[(i - 1) >> 1] > d) { heap[i] = heap[(i - 1) >> 1]; keys[i] = keys[(i - 1) >> 1]; i = (i - 1) >> 1; }
    heap[i] = c;
    keys[i] = d;
  };
  const pop = () => {
    const top = heap[0];
    const c = heap[--size];
    const d = keys[size];
    let i = 0;
    for (let k = 1; k < size; k = 2 * i + 1) {
      if (k + 1 < size && keys[k + 1] < keys[k]) k++;
      if (keys[k] >= d) break;
      heap[i] = heap[k];
      keys[i] = keys[k];
      i = k;
    }
    heap[i] = c;
    keys[i] = d;
    return top;
  };
  for (const c of goals) { dist[c] = 0; push(c); }
  const done = new Uint8Array(cells.length);
  while (size) {
    const c = pop();
    if (done[c]) continue;
    done[c] = 1;
    const col = c % COLS;
    const row = (c - col) / COLS;
    const enter = cost[c] < Infinity ? cost[c] : 1; // a goal can be a solid building
    for (let dy = -1; dy <= 1; dy++) {
      if (row + dy < 0 || row + dy >= ROWS) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || col + dx < 0 || col + dx >= COLS) continue;
        const n = c + dy * COLS + dx;
        if (done[n] || cost[n] === Infinity) continue;
        if (dx && dy && (cost[c + dx] === Infinity || cost[c + dy * COLS] === Infinity)) continue; // no cutting corners
        const d = dist[c] + CELL * (dx && dy ? 1.414 : 1) * enter;
        if (d >= dist[n]) continue;
        dist[n] = d;
        next[n] = c;
        push(n);
      }
    }
  }
  // Where to head from each cell: a few steps on, so the horde flows smoothly instead of in single file.
  const [dirX, dirY] = [new Float32Array(cells.length), new Float32Array(cells.length)];
  for (let c = 0; c < next.length; c++) {
    if (next[c] < 0) continue;
    let ahead = c;
    for (let k = 0; k < 4 && next[ahead] >= 0; k++) ahead = next[ahead];
    const lx = (ahead % COLS) - (c % COLS);
    const ly = Math.floor(ahead / COLS) - Math.floor(c / COLS);
    const len = Math.sqrt(lx * lx + ly * ly) || 1;
    dirX[c] = lx / len;
    dirY[c] = ly / len;
  }
  return { dist, next, dirX, dirY };
}

const farSide = BRIDGES.map((b) => cellAt(b.x + b.dx * b.long, b.y + b.dy * b.long));
// One field per bridge for the hell side of the rift, with the other bridges closed.
const CROSSING = BRIDGES.map((bridge, k) => flow([farSide[k]], TRACK.map((cost, c) => (BRIDGES.some((b) => b !== bridge && onBridge(cells[c], b)) ? Infinity : cost))));

// The land you can reach from the core without crossing a bridge, with the far ends of the bridges: whoever stands on it is over the rift.
const TOWN_SIDE = Uint8Array.from(flow(CORES.map((o) => cellAt(o.x, o.y)), GROUND.map((cost, c) => (BRIDGES.some((b) => onBridge(cells[c], b) && along(cells[c], b) < b.long - 3) ? Infinity : cost))).dist, Number.isFinite);

// ---------- what the horde knows about your town; rebuilt whenever something is built or breaks ----------

const maps = new WeakMap();
const redraw = (game) => {
  maps.delete(game);
  for (const key of Object.keys(game.aid)) game.aid[key] = Math.max(0, ...game.built.map((b) => (b?.hp && improved(game, b.kind, gear(b))[key]) || 0)); // damaged or not, or reaches would flicker
};
const strength = (g) => (g.chain ? (g.dmg * g.rate * g.chain) / 60 : g.men ? (g.men * g.dmg * g.holds) / 60 : g.warm ? (g.dmg * g.most * (g.rays ?? 1)) / 120 : ((g.dmg * g.rate * (g.pierce * 0.4 * (g.fan ?? 1) || g.arrows || (g.lobs ?? 0) * 3 || (g.bolts ?? 0) * (g.jumps ?? 1) || 8)) / 60) * (g.slow ? 2 : 1));

// Distance from every cell to each slot and to the core, worked out once: this runs again whenever a wall breaks.
const gaps = ({ x, y }) => Float32Array.from(cells, (p) => Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2));
const TO_SLOT = SLOTS.map(gaps);
const TO_CORE = CORES.map(gaps);
const HOME = SLOTS.map((s) => CORES.reduce((best, o, k) => (Math.hypot(s.x - o.x, s.y - o.y) < Math.hypot(s.x - CORES[best].x, s.y - CORES[best].y) ? k : best), 0)); // the town a spot belongs to

const SOLID = Uint8Array.from(GROUND, (cost, c) => cost === Infinity || TO_CORE.some((gap) => gap[c] < CORE.r - 2));

function mapOf(game) {
  if (maps.has(game)) return maps.get(game);
  const danger = new Float32Array(cells.length);
  const trapAt = new Int16Array(cells.length).fill(-1);
  const solid = SOLID.slice();
  if (highTide(game.wave)) TIDE_LAND.forEach((wet, c) => { if (wet) solid[c] = 1; });
  const [town, camps] = [[], []];
  game.built.forEach((b, i) => {
    if (!b) return;
    const [{ radius }, gap, g] = [KINDS[b.kind], TO_SLOT[i], armsOf(game, b)];
    const [range, power] = g.range && !g.unseen ? [g.range, strength(g)] : [0, 0];
    for (let c = 0; c < gap.length; c++) {
      if (gap[c] < range) danger[c] += power;
      if (gap[c] < radius) trapAt[c] = i;
      if (g.hp && gap[c] < 9) solid[c] = 1;
    }
    if (g.hp) (SLOTS[i].place === 'claim' ? camps : town).push(i);
  });
  const cost = new Float64Array(cells.length).fill(Infinity);
  for (let c = 0; c < cost.length; c++) {
    if (solid[c]) continue;
    const hp = WALL_AT[c] < 0 ? 0 : game.walls[WALL_AT[c]].hp;
    cost[c] = TRACK[c] * (1 + danger[c] * 0.2) + (hp ? 6 + hp / 40 : 0); // walls can be broken, at a price
  }
  // Goals sit inside solid buildings, so open up a way from the middle of each to its edge.
  const reach = (slots, cores = [], ground = cost) => {
    const open = ground.slice();
    for (const i of slots) if (WAY_UP[i]) for (let c = 0; c < open.length; c++) if (HIGH[c] && TO_SLOT[i][c] < WAY_UP[i]) open[c] = ground[c] / WILD;
    for (const [gap, r] of [...slots.map((i) => [TO_SLOT[i], 10]), ...cores.map((k) => [TO_CORE[k], CORE.r + 1])]) for (let c = 0; c < gap.length; c++) if (gap[c] < r) open[c] = 1;
    return flow([...slots.map((i) => SLOTS[i]), ...cores.map((k) => CORES[k])].map((o) => cellAt(o.x, o.y)), open);
  };
  const bare = CORES.flatMap((_, k) => (town.some((i) => HOME[i] === k) ? [] : [k])); // a town without buildings has only its core to smash
  const all = reach(town, bare);
  const swim = SWIMMING ? reach(town, bare, cost.map((n, c) => (LAVA[c] ? 0.8 : n))) : null;
  const prey = [...town, ...camps];
  const lure = camps.length ? reach(camps) : null;
  const best = prey.length ? [prey.reduce((a, b) => (game.built[b].spent > game.built[a].spent ? b : a))] : [];
  const raid = best.length ? reach(best) : all;
  // How dangerous the walk from each bridge to the wall is.
  const risk = farSide.map((c) => {
    let sum = 0;
    for (let k = 0; k < 200 && c >= 0 && !(game.walls[WALL_AT[c]]?.hp); k++) { sum += danger[c] * CELL; c = all.next[c]; }
    return sum;
  });
  const map = { all, raid, lure, swim, solid, trapAt, risk, town, bare, prey, best };
  maps.set(game, map);
  return map;
}

// Which way leads on from a cell over the rift: raiders go for the richest building, hounds for a camp if one is close, the rest for the town.
const onward = (map, { raids, hunts }, c) => (raids ? map.raid : hunts && map.lure?.dist[c] < LURE ? map.lure : map.all);

// Flyers head for the nearest building of the town, or the core of a town where those are gone. `slot` is undefined for a core.
function preyOf(map, { x, y }) {
  let [best, to] = [Infinity];
  const look = (o, slot) => {
    const d = (o.x - x) ** 2 + (o.y - y) ** 2;
    if (d < best) [best, to] = [d, { slot, x: o.x, y: o.y }];
  };
  for (const i of map.town) look(SLOTS[i], i);
  for (const k of map.bare) look(CORES[k]);
  return to;
}

const FEAR = 0.35;
/** The bridge an enemy heads for: the shortest way, unless towers make another one safer. `mood` varies per enemy. */
export function chooseBridge(game, type, from, mood = () => 1) {
  if (MAP.ways?.[type]) return MAP.ways[type][1];
  const map = mapOf(game);
  const field = ENEMIES[type].raids ? map.raid : map.all;
  const cost = BRIDGES.map((bridge, b) => (highTide(game.wave) && TIDAL.includes(bridge) ? Infinity : CROSSING[b].dist[cellAt(from.x, from.y)] + field.dist[farSide[b]] + map.risk[b] * FEAR * ENEMIES[type].fear) * mood(b));
  return cost.indexOf(Math.min(...cost));
}

/** The way an enemy type would take from a hell gate up to the wall, as points. `b` asks for the way over another bridge. */
export function previewRoute(game, type, portal, b = chooseBridge(game, type, portal)) {
  const map = mapOf(game);
  if (ENEMIES[type].flies) {
    const to = preyOf(map, portal);
    const n = Math.ceil(Math.hypot(to.x - portal.x, to.y - portal.y) / CELL);
    return Array.from({ length: n }, (_, k) => ({ x: portal.x + ((to.x - portal.x) * k) / n, y: portal.y + ((to.y - portal.y) * k) / n }));
  }
  const route = [];
  let c = cellAt(portal.x, portal.y);
  if (ENEMIES[type].swims) {
    for (let k = 0; k < 600 && c >= 0 && !game.walls[WALL_AT[c]]?.hp; k++) { route.push(cells[c]); c = map.swim.next[c]; }
    return route;
  }
  if (!TOWN_SIDE[c]) for (let k = 0; k < 400 && c >= 0 && c !== farSide[b]; k++) { route.push(cells[c]); c = CROSSING[b].next[c]; }
  for (let k = 0; k < 400 && c >= 0 && !game.walls[WALL_AT[c]]?.hp; k++) { route.push(cells[c]); c = onward(map, ENEMIES[type], c).next[c]; }
  return route;
}

// ---------- building ----------

const buildings = (game) => game.built.flatMap((b, i) => (b?.hp ? [{ i, g: armsOf(game, b), health: b.hp / maxHp(b) }] : []));
export const maxHp = (b) => gear(b).hp;
// What the town's buildings add up to in one of their numbers; a damaged building gives less.
const boons = (game, key) => buildings(game).map(({ g, health }) => (g[key] ?? 0) * health);
const sum = (list) => list.reduce((a, b) => a + b, 0);

export const discount = (game) => Math.max(0, ...boons(game, 'discount')); // only the best forge counts

/** Whether a spot can't be used, now or in this battle: the lava took it, or Bigger town has not opened it. */
export const isShut = (game, slot) => (SLOTS[slot]?.hold !== undefined && !game.holds[SLOTS[slot].hold].own) || sunk(slot, game.wave) || (SLOTS[slot]?.annex ?? 0) > rank(game, 'annex');

/** Whether the next tower costs nothing: the first one of a battle, with the Founding stone. */
export const isGift = (game, kind) => KINDS[kind].place === 'tower' && !game.founded && rank(game, 'founding') > 0;

/** Price of building `kind` new, or of the next level of what stands on `slot`. Null when maxed. */
export function price(game, kind, level = 0, form = undefined) {
  const g = gear({ kind, level: level + 1, form });
  if (!g) return null;
  if (!level && isGift(game, kind)) return 0;
  const own = KINDS[kind].place === kind ? 1 - rank(game, 'hire') * 0.08 : 1; // ruins and helpers
  return Math.round((g.range && !g.hp ? g.cost * (1 - discount(game)) : g.cost) * own);
}

const playing = (game) => game.phase === 'build' || game.phase === 'fight';

/** What a level costs beside gold: `{ iron }`, `{ crystal }` or nothing. */
export function alsoFor(kind, level) {
  if (kind === 'barracks' && level === 1) return {}; // the first men bring their own arms
  return Object.fromEntries(Object.entries(C.also[kind] ?? {}).map(([good, n]) => [good, Math.round(n * (1 + C.more * (level - 1)))]));
}
export const alsoForWall = (level) => (level === 3 ? { iron: C.bastion } : {});
export const has = (game, also = {}) => Object.entries(also).every(([good, n]) => game[good] >= n);
function pay(game, cost, also = {}) {
  if (!playing(game) || cost === null || cost > game.gold || !has(game, also)) return false;
  game.gold -= cost;
  for (const [good, n] of Object.entries(also)) game[good] -= n;
  return true;
}

export function build(game, slot, kind) {
  if (DIGS[kind] && DIGS[kind] !== SLOTS[slot]?.good) return false;
  if (game.built[slot] || SLOTS[slot]?.place !== KINDS[kind]?.place || !canUse(game, kind) || isShut(game, slot)) return false;
  const cost = price(game, kind);
  if (!pay(game, cost, alsoFor(kind, 1))) return false;
  if (KINDS[kind].place === 'tower') game.founded = true;
  game.built[slot] = { kind, level: 1, spent: cost, hp: KINDS[kind].steps[0].hp, cooldown: 0, aim: Math.PI, full: 0, on: [], fed: 0, souls: 0 };
  muster(game, slot);
  redraw(game);
  return true;
}

/** Makes a battle from an older version playable: what the game no longer has is paid back in full and left at home. Tells whether there was any. */
export function clearOut(game) {
  const gone = game.built.flatMap((b, i) => (b && (!KINDS[b.kind] || (b.form && !KINDS[b.kind].forms[b.form])) ? [i] : []));
  for (const i of gone) { game.gold += game.built[i].spent; game.built[i] = null; }
  game.troops = game.troops.filter((t) => t.slot === null || !gone.includes(t.slot));
  const kit = game.kit?.filter((id) => KINDS[id] || POWERS[id]);
  const fewer = kit?.length < game.kit?.length;
  if (fewer) {
    const towers = KIT.towers.all.filter((id) => isKnown(game, id));
    game.kit = [...kit, ...(kit.some((id) => towers.includes(id)) ? [] : towers.slice(0, KIT.towers.max)), ...['walls', 'buildings'].flatMap((part) => KIT[part].all.slice(0, KIT[part].max)).filter((id) => !kit.includes(id))];
  }
  return gone.length > 0 || fewer || [...game.enemies, ...game.queue].some(({ type }) => !ENEMIES[type]);
}

/** Raises what stands on a slot by a level. After level 3 it needs the `form` it is to take. */
export function upgrade(game, slot, form) {
  const b = game.built[slot];
  if (!b) return false;
  if (b.level === FORM_LEVEL - 1 && !isKnown(game, form)) return false;
  const cost = price(game, b.kind, b.level, b.form ?? form);
  if (!pay(game, cost, alsoFor(b.kind, b.level + 1))) return false;
  const before = b.hp && maxHp(b);
  b.level++;
  if (b.level === FORM_LEVEL) b.form = form;
  b.spent += cost;
  if (b.hp) b.hp += maxHp(b) - before;
  muster(game, slot);
  redraw(game);
  return true;
}

export function sellValue(game, b) {
  return Math.floor(b.spent * (REFUND + rank(game, 'salvage') * GAIN.salvage) * (b.hp ? b.hp / maxHp(b) : 1));
}

export function sell(game, slot) {
  const b = game.built[slot];
  if (!b || !playing(game)) return false;
  game.gold += sellValue(game, b);
  game.built[slot] = null;
  game.troops = game.troops.filter((t) => t.slot !== slot);
  redraw(game);
  return true;
}

// ---------- your soldiers ----------

// `troops` holds the squads of the Barracks, who keep a post, the guests of a Tavern and the ghosts, who fight where they got up.
const SQUADS = { shields: 'shield', hunters: 'hunter', crossbow: 'crossbow', cave: 'titan', lodge: 'ranger' };
const SEEK = 28; // how far from their post they go after a devil
const DRY = GROUND.map((cost, c) => (TIDE_LAND[c] ? Infinity : cost)); // soldiers stay off ground that floods
const walkable = (x, y) => DRY[cellAt(x, y)] < Infinity;

const trails = new WeakMap(); // the way to a post from everywhere; walls are no obstacle, they have the keys
const trailTo = (post) => { if (!trails.has(post)) trails.set(post, flow([cellAt(post.x, post.y)], DRY)); return trails.get(post); };

// A new squad stands on the nearest road the horde can take.
function firstPost(game, slot) {
  const { x, y } = SLOTS[slot];
  const { range } = armsOf(game, game.built[slot]);
  const far = (p) => Math.hypot(p.x - x, p.y - y);
  const nearest = (list) => list.filter((p) => far(p) > 14 && far(p) <= range && walkable(p.x, p.y)).sort((p, q) => far(p) - far(q))[0];
  const routes = gatesAt(game.wave).flatMap((p) => BRIDGES.flatMap((_, b) => previewRoute(game, 'imp', p, b)));
  const { x: px, y: py } = nearest(routes.filter((p) => GROUND[cellAt(p.x, p.y)] === 1)) ?? nearest(routes) ?? nearest(cells.filter((p, c) => GROUND[c] === 1 && outside(p.x, p.y) > 4)) ?? nearest(cells) ?? { x, y };
  return { x: px, y: py };
}

// The `fleeting` ones fight for `left` seconds and are not replaced. Those with numbers of their `own` don't follow the ones of their tower.
const newcomer = (slot, type, x, y, life) => ({ slot, type, x, y, px: x, py: y, hx: x, hy: y, life, hp: life, cooldown: 0, aim: Math.PI, striking: false, hurt: 0, back: 0, look: 0, goal: null, left: 0, fleeting: false, own: null });
const armsOfMan = (game, t) => t.own ?? armsOf(game, game.built[t.slot]);

// Where the horde comes out of the gates' roads in this wave, the most used first: that is where the Tavern sends its people.
function gatePosts(game) {
  const ends = gatesAt(game.wave).map((p) => previewRoute(game, 'imp', p).filter((q) => walkable(q.x, q.y)).at(-3)).filter(Boolean);
  const near = (p) => ends.filter((q) => Math.hypot(p.x - q.x, p.y - q.y) < 30).length;
  const posts = ends.sort((p, q) => near(q) - near(p)).filter((p, i) => ends.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < 30) === i);
  return posts.length ? posts : [cells.find((p, c) => GROUND[c] === 1 && walkable(p.x, p.y))];
}
const GONE = 28; // seconds until a guest who fell is back
// The guests of a Tavern: brawlers at the gates, or the hero who was asked. In a fight only new ones join, so an upgrade wakes nobody up.
function seat(game, slot) {
  const b = game.built[slot];
  const g = armsOf(game, b);
  if (!g.brawlers && !g.fame) return;
  const hero = g.fame && HEROES[b.hero ??= Object.keys(HEROES)[0]];
  const own = hero ? { ...hero, life: Math.round(hero.life * g.fame), dmg: Math.round(hero.dmg * g.fame), back: GONE } : { life: g.life, dmg: g.dmg, holds: g.holds, back: GONE, as: 'barracks' };
  const type = hero ? b.hero : 'brawler';
  const old = game.phase === 'build' ? [] : game.troops.filter((t) => t.slot === slot && !t.fleeting && t.type === type);
  const posts = gatePosts(game);
  const guests = Array.from({ length: hero ? 1 : g.brawlers }, (_, i) => {
    if (old[i]) return Object.assign(old[i], { hp: old[i].hp > 0 ? old[i].hp + own.life - old[i].life : 0, life: own.life, own });
    const post = posts[i % posts.length];
    const row = Math.floor(i / posts.length);
    let [x, y] = [post.x + (row % 2) * 9, post.y + Math.ceil(row / 2) * (row % 4 > 1 ? 10 : -10)];
    if (!walkable(x, y)) ({ x, y } = post);
    return Object.assign(newcomer(slot, type, x, y, own.life), { own, dx: x, dy: y });
  });
  game.troops = game.troops.filter((t) => t.slot !== slot || t.fleeting).concat(guests);
}
/** Asks one of HEROES to the table. During a fight they come for the next wave. */
export function invite(game, slot, who) {
  const b = game.built[slot];
  if (!b || !gear(b).fame || !HEROES[who] || !playing(game)) return false;
  b.hero = who;
  seat(game, slot);
  return true;
}

/** Fills the squad of a Barracks and gives everyone a place across the road. Between waves they stand there at once. */
function muster(game, slot) {
  const b = game.built[slot];
  const g = armsOf(game, b);
  if (!g.men) { seat(game, slot); return; }
  b.post ??= firstPost(game, slot);
  const { all } = mapOf(game);
  const c = cellAt(b.post.x, b.post.y);
  const [dx, dy] = all.dirX[c] || all.dirY[c] ? [all.dirX[c], all.dirY[c]] : [1, 0];
  const trail = trailTo(b.post);
  const { x, y } = SLOTS[slot];
  let door = c;
  for (let i = 0; i < cells.length; i++) if (trail.dist[i] < Infinity && Math.hypot(cells[i].x - x, cells[i].y - y - 6) < Math.hypot(cells[door].x - x, cells[door].y - y - 6)) door = i;
  const old = game.troops.filter((t) => t.slot === slot && !t.fleeting);
  const { life } = g;
  const ranks = g.men > 4 ? 2 : 1;
  const squad = Array.from({ length: g.men }, (_, i) => {
    const t = old[i] ?? newcomer(slot, '', cells[door].x, cells[door].y, life);
    const [side, deep] = [(i - (g.men - 1) / 2) * (9 / ranks), (i % ranks) * -8];
    let [hx, hy] = [b.post.x - dy * side - dx * deep, b.post.y + dx * side - dy * deep];
    if (!walkable(hx, hy)) [hx, hy] = [b.post.x, b.post.y];
    Object.assign(t, { type: SQUADS[b.form ?? b.kind] ?? 'footman', hx, hy, dx: cells[door].x, dy: cells[door].y, hp: t.hp > 0 ? t.hp + life - t.life : t.hp, life });
    if (game.phase === 'build') Object.assign(t, { x: hx, y: hy, px: hx, py: hy, hp: life, back: 0, striking: false, goal: null });
    return t;
  });
  game.troops = game.troops.filter((t) => t.slot !== slot || t.fleeting).concat(squad);
}

/** Moves a squad's post to a point within reach of its Barracks. */
export function rally(game, slot, x, y) {
  const b = game.built[slot];
  if (!b || !gear(b).men || !playing(game) || Math.hypot(SLOTS[slot].x - x, SLOTS[slot].y - y) > armsOf(game, b).range || !walkable(x, y)) return false;
  b.post = { x, y };
  muster(game, slot);
  return true;
}

function strikeMan(game, t, dmg) {
  if (t.hp <= 0) return;
  const g = armsOfMan(game, t);
  t.hp -= dmg * (1 - (g.armor ?? 0));
  t.hurt = 0.1;
  if (t.hp > 0) return;
  t.back = g.back;
  if (!t.fleeting && game.fell.length < 40) game.fell.push({ x: t.x, y: t.y });
  game.events.push({ type: 'fallen', man: t.type, x: t.x, y: t.y, aim: t.aim });
}

// A ranger's arrow for whoever has come furthest, flyers too. Tells whether there is anyone to aim at.
function shoot(game, t, g, kind) {
  let foe = null;
  for (const e of game.enemies) if (e.hp > 0 && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 < g.shoots ** 2 && (!foe || e.left < foe.left)) foe = e;
  if (!foe) return false;
  t.aim = Math.atan2(foe.y - t.y, foe.x - t.x);
  if (t.cooldown > 0) return true;
  t.cooldown = 1;
  game.events.push({ type: 'loose', x: t.x, y: t.y, at: { x: foe.x, y: foe.y - foe.def.flies } });
  hurt(game, foe, g.arrow, kind);
  return true;
}

function walkMan(t, dx, dy, move) { // no further than dx, dy
  const d = Math.hypot(dx, dy) || 1;
  const [mx, my] = [(dx / d) * Math.min(d, move), (dy / d) * Math.min(d, move)];
  t.aim = Math.atan2(dy, dx);
  if (walkable(t.x + mx, t.y + my)) { t.x += mx; t.y += my; }
  else if (walkable(t.x + mx, t.y)) t.x += mx;
  else if (walkable(t.x, t.y + my)) t.y += my;
}

const PICKY = new Set(['hunter', 'slayer']);
// A new target four times a second: hunters go for the biggest, everyone else for the nearest.
function lookOut(game, t, g, dt) {
  if (t.task && (t.x - t.hx) ** 2 + (t.y - t.hy) ** 2 > 45 ** 2) { t.goal = null; return; } // still on the march
  if ((t.look -= dt) > 0 && !(t.goal?.hp <= 0)) return;
  t.look = 0.25;
  let best = Infinity;
  t.goal = null;
  for (const e of game.enemies) {
    if (e.hp <= 0 || e.def.flies || e.under || e.aloft || (e.x - t.hx) ** 2 + (e.y - t.hy) ** 2 > (g.seek ?? SEEK) ** 2) continue;
    const score = PICKY.has(t.type) ? -e.hp : (e.x - t.x) ** 2 + (e.y - t.y) ** 2;
    if (score < best) [best, t.goal] = [score, e];
  }
}
function moveTroops(game, dt) {
  for (const t of game.troops) {
    const b = game.built[t.slot];
    if (!b && !t.post) continue; // his Tavern has just fallen; knights belong to no building
    const g = armsOfMan(game, t);
    const { size, speed } = MEN[t.type];
    [t.px, t.py] = [t.x, t.y];
    t.hurt -= dt;
    if (t.wait > 0) { t.wait -= dt; continue; } // he leaves after those in front of him
    if (t.hp <= 0) {
      if ((t.back -= dt) <= 0) Object.assign(t, { x: t.dx, y: t.dy, px: t.dx, py: t.dy, hp: t.life, goal: null });
      continue;
    }
    if (t.fleeting && (t.left -= dt) <= 0) { if (t.post) leave(game, t); else strikeMan(game, t, Infinity); continue; } // a ghost's time is up
    t.cooldown -= dt;
    if (t.rides && trample(game, t, g, dt)) continue;

    if (g.seek) lookOut(game, t, g, dt);
    const duel = t.type === 'slayer' && t.goal; // he wants nobody else
    // Keep as many as he can within arm's reach busy; Brutes count for three, and a boss walks on regardless.
    const near = [];
    const reach = size + 4;
    const wide = Math.ceil((reach + 6) / HASH);
    const home = squareOf(t.x, t.y);
    for (let sy = -wide; sy <= wide; sy++) {
      for (let sx = -wide; sx <= wide; sx++) {
        for (let i = heads[home + sy * WIDE + sx] ?? -1; i >= 0; i = links[i]) {
          const e = game.enemies[i];
          if (e.hp > 0 && (!duel || e === duel) && !e.def.flies && !e.under && !e.aloft && (!e.held || e.held === t || e.held.hp <= 0) && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 < (reach + e.def.size) ** 2) near.push(e);
        }
      }
    }
    if (PICKY.has(t.type)) near.sort((p, q) => q.hp - p.hp);
    let busy = 0;
    const held = near.filter((e) => { const w = e.def.size > 4 ? 3 : 1; if (busy && busy + w > g.holds) return false; busy += w; return true; });
    t.striking = held.length > 0;
    if (t.striking) {
      for (const e of held) e.held = t;
      t.aim = Math.atan2(held[0].y - t.y, held[0].x - t.x);
      if (t.cooldown > 0) continue;
      t.cooldown = 1;
      game.events.push({ type: 'slash', man: t.type, x: t.x, y: t.y, aim: t.aim });
      for (const e of held) hurt(game, e, g.dmg, g.as ?? b?.kind);
      if (g.throws) fling(game, t, g, held);
      continue;
    }

    t.aiming = Boolean(g.shoots) && shoot(game, t, g, b?.kind ?? 'barracks');
    if (g.shoots) t.goal = null; // rangers keep their place
    else if (!g.seek) lookOut(game, t, g, dt);
    if (t.goal) { walkMan(t, t.goal.x - t.x, t.goal.y - t.y, speed * dt); continue; }
    const [dx, dy] = [t.hx - t.x, t.hy - t.y];
    if (Math.hypot(dx, dy) > 1) {
      const c = cellAt(t.x, t.y);
      const trail = Math.hypot(dx, dy) > 16 && (t.post ?? b?.post) ? trailTo(t.post ?? b.post) : null;
      if (trail) walkMan(t, trail.dirX[c], trail.dirY[c], speed * dt); else walkMan(t, dx, dy, speed * dt);
    } else {
      t.hp = Math.min(t.life, t.hp + t.life * 0.06 * dt);
    }
  }
  game.troops = game.troops.filter((t) => t.hp > 0 || !t.fleeting);
}

// ---------- the knights of a Call to arms ----------

const CHARGE = 125; // their speed until they arrive
const RUN_UP = 95; // how far down the road they start
function callKnights(game, s, p, growth, weak) {
  const post = { x: s.x, y: s.y };
  const way = wayAt(game, s.x, s.y);
  const { next } = mapOf(game).all;
  let c = cellAt(s.x, s.y);
  for (let k = 0; k < RUN_UP / CELL && next[c] >= 0 && trailTo(post).dist[next[c]] < Infinity; k++) c = next[c];
  const men = Math.max(1, Math.round(p.men * weak));
  const trail = trailTo(post);
  for (let i = 0; i < men; i++) {
    const side = (i - (men - 1) / 2) * 9;
    let [hx, hy] = [s.x - way.y * side, s.y + way.x * side];
    if (!walkable(hx, hy)) [hx, hy] = [s.x, s.y];
    let [x, y] = [cells[c].x - trail.dirY[c] * side, cells[c].y + trail.dirX[c] * side]; // side by side, not in a file
    if (!walkable(x, y)) ({ x, y } = cells[c]);
    const life = Math.round(p.life * growth);
    game.troops.push({ ...newcomer(null, 'knight', x, y, life), hx, hy, post, rides: true, fleeting: true, left: p.lasts + i * 0.12, own: { dmg: p.blow * growth, tramples: p.tramples * growth, holds: p.holds, oath: p.oath, as: 'knights' } });
  }
}
// They ride small ones down on their way. Tells whether he is still riding.
function trample(game, t, g, dt) {
  const [dx, dy] = [t.hx - t.x, t.hy - t.y];
  const c = cellAt(t.x, t.y);
  const trail = trailTo(t.post);
  if (Math.hypot(dx, dy) < 16 || trail.next[c] < 0) walkMan(t, dx, dy, CHARGE * dt); else walkMan(t, trail.dirX[c] * CELL, trail.dirY[c] * CELL, CHARGE * dt);
  for (const e of around(game, t, 5)) {
    if (e.def.size > 4 || e.def.flies || e.under || e.aloft || e.stun > -3) continue;
    daze(e, 1.2);
    hurt(game, e, g.tramples, 'knights');
  }
  t.rides = Math.hypot(t.hx - t.x, t.hy - t.y) > 2 && Math.hypot(t.x - t.px, t.y - t.py) > 0.1;
  return t.rides;
}
function leave(game, t) {
  t.hp = 0;
  if (t.own.oath) bless(game, t, { radius: OATH, heals: t.own.oath });
  game.events.push({ type: 'leave', x: t.x, y: t.y, aim: t.aim, r: t.own.oath ? OATH : 0 });
}
const OATH = 45; // how far the light of a Last oath reaches

// The Drunken giant's swing sends everyone it hits flying, over an edge if there is one.
function fling(game, t, g, hit) {
  for (const e of hit) {
    if (e.def.king || e.hp <= 0) continue;
    const d = Math.hypot(e.x - t.x, e.y - t.y) || 1;
    Object.assign(e, { shove: g.throws * (e.def.size > 4 ? 0.4 : 1), blowX: (e.x - t.x) / d, blowY: (e.y - t.y) / d });
  }
  game.events.push({ type: 'swing', x: t.x, y: t.y });
}

export const wallPrice = (game, section) => WALL.cost[game.walls[section].level] ?? null;

/** The next kind of wall for a section. A breached section has to be repaired first. */
export function upgradeWall(game, section) {
  const w = game.walls[section];
  if (!w.hp || !pay(game, wallPrice(game, section), alsoForWall(w.level + 1))) return false;
  w.hp += wallMax(game, w.level + 1) - wallMax(game, w.level);
  w.level++;
  redraw(game);
  return true;
}

/** What the core can order at once with the tech for it: `walls` raises all standing walls by a level, `fill` puts `kind` on every empty wall, `raise` trains everyone on the walls by a level, `form` turns every `kind` of the last common level into `form`. Tells the slots or sections it is about and what it costs together. */
export function orderPlan(game, { what, kind, form }) {
  if (!isKnown(game, what === 'walls' ? 'builders' : 'muster')) return { at: [], cost: 0 };
  if (what === 'walls') {
    let { iron } = game; // no more Bastions than there is iron for
    const at = game.walls.flatMap((w, i) => (w.hp && wallPrice(game, i) !== null && (iron -= alsoForWall(w.level + 1).iron ?? 0) >= 0 ? [i] : []));
    return { at, cost: at.reduce((sum, i) => sum + wallPrice(game, i), 0) };
  }
  const posts = SLOTS.flatMap((s, i) => (s.place === 'wall' && game.walls[s.section].hp && !isShut(game, i) ? [i] : []));
  if (what === 'fill') {
    const at = canUse(game, kind) ? posts.filter((i) => !game.built[i]) : [];
    return { at, cost: at.length * price(game, kind) };
  }
  const chooses = (b) => b.level === FORM_LEVEL - 1; // these wait for somebody to pick their form
  const at = posts.filter((i) => { const b = game.built[i]; return b && (what === 'form' ? b.kind === kind && chooses(b) && isKnown(game, form) : !chooses(b) && price(game, b.kind, b.level, b.form) !== null); });
  return { at, cost: at.reduce((sum, i) => sum + price(game, game.built[i].kind, game.built[i].level, game.built[i].form ?? form), 0) };
}

/** Carries out an order for all its walls, or for none if the gold does not reach. */
export function order(game, wish) {
  const { at, cost } = orderPlan(game, wish);
  if (!at.length || !playing(game) || cost > game.gold) return false;
  for (const i of at) {
    if (wish.what === 'walls') upgradeWall(game, i);
    else if (wish.what === 'fill') build(game, i, wish.kind);
    else upgrade(game, i, wish.form);
  }
  return true;
}

const inGap = (game, i) => game.enemies.some((e) => WALL_AT[cellAt(e.x, e.y)] === i); // nobody builds a wall on a devil
// Things that can be repaired: 'core', a slot number, or 'wall0', 'wall1' and so on.
const sectionOf = (what) => (String(what).startsWith('wall') ? Number(what.slice(4)) : -1);

export function repairCost(game, what) {
  const share = 1 - rank(game, 'mend') * 0.12;
  if (what === 'core') return game.hard ? 0 : Math.ceil((coreMax(game) - game.coreHp) * CORE.repair * share);
  const wall = game.walls[sectionOf(what)];
  if (wall) return Math.ceil((1 - wall.hp / wallMax(game, wall.level)) * WALL.repair[wall.level - 1] * share);
  const b = game.built[what];
  return b?.hp ? Math.ceil((1 - b.hp / maxHp(b)) * b.spent * 0.5 * share) : 0;
}

export function repair(game, what) {
  const cost = repairCost(game, what);
  const wall = game.walls[sectionOf(what)];
  if (!cost || (wall && !wall.hp && inGap(game, sectionOf(what))) || !pay(game, cost)) return false;
  if (what === 'core') game.coreHp = coreMax(game);
  else if (wall) wall.hp = wallMax(game, wall.level);
  else game.built[what].hp = maxHp(game.built[what]);
  redraw(game);
  return true;
}

/** What the gold on hand can repair: walls, then buildings, then the core. `left` counts damaged things it can't cover. */
export function repairPlan(game) {
  const plan = { parts: [], cost: 0, left: 0 };
  for (const what of [...SECTIONS.map((_, i) => `wall${i}`), ...SLOTS.keys(), 'core']) {
    const cost = repairCost(game, what);
    if (!cost || (game.walls[sectionOf(what)]?.hp === 0 && inGap(game, sectionOf(what)))) continue;
    if (plan.cost + cost > game.gold) {
      plan.left++;
    } else {
      plan.parts.push(what);
      plan.cost += cost;
    }
  }
  return plan;
}

export function repairAll(game) {
  for (const what of repairPlan(game).parts) repair(game, what);
}

/** What comes in, a second. */
export function income(game) {
  const result = { gold: C.pay, iron: 0, crystal: 0 };
  for (const { i, g, health } of buildings(game)) if (g.yields) result[SLOTS[i].good] += g.yields * health;
  return result;
}

// ---------- waves ----------

/** Enemies still to be beaten in this wave, including those that have not come through the gates yet. */
export const enemiesLeft = (game) => game.enemies.length + game.queue.reduce((sum, g) => sum + g.count, 0);

/** Gold for calling the next wave now, on top of the living enemies. Null when that isn't possible. */
export function earlyBonus(game) {
  if (game.phase !== 'fight' || game.queue.length || game.wave === LAST_WAVE) return null;
  return Math.round(game.enemies.reduce((sum, e) => sum + ENEMIES[e.type].bounty, 0) * EARLY_BONUS * (1 + rank(game, 'horn') * 0.25));
}

/** The souls earned since this was last asked: for the dead, and for a win. */
export function harvest(game) {
  const all = Math.floor(game.kills * SOULS.perKill * (game.hard ? SOULS.trial : 1) * (1 + rank(game, 'gather') * GAIN.gather)) + (game.phase === 'won' ? SOULS.won : 0);
  const fresh = Math.max(0, all - game.paid);
  game.paid = all;
  return fresh;
}

function settleWave(game, early = 0) {
  game.payout = income(game);
  game.payout.early = early;
  game.payout.total += early;
  game.gold += game.payout.total;
  game.mana = Math.min(manaMax(game), game.mana + rank(game, 'dew') * GAIN.dew);
}

/** Starts the next wave from the build phase, or early during a fight once every enemy has appeared. */
export function startWave(game) {
  const early = earlyBonus(game);
  if (game.phase !== 'build' && early === null) return false;
  if (early !== null) {
    settleWave(game, early);
    game.wave++;
    game.events = [];
    sink(game);
    redraw(game);
    if (highTide(game.wave)) flood(game);
  }
  game.phase = 'fight';
  game.time = 0;
  game.queue = waveGroups(game.wave).map((g) => ({ type: g.type, count: g.count, gap: g.spread / g.count, at: g.after }));
  for (const b of game.built) if (b) Object.assign(b, { full: 0, fed: 0 });
  recall(game);
  redraw(game); // the horde takes a fresh look at how battered the walls are
  return true;
}

// The tide comes in on those who were called too early: it takes whoever is on a causeway, and the rest turn to another crossing.
function flood(game) {
  for (const e of game.enemies) {
    if (e.def.flies) continue;
    if (TIDE_LAND[cellAt(e.x, e.y)]) drown(game, e, e.x, e.y);
    else if (!e.over) e.bridge = chooseBridge(game, e.type, e);
  }
  game.enemies = game.enemies.filter((e) => e.hp > 0);
}

// The lava rises over the low spots for good. What stood there is paid back in full: the player was told, but not asked.
function sink(game) {
  SLOTS.forEach(({ x, y, sinks }, slot) => {
    if (sinks !== game.wave) return;
    const gold = game.built[slot]?.spent ?? 0;
    game.gold += gold;
    game.built[slot] = null;
    game.troops = game.troops.filter((t) => t.slot !== slot);
    game.events.push({ type: 'sink', x, y, gold });
  });
}

function drown(game, e, x, y) {
  game.events.push({ type: 'fall', enemy: e.type, aim: e.aim, x, y });
  hurt(game, e, Infinity);
}

export const enemyHp = (type, wave, hard = false) => Math.round(ENEMIES[type].hp * MAP.tough * (ENEMIES[type].king ? MAP.king ?? 1 : 1) * (hard ? HARD : 1) * HP_GROWTH ** (wave - 1) * LATE_GROWTH ** Math.max(0, wave - 10));

function spawn(game, type) {
  const gates = openGates(game);
  if (!gates.length) return;
  const gate = PORTALS[gates[Math.floor(random(game) * gates.length)]];
  const [x, y] = [gate.x + random(game) * 8 - 4, gate.y + random(game) * 24 - 12];
  game.enemies.push(devil(game, type, x, y, ENEMIES[type].flies ? 0 : chooseBridge(game, type, gate, () => 1 + random(game) * 0.3), false));
}

function devil(game, type, x, y, bridge, over) {
  const hp = enemyHp(type, game.wave, game.hard);
  return {
    type, def: TRAITS[type], hp, maxHp: hp, x, y, px: x, py: y, bridge, over,
    cooldown: random(game), rhythm: 0.5 + random(game) * 0.9, slow: 0, slowLeft: 0, frozen: 0, stun: -9, burn: 0, burnLeft: 0, catching: false, brittle: 1, brittleLeft: 0, burst: 0, held: null, wounded: -1, trick: ENEMIES[type].trick?.every ?? 0, wind: 0, rest: 0, haste: 0, hasteLeft: 0, wet: false, marked: 0, marks: 0, haul: 0, by: null, aloft: null, shove: 0, blowX: 0, blowY: 0, hurt: 0, aim: 0, striking: false, under: false, left: Infinity,
  };
}

// ---------- the caravan ----------

const WAY = curve((MAP.trade ?? []).map(([x, y]) => ({ x, y }))); // from gate to gate
/** Where the caravan is, the point it is heading for, and how far apart the two points around it are. */
export function caravanAt(b) {
  const n = Math.min(b.way ?? 0, WAY.length - 1.001);
  const [i, f] = [Math.floor(n), n % 1];
  const at = (k) => WAY[b.home ? WAY.length - 1 - k : k];
  return { x: at(i).x + (at(i + 1).x - at(i).x) * f, y: at(i).y + (at(i + 1).y - at(i).y) * f, to: at(i + 1), leg: Math.hypot(at(i + 1).x - at(i).x, at(i + 1).y - at(i).y) };
}
function trade(game, dt) {
  for (const b of game.built) {
    if (b?.kind !== 'caravan') continue;
    const arms = armsOf(game, b);
    const spot = caravanAt(b);
    b.waits = game.enemies.some((e) => e.over && !e.def.flies && Math.hypot(e.x - spot.x, e.y - spot.y) < arms.wary);
    if (b.waits) continue;
    b.way = (b.way ?? 0) + (arms.pace * dt) / spot.leg;
    if (b.way < WAY.length - 1) continue;
    Object.assign(b, { way: 0, home: !b.home });
    game.gold += arms.fare;
    game.events.push({ type: 'fare', x: spot.x, y: spot.y, gold: arms.fare });
  }
}

// ---------- the horde ----------

const HASH = 8; // side of the squares used to find neighbors
const WIDE = FIELD.w / HASH + 2;
const squareOf = (x, y) => Math.floor(y / HASH + 1) * WIDE + Math.floor(x / HASH + 1);

// Enemies by square, as linked lists over flat arrays: `heads` holds the first enemy of a square, `links` the next one.
const heads = new Int32Array(WIDE * (FIELD.h / HASH + 3));
let [links, nearX, nearY, bulk] = [new Int32Array(0)];
function crowd(game) {
  const list = game.enemies;
  if (links.length < list.length) {
    links = new Int32Array(list.length * 2);
    [nearX, nearY, bulk] = [0, 0, 0].map(() => new Float32Array(list.length * 2));
  }
  heads.fill(-1);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const s = squareOf(e.x, e.y);
    nearX[i] = e.x;
    nearY[i] = e.y;
    bulk[i] = e.def.size;
    links[i] = heads[s];
    heads[s] = i;
  }
}

function moveEnemy(game, map, e, self, dt) {
  const { def } = e;
  e.px = e.x; // where it was a step ago, for smooth drawing
  e.py = e.y;
  const man = e.held; // the soldier who has it busy, told anew every step
  e.held = null;
  e.hurt -= dt;
  e.slowLeft -= dt;
  e.frozen -= dt;
  e.stun -= dt;
  e.brittleLeft -= dt;
  e.marked -= dt;
  e.hasteLeft -= dt;
  if (e.aloft) { soar(game, e, dt); return; }
  if (e.shove > 0) { blown(game, map, e, dt); return; }
  if (e.frozen > 0 || e.stun > 0 || e.wind > 0 || e.rest > 0) return; // `wind` and `rest`: a boss is busy with its trick

  const c = cellAt(e.x, e.y);
  if (TOWN_SIDE[c]) e.over = true;
  if (def.flies) { fly(game, map, e, def, dt); return; }
  if (!e.over && CROSSING[e.bridge].dist[c] === Infinity) e.bridge = Math.max(0, CROSSING.findIndex((f) => f.dist[c] < Infinity)); // shoved onto another bridge
  const field = def.swims ? map.swim : !e.over ? CROSSING[e.bridge] : onward(map, def, c);
  if (def.swims) e.wet = LAVA[c] === 1;
  e.left = field.dist[c] + (e.over ? 0 : 1000);

  if (e.haul > 0) { // on the hook
    const move = Math.min(e.haul, 130 * dt);
    e.haul -= move;
    if (!follow(game, map, e, field, -move)) e.haul = 0;
    return;
  }

  if (def.digs) dig(game, e, c);
  let speed = def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1) * (e.hasteLeft > 0 ? 1 + e.haste : 1) * (e.under ? 0.6 : 1);
  if (HIGH[c]) speed *= CLIMB;
  const trap = map.trapAt[c];
  if (trap >= 0) speed *= stepOnTrap(game, trap, e);
  if (e.hp <= 0) return;

  const foe = man?.hp > 0 ? { man } : e.over ? foeOf(game, map, field, c, e, def) : null;
  e.striking = Boolean(foe);
  if (foe) strike(game, foe, e, def, dt);

  // Push away from neighbors, so the horde spreads out and piles up instead of stacking.
  let [px, py] = [0, 0];
  let met = 0;
  const { x, y } = e;
  const { size } = def;
  const [next, xs, ys, sizes] = [links, nearX, nearY, bulk]; // read a dozen times per enemy, which is quicker from here
  const home = squareOf(x, y);
  const wide = size > 6 ? 2 : 1;
  for (let sy = -wide; sy <= wide && met < 14; sy++) {
    for (let sx = -wide; sx <= wide && met < 14; sx++) {
      for (let o = heads[home + sy * WIDE + sx]; o >= 0; o = next[o]) {
        if (o === self) continue;
        const dx = x - xs[o];
        const dy = y - ys[o];
        const room = (size + sizes[o]) * 1.05;
        const d2 = dx * dx + dy * dy;
        if (d2 >= room * room) continue;
        const d = Math.sqrt(d2) || 0.01;
        const force = ((room - d) / d) * (sizes[o] / size);
        px += dx * force;
        py += dy * force;
        if (++met >= 14) break;
      }
    }
  }
  const go = e.guards !== undefined || (foe && !(foe.man && def.king)) ? 0 : speed;
  if (go && squeezes(game, e, dt)) [px, py] = [0, 0];
  const press = px * px + py * py < 10 ? 8 : Math.min(1, 26 / (Math.hypot(px, py) * 8)) * 8; // most are hardly pushed, and Math.hypot is slow
  // Everyone strays from the straight line in their own rhythm, so the horde fills the roads instead of marching in file. At the edge of one they turn back to it.
  const stray = go && BROAD[c] ? Math.sin(game.time * e.rhythm + e.rhythm * 40) * 0.75 : 0;
  let [dirX, dirY] = [field.dirX[c], field.dirY[c]];
  if (stray) {
    const [cos, sin] = [Math.cos(stray), Math.sin(stray)];
    [dirX, dirY] = [dirX * cos - dirY * sin, dirX * sin + dirY * cos];
  }
  const [mx, my] = [(dirX * go + px * press) * dt, (dirY * go + py * press) * dt];
  if (go) e.aim = turn(e.aim, Math.atan2(dirY, dirX), dt * 8);

  const open = (x, y) => canStand(game, map, x, y, e.under, def.swims);
  if (open(e.x + mx, e.y + my)) { e.x += mx; e.y += my; return; }
  if (go && field.next[c] >= 0) { // snagged on a corner: take the next cell of the path exactly
    const next = field.next[c]; // worked out here instead of read from `cells`, which made this function several times slower
    const dx = (next % COLS) * CELL + CELL / 2 - e.x;
    const dy = Math.floor(next / COLS) * CELL + CELL / 2 - e.y;
    const k = Math.min(1, (go * dt) / (Math.hypot(dx, dy) || 1));
    if (open(e.x + dx * k, e.y + dy * k)) { e.x += dx * k; e.y += dy * k; return; }
  }
  if (open(e.x + mx, e.y)) e.x += mx;
  else if (open(e.x, e.y + my)) e.y += my;
}

// Two big ones bound for different bridges can meet head-on and hold each other up for good, and the wave would never end.
// Whoever wants to go on but has stood still for `after` seconds, face to face with another, pays no heed to its neighbors for `lasts` seconds.
// Only among the last `few` of a wave: a crowd pushes such a pair apart, and what happens at the walls stays as it is.
const SQUEEZE = { few: 12, after: 3, lasts: 1, still: 6 }; // `still`: it has not come further than this
function squeezes(game, e, dt) {
  if (game.enemies.length > SQUEEZE.few || game.queue.length) return false;
  if (e.slip > 0) { e.slip -= dt; return true; }
  if (!(Math.abs(e.x - e.stoodX) < SQUEEZE.still && Math.abs(e.y - e.stoodY) < SQUEEZE.still)) { // also when it has not stood anywhere yet
    Object.assign(e, { stoodX: e.x, stoodY: e.y, stood: 0 });
    return false;
  }
  e.stood += dt;
  if (e.stood < SQUEEZE.after) return false;
  e.stood -= 1; // when it merely waits, look again in a second
  if (!game.enemies.some((o) => o !== e && !o.def.flies && Math.cos(o.aim - e.aim) < -0.5 && Math.hypot(o.x - e.x, o.y - e.y) < (o.def.size + e.def.size) * 1.05)) return false;
  e.slip = SQUEEZE.lasts;
  return true;
}

// Under a standing wall it goes, and up again behind it.
function dig(game, e, c) {
  const under = game.walls[TUNNEL_AT[c]]?.hp > 0;
  if (under !== e.under) game.events.push({ type: 'dig', x: e.x, y: e.y, up: !under });
  e.under = under;
}

/** Moves one along the way of a field, or back against it. False when something is in the way. */
function follow(game, map, e, field, move) {
  const c = cellAt(e.x, e.y);
  const [x, y] = [e.x + field.dirX[c] * move, e.y + field.dirY[c] * move];
  if (!canStand(game, map, x, y)) return false;
  Object.assign(e, { x, y, aim: Math.atan2(field.dirY[c], field.dirX[c]) });
  return true;
}

// In the air, thrown by a Devil slinger. Where it comes down it hurts everyone, itself too.
const SOAR = 0.8; // seconds
function soar(game, e, dt) {
  const a = e.aloft;
  a.t = Math.min(1, a.t + dt / SOAR);
  e.x = a.x0 + (a.x1 - a.x0) * a.t;
  e.y = a.y0 + (a.y1 - a.y0) * a.t;
  if (a.t < 1) return;
  Object.assign(e, { aloft: null, over: a.over, bridge: a.bridge });
  game.events.push({ type: 'slam', x: e.x, y: e.y, r: a.r });
  for (const o of around(game, e, a.r)) if (!o.def.flies) hurt(game, o, a.dmg, 'hook');
}

// Straight over everything, weaving a little so a flock spreads out.
function fly(game, map, e, def, dt) {
  const to = preyOf(map, e);
  const [dx, dy] = [to.x - e.x, to.y - e.y];
  const d = Math.hypot(dx, dy) || 1;
  e.left = d + (e.over ? 0 : 1000);
  e.haul = 0;
  e.striking = d < (to.slot === undefined ? CORE.r + def.size + 5 : 12 + def.size);
  if (e.striking) { strike(game, to.slot === undefined ? { core: to } : { slot: to.slot }, e, def, dt); return; }
  const a = Math.atan2(dy, dx) + Math.sin(game.time * e.rhythm + e.rhythm * 40) * Math.min(0.6, d / 80);
  const go = def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1) * dt;
  e.x += Math.cos(a) * go;
  e.y += Math.sin(a) * go;
  e.aim = turn(e.aim, a, dt * 8);
}

// Thrown by the Drunken giant: anything in the way stops it, but a drop swallows it.
function blown(game, map, e, dt) {
  const move = Math.min(e.shove, 150 * dt);
  const [x, y] = [e.x + e.blowX * move, e.y + e.blowY * move];
  if (e.def.flies) {
    Object.assign(e, { x: Math.max(0, Math.min(FIELD.w - 1, x)), y: Math.max(0, Math.min(FIELD.h - 1, y)), shove: e.shove - move });
  } else if ((DEEP[cellAt(x, y)] && !(e.def.swims && LAVA[cellAt(x, y)])) || (TIDE_LAND[cellAt(x, y)] && map.solid[cellAt(x, y)])) {
    drown(game, e, x, y);
  } else if (canStand(game, map, x, y, false, e.def.swims)) {
    Object.assign(e, { x, y, shove: e.shove - move });
  } else {
    e.shove = 0;
  }
}

function canStand(game, map, x, y, under = false, swims = false) {
  const n = cellAt(x, y);
  return x >= 0 && x < FIELD.w && (!map.solid[n] || (swims && LAVA[n] === 1)) && !(!under && WALL_AT[n] >= 0 && game.walls[WALL_AT[n]].hp > 0);
}

function turn(from, to, share) {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return from + d * Math.min(1, share);
}

// Returns how fast the enemy can go on; a spike pit swallows it as long as there is room.
function stepOnTrap(game, slot, e) {
  const b = game.built[slot];
  const g = armsOf(game, b);
  if (g.drag) {
    if (g.burn) ignite(e, g.burn, false);
    if (g.hold) daze(e, g.hold);
    return 1 - g.drag;
  }
  if (e.def.king) { // too big to fall in
    if (!g.wound || e.wounded === slot) return 1;
    e.wounded = slot; // once per grave
    game.events.push({ type: 'wound', x: e.x, y: e.y });
    hurt(game, e, e.maxHp * g.wound, b.kind);
    return 1;
  }
  const bulk = e.def.size > 4 && !g.wound ? 6 : 1;
  if (b.full + bulk <= g.room) {
    b.full += bulk;
    hurt(game, e, Infinity);
  }
  return 1;
}

const PATIENCE = 80; // seconds into a wave after which the last Scorpions come closer, or one behind the town would throw for minutes with nobody in reach of it
// What stands in the way within arm's length: a wall section, a building or the core.
function foeOf(game, map, field, c, e, def) {
  if (def.hurls && (game.queue.length || game.time < PATIENCE)) {
    let [best, hurl] = [def.hurls, -1];
    SECTIONS.forEach((s, i) => { const d = game.walls[i].hp ? gapTo(e, s.a, s.b) : Infinity; if (d < best) [best, hurl] = [d, i]; });
    if (hurl >= 0) return { hurl };
  }
  let ahead = c;
  for (let k = 0; k < 2 + def.size / CELL; k++) {
    ahead = field.next[ahead];
    if (ahead < 0) break;
    if (!def.digs && WALL_AT[ahead] >= 0 && game.walls[WALL_AT[ahead]].hp > 0) return { section: WALL_AT[ahead] };
  }
  for (const i of def.raids ? map.best : def.hunts ? map.prey : map.town) if (Math.hypot(e.x - SLOTS[i].x, e.y - SLOTS[i].y) < 14 + def.size) return { slot: i };
  const core = CORES.find((o, k) => map.bare.includes(k) && Math.hypot(e.x - o.x, e.y - o.y) < CORE.r + def.size + 5);
  return core ? { core } : null;
}

const FLIGHT = 1.1; // seconds a Scorpion's rock is in the air
function dropRocks(game, dt) {
  game.rocks = game.rocks.filter((r) => {
    r.in -= dt;
    if (r.in > 0) return true;
    game.events.push({ type: 'rock', x: r.x, y: r.y });
    gnaw(game, r.section, r.dmg);
    return false;
  });
}

function strike(game, foe, e, def, dt) {
  const spot = foe.man ? foe.man : foe.core ? foe.core : foe.slot !== undefined ? SLOTS[foe.slot] : foe.hurl !== undefined ? SECTIONS[foe.hurl] : null; // a wall is where they were going anyway
  if (spot) e.aim = Math.atan2(spot.y - e.y, spot.x - e.x);
  if (def.blast) { hurt(game, e, Infinity, 'blast'); return; }
  e.cooldown -= dt;
  if (e.cooldown > 0) return;
  e.cooldown = def.every ?? 1;
  if (foe.hurl !== undefined) {
    game.rocks.push({ section: foe.hurl, dmg: def.atk, x: spot.x, y: spot.y, in: FLIGHT });
    game.events.push({ type: 'hurl', x: e.x, y: e.y, to: spot, lasts: FLIGHT });
  } else if (foe.man) {
    strikeMan(game, foe.man, def.atk);
  } else if (foe.core) {
    game.coreHp = Math.max(0, game.coreHp - def.atk * 0.4);
    game.low = Math.min(game.low, game.coreHp);
    game.events.push({ type: 'smash', x: foe.core.x, y: foe.core.y, core: true });
    if (!game.coreHp && rank(game, 'stand') && !game.stood) lastStand(game);
    if (!game.coreHp) game.phase = 'lost';
  } else if (foe.slot !== undefined) {
    batter(game, foe.slot, def.atk);
  } else if (game.walls[foe.section].hp) {
    game.events.push({ type: 'chip', x: e.x, y: e.y });
    gnaw(game, foe.section, def.atk);
    if (game.thorns) hurt(game, e, game.thorns, 'thorns');
  }
}

// The core's last strength, once a battle.
function lastStand(game) {
  game.stood = true;
  game.coreHp = coreMax(game) / 4;
  for (const o of CORES) game.events.push({ type: 'stand', x: o.x, y: o.y, r: CORE.range * 1.6 });
  for (const o of CORES) for (const e of around(game, o, CORE.range * 1.6)) hurt(game, e, e.def.king ? e.maxHp * 0.3 : e.hp * 10, 'core');
}

function batter(game, slot, dmg) {
  const [b, spot] = [game.built[slot], SLOTS[slot]];
  if (!b?.hp) return;
  b.hp = Math.max(0, b.hp - dmg);
  game.events.push({ type: 'smash', x: spot.x, y: spot.y });
  if (b.hp) return;
  game.built[slot] = null;
  game.troops = game.troops.filter((t) => t.slot !== slot);
  if (spot.place === 'plot') game.lost++;
  game.events.push({ type: 'ruin', x: spot.x, y: spot.y, camp: spot.place === 'claim', was: { kind: b.kind, level: b.level, form: b.form } });
  redraw(game);
}

function gnaw(game, section, dmg) {
  const w = game.walls[section];
  if (!w.hp) return;
  w.hp = Math.max(0, w.hp - dmg);
  if (w.hp) return;
  w.down = 0;
  const bell = best(game, 'rings');
  if (bell) { game.alarm = bell.rings; game.events.push({ type: 'bell', x: SLOTS[bell.i].x, y: SLOTS[bell.i].y, seconds: bell.rings }); }
  game.events.push({ type: 'breach', x: SECTIONS[section].x, y: SECTIONS[section].y, section });
  redraw(game);
}

function blowUp(game, { x, y, def: { blast, reach } }) {
  game.events.push({ type: 'blast', x, y, r: reach });
  for (const t of game.troops) if (Math.hypot(t.x - x, t.y - y) < reach) strikeMan(game, t, blast);
  SECTIONS.forEach((s, i) => { if (gapTo({ x, y }, s.a, s.b) < reach) gnaw(game, i, blast); });
  SLOTS.forEach((s, i) => { if (Math.hypot(s.x - x, s.y - y) < reach + 8) batter(game, i, blast); });
}

// What some of them do all the time, once a second or less often.
function workMagic(game, dt) {
  const beat = ticks(game, dt, 1);
  if (beat && game.bodies.length) game.bodies = game.bodies.filter((b) => b.until > game.time);
  for (const e of game.enemies) {
    const { heals, trick, reach } = e.def;
    if (e.hp <= 0 || e.frozen > 0 || e.stun > 0) continue;
    if (heals && beat) {
      const weak = around(game, e, reach).filter((o) => o.hp < o.maxHp && !o.def.heals); // they can't keep each other alive
      for (const o of weak) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * heals * (o.def.king ? 0.08 : 1));
      if (weak.length) game.events.push({ type: 'heal', x: e.x, y: e.y, r: reach });
    }
    if (e.def.raises && ticks(game, dt, 0.5, e.rhythm)) raise(game, e);
    if (trick) perform(game, e, trick, dt);
  }
}

// What a boss can do, by the kind of its `trick`: whom it reaches now, nearest first, and what happens to them.
const byGap = (e, list, at = (o) => o) => list.map((o) => ({ o, d: Math.hypot(at(o).x - e.x, at(o).y - e.y) })).filter(({ d }) => d < e.def.reach).sort((a, b) => a.d - b.d).map(({ o }) => o);
const TRICKS = {
  gulp: {
    reaches: (game, e) => byGap(e, game.troops.filter((t) => t.hp > 0 && !t.fleeting && !HEROES[t.type] && MEN[t.type].size < 4)), // heroes and giants stick in his throat
    act(game, e, { heals }, [t]) {
      Object.assign(t, { hp: 0, back: armsOfMan(game, t).back, striking: false });
      if (game.fell.length < 40) game.fell.push({ x: t.x, y: t.y });
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * heals);
      game.events.push({ type: 'gulp', x: e.x, y: e.y, man: t.type, level: game.built[t.slot]?.level ?? 1, to: { x: t.x, y: t.y } });
    },
  },
  web: {
    reaches: (game, e) => byGap(e, [...SLOTS.keys()].filter((i) => SLOTS[i].place === 'tower' && game.built[i] && !game.built[i].web), (i) => SLOTS[i]),
    act(game, e, { count, lasts, taps }, near) {
      const at = near.slice(0, count);
      for (const i of at) Object.assign(game.built[i], { web: { left: lasts, taps }, on: [] });
      game.events.push({ type: 'web', x: e.x, y: e.y, at });
    },
  },
  drum: {
    reaches: (game, e) => around(game, e, e.def.reach).filter((o) => !o.def.king),
    act(game, e, { haste, lasts }, near) {
      for (const o of near) Object.assign(o, { haste, hasteLeft: lasts });
      game.events.push({ type: 'drum', x: e.x, y: e.y, r: e.def.reach });
    },
  },
};
/** It counts down to its trick, waits until somebody is in reach, and shows what is coming before it does it. */
function perform(game, e, trick, dt) {
  const { reaches, act } = TRICKS[trick.kind];
  e.rest -= dt;
  if (e.wind > 0) {
    if ((e.wind -= dt) > 0) return;
    const near = reaches(game, e);
    Object.assign(e, { wind: 0, trick: trick.every, rest: near.length ? trick.rests : 0 }); // whoever got away in time is safe
    if (near.length) act(game, e, trick, near);
    return;
  }
  if ((e.trick -= dt) > 0) return;
  const [first] = reaches(game, e);
  if (first === undefined) return;
  const at = SLOTS[first] ?? first;
  Object.assign(e, { wind: trick.winds, striking: false, aim: Math.atan2(at.y - e.y, at.x - e.x) });
  game.events.push({ type: 'wind', x: e.x, y: e.y });
}
/** A tap on a tower under a web: the last one tears it off. Says whether there was one. */
export function tear(game, slot) {
  const b = game.built[slot];
  if (!b?.web) return false;
  if (--b.web.taps <= 0) b.web = null;
  return true;
}

const BURNS = ['fire', 'nest', 'meteor', 'bell']; // what these kill stays dead
// The bodies a Bonecaller can still use. One raised never leaves another, or it would go on forever.
const leaveBody = (game, e, kind) => { if (kind && !BURNS.includes(kind) && !(e.burnLeft > 0) && e.type !== 'risen' && !e.def.king && !e.def.flies) game.bodies.push({ x: e.x, y: e.y, bridge: e.bridge, over: e.over, until: game.time + 5 }); };
function raise(game, e) {
  const near = game.bodies.filter((b) => Math.hypot(b.x - e.x, b.y - e.y) < e.def.reach).slice(-e.def.raises);
  if (!near.length) return;
  game.bodies = game.bodies.filter((b) => !near.includes(b));
  for (const b of near) game.hatched.push(devil(game, 'risen', b.x, b.y, b.bridge, b.over));
  game.events.push({ type: 'raise', x: e.x, y: e.y, at: near.map(({ x, y }) => ({ x, y })) });
}

// `quiet` damage bites all the time and would leave them flashing.
function hurt(game, e, dmg, kind, quiet = kind === 'fire' || kind === 'beam') {
  if (e.hp <= 0 || (e.under && dmg < Infinity)) return;
  const hit = dmg * (kind in POWERS || kind === 'core' ? 1 : game.edge) * (e.def.takes[kind] ?? 1) * (e.brittleLeft > 0 ? e.brittle : 1) * (e.marked > 0 ? 1 + e.marks : 1);
  e.hp -= hit;
  if (!quiet) e.hurt = 0.1;
  if (e.hp > 0) return;
  const { bounty } = e.def;
  const tithe = Math.max(0, ...game.tithes.filter((t) => Math.hypot(t.x - e.x, t.y - e.y) < t.r).map((t) => t.gold)); // one camp's share, not all
  game.gold += bounty * C.bounty + tithe;
  game.kills++;
  game.events.push({ type: 'death', enemy: e.type, x: e.x, y: e.y, aim: e.aim, by: kind, tithe });
  if (RAISING) leaveBody(game, e, kind);
  if (kind && e.def.blast) blowUp(game, e); // not when a pit swallowed it
  if (kind) for (let i = 0; i < e.def.brood; i++) game.hatched.push(devil(game, 'mite', e.x + Math.cos(i * 2.4) * 0.5, e.y + Math.sin(i * 2.4) * 0.5, e.bridge, e.over)); // they join after this step, so nothing kills them on their way out
  if (e.burnLeft > 0 && e.catching) for (const o of around(game, e, 9)) ignite(o, e.burn, true);
  if (e.brittleLeft > 0 && e.burst) {
    game.events.push({ type: 'burst', x: e.x, y: e.y });
    for (const o of around(game, e, 14)) hurt(game, o, e.maxHp * e.burst, 'frost');
  }
}

// What marks a devil: the stronger and the longer one stays.
function mark(e, seconds, marks) { e.marks = e.marked > 0 ? Math.max(e.marks, marks) : marks; e.marked = Math.max(e.marked, seconds); }

const around = (game, { x, y }, r) => game.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= r + e.def.size);
const BURN = 3; // seconds
function ignite(e, burn, catching) {
  e.burn = e.burnLeft > 0 ? Math.max(e.burn, burn) : burn;
  e.burnLeft = BURN;
  e.catching = catching;
}
// Bosses can't be stunned, and nobody twice within three seconds: many Earthshakers would hold the horde forever.
function daze(e, seconds) {
  if (!e.def.king && !(e.stun > -3)) e.stun = seconds;
}

function chill(e, slow, seconds) {
  e.slow = e.slowLeft > 0 ? Math.max(e.slow, slow) : slow;
  e.slowLeft = seconds;
}

// ---------- towers, archers, powers and the core ----------

const LOW = ['cannon', 'pots']; // these can't aim at what flies
function fireTowers(game, dt) {
  game.built.forEach((b, i) => {
    const arms = b && armsOf(game, b);
    if (b?.web && (b.web.left -= dt) <= 0) b.web = null;
    if (!arms?.range || arms.men || b.web) return;
    b.cooldown -= dt * (game.alarm > 0 ? 2 : 1);
    if (b.cooldown > 0) return;
    const { x, y } = SLOTS[i];
    const far = arms.range ** 2;
    const seen = game.enemies.filter((e) => (e.x - x) ** 2 + (e.y - y) ** 2 <= far && e.hp > 0 && !e.under && !(e.def.flies && LOW.includes(b.kind)));
    if (b.on?.length) b.on = b.on.filter((o) => seen.includes(o.e));
    if (!seen.length) return;
    b.cooldown = 1 / arms.rate;
    if (arms.warm) { shine(game, b, arms, seen); return; }
    if (arms.chain) { storm(game, arms, seen, x, y); return; }
    if (arms.pulls) { hook(game, b, arms, seen, x, y); return; }
    if (arms.slings) { sling(game, b, arms, seen, x, y); return; }
    if (arms.glare) { shineOn(game, b, arms, seen, x, y); return; }
    if (arms.guns) { broadside(game, b, arms, seen, x, y); return; }
    if (arms.tolls) { toll(game, arms, seen, x, y); return; }
    if (arms.riders) { charge(game, b, arms, seen, x, y); return; }
    if (arms.breath) { breathe(game, b, arms, seen, x, y); return; }
    if (arms.dives) { dive(game, b, arms, seen, x, y); return; }
    if (arms.pours) { if (!pour(game, arms, seen, x, y)) b.cooldown = 0.3; return; }
    if (arms.lobs) { lob(game, b, arms, seen, SLOTS[i]); return; }
    if (arms.bolts) { chant(game, b, arms, seen, x, y); return; }
    if (arms.arrows) {
      const hits = b.form === 'marksmen' ? seen.sort((p, q) => q.hp - p.hp).slice(0, arms.arrows) : Array.from({ length: arms.arrows }, () => seen[Math.floor(random(game) * seen.length)]);
      for (const e of hits) {
        if (arms.burn) ignite(e, arms.burn, Boolean(arms.catching));
        hurt(game, e, arms.dmg, arms.as ?? b.kind);
        if (arms.finish && !e.def.king && e.hp < e.maxHp * arms.finish) hurt(game, e, e.maxHp, arms.as);
      }
      game.events.push({ type: 'volley', form: b.form, x, y, at: hits.map((e) => ({ x: e.x, y: e.y })) });
      return;
    }
    if (b.form === 'blizzard') { // no shots: it howls over everyone in reach
      b.gusts = (b.gusts ?? 0) + 1;
      const hold = b.gusts % arms.every === 0 ? arms.hold : 0; // seconds
      for (const e of seen) {
        chill(e, arms.slow, 1);
        if (hold && !e.def.king) e.frozen = Math.max(e.frozen, arms.hold);
        hurt(game, e, arms.dmg, b.kind);
      }
      game.events.push({ type: 'gust', x, y, r: arms.range, hold });
      return;
    }
    const target = seen.reduce((a, e) => ((arms.big ? e.hp > a.hp : e.left < a.left) ? e : a));
    b.aim = Math.atan2(target.y - y, target.x - x);
    game.events.push({ type: 'fire', kind: b.kind, form: b.form, x, y, aim: b.aim, r: arms.range });
    const fan = arms.fan ?? 1;
    for (let n = 0; n < fan && arms.pierce; n++) {
      const a = b.aim + (n - (fan - 1) / 2) * 0.12;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      game.shots.push({ kind: b.kind, form: b.form, arms, x: x + dx * 8, y: y + dy * 8, px: x, py: y, dx, dy, go: arms.range * 1.1, hits: [] });
    }
    if (arms.pierce) return;
    const [dx, dy] = [Math.cos(b.aim), Math.sin(b.aim)];
    game.shots.push({ kind: b.kind, form: b.form, arms, x: x + dx * 8, y: y + dy * 8, px: x, py: y, dx, dy, go: Math.max(4, Math.hypot(target.x - x, target.y - y) - 8), whole: Math.hypot(target.x - x, target.y - y) });
  });
}

// ---------- who else stands on the walls ----------

// Every pot from another man on the wall, at someone in the crowd.
function lob(game, b, arms, seen, { x, y, section }) {
  const { a, b: end } = SECTIONS[section];
  for (let n = 0; n < arms.lobs; n++) {
    const e = seen[Math.floor(random(game) * seen.length)];
    const t = 0.2 + (0.6 * (n + 0.5)) / arms.lobs;
    const [px, py] = [a.x + (end.x - a.x) * t, a.y + (end.y - a.y) * t];
    const far = Math.max(4, Math.hypot(e.x - px, e.y - py));
    game.shots.push({ kind: 'pots', form: b.form, arms, x: px, y: py, px, py, dx: (e.x - px) / far, dy: (e.y - py) / far, go: far, whole: far });
  }
  game.events.push({ type: 'fire', kind: 'pots', form: b.form, x, y, aim: 0, r: arms.range });
}

// The mages pick the toughest; the light of the Storm callers goes on from there to whoever is near.
function chant(game, b, arms, seen, x, y) {
  const tough = seen.sort((p, q) => q.hp - p.hp);
  const hits = arms.jumps ? leaps(seen, arms.jumps, tough[0]) : tough.slice(0, arms.bolts);
  game.events.push({ type: 'spell', form: b.form, x, y, at: hits.map(seenAt) });
  for (const e of hits) {
    hurt(game, e, arms.dmg, 'mages');
    if (arms.hex) mark(e, arms.lasts, arms.hex);
  }
}

// Lightning from the shrine: it jumps from one to the nearest next, as long as that is close enough.
const LEAP = 34;
// Those something passes through that jumps from the front of the horde, or from `first`, to the nearest next, `most` at a time.
function leaps(seen, most, first = seen.reduce((a, o) => (o.left < a.left ? o : a))) {
  const hits = [];
  const free = new Set(seen);
  let e = first;
  while (e && hits.length < most) {
    free.delete(e);
    hits.push(e);
    let [next, best] = [null, LEAP ** 2];
    for (const o of free) { const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d < best) [next, best] = [o, d]; }
    e = next;
  }
  return hits;
}
const seenAt = (e) => ({ x: e.x, y: e.y - e.def.flies });
function storm(game, arms, seen, x, y) {
  const hits = leaps(seen, arms.chain);
  game.events.push({ type: 'arc', x, y, at: hits.map(seenAt) });
  for (const e of hits) hurt(game, e, arms.dmg, 'shrine');
}

// ---------- towers from the tech tree ----------

const loose = (e) => !e.def.king && !e.def.flies && !(e.haul > 0) && !e.aloft; // can be grabbed
function hook(game, b, arms, seen, x, y) {
  const hits = seen.filter(loose).sort((p, q) => q.hp - p.hp).slice(0, arms.hooks ?? 1);
  if (!hits.length) return;
  b.aim = Math.atan2(hits[0].y - y, hits[0].x - x);
  game.events.push({ type: 'hook', form: b.form, x, y, at: hits.map(seenAt) });
  for (const e of hits) { Object.assign(e, { haul: arms.pulls, by: { x, y } }); hurt(game, e, arms.dmg, 'hook'); }
}

// Grabs the toughest and throws it where the crowd is thickest.
function sling(game, b, arms, seen, x, y) {
  const shot = seen.filter(loose).sort((p, q) => q.hp - p.hp)[0];
  const crowd = (e) => seen.reduce((n, o) => n + (o !== shot && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < arms.splash ** 2), 0);
  const marks = seen.filter((e) => e !== shot && !e.def.flies && !e.aloft && !e.wet); // a walker would never get out of the lava
  if (!shot || !marks.length) return;
  const mark = marks.filter((_, i) => i % Math.ceil(marks.length / 12) === 0).map((e) => [crowd(e), e]).sort((p, q) => q[0] - p[0])[0][1];
  b.aim = Math.atan2(mark.y - y, mark.x - x);
  shot.aloft = { t: 0, x0: shot.x, y0: shot.y, x1: mark.x, y1: mark.y, over: mark.over, bridge: mark.bridge, r: arms.splash, dmg: arms.dmg + arms.slings * shot.hp };
  game.events.push({ type: 'sling', x, y, at: seenAt(shot) });
}

// The dragon breathes along a line as long as its reach. The fire hits everyone in it and stays on the ground.
function breathe(game, b, arms, seen, x, y) {
  const target = seen.reduce((a, e) => (e.left < a.left ? e : a));
  b.aim = Math.atan2(target.y - y, target.x - x);
  const [dx, dy] = [Math.cos(b.aim), Math.sin(b.aim)];
  for (const e of seen) if ((e.x - x) * dx + (e.y - y) * dy > 0 && Math.abs((e.x - x) * dy - (e.y - y) * dx) < arms.breath + e.def.size) hurt(game, e, arms.dmg, 'nest');
  for (let d = 24; d <= arms.range; d += arms.breath * 1.4) game.fires.push({ x: x + dx * d, y: y + dy * d, r: arms.breath, dmg: arms.fire, left: arms.lasts });
  game.events.push({ type: 'breath', x, y, aim: b.aim, r: arms.range });
}

// The lighthouse turns its lamp on the front of the horde. Everyone in the light is dazzled and takes more damage from everything.
function shineOn(game, b, arms, seen, x, y) {
  const target = seen.reduce((a, e) => (e.left < a.left ? e : a));
  b.aim = Math.atan2(target.y - y, target.x - x);
  const [dx, dy] = [Math.cos(b.aim), Math.sin(b.aim)];
  for (const e of seen) {
    if ((e.x - x) * dx + (e.y - y) * dy < 0 || Math.abs((e.x - x) * dy - (e.y - y) * dx) > arms.glare + e.def.size) continue;
    Object.assign(e, { brittle: arms.brittle, brittleLeft: 3, burst: 0 });
    daze(e, arms.stun);
    hurt(game, e, arms.dmg, 'light');
  }
  game.events.push({ type: 'glare', x, y, aim: b.aim, r: arms.range });
}

// The corsairs fire all their guns at once, each at someone else in the crowd.
function broadside(game, b, arms, seen, x, y) {
  for (let n = 0; n < arms.guns; n++) {
    const e = seen[Math.floor(random(game) * seen.length)];
    b.aim = Math.atan2(e.y - y, e.x - x);
    const [dx, dy, far] = [Math.cos(b.aim), Math.sin(b.aim), Math.hypot(e.x - x, e.y - y)];
    game.shots.push({ kind: 'ship', arms, x: x + dx * 8, y: y + dy * 8, px: x, py: y, dx, dy, go: Math.max(4, far - 8), whole: far });
  }
  game.events.push({ type: 'fire', kind: 'ship', x, y, aim: b.aim, r: arms.range });
}

// The bell of the chapel: everyone who hears it stops for a moment, and the dead fall apart.
function toll(game, arms, seen, x, y) {
  for (const e of seen) { daze(e, arms.tolls); hurt(game, e, arms.dmg, 'bell'); }
  game.events.push({ type: 'toll', x, y, r: arms.range });
}

// The griffin looks at a few of them and goes where the crowd is thickest.
function dive(game, b, arms, seen, x, y) {
  const looks = Array.from({ length: 10 }, () => seen[Math.floor(random(game) * seen.length)]);
  const crowded = looks.map((e) => around(game, e, arms.splash).reduce((sum, o) => sum + o.def.size, 0));
  const e = looks[crowded.indexOf(Math.max(...crowded))];
  b.aim = Math.atan2(e.y - y, e.x - x);
  const far = Math.max(4, Math.hypot(e.x - x, e.y - y));
  game.shots.push({ kind: 'griffin', arms, x, y, px: x, py: y, dx: Math.cos(b.aim), dy: Math.sin(b.aim), go: far, whole: far });
  game.events.push({ type: 'fire', kind: 'griffin', x, y, aim: b.aim, r: arms.range });
}

// The sluice waits until its road is worth it, then lets the lava run down it.
const CHANNEL = curve((MAP.sluice ?? [[0, 0]]).map(([x, y]) => ({ x, y }))).filter((_, i) => i % 4 === 0);
function pour(game, arms, seen, x, y) {
  const wading = seen.filter((e) => !e.def.flies && CHANNEL.some((p) => Math.hypot(e.x - p.x, e.y - p.y) < 11));
  if (wading.length < 8 && !wading.some((e) => e.def.size > 4)) return false;
  for (const p of CHANNEL) game.fires.push({ x: p.x, y: p.y, r: 10, dmg: arms.pours, left: arms.lasts });
  game.events.push({ type: 'pour', x, y, at: CHANNEL, seconds: arms.lasts });
  return true;
}

// The knights ride out side by side, through everything between them and the front of the horde.
function charge(game, b, arms, seen, x, y) {
  const target = seen.reduce((a, e) => (e.left < a.left ? e : a));
  b.aim = Math.atan2(target.y - y, target.x - x);
  const [dx, dy] = [Math.cos(b.aim), Math.sin(b.aim)];
  for (let n = 0; n < arms.riders; n++) {
    const side = (n - (arms.riders - 1) / 2) * 9;
    const back = 6 + Math.abs(side) * 0.6;
    game.shots.push({ kind: 'tomb', arms, x: x - dy * side - dx * back, y: y + dx * side - dy * back, px: x, py: y, dx, dy, go: arms.range + back, hits: [] });
  }
  game.events.push({ type: 'charge', x, y, aim: b.aim });
}

const FEAST = 1; // a Soul eater at most doubles its strength in a wave
// Beams stay on whom they burn, and pick the toughest when they need a new one.
function shine(game, b, arms, seen) {
  const rays = arms.rays ?? 1;
  if ((b.on ??= []).length < rays) {
    const free = seen.filter((e) => !b.on.some((o) => o.e === e)).sort((p, q) => q.hp - p.hp);
    if (free.length) game.events.push({ type: 'ray' });
    b.on.push(...free.slice(0, rays - b.on.length).map((e) => ({ e, heat: arms.keeps ? b.heat ?? 0 : 0 })));
  }
  const [{ e: first }, { x, y }] = [b.on[0], SLOTS[game.built.indexOf(b)]];
  b.aim = Math.atan2(first.y - y, first.x - x);
  for (const o of b.on) {
    o.heat = Math.min(arms.warm, o.heat + 1 / arms.rate);
    hurt(game, o.e, (arms.dmg / arms.rate) * (1 + ((arms.most - 1) * o.heat) / arms.warm) * (1 + (b.fed ?? 0)), 'beam');
    if (o.e.hp <= 0 && arms.feeds) b.fed = Math.min(FEAST, (b.fed ?? 0) + arms.feeds);
    b.heat = o.heat;
  }
}

// ---------- what the town does ----------

// The building with the most of something, with its numbers and its slot. Several of one kind don't add up.
const best = (game, key) => buildings(game).reduce((top, { i, g }) => (g[key] > (top?.[key] ?? 0) ? { ...g, i } : top), null);

const PACE = 150; // of a flying dragon, a second
function burnLane(game, lane, r, fire, lasts, after = 0) {
  let far = 0;
  lane.forEach((p, i) => {
    if (i) far += Math.hypot(p.x - lane[i - 1].x, p.y - lane[i - 1].y);
    if (i % 2 === 0) game.fires.push({ x: p.x, y: p.y, r, dmg: fire / 2, left: lasts, wait: after + 0.5 + far / PACE }); // two of them lie over each other everywhere
  });
  game.events.push({ type: 'ride', at: lane, seconds: far / PACE, after });
  return far / PACE;
}

// Those who fell get up once more as ghosts, where they fell.
function recall(game) {
  const hall = best(game, 'recalls');
  if (hall) for (const { x, y } of game.fell.slice(-hall.recalls)) {
    game.troops.push({ ...newcomer(hall.i, 'ghost', x, y, hall.life), own: { dmg: hall.dmg * 1.5, holds: 4, seek: 70, as: 'barracks' }, left: 50, fleeting: true });
    game.events.push({ type: 'rise', x, y, ghost: true });
  }
  game.fell = [];
}

// Once a step, before anyone moves: whose help counts right now.
function workHouses(game, dt) {
  game.alarm = Math.max(0, game.alarm - dt);
  game.charge = Math.max(0, game.charge - dt);
  const spotter = ticks(game, dt, 4) && best(game, 'marks');
  if (spotter) {
    const toughest = game.enemies.reduce((top, e) => (e.hp > (top?.hp ?? 0) && !e.under ? e : top), null);
    if (toughest) mark(toughest, 0.4, spotter.marks);
  }
}

// Whether something that happens `rate` times a second is due. The sliver keeps rounding from swallowing a beat.
const ticks = (game, dt, rate, shift = 0) => Math.floor((game.time + shift) * rate + 1e-6) !== Math.floor((game.time + shift - dt) * rate + 1e-6);

function fireGuards(game, dt) { // one arrow a second each
  SECTIONS.forEach(({ x, y }, i) => {
    if (!game.walls[i].hp || game.built[i] || !ticks(game, dt, 1, i / SECTIONS.length)) return;
    const e = game.enemies.find((o) => o.hp > 0 && !o.under && (o.x - x) ** 2 + (o.y - y) ** 2 < GUARD.range ** 2);
    if (!e) return;
    hurt(game, e, GUARD.dmg * (1 + rank(game, 'watch') * 0.5), 'archers');
    game.events.push({ type: 'volley', x, y, at: [{ x: e.x, y: e.y }] });
  });
}

const SHOT_SPEED = { bolt: 300, impaler: 420, cannon: 170, ship: 190, mangonel: 130, frost: 200, tomb: 105, griffin: 210, spears: 250, pots: 120 };
function moveShots(game, dt) {
  game.shots = game.shots.filter((s) => {
    const { arms } = s;
    const move = Math.min(s.go, (SHOT_SPEED[s.form] ?? SHOT_SPEED[s.kind]) * dt);
    s.px = s.x;
    s.py = s.y;
    s.x += s.dx * move;
    s.y += s.dy * move;
    s.go -= move;
    if (arms.pierce) {
      const home = squareOf(s.x, s.y);
      for (let sy = -1; sy <= 1; sy++) {
        for (let sx = -1; sx <= 1; sx++) {
          for (let i = heads[home + sy * WIDE + sx]; i >= 0; i = links[i]) {
            const e = game.enemies[i];
            if (e.hp <= 0 || s.hits.includes(e) || Math.hypot(e.x - s.x, e.y - s.y) > e.def.size + (arms.riders ? 5 : 3)) continue;
            s.hits.push(e);
            if (arms.stun) daze(e, arms.stun);
            hurt(game, e, arms.dmg + (arms.share ?? 0) * e.maxHp, arms.as ?? s.kind);
            game.events.push({ type: 'struck', kind: s.kind, form: s.form, ...seenAt(e), size: e.def.size, aim: Math.atan2(s.dy, s.dx) });
            if (s.hits.length >= arms.pierce) return false;
          }
        }
      }
      return s.go > 0;
    }
    if (s.go > 0) return true;
    game.events.push({ type: 'hit', kind: s.kind, form: s.form, x: s.x, y: s.y, r: arms.splash });
    for (const e of around(game, s, arms.splash)) {
      if (e.def.flies && s.kind !== 'frost' && s.kind !== 'griffin') continue;
      if (arms.slow) chill(e, arms.slow, 2);
      if (arms.stun) daze(e, arms.stun);
      if (arms.brittle) Object.assign(e, { brittle: arms.brittle, brittleLeft: 3, burst: arms.burst ?? 0 });
      hurt(game, e, arms.dmg, s.kind);
    }
    if (arms.fire) game.fires.push({ x: s.x, y: s.y, r: arms.splash, dmg: arms.fire, left: arms.lasts });
    return false;
  });
}

// Burning ground and burning enemies, felt four times a second.
function burn(game, dt) {
  const beat = ticks(game, dt, 4);
  for (const f of game.fires) {
    if (f.wait > 0) { f.wait -= dt; continue; } // the dragon is not there yet
    if (beat) for (const e of around(game, f, f.r)) {
      if (e.def.flies) continue;
      hurt(game, e, f.dmg / 4, 'fire', true);
    }
    f.left -= dt;
  }
  game.fires = game.fires.filter((f) => f.left > 0);
  for (const e of game.enemies) {
    if (!(e.burnLeft > 0)) continue;
    if (beat) hurt(game, e, e.burn / 4, 'fire');
    e.burnLeft -= dt;
  }
}

const REBUILD = 10; // seconds after a breach, and only once nobody stands in the gap
function mendWalls(game, dt) {
  const mends = sum(boons(game, 'mends'));
  if (!mends) return;
  const share = (w) => w.hp / wallMax(game, w.level);
  const worst = game.walls.filter((w) => w.hp && share(w) < 1).sort((p, q) => share(p) - share(q))[0];
  if (worst) worst.hp = Math.min(wallMax(game, worst.level), worst.hp + mends * dt);
  const raises = Math.max(0, ...boons(game, 'raises'));
  if (!raises) return;
  game.walls.forEach((w, i) => {
    if (w.hp || (w.down = (w.down ?? 0) + dt) < REBUILD || game.enemies.some((e) => WALL_AT[cellAt(e.x, e.y)] === i)) return;
    raiseWall(game, i, raises);
  });
}
function raiseWall(game, i, share) {
  const w = game.walls[i];
  w.hp = wallMax(game, w.level) * share;
  game.events.push({ type: 'raised', x: SECTIONS[i].x, y: SECTIONS[i].y });
  redraw(game);
}

/** What a spell costs, with a Mage school. */
export const manaCost = (game, power) => Math.round(powerOf(game, power).mana * (1 - Math.max(0, ...boons(game, 'thrift'))));

const ECHO = 1.5; // seconds until a spell strikes again
// Which way the horde goes at a point.
function wayAt(game, x, y) {
  const c = cellAt(x, y);
  const field = TOWN_SIDE[c] ? mapOf(game).all : CROSSING[chooseBridge(game, 'imp', { x, y })];
  return field.dirX[c] || field.dirY[c] ? { x: field.dirX[c], y: field.dirY[c] } : { x: 1, y: 0 };
}
const SHORTEST = 60; // line of a Dragon ride
/** What a spell will cover when it is called down here, `to` being the end of a dragged line: for a Dragon ride the ends `a` and `b` of its line. Null where it can't go. */
export function aimed(game, power, x, y, to = null) {
  const p = powerOf(game, power);
  if (p.long) {
    const far = to ? Math.hypot(to.x - x, to.y - y) : 0;
    if (far < 15) { const way = wayAt(game, x, y); return { x, y, a: { x: x - (way.x * p.long) / 2, y: y - (way.y * p.long) / 2 }, b: { x: x + (way.x * p.long) / 2, y: y + (way.y * p.long) / 2 } }; } // a tap: along the road
    const k = Math.max(SHORTEST, Math.min(p.long, far)) / far;
    return { x, y, a: { x, y }, b: { x: x + (to.x - x) * k, y: y + (to.y - y) * k } };
  }
  if (!p.men) return { x, y };
  const { solid } = mapOf(game);
  const free = (c) => !solid[c] && WALL_AT[c] < 0 && !TIDE_LAND[c];
  let [best, spot] = [30 ** 2, null];
  cells.forEach((q, c) => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < best && free(c)) [best, spot] = [d, q]; });
  return spot && { x: spot.x, y: spot.y };
}

/** Calls a power down on a point of the field, a Dragon ride from there along the line to `to`. */
export function cast(game, power, x, y, to = null) {
  const p = powerOf(game, power);
  if (game.phase !== 'fight' || !p || !canUse(game, power) || game.mana < manaCost(game, power)) return false;
  const at = aimed(game, power, x, y, to);
  if (!at) return false;
  game.mana -= manaCost(game, power);
  game.strikes.push({ power, ...at, in: p.delay });
  const weak = Math.max(0, ...boons(game, 'echoes'));
  if (weak) game.strikes.push({ power, ...at, in: p.delay + ECHO, weak });
  const forge = best(game, 'runs');
  if (forge) { game.charge = forge.holds; game.events.push({ type: 'runes', seconds: forge.holds }); }
  return true;
}

function landPowers(game, dt) {
  game.strikes = game.strikes.filter((s) => {
    s.in -= dt;
    if (s.in > 0) return true;
    const p = powerOf(game, s.power);
    const weak = s.weak ?? 1;
    const growth = POWER_GROWTH ** (game.wave - 1) * (1 + Math.max(0, ...boons(game, 'might'))) * weak;
    const event = { type: 'power', power: s.power, x: s.x, y: s.y, r: p.radius, weak: s.weak, a: s.a, b: s.b };
    game.events.push(event);
    if (p.arcs) event.arcs = game.enemies.filter((e) => e.frozen > 0 && e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) > p.radius + e.def.size).map((e) => { hurt(game, e, p.dmg * p.arcs * growth, s.power); return { x: e.x, y: e.y }; });
    if (p.men) callKnights(game, s, p, growth, weak);
    if (p.long) {
      const n = Math.ceil(Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) / 5);
      const lane = Array.from({ length: n + 1 }, (_, i) => ({ x: s.a.x + ((s.b.x - s.a.x) * i) / n, y: s.a.y + ((s.b.y - s.a.y) * i) / n }));
      const gone = burnLane(game, lane, p.radius, p.fire * growth, p.lasts);
      if (p.passes) burnLane(game, lane.slice().reverse(), p.radius, p.fire * growth, p.lasts, gone + 1);
      return false;
    }
    for (const e of game.enemies) {
      if (Math.hypot(e.x - s.x, e.y - s.y) > p.radius + e.def.size) continue;
      const stood = e.hp > 0 && !e.under;
      if (p.dmg) hurt(game, e, p.dmg * growth, s.power);
      if (s.power === 'meteor' && stood) (event.at ??= []).push({ x: e.x, y: e.y, type: e.type, aim: e.aim, fell: e.hp <= 0 });
      if (p.hold) e.frozen = Math.max(e.frozen, p.hold * weak);
      if (p.stun) daze(e, p.stun);
      if (p.brittle) Object.assign(e, { brittle: p.brittle, brittleLeft: p.hold, burst: 0 });
    }
    if (p.fire) game.fires.push({ crater: true, x: s.x, y: s.y, r: p.radius, dmg: p.fire * growth, left: p.lasts, lasts: p.lasts });
    if (p.heals) bless(game, s, s.weak ? { ...p, heals: p.heals * weak, raises: 0 } : p);
    return false;
  });
}

function bless(game, spot, { radius, heals, raises }) {
  const close = (x, y) => Math.hypot(x - spot.x, y - spot.y) <= radius;
  for (const t of game.troops) if (close(t.x, t.y)) { if (t.hp > 0) t.hp = t.life; else if (!t.fleeting) t.back = 0; }
  game.built.forEach((b, i) => { if (b?.hp && close(SLOTS[i].x, SLOTS[i].y)) b.hp = Math.min(maxHp(b), b.hp + maxHp(b) * heals); });
  game.walls.forEach((w, i) => {
    if (gapTo(spot, SECTIONS[i].a, SECTIONS[i].b) > radius) return;
    if (w.hp) w.hp = Math.min(wallMax(game, w.level), w.hp + wallMax(game, w.level) * heals);
    else if (raises && !game.enemies.some((e) => WALL_AT[cellAt(e.x, e.y)] === i)) raiseWall(game, i, raises);
  });
}

function fireCore(game, dt) {
  game.zapIn -= dt;
  if (game.zapIn > 0) return;
  const near = CORES.flatMap((o) => game.enemies.filter((e) => e.hp > 0 && e.over && !e.under && Math.hypot(e.x - o.x, e.y - o.y) < CORE.range + rank(game, 'sight') * 12).slice(0, CORE.zaps + rank(game, 'sight')).map((e) => ({ e, from: o })));
  if (!near.length) return;
  game.zapIn = CORE.zapEvery;
  for (const { e, from } of near) {
    game.events.push({ type: 'zap', x: e.x, y: e.y, from });
    hurt(game, e, CORE.dmg * (1 + rank(game, 'zeal') * 0.25) * CORE.growth ** (game.wave - 1), 'core');
  }
}

/** What a won game is worth: three stars when the core was never hit and the town barely, two when the core never fell below half. */
export const starsOf = (game) => (game.low >= coreMax(game) && game.lost <= SPARED ? 3 : game.low >= coreMax(game) / 2 ? 2 : 1);

/** Advance one fixed tick. `game.events` holds what happened in this tick, for drawing. */
export function step(game, dt = STEP) {
  game.events = [];
  if (game.phase !== 'fight') return;
  game.time += dt;
  for (const [good, n] of Object.entries(income(game))) game[good] += n * dt;
  game.mana = Math.min(manaMax(game), game.mana + (MANA.perSecond + sum(boons(game, 'mana'))) * (1 + rank(game, 'wells') * 0.1) * dt);
  workHouses(game, dt);
  game.edge = 1 + Math.max(0, ...boons(game, 'edge')) + (game.charge > 0 ? best(game, 'runs')?.runs ?? 0 : 0); // only the best forge counts
  game.thorns = Math.max(0, ...boons(game, 'thorns'));
  game.tithes = buildings(game).filter(({ g }) => g.tithe).map(({ i, g, health }) => ({ x: SLOTS[i].x, y: SLOTS[i].y, r: g.reach, gold: g.tithe * health }));
  for (const b of game.built) if (b?.full) b.full = Math.max(0, b.full - (armsOf(game, b).eats ?? 0) * dt);
  pourOut(game, dt);
  lead(game, dt);
  crowd(game);
  const map = mapOf(game); // looked up once: doing it per enemy took a third of the time
  for (let i = 0; i < game.enemies.length; i++) {
    moveEnemy(game, map, game.enemies[i], i, dt);
    if (game.phase === 'lost') return;
  }
  fireTowers(game, dt);
  fireGuards(game, dt);
  if (game.troops.length) moveTroops(game, dt);
  moveShots(game, dt);
  burn(game, dt);
  workMagic(game, dt);
  mendWalls(game, dt);
  landPowers(game, dt);
  if (game.rocks.length) dropRocks(game, dt);
  trade(game, dt);
  fireCore(game, dt);
  game.enemies = game.enemies.filter((e) => e.hp > 0).concat(game.hatched);
  game.hatched = [];
  if (game.gates.some((g) => g.hp > 0)) return;
  for (const e of game.enemies) game.events.push({ type: 'death', enemy: e.type, x: e.x, y: e.y, aim: e.aim, by: 'core', tithe: 0 }); // without a gate they fall apart
  Object.assign(game, { phase: 'won', enemies: [], shots: [], fires: [], strikes: [], rocks: [], bodies: [] });
}

// ---------- hell without waves ----------

const openGates = (game) => game.gates.flatMap((g, i) => (g.hp > 0 ? [i] : []));
/** What comes out of the gates at a level: the crowd of that wave of the normal game, without its bosses. */
export const mixOf = (level) => waveGroups(Math.min(level, LAST_WAVE)).filter(({ type }) => !ENEMIES[type].king);

function pourOut(game, dt) {
  if (game.time < C.calm) return;
  if (game.time >= game.grow) { game.grow += C.step; harden(game); }
  const open = openGates(game);
  const share = open.reduce((n, i) => n + (game.gates[i].hit > 0 ? C.gate.angry : 1), 0) / game.gates.length;
  for (const { type, count } of mixOf(game.wave)) {
    game.due[type] = Math.min(20, (game.due[type] ?? 0) + (count / C.step) * C.flow * share * dt);
    for (; game.due[type] >= 1; game.due[type]--) if (game.enemies.length < C.most) spawn(game, type);
  }
}
// Hell grows by a level: what a new wave does in the normal game.
function harden(game) {
  game.wave++;
  for (const b of game.built) if (b) Object.assign(b, { full: 0, fed: 0 });
  recall(game);
  redraw(game);
  const before = new Set(Array.from({ length: game.wave - 1 }, (_, i) => mixOf(i + 1)).flat().map(({ type }) => type));
  game.events.push({ type: 'harder', level: game.wave, fresh: mixOf(game.wave).map(({ type }) => type).filter((type) => !before.has(type)) });
}

// ---------- outposts ----------

const near = (list, { x, y }, r) => list.filter((o) => o.hp > 0 && (o.x - x) ** 2 + (o.y - y) ** 2 < r * r);
// Level places around a point, the nearest first, each with room for one soldier.
function placesAround(at, from, most) {
  const list = [];
  const rows = cells.filter((p, c) => GROUND[c] === 1 && walkable(p.x, p.y) && Math.hypot(p.x - at.x, p.y - at.y) < 46 && Math.hypot(p.x - at.x, p.y - at.y) >= from);
  for (const p of rows.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))) {
    if (list.every((q) => Math.hypot(q.x - p.x, (q.y - p.y) * 1.2) >= 7.6)) list.push(p);
    if (list.length === most) break;
  }
  return list;
}
const PLACES = HOLDS.map(({ at }) => placesAround(at, 0, 48));
const RAMPS = PORTALS.map((p) => placesAround(p, 13, 30)); // where they stand before a gate

// The devils that hold an outpost stand around it until somebody comes.
function garrison(game, i, share) {
  const n = Object.entries(C.guards[i]).flatMap(([type, count]) => Array(Math.max(1, Math.round(count * share))).fill(type));
  n.forEach((type, k) => {
    const at = PLACES[i][(k * 2 + 1) % PLACES[i].length];
    game.enemies.push(Object.assign(devil(game, type, at.x + random(game) * 4 - 2, at.y + random(game) * 4 - 2, 0, false), { guards: i }));
  });
}

const HOUSE = CORES[0];
const fromBase = flow([cellAt(HOUSE.x, HOUSE.y)], GROUND.map((cost, c) => (TO_CORE.some((gap) => gap[c] < CORE.r + 2) ? 1 : cost))).dist;
const wayTo = HOLDS.map(({ at }) => fromBase[cellAt(at.x, at.y)]);
const BY_WAY = HOLDS.map((_, i) => i).sort((a, b) => wayTo[a] - wayTo[b]);
const toGate = HOLDS.map(({ at }) => PORTALS.map((p) => trailTo(at).dist[cellAt(p.x, p.y)]));
/** The open gate closest to an outpost, by foot. */
export const gateOf = (game, i) => openGates(game).sort((a, b) => toGate[i][a] - toGate[i][b])[0];
/** Where a squad goes when you don't say: the closest outpost that hell holds, or else the one beside the closest open gate. */
export function nextHold(game) {
  const hell = BY_WAY.find((i) => !game.holds[i].own);
  if (hell !== undefined) return hell;
  return HOLDS.map((_, i) => i).sort((a, b) => toGate[a][gateOf(game, a)] - toGate[b][gateOf(game, b)])[0];
}

// ---------- squads of the base ----------

/** The men of the next squad: three of the town, and from each of the best few Barracks one for every level. The best Barracks arms them all; those with a final form send their own kind. */
export function squadOf(game) {
  const houses = game.built.filter((b) => b?.kind === 'barracks').sort((a, b) => b.level - a.level).slice(0, C.squad.houses);
  const best = houses[0] && armsOf(game, { ...houses[0], level: Math.min(houses[0].level, FORM_LEVEL - 1), form: undefined });
  const plain = best ? { type: 'footman', rank: Math.min(3, houses[0].level), life: best.life, dmg: best.dmg, holds: best.holds } : { type: 'footman', rank: 1, life: C.squad.life, dmg: C.squad.dmg, holds: C.squad.holds };
  const men = Array(C.squad.men).fill(plain);
  for (const b of houses) {
    const g = b.form && armsOf(game, b);
    const own = g ? { type: SQUADS[b.form], rank: b.level, life: g.life, dmg: g.dmg, holds: g.holds, armor: g.armor, shoots: g.shoots, arrow: g.arrow, as: g.as } : plain;
    men.push(...Array(b.level).fill(own));
  }
  const strong = (m) => m.life * m.dmg;
  return men.sort((a, b) => strong(b) - strong(a)).slice(0, C.squad.most);
}
const ofBase = (game) => game.troops.filter((t) => t.task && t.hp > 0);
export const canSend = (game) => game.phase === 'fight' && game.squads.ready > 0 && ofBase(game).length + squadOf(game).length <= C.alive;

// Sends one to a place at an outpost or before a gate that nobody has taken.
function post(game, t, task) {
  const [list, point] = task.gate === undefined ? [PLACES[task.hold], HOLDS[task.hold].at] : [RAMPS[task.gate], PORTALS[task.gate]];
  const taken = new Set(game.troops.filter((o) => o !== t && o.task && o.hp > 0 && o.task.gate === task.gate && o.task.hold === task.hold).map((o) => o.place));
  const free = list.findIndex((_, i) => !taken.has(i));
  t.place = free < 0 ? Math.floor(random(game) * list.length) : free;
  Object.assign(t, { task, hx: list[t.place].x, hy: list[t.place].y, post: point, goal: null });
}

/** Sends the next squad to an outpost; without one, to the next that makes sense. */
export function send(game, hold = nextHold(game)) {
  if (!canSend(game)) return false;
  const squad = ++game.squads.count;
  game.squads.ready--;
  const trail = trailTo(HOLDS[hold].at);
  let door = cellAt(HOUSE.x - CORE.r - 6, HOUSE.y);
  for (let k = 0; k < 4 && trail.next[door] >= 0; k++) door = trail.next[door];
  squadOf(game).forEach((m, k) => {
    const c = door;
    const side = ((k % 3) - 1) * 6;
    let [x, y] = [cells[c].x - trail.dirY[c] * side, cells[c].y + trail.dirX[c] * side];
    if (!walkable(x, y)) ({ x, y } = cells[c]);
    const own = { dmg: m.dmg, holds: m.holds, armor: m.armor ?? 0, shoots: m.shoots, arrow: m.arrow, as: m.as ?? 'barracks', back: 1e9 };
    const t = Object.assign(newcomer(null, m.type, x, y, m.life), { own, rank: m.rank, fleeting: true, left: 1e9, squad, lane: side, wait: Math.floor(k / 3) * 0.28 });
    game.troops.push(t);
    post(game, t, { hold });
  });
  game.events.push({ type: 'sent', x: cells[door].x, y: cells[door].y, hold });
  return true;
}
/** Lets the squads at an outpost gather, or sends them on to the closest gate and all who come after them too. */
export function setWaits(game, i, waits) {
  if (!game.holds[i].own) return false;
  game.holds[i].waits = waits;
  return true;
}
/** How many squads stand at an outpost, or are on their way to it. */
export const squadsAt = (game, i, there = true) => new Set(ofBase(game).filter((t) => t.task.hold === i && (Math.hypot(t.x - t.hx, t.y - t.hy) < 30) === there).map((t) => t.squad)).size;

function lead(game, dt) {
  const s = game.squads;
  if (s.ready < C.squad.ready && (s.in -= dt) <= 0) { s.in = C.squad.every; s.ready++; game.events.push({ type: 'ready', x: HOUSE.x, y: HOUSE.y }); }
  const men = ofBase(game);
  // They keep an arm's length from each other on the way.
  for (const t of men) {
    if (t.striking || t.wait > 0 || Math.hypot(t.x - t.hx, t.y - t.hy) < 12) continue;
    for (const o of men) {
      const d = o === t || o.wait > 0 ? 9 : Math.hypot(t.x - o.x, t.y - o.y);
      if (d >= 5.5) continue;
      const k = ((5.5 - d) * 2.4 * dt) / (d || 1);
      const [x, y] = [t.x + (t.x - o.x || t.lane / 9) * k, t.y + (t.y - o.y || t.rank / 9) * k];
      if (walkable(x, y) && GROUND[cellAt(x, y)] === 1) { t.x = x; t.y = y; }
    }
  }
  HOLDS.forEach((h, i) => tend(game, h, i, dt));
  game.gates.forEach((g, i) => assail(game, g, i, dt));
}

function tend(game, { x, y, at }, i, dt) {
  const h = game.holds[i];
  const ours = near(game.troops, at, C.post.r).length;
  const foes = near(game.enemies, at, C.post.r).filter((e) => !e.def.flies);
  if (!h.own) {
    const guarded = game.enemies.some((e) => e.guards === i && e.hp > 0);
    h.flag = ours && !guarded ? h.flag + dt / C.post.take : Math.max(0, h.flag - dt / C.post.take / 3);
    if (h.flag < 1) return;
    Object.assign(h, { own: true, flag: 1, hp: C.post.hp, burning: false, told: 0 });
    redraw(game);
    game.events.push({ type: 'taken', x, y, hold: i });
    return;
  }
  h.burning = !ours && foes.length > 0;
  h.hp = Math.min(C.post.hp, h.hp + (h.burning ? -C.post.burn * Math.min(C.post.mob, foes.length) : ours || !foes.length ? C.post.heal : 0) * dt);
  h.told -= dt;
  if (h.burning && h.hp < C.post.warn && h.told <= 0) { h.told = 20; game.events.push({ type: 'alarm', x, y, hold: i }); }
  if (h.hp <= 0) { lose(game, i); return; }
  if (h.waits) return;
  // One squad stays as the guard, the others go on once most of them are there.
  const gate = gateOf(game, i);
  const squads = new Map();
  for (const t of ofBase(game)) if (t.task.hold === i) squads.set(t.squad, [...(squads.get(t.squad) ?? []), t]);
  const there = [...squads].filter(([, list]) => list.filter((t) => Math.hypot(t.x - t.hx, t.y - t.hy) < 30).length * 2 > list.length);
  if (gate === undefined || there.length < 2) return;
  for (const [, list] of there.sort(([a], [b]) => a - b).slice(1)) for (const t of list) post(game, t, { gate, from: i });
  game.events.push({ type: 'onward', x: at.x, y: at.y, hold: i, gate });
}

function lose(game, i) {
  const { x, y } = HOLDS[i];
  Object.assign(game.holds[i], { own: false, flag: 0, hp: C.post.hp, burning: false, waits: false });
  SLOTS.forEach((s, slot) => {
    const b = s.hold === i && game.built[slot];
    if (!b) return;
    game.built[slot] = null;
    game.troops = game.troops.filter((t) => t.slot !== slot);
    game.events.push({ type: 'ruin', x: s.x, y: s.y, camp: false, was: { kind: b.kind, level: b.level, form: b.form } });
  });
  garrison(game, i, C.again);
  redraw(game);
  game.events.push({ type: 'overrun', x, y, hold: i });
}

function defend(game, at, i) {
  const wave = game.wave;
  game.wave = Math.max(wave, C.gate.least); // they are as strong as at that level
  const crowd = Object.entries(C.gate.wakes).flatMap(([type, n]) => Array(n).fill(type));
  crowd.forEach((type, k) => {
    const p = RAMPS[i][(k * 2 + 1) % RAMPS[i].length];
    const [x, y] = [p.x + random(game) * 4 - 2, p.y + random(game) * 4 - 2];
    game.enemies.push(Object.assign(devil(game, type, x, y, chooseBridge(game, type, at, () => 1 + random(game) * 0.3), false), { guards: `gate${i}` })); // they stay there
  });
  game.wave = wave;
  game.events.push({ type: 'wakes', x: at.x, y: at.y, gate: i });
}

// Soldiers of the base hew at a gate as long as they stand before it, and it burns them for it.
function assail(game, g, i, dt) {
  if (g.hp <= 0) return;
  const at = PORTALS[i];
  const men = near(game.troops, at, C.gate.r).filter((t) => t.task?.gate === i);
  g.hit -= dt;
  if (!men.length) return;
  g.hit = 1;
  const hews = men.sort((p, q) => q.own.dmg - p.own.dmg).slice(0, C.gate.room); // no more than these find a place at it
  g.hp -= hews.reduce((n, t) => n + C.gate.hew[0] + C.gate.hew[1] * (t.own.as === 'hunters' ? t.own.dmg / 4 : t.own.shoots ? t.own.arrow / 2 : t.own.dmg), 0) * dt;
  if (ticks(game, dt, 2, i / 7)) { const t = men[Math.floor(random(game) * men.length)]; game.events.push({ type: 'hew', x: at.x, y: at.y, from: { x: t.x, y: t.y } }); }
  // It wakes up at every quarter it loses, and a crowd comes out to defend it: never a weak one, so that an early rush is no easy win.
  const quarter = Math.ceil((g.hp / C.gate.hp) * 4);
  if (g.hp > 0 && quarter < g.woke) { g.woke = quarter; defend(game, at, i); }
  if (g.hp > 0) {
    if ((g.spit -= dt) > 0) return;
    g.spit = C.gate.spit;
    const mark = men[Math.floor(random(game) * men.length)];
    game.events.push({ type: 'spit', x: mark.x, y: mark.y, from: at, r: C.gate.reach });
    for (const t of near(game.troops, mark, C.gate.reach)) strikeMan(game, t, C.gate.burns * (1 + game.wave * 0.08));
    return;
  }
  g.hp = 0;
  for (const e of game.enemies) if (e.guards === `gate${i}`) delete e.guards; // those who are left march on the town
  game.events.push({ type: 'shut', x: at.x, y: at.y, gate: i, left: openGates(game).length });
  for (const t of ofBase(game)) if (t.task.gate === i) post(game, t, { hold: t.task.from });
  if (openGates(game).length) for (let k = 0; k < C.shut; k++) harden(game);
}
