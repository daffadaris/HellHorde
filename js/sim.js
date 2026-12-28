// Game rules only: no browser code, so tests can run whole games in Node.
import {
  MAP, FIELD, sunk, gatesAt, BONES, cliffs, along, onBridge, TIDAL, highTide, gapTo, RIFT, BRIDGES, ROCKS, PITS, RAVINES, OUTPOSTS, CLIMB, ROADS, STREETS, HOUSES, CORE, CORES, CORNERS, SECTIONS, SLOTS, KINDS, HEROES, FORM_LEVEL, LURE, gear, nextDoor, WALL, GUARD, POWERS, MANA, POWER_GROWTH, ENEMIES, MEN,
  LAST_WAVE, START_GOLD, REFUND, HP_GROWTH, LATE_GROWTH, EARLY_BONUS, HARD, SPARED, waveBonus, waveGroups, curve, highGround, outside,
} from './data.js';
import { GAIN, SOULS, canUse, improved, isKnown, powerOf, rank } from './tech.js';

// The same fields in the same order for every type keeps the horde's code fast.
const TRAITS = Object.fromEntries(Object.entries(ENEMIES).map(([type, { hp, speed, atk, bounty, size, takes = {}, raids = false, hunts = false, king = false, flies = 0, heals = 0, blast = 0, reach = 0, brood = 0, scorch = null, digs = false, raises = 0, hurls = 0, every = 1, swims = false, rouses = 0 }]) => [type, { hp, speed, atk, bounty, size, takes, raids, hunts, king, flies, heals, blast, reach, brood, scorch, digs, raises, hurls, every, swims, rouses }]));
export const STEP = 1 / 30; // drawing smooths the moves in between

/** `tech` holds the ranks researched in the tech tree (null: all is open, nothing improved), `hard` makes it the battle's hard trial. */
export function createGame(seed = 1, { tech = null, hard = false, kit = null } = {}) {
  const level = rank({ tech }, 'quarry') ? 2 : 1;
  return {
    tech, hard, kit, low: coreMax({ tech }), lost: 0, paid: 0, stood: false, founded: false, // the core's worst moment and the town buildings that fell, for the stars
    rng: seed >>> 0, time: 0, phase: 'build', wave: 1, gold: START_GOLD + rank({ tech }, 'chest') * 30, coreHp: coreMax({ tech }), kills: 0, zapIn: 0, mana: MANA.start + rank({ tech }, 'pool') * GAIN.pool + rank({ tech }, 'vials') * GAIN.vials,
    built: SLOTS.map(() => null), walls: SECTIONS.map(() => ({ level, hp: wallMax({ tech }, level) })),
    enemies: [], shots: [], fires: [], whirls: [], strikes: [], furies: [], hedges: [], brush: null, // `brush` has the number of a hedge for every cell it covers
    queue: [], events: [], payout: null, edge: 1, care: { cures: 0, swift: 0, valor: 0 }, loot: 1, thorns: 0, tithes: [], troops: [], graves: [], hatched: [], bodies: [], rocks: [],
    aid: { sight: 0, snares: 0 }, clean: true, reaped: 0, alarm: 0, charge: 0, fell: [], // what the town's buildings do for the rest, see workHouses
  };
}

// Numbers with some of them multiplied, made once for each: asked for every tower in every step.
const lifted = new WeakMap();
function lift(numbers, k, keys, most = Infinity) {
  if (!k || !numbers) return numbers;
  if (!lifted.has(numbers)) lifted.set(numbers, new Map());
  const done = lifted.get(numbers);
  if (!done.has(k)) done.set(k, { ...numbers, ...Object.fromEntries(keys.filter((key) => numbers[key]).map((key) => [key, Math.min(most, numbers[key] * (1 + k))])) });
  return done.get(k);
}
/** The numbers of what stands on a slot, with everything researched for it, a Watchtower for towers and archers and a Trap workshop for traps. */
export function armsOf(game, b) {
  const { place } = KINDS[b.kind];
  const own = improved(game, b.kind, gear(b));
  if (place === 'tower' || place === 'wall') return lift(own, game.aid?.sight, ['range']);
  if (place === 'trap') return own?.room ? lift(own, game.aid?.snares, ['room']) : lift(own, game.aid?.snares, ['drag'], 0.88);
  return own;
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
const DEEP = Uint8Array.from(cells, (p, c) => LAVA[c] || (!BRIDGES.some((b) => onBridge(p, b)) && nearAny(p, ravines, 1))); // where a gale can throw them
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
const strength = (g) => (g.haste ? 0 : g.sweeps ? (g.dmg * g.sweeps * (g.rays ?? 1)) / 20 + (g.sears ?? 0) / 400 : g.hexes ? g.hexes * g.rate * 0.3 : g.bounces ? (g.dmg * g.rate * g.bounces) / 60 : g.chain ? (g.dmg * g.rate * g.chain) / 60 : g.men ? (g.men * g.dmg * g.holds) / 60 : g.warm ? (g.dmg * g.most * (g.rays ?? 1)) / 120 : g.push ? (g.push * g.catches * g.rate) / 120 : ((g.dmg * g.rate * (g.pierce * 0.4 * (g.fan ?? 1) || g.arrows || 8)) / 60) * (g.slow ? 2 : 1));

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
export const isShut = (game, slot) => sunk(slot, game.wave) || (SLOTS[slot]?.annex ?? 0) > rank(game, 'annex');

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

function pay(game, cost) {
  if (!playing(game) || cost === null || cost > game.gold) return false;
  game.gold -= cost;
  return true;
}

export function build(game, slot, kind) {
  if (game.built[slot] || SLOTS[slot]?.place !== KINDS[kind]?.place || !canUse(game, kind) || isShut(game, slot)) return false;
  const cost = price(game, kind);
  if (!pay(game, cost)) return false;
  if (KINDS[kind].place === 'tower') game.founded = true;
  game.built[slot] = { kind, level: 1, spent: cost, hp: KINDS[kind].steps[0].hp, cooldown: 0, aim: Math.PI, full: 0, on: [], fed: 0, souls: 0 };
  muster(game, slot);
  redraw(game);
  return true;
}

/** Raises what stands on a slot by a level. After level 3 it needs the `form` it is to take. */
export function upgrade(game, slot, form) {
  const b = game.built[slot];
  if (!b) return false;
  if (b.level === FORM_LEVEL - 1 && !isKnown(game, form)) return false;
  const cost = price(game, b.kind, b.level, b.form ?? form);
  if (!pay(game, cost)) return false;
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

// `troops` holds the squads of the Barracks, who keep a post, and the skeletons, who fight where they got up.
const SQUADS = { kennel: 'dog', pack: 'dog', warhound: 'warhound', beasts: 'beastman', shields: 'shield', hunters: 'hunter', crossbow: 'crossbow', cave: 'titan', lodge: 'ranger' };
const RISEN = { colossus: 'giant', plague: 'plagued' };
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
const GONE = 1e9; // whoever falls stays away until the wave is over; a number that survives saving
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
  if (game.phase === 'build') seat(game, slot);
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

// A devil died near a Bone tower: after enough of them, a skeleton gets up on the spot.
function haunt(game, e) {
  for (const { slot, x, y, r } of game.graves) {
    const b = game.built[slot];
    if (!b || Math.hypot(e.x - x, e.y - y) > r) continue;
    const g = armsOf(game, b);
    b.souls = Math.min(g.per, (b.souls ?? 0) + (e.def.size > 6 ? 40 : e.def.size > 4 ? 5 : 1));
    if (b.souls < g.per || !walkable(e.x, e.y) || game.troops.filter((t) => t.slot === slot && t.hp > 0).length >= g.most) continue;
    b.souls = 0;
    game.troops.push({ ...newcomer(slot, RISEN[b.form] ?? 'bones', e.x, e.y, g.life), left: g.lasts, fleeting: true });
    game.events.push({ type: 'rise', x: e.x, y: e.y, big: b.form === 'colossus' });
  }
}

function strikeMan(game, t, dmg) {
  if (t.hp <= 0) return;
  const g = armsOfMan(game, t);
  t.hp -= dmg * (1 - (g.armor ?? 0));
  t.hurt = 0.1;
  if (t.hp > 0) return;
  t.back = g.back * (1 - game.care.swift);
  if (!t.fleeting && game.fell.length < 40) game.fell.push({ x: t.x, y: t.y });
  game.events.push({ type: 'fallen', man: t.type, x: t.x, y: t.y, aim: t.aim });
  if (g.pops) for (const e of around(game, t, 13)) hurt(game, e, g.pops, 'bone');
  if (g.bite) { // his dog fights on alone, mad with rage
    game.troops.push({ ...newcomer(t.slot, 'dog', t.x, t.y, g.grit), own: { dmg: g.bite, holds: 2, seek: 60 }, left: g.rage, fleeting: true });
    game.events.push({ type: 'rage', x: t.x, y: t.y });
  }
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
  hurt(game, foe, g.arrow * (1 + game.care.valor), kind);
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

// Whom dogs go for before anyone else: those who do the most harm from where nobody reaches them.
const wanted = ({ def }) => def.hurls || def.heals || def.raises || def.raids;
const PICKY = new Set(['hunter', 'slayer']);
// A new target four times a second: hunters go for the biggest, dogs for those they want, everyone else for the nearest.
function lookOut(game, t, g, dt) {
  if ((t.look -= dt) > 0 && !(t.goal?.hp <= 0)) return;
  t.look = 0.25;
  let best = Infinity;
  t.goal = null;
  for (const e of game.enemies) {
    if (e.hp <= 0 || e.def.flies || e.under || e.aloft || (e.x - t.hx) ** 2 + (e.y - t.hy) ** 2 > (g.seek ?? SEEK) ** 2) continue;
    const score = PICKY.has(t.type) ? -e.hp : (e.x - t.x) ** 2 + (e.y - t.y) ** 2 - (g.seek && wanted(e) ? 1e6 : 0);
    if (score < best) [best, t.goal] = [score, e];
  }
}
function moveTroops(game, dt) {
  const balms = game.built.flatMap((b, i) => (b?.form === 'balm' ? [{ ...SLOTS[i], ...armsOf(game, b) }] : []));
  for (const t of game.troops) {
    const b = game.built[t.slot];
    if (!b && !t.post) continue; // his Tavern has just fallen; knights belong to no building
    const g = armsOfMan(game, t);
    const { size, speed } = MEN[t.type];
    [t.px, t.py] = [t.x, t.y];
    t.hurt -= dt;
    if (t.hp <= 0) {
      if ((t.back -= dt) <= 0) Object.assign(t, { x: t.dx, y: t.dy, px: t.dx, py: t.dy, hp: t.life, goal: null });
      continue;
    }
    if (t.fleeting && (t.left -= dt) <= 0) { if (t.post) leave(game, t); else strikeMan(game, t, Infinity); continue; } // a skeleton's time is up
    t.cooldown -= dt * (game.furies.some((f) => f.stirs && inRing(t, f)) ? 2 : 1);
    if (t.rides && trample(game, t, g, dt)) continue;
    if (game.care.cures && !t.fleeting) t.hp = Math.min(t.life, t.hp + t.life * game.care.cures * dt);
    const balm = Math.max(0, ...balms.filter((o) => Math.hypot(o.x - t.x, o.y - t.y) <= o.range).map((o) => o.balm));
    if (balm) t.hp = Math.min(t.life, t.hp + t.life * balm * dt);

    if (g.seek) lookOut(game, t, g, dt);
    const duel = t.type === 'slayer' && t.goal; // he wants nobody else
    const prey = g.seek && !g.name && t.goal && wanted(t.goal); // a dog on its trail runs past the others
    // Keep as many as he can within arm's reach busy; Brutes count for three, and a Hell King walks on regardless.
    const near = [];
    const reach = size + 4;
    const wide = Math.ceil((reach + 6) / HASH);
    const home = squareOf(t.x, t.y);
    for (let sy = -wide; sy <= wide; sy++) {
      for (let sx = -wide; sx <= wide; sx++) {
        for (let i = heads[home + sy * WIDE + sx] ?? -1; i >= 0; i = links[i]) {
          const e = game.enemies[i];
          if (e.hp > 0 && (!prey || wanted(e)) && (!duel || e === duel) && !e.def.flies && !e.under && !e.aloft && (!e.held || e.held === t || e.held.hp <= 0) && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 < (reach + e.def.size) ** 2) near.push(e);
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
      for (const e of held) hurt(game, e, (g.cut ?? g.dmg) * (1 + game.care.valor), g.as ?? b.kind);
      if (g.throws) fling(game, t, g, held);
      continue;
    }

    t.aiming = Boolean(g.shoots) && shoot(game, t, g, b.kind);
    if (g.shoots) t.goal = null; // rangers keep their place
    else if (!g.seek) lookOut(game, t, g, dt);
    if (t.goal) { walkMan(t, t.goal.x - t.x, t.goal.y - t.y, speed * dt); continue; }
    const [dx, dy] = [t.hx - t.x, t.hy - t.y];
    if (Math.hypot(dx, dy) > 1) {
      const c = cellAt(t.x, t.y);
      const trail = Math.hypot(dx, dy) > 16 && (t.post ?? b.post) ? trailTo(t.post ?? b.post) : null;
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
  if (!w.hp || !pay(game, wallPrice(game, section))) return false;
  w.hp += wallMax(game, w.level + 1) - wallMax(game, w.level);
  w.level++;
  redraw(game);
  return true;
}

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
  if (game.phase !== 'build' || !cost || !pay(game, cost)) return false;
  const wall = game.walls[sectionOf(what)];
  if (what === 'core') game.coreHp = coreMax(game);
  else if (wall) wall.hp = wallMax(game, wall.level);
  else game.built[what].hp = maxHp(game.built[what]);
  redraw(game);
  return true;
}

/** What the gold on hand can repair: walls, then buildings, then the core. `left` counts damaged things it can't cover. */
export function repairPlan(game) {
  const plan = { parts: [], cost: 0, left: 0 };
  if (game.phase !== 'build') return plan;
  for (const what of [...SECTIONS.map((_, i) => `wall${i}`), ...SLOTS.keys(), 'core']) {
    const cost = repairCost(game, what);
    if (!cost) continue;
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

/** What the player would be paid if the wave ended now. */
export function income(game) {
  const result = { wave: waveBonus(game.wave) + rank(game, 'taxes') * GAIN.taxes, town: 0, interest: 0 };
  const all = buildings(game);
  for (const { i, g, health } of all) {
    const lift = 1 + Math.max(0, ...all.map((o) => (nextDoor(i, o.i) ? (o.g.share ?? 0) * o.health : 0))); // only the best Market next door counts
    if (g.pay) result.town += Math.round(g.pay * health * lift);
    if (g.buys) result.town += Math.round(game.mana * g.buys * health);
    if (g.interest) result.interest += Math.round(Math.min(g.cap, game.gold * g.interest) * health * lift * (g.bets ? (game.clean ? g.bets : 0) : 1));
  }
  result.total = result.wave + result.town + result.interest;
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
  const all = Math.floor((game.kills + game.reaped) * SOULS.perKill * (game.hard ? SOULS.trial : 1) * (1 + rank(game, 'gather') * GAIN.gather)) + (game.phase === 'won' ? SOULS.won : 0);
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
  game.clean = true; // a new bet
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
  for (const b of game.built) if (b) Object.assign(b, { full: 0, fed: 0, fuse: 0, rest: 9 }); // the riders take off nine seconds into a wave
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
  const gates = gatesAt(game.wave, type);
  const gate = gates[Math.floor(random(game) * gates.length)];
  const [x, y] = [gate.x + random(game) * 8 - 4, gate.y + random(game) * 24 - 12];
  game.enemies.push(devil(game, type, x, y, ENEMIES[type].flies ? 0 : chooseBridge(game, type, gate, () => 1 + random(game) * 0.3), false));
}

function devil(game, type, x, y, bridge, over) {
  const hp = enemyHp(type, game.wave, game.hard);
  return {
    type, def: TRAITS[type], hp, maxHp: hp, x, y, px: x, py: y, bridge, over,
    cooldown: random(game), rhythm: 0.5 + random(game) * 0.9, slow: 0, slowLeft: 0, frozen: 0, stun: -9, burn: 0, burnLeft: 0, catching: false, brittle: 1, brittleLeft: 0, burst: 0, held: null, wounded: -1, thirds: 3, hops: false, wet: false, acid: 0, gild: 0, gilds: 0, marked: 0, marks: 0, pig: 0, fattens: 0, tune: 0, heard: false, lost: false, haul: 0, by: null, aloft: null, shove: 0, blowX: 0, blowY: 0, hurt: 0, aim: 0, striking: false, under: false, left: Infinity,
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
  e.acid -= dt;
  e.marked -= dt;
  e.gild -= dt;
  e.pig -= dt;
  if (e.aloft) { soar(game, e, dt); return; }
  if (e.shove > 0) { blown(game, map, e, dt); return; }
  if (e.frozen > 0 || e.stun > 0) return;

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
  if (e.tune > 0) { dance(game, map, e, field, dt); return; }

  if (def.digs && !(e.pig > 0)) dig(game, e, c);
  let speed = def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1) * (e.under ? 0.6 : 1) * (e.pig > 0 ? 0.5 : 1);
  if (HIGH[c]) speed *= CLIMB;
  const trap = map.trapAt[c];
  if (trap >= 0) speed *= stepOnTrap(game, trap, e);
  if (e.hp <= 0) return;

  const foe = e.pig > 0 ? null : man?.hp > 0 ? { man } : hedgeAhead(game, field, c, def) ?? (e.over ? foeOf(game, map, field, c, e, def) : null);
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
  const go = foe && !(foe.man && def.king) ? 0 : speed;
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

// The way to the nearest edge from everywhere, for those who follow the Piper.
let brink;
const toBrink = () => (brink ??= flow(cells.flatMap((_, c) => (DEEP[c] ? [c] : [])), GROUND));
function dance(game, map, e, field, dt) {
  e.tune -= dt;
  const move = e.def.speed * dt;
  if (!e.lost) { follow(game, map, e, field, -move); return; } // too far from any edge: back where it came from
  const c = cellAt(e.x, e.y);
  const next = toBrink().next[c];
  if (next < 0) return;
  const [dx, dy] = [(next % COLS) * CELL + CELL / 2 - e.x, Math.floor(next / COLS) * CELL + CELL / 2 - e.y];
  const d = Math.hypot(dx, dy) || 1;
  const [x, y] = [e.x + (dx / d) * move, e.y + (dy / d) * move];
  e.aim = Math.atan2(dy, dx);
  if (DEEP[cellAt(x, y)]) drown(game, e, x, y);
  else if (canStand(game, map, x, y)) Object.assign(e, { x, y });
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
  if (e.haul > 0 || e.tune > 0) Object.assign(e, { haul: 0, tune: 0 });
  e.striking = !(e.pig > 0) && d < (to.slot === undefined ? CORE.r + def.size + 5 : 12 + def.size);
  if (e.striking) { strike(game, to.slot === undefined ? { core: to } : { slot: to.slot }, e, def, dt); return; }
  const a = Math.atan2(dy, dx) + Math.sin(game.time * e.rhythm + e.rhythm * 40) * Math.min(0.6, d / 80);
  const go = def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1) * (e.pig > 0 ? 0.5 : 1) * dt;
  e.x += Math.cos(a) * go;
  e.y += Math.sin(a) * go;
  e.aim = turn(e.aim, a, dt * 8);
}

// Thrown by a gale: anything in the way stops it, but a drop swallows it.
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
  return x >= 0 && x < FIELD.w && !game.brush?.[n] && (!map.solid[n] || (swims && LAVA[n] === 1)) && !(!under && WALL_AT[n] >= 0 && game.walls[WALL_AT[n]].hp > 0);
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
  if (game.powder && !(b.fuse > game.time)) blowTrap(game, slot, game.powder);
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

// Powder under a trap: it goes off when they step on it, and is laid again.
function blowTrap(game, slot, { blows, every }) {
  const [b, { x, y }] = [game.built[slot], SLOTS[slot]];
  b.fuse = game.time + every;
  const r = KINDS[b.kind].radius + 9;
  game.events.push({ type: 'powder', x, y, r });
  for (const e of around(game, SLOTS[slot], r)) if (!e.def.flies) hurt(game, e, blows, 'powder');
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
  const spot = foe.man ? foe.man : foe.core ? foe.core : foe.slot !== undefined ? SLOTS[foe.slot] : foe.hurl !== undefined ? SECTIONS[foe.hurl] : null; // a wall or a hedge is where they were going anyway
  if (spot) e.aim = Math.atan2(spot.y - e.y, spot.x - e.x);
  if (def.blast) { hurt(game, e, Infinity, 'blast'); return; }
  e.cooldown -= dt;
  if (e.cooldown > 0) return;
  e.cooldown = def.every ?? 1;
  if (foe.hedge) {
    chew(game, foe.hedge, def.atk);
    hurt(game, e, foe.hedge.thorns, 'hedge');
  } else if (foe.hurl !== undefined) {
    game.rocks.push({ section: foe.hurl, dmg: def.atk, x: spot.x, y: spot.y, in: FLIGHT });
    game.events.push({ type: 'hurl', x: e.x, y: e.y, to: spot, lasts: FLIGHT });
  } else if (foe.man) {
    strikeMan(game, foe.man, def.atk);
  } else if (foe.core) {
    game.clean = false;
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
  if (spot.place === 'plot') game.clean = false;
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
  game.clean = false;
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
  for (const h of game.hedges) if (gapTo({ x, y }, h.a, h.b) < reach) chew(game, h, blast);
}

// ---------- the hedge of a Thorn wall ----------

const THICK = 5; // half its thickness: more than a cell, so nobody slips through at a corner
function plant(game) { // after one grew or fell
  game.brush = game.hedges.length ? new Uint8Array(cells.length) : null;
  const { solid } = mapOf(game);
  game.hedges.forEach((h, i) => cells.forEach((p, c) => { if (!solid[c] && WALL_AT[c] < 0 && gapTo(p, h.a, h.b) < THICK) game.brush[c] = i + 1; }));
}
function growHedge(game, s, p, growth) {
  const life = Math.round(p.life * growth);
  const old = game.hedges.find((h) => gapTo(s, h.a, h.b) < THICK * 2);
  if (old) { Object.assign(old, { life: Math.max(old.life, old.hp + life), hp: old.hp + life, left: Math.max(old.left, p.lasts) }); return; } // it grows thicker
  const h = { x: s.x, y: s.y, a: s.a, b: s.b, hp: life, life, left: p.lasts, lasts: p.lasts, thorns: p.thorns * growth, seeds: p.seeds, sting: p.thorns * growth * 2, hurt: 0 };
  game.hedges.push(h);
  plant(game);
  const way = wayAt(game, s.x, s.y);
  const map = mapOf(game);
  for (const e of game.enemies) { // nobody is left standing in it
    if (e.def.flies || !game.brush[cellAt(e.x, e.y)]) continue;
    for (let k = 1; k < 9; k++) if (canStand(game, map, e.x - way.x * k * 2, e.y - way.y * k * 2)) { e.x -= way.x * k * 2; e.y -= way.y * k * 2; break; }
  }
}
function hedgeAhead(game, field, c, def) {
  if (!game.brush) return null;
  for (let k = 0, ahead = c; k < 2 + def.size / CELL && ahead >= 0; k++, ahead = field.next[ahead]) if (game.brush[ahead]) return { hedge: game.hedges[game.brush[ahead] - 1] };
  return null;
}
function chew(game, h, dmg) { h.hp -= dmg; h.hurt = 0.1; }
function tendHedges(game, dt) {
  const fallen = game.hedges.filter((h) => { h.left -= dt; h.hurt -= dt; return h.hp <= 0 || h.left <= 0; });
  if (!fallen.length) return;
  game.hedges = game.hedges.filter((h) => !fallen.includes(h));
  plant(game);
  for (const h of fallen) {
    game.events.push({ type: 'hedgefall', a: h.a, b: h.b });
    const n = Math.max(1, Math.round(Math.hypot(h.b.x - h.a.x, h.b.y - h.a.y) / 14));
    for (let i = 0; h.seeds && i <= n; i++) game.fires.push({ kind: 'bramble', x: h.a.x + ((h.b.x - h.a.x) * i) / n, y: h.a.y + ((h.b.y - h.a.y) * i) / n, r: 11, dmg: h.sting, left: h.seeds, slow: 0.5 });
  }
}

// What some of them do all the time, once a second or less often.
function workMagic(game, dt) {
  const beat = ticks(game, dt, 1);
  if (beat && game.bodies.length) game.bodies = game.bodies.filter((b) => b.until > game.time);
  for (const e of game.enemies) {
    const { heals, scorch, reach } = e.def;
    if (e.hp <= 0 || e.frozen > 0 || e.stun > 0 || e.pig > 0) continue;
    if (heals && beat) {
      const weak = around(game, e, reach).filter((o) => o.hp < o.maxHp && !o.def.heals); // they can't keep each other alive
      for (const o of weak) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * heals * (o.def.king ? 0.08 : 1));
      if (weak.length) game.events.push({ type: 'heal', x: e.x, y: e.y, r: reach });
    }
    if (e.def.raises && ticks(game, dt, 0.5, e.rhythm)) raise(game, e);
    if (!scorch || !ticks(game, dt, 1 / scorch.every)) continue;
    const shut = game.built.flatMap((b, i) => (b && gear(b).range && !gear(b).men && !b.hp && Math.hypot(SLOTS[i].x - e.x, SLOTS[i].y - e.y) < reach ? [i] : []));
    for (const i of shut) Object.assign(game.built[i], { cooldown: scorch.for, on: [] });
    if (shut.length) game.events.push({ type: 'scorch', x: e.x, y: e.y, r: reach, seconds: scorch.for, at: shut.map((i) => ({ x: SLOTS[i].x, y: SLOTS[i].y })) });
  }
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
  const hit = dmg * (kind in POWERS || kind === 'core' ? 1 : game.edge) * toughness(e, kind) * (e.brittleLeft > 0 ? e.brittle : 1) * (e.marked > 0 ? 1 + e.marks : 1);
  for (const w of game.whirls) if (w.gathers && inRing(e, w)) w.sum += Math.min(e.hp, hit);
  e.hp -= hit;
  if (!quiet) e.hurt = 0.1;
  if (e.hp > 0) { if (e.def.rouses) rouse(game, e); return; }
  const { bounty } = e.def;
  const tithe = Math.max(0, ...game.tithes.filter((t) => Math.hypot(t.x - e.x, t.y - e.y) < t.r).map((t) => t.gold)); // one camp's share, not all
  const piglet = e.pig > 0;
  game.gold += bounty * (game.loot + (e.gild > 0 ? e.gilds : 0) + (piglet ? e.fattens : 0)) + tithe;
  game.kills++;
  if (game.altar) { game.reaped += game.altar.reaps; if (game.altar.sips) game.mana = Math.min(manaMax(game), game.mana + game.altar.sips); }
  game.events.push({ type: 'death', enemy: e.type, x: e.x, y: e.y, aim: e.aim, by: kind, tithe });
  if (e.hops && e.marked > 0) hop(game, e);
  if (game.graves.length) haunt(game, e);
  if (RAISING) leaveBody(game, e, kind);
  if (kind && e.def.blast && !piglet) blowUp(game, e); // not when a pit swallowed it
  if (kind && !piglet) for (let i = 0; i < e.def.brood; i++) game.hatched.push(devil(game, 'mite', e.x + Math.cos(i * 2.4) * 0.5, e.y + Math.sin(i * 2.4) * 0.5, e.bridge, e.over)); // they join after this step, so nothing kills them on their way out
  if (e.burnLeft > 0 && e.catching) for (const o of around(game, e, 9)) ignite(o, e.burn, true);
  if (e.brittleLeft > 0 && e.burst) {
    game.events.push({ type: 'burst', x: e.x, y: e.y });
    for (const o of around(game, e, 14)) hurt(game, o, e.maxHp * e.burst, 'frost');
  }
}

// A Golden curse and what else marks a devil or gilds it: the stronger and the longer one stays.
function mark(e, seconds, marks) { e.marks = e.marked > 0 ? Math.max(e.marks, marks) : marks; e.marked = Math.max(e.marked, seconds); }
function gild(e, seconds, gilds) { e.gilds = e.gild > 0 ? Math.max(e.gilds, gilds) : gilds; e.gild = Math.max(e.gild, seconds); }
function hop(game, { x, y, marked, marks, gild: left, gilds }) {
  let [best, to] = [55 ** 2, null];
  for (const o of game.enemies) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (o.hp > 0 && !o.hops && !o.under && d < best) [best, to] = [d, o]; }
  if (!to) return;
  mark(to, marked, marks);
  if (left > 0) gild(to, left, gilds);
  to.hops = true;
  game.events.push({ type: 'hop', x, y, to: { x: to.x, y: to.y } });
}

// Acid eats armor, and a piglet has none: it is all bacon. What can't be hit at all still can't.
const BACON = 1.5;
const toughness = (e, kind) => { const n = e.def.takes[kind] ?? 1; return (n > 0 && n < 1 && (e.acid > 0 || e.pig > 0) ? 1 : n) * (e.pig > 0 ? BACON : 1); };
// The Archfiend roars each time a third of its health is gone.
function rouse(game, e) {
  const thirds = Math.ceil((e.hp / e.maxHp) * 3);
  if (thirds >= e.thirds) return;
  e.thirds = thirds;
  const pools = SLOTS.filter((_, i) => sunk(i, game.wave));
  for (const pool of pools) {
    const shore = Array.from({ length: 16 }, (_, k) => ({ x: pool.x + Math.cos(k * 0.393) * 18, y: pool.y + Math.sin(k * 0.393) * 18 })).filter((p) => TOWN_SIDE[cellAt(p.x, p.y)]);
    for (let i = 0; i < e.def.rouses && shore.length; i++) {
      const { x, y } = shore[i % shore.length];
      game.hatched.push(devil(game, 'imp', x, y, 0, true));
    }
  }
  game.events.push({ type: 'roar', x: e.x, y: e.y, at: pools.map(({ x, y }) => ({ x, y })) });
}
const inRing = (o, { x, y, r }) => (o.x - x) ** 2 + (o.y - y) ** 2 <= r * r;
const around = (game, { x, y }, r) => game.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= r + e.def.size);
const BURN = 3; // seconds
function ignite(e, burn, catching) {
  e.burn = e.burnLeft > 0 ? Math.max(e.burn, burn) : burn;
  e.burnLeft = BURN;
  e.catching = catching;
}
// Hell Kings can't be stunned, and nobody twice within three seconds: many Earthshakers would hold the horde forever.
function daze(e, seconds) {
  if (!e.def.king && !(e.stun > -3)) e.stun = seconds;
}

function chill(e, slow, seconds) {
  e.slow = e.slowLeft > 0 ? Math.max(e.slow, slow) : slow;
  e.slowLeft = seconds;
}

// ---------- towers, archers, powers and the core ----------

// The War drums: other towers shoot faster near one, and a Dread drum slows the horde. Only the best drum in reach counts.
function drumming(game, dt) {
  const drums = game.built.flatMap((b, i) => { const g = b?.kind === 'drum' && !(b.cooldown > 0) && armsOf(game, b); return g ? [{ i, ...SLOTS[i], ...g }] : []; });
  if (!drums.length) return () => 0;
  if (ticks(game, dt, 4)) for (const d of drums) if (d.slow) for (const e of around(game, d, d.range)) if (!e.under) chill(e, d.slow, 0.4);
  for (const d of drums) if (d.lures) pipe(game, d, dt);
  if (ticks(game, dt, 0.5)) for (const d of drums) game.events.push({ type: 'drum', x: d.x, y: d.y, r: d.range, dread: Boolean(d.slow) });
  return (i) => drums.reduce((most, d) => (d.i !== i && d.haste > most && Math.hypot(d.x - SLOTS[i].x, d.y - SLOTS[i].y) <= d.range ? d.haste : most), 0);
}

// The Piper: every so often some of those who hear him turn round (each only once, or nobody would ever arrive) and follow the tune over the nearest edge. Big ones count for three.
const FAR = 85; // no edge within this way: they only walk back
function pipe(game, d, dt) {
  const b = game.built[d.i];
  b.song = (b.song ?? d.every / 2) + dt;
  if (b.song < d.every) return;
  const way = toBrink().dist;
  const far = (e) => way[cellAt(e.x, e.y)];
  const deaf = (e) => e.def.king || e.def.flies || e.def.swims || e.under || e.aloft || e.heard;
  let room = d.lures;
  const led = around(game, d, d.range).filter((e) => !deaf(e)).sort((p, q) => far(p) - far(q)).filter((e) => { const w = e.def.size > 4 ? 3 : 1; if (w > room) return false; room -= w; return true; });
  if (!led.length) return;
  b.song = 0;
  for (const e of led) Object.assign(e, { heard: true, tune: 7, lost: far(e) < FAR, held: null });
  game.events.push({ type: 'tune', x: d.x, y: d.y, r: d.range, at: led.map(({ x, y }) => ({ x, y })) });
}

function fireTowers(game, dt) {
  const haste = drumming(game, dt);
  game.built.forEach((b, i) => {
    let arms = b && armsOf(game, b);
    if (!arms?.range || arms.men) return;
    b.cooldown -= dt * (1 + haste(i) + (game.alarm > 0 ? 1 : 0) + game.furies.reduce((most, f) => (f.haste > most && inRing(SLOTS[i], f) ? f.haste : most), 0));
    if (b.cooldown > 0 || arms.haste) return;
    const { x, y } = SLOTS[i];
    const far = arms.range ** 2;
    const seen = game.enemies.filter((e) => (e.x - x) ** 2 + (e.y - y) ** 2 <= far && e.hp > 0 && !e.under && !(e.def.flies && b.kind === 'cannon'));
    if (b.on?.length) b.on = b.on.filter((o) => seen.includes(o.e));
    if (!seen.length) return;
    b.cooldown = 1 / arms.rate + (arms.sweeps ? Math.max(-0.1, b.cooldown) : 0); // light keeps its pace exactly
    if (game.yard && SLOTS[i].place === 'tower' && arms.dmg && !arms.warm && !arms.sweeps) arms = bigShot(game, b, arms, x, y);
    if (arms.warm) { shine(game, b, arms, seen); return; }
    if (arms.chain) { storm(game, arms, seen, x, y); return; }
    if (arms.bounces) { ricochet(game, b, arms, seen, x, y); return; }
    if (arms.fence) fence(game, arms, seen, i);
    if (arms.sweeps) { sweep(game, b, arms, seen, x, y); return; }
    if (arms.hexes) { hex(game, arms, seen, x, y); return; }
    if (arms.pulls) { hook(game, b, arms, seen, x, y); return; }
    if (arms.slings) { sling(game, b, arms, seen, x, y); return; }
    if (arms.hold && b.kind === 'bramble') { sprout(game, arms, seen, x, y); return; }
    if (arms.glare) { shineOn(game, b, arms, seen, x, y); return; }
    if (arms.guns) { broadside(game, b, arms, seen, x, y); return; }
    if (arms.tolls) { toll(game, arms, seen, x, y); return; }
    if (arms.riders) { charge(game, b, arms, seen, x, y); return; }
    if (arms.breath) { breathe(game, b, arms, seen, x, y); return; }
    if (arms.dives) { dive(game, b, arms, seen, x, y); return; }
    if (arms.pours) { if (!pour(game, arms, seen, x, y)) b.cooldown = 0.3; return; }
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
    const over = arms.push ? seen.filter((e) => drops(e, x, y, thrown(arms, e))) : []; // a gale goes for those it can throw over an edge
    const target = (over.length ? over : seen).reduce((a, e) => ((arms.big ? e.hp > a.hp : e.left < a.left) ? e : a));
    b.aim = Math.atan2(target.y - y, target.x - x);
    game.events.push({ type: 'fire', kind: b.kind, form: b.form, x, y, aim: b.aim, r: arms.range });
    if (b.form === 'whirl') { game.whirls.push({ x: target.x, y: target.y, r: arms.splash, dmg: arms.dmg, left: arms.lasts }); return; }
    if (arms.push) { blow(game, arms, over.length ? over : seen, target, b.aim, x, y); return; }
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

const thrown = (arms, e) => (e.def.king || e.under ? 0 : arms.push * (e.def.size > 4 && !arms.heavy ? 0.25 : 1)); // Brutes hardly move, Hell Kings never
function drops(e, x, y, far) {
  if (e.def.flies || e.def.swims) return false;
  const d = Math.hypot(e.x - x, e.y - y) || 1;
  for (let k = CELL; k <= far; k += CELL) if (DEEP[cellAt(e.x + ((e.x - x) / d) * k, e.y + ((e.y - y) / d) * k)]) return true;
  return false;
}
// Throws those nearest to the target straight away from the tower.
function blow(game, arms, seen, target, aim, x, y) {
  const [dx, dy] = [Math.cos(aim), Math.sin(aim)];
  const gap = (e) => Math.hypot(e.x - target.x, e.y - target.y);
  const caught = seen.filter((e) => thrown(arms, e) && (e.x - x) * dx + (e.y - y) * dy > Math.hypot(e.x - x, e.y - y) * 0.85);
  for (const e of caught.sort((p, q) => gap(p) - gap(q)).slice(0, arms.catches)) {
    const d = Math.hypot(e.x - x, e.y - y) || 1;
    Object.assign(e, { shove: thrown(arms, e), blowX: (e.x - x) / d, blowY: (e.y - y) / d });
    hurt(game, e, arms.dmg, 'gale');
  }
}

// Lightning from the shrine: it jumps from one to the nearest next, as long as that is close enough.
const LEAP = 34;
/** Those something passes through that jumps from the front of the horde to the nearest next, `most` at a time. */
function leaps(seen, most) {
  const hits = [];
  const free = new Set(seen);
  let e = seen.reduce((a, o) => (o.left < a.left ? o : a));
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

// A blade that jumps from one to the next. The Grinder's stays where it lands and spins on.
function ricochet(game, b, arms, seen, x, y) {
  const hits = leaps(seen, arms.bounces);
  b.aim = Math.atan2(hits[0].y - y, hits[0].x - x);
  game.events.push({ type: 'blade', form: b.form, x, y, at: hits.map(seenAt) });
  for (const e of hits) hurt(game, e, arms.dmg, 'blade');
  const last = hits.at(-1);
  if (arms.saw) game.fires.push({ kind: 'blade', x: last.x, y: last.y, r: arms.splash, dmg: arms.saw, left: arms.lasts });
}

// The rays of a Sun mirror turn like the hands of a clock, and everyone they pass is burnt once.
function sweep(game, b, arms, seen, x, y) {
  const [from, by, rays] = [b.aim, arms.sweeps / arms.rate, arms.rays ?? 1];
  for (const e of seen) {
    const past = (((Math.atan2(e.y - y, e.x - x) - from) % (2 * Math.PI)) + 2 * Math.PI) % ((2 * Math.PI) / rays);
    if (past >= by) continue;
    if (arms.burn && !arms.fence) ignite(e, arms.burn, false); // a Burning fence sets fire only with its walls
    hurt(game, e, arms.dmg, 'mirror');
  }
  b.aim = from + by;
  b.shone = game.time;
}

const ways = ROADS.flatMap(curve);
const litRoad = (a, b) => ways.filter((p) => gapTo(p, a, b) < 5).length;
/** The towers the light of a Burning fence runs to: those in reach where it falls on the most road. */
export function fenceTo(game, slot) {
  const far = (i) => Math.hypot(SLOTS[i].x - SLOTS[slot].x, SLOTS[i].y - SLOTS[slot].y);
  const { range, lines } = armsOf(game, game.built[slot]);
  const lit = (i) => litRoad(SLOTS[slot], SLOTS[i]);
  return game.built.flatMap((b, i) => (b && i !== slot && SLOTS[i].place === 'tower' && far(i) <= range ? [{ i, lit: lit(i), far: far(i) }] : [])).sort((p, q) => q.lit - p.lit || p.far - q.far).slice(0, lines).map((o) => o.i);
}
function fence(game, arms, seen, slot) {
  for (const to of fenceTo(game, slot)) {
    for (const e of seen) {
      if (gapTo(e, SLOTS[slot], SLOTS[to]) >= arms.fence + e.def.size) continue;
      ignite(e, arms.burn, false);
      hurt(game, e, arms.sears / arms.rate, 'mirror', true);
    }
  }
}

// Into a piglet it goes: half as fast, without armor, and it harms nobody. Hell Kings are only slowed.
function hex(game, arms, seen, x, y) {
  const hits = seen.filter((e) => !(e.pig > 0)).sort((p, q) => q.hp - p.hp).slice(0, arms.hexes);
  if (!hits.length) return;
  for (const e of hits) {
    if (e.def.king) { chill(e, 0.3, 3); continue; }
    hurt(game, e, e.hp * arms.saps, 'witch'); // a pig has a smaller heart, and keeps it
    Object.assign(e, { pig: arms.pig, fattens: arms.fattens ?? 0, striking: false, under: false });
  }
  game.events.push({ type: 'hex', x, y, at: hits.map(seenAt) });
}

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

function sprout(game, arms, seen, x, y) {
  const thorny = (e) => game.fires.some((f) => f.kind === 'bramble' && (f.x - e.x) ** 2 + (f.y - e.y) ** 2 < f.r ** 2);
  const front = seen.filter((e) => !e.def.flies && !thorny(e)).sort((p, q) => p.left - q.left)[0]; // several groves cover more road, not the same spot
  if (!front) return;
  const spot = { x: front.x, y: front.y, r: arms.splash };
  for (const e of around(game, spot, spot.r)) if (!e.def.flies) daze(e, arms.hold);
  game.fires.push({ kind: 'bramble', ...spot, dmg: arms.dmg, left: arms.lasts, slow: arms.slow });
  game.events.push({ type: 'sprout', from: { x, y }, ...spot });
}

// The Siege yard sends every tower a big load now and then. Light has none.
function bigShot(game, b, arms, x, y) {
  const { every, big, jolts } = game.yard;
  b.loads = (b.loads ?? 0) + 1;
  if (b.loads % every) return arms;
  game.events.push({ type: 'load', x, y });
  return { ...arms, dmg: arms.dmg * big, ...(arms.splash && { splash: arms.splash * 1.3 }), ...(jolts && { stun: Math.max(arms.stun ?? 0, jolts), volt: true }), heaviest: true };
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

const LANES = ROADS.map((road) => curve(road).filter((p, i) => i % 3 === 0));
const STRETCH = 130; // how far a rider burns
// The fullest stretch of road, but not where another rider already goes.
function fullest(game, taken) {
  let [top, lane] = [7, null]; // not for a handful
  for (const way of LANES) {
    const crowd = way.map((p) => game.enemies.reduce((n, e) => n + (e.hp > 0 && !e.def.flies && !e.under && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 144 ? e.def.size : 0), 0));
    const gap = Math.hypot(way[1].x - way[0].x, way[1].y - way[0].y) || 1;
    const long = Math.min(way.length, Math.round(STRETCH / gap));
    for (let i = 0, now = 0; i < way.length; i++) {
      now += crowd[i] - (crowd[i - long] ?? 0);
      if (i < long - 1 || now / long <= top) continue;
      const stretch = way.slice(i - long + 1, i + 1);
      if (!taken.some((q) => Math.hypot(q.x - stretch[long >> 1].x, q.y - stretch[long >> 1].y) < STRETCH * 0.6)) [top, lane] = [now / long, stretch];
    }
  }
  return lane;
}
const PACE = 150; // of a flying dragon, a second
function ride(game, b, g) {
  const taken = [];
  for (let n = 0; n < g.riders; n++) {
    const lane = fullest(game, taken);
    if (!lane) break;
    taken.push(...lane);
    burnLane(game, lane, 12, g.fire * POWER_GROWTH ** (game.wave - 1), g.lasts);
  }
  b.rest = taken.length ? g.every : 2;
}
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
  game.yard = best(game, 'big');
  game.powder = best(game, 'blows');
  game.altar = best(game, 'reaps');
  const crew = best(game, 'clears');
  if (crew) for (const b of game.built) if (b?.full) b.full = Math.max(0, b.full - crew.clears * dt);
  const spotter = ticks(game, dt, 4) && best(game, 'marks');
  if (spotter) {
    const toughest = game.enemies.reduce((top, e) => (e.hp > (top?.hp ?? 0) && !e.under ? e : top), null);
    if (toughest) mark(toughest, 0.4, spotter.marks);
  }
  game.built.forEach((b) => {
    const g = b?.hp && b.kind === 'stable' && armsOf(game, b);
    if (g && (b.rest = (b.rest ?? 9) - dt) <= 0) ride(game, b, g);
  });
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

const SHOT_SPEED = { bolt: 300, impaler: 420, cannon: 170, ship: 190, mangonel: 130, frost: 200, bone: 230, tomb: 105, alchemist: 150, griffin: 210 };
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
    game.events.push({ type: 'hit', kind: s.kind, form: s.form, x: s.x, y: s.y, r: arms.splash, volt: arms.volt });
    for (const e of around(game, s, arms.splash)) {
      if (e.def.flies && s.kind !== 'frost' && s.kind !== 'griffin') continue;
      if (arms.slow) chill(e, arms.slow, 2);
      if (arms.stun) daze(e, arms.stun);
      if (arms.acid) e.acid = arms.acid;
      if (arms.gilds) gild(e, arms.acid, arms.gilds);
      if (arms.brittle) Object.assign(e, { brittle: arms.brittle, brittleLeft: 3, burst: arms.burst ?? 0 });
      hurt(game, e, arms.dmg, s.kind);
    }
    if (arms.pool) game.fires.push({ kind: 'alchemist', x: s.x, y: s.y, r: arms.splash, dmg: arms.pool, left: arms.lasts, acid: arms.acid });
    if (arms.fire) game.fires.push({ x: s.x, y: s.y, r: arms.splash, dmg: arms.fire, left: arms.lasts });
    return false;
  });
}

// Burning ground and burning enemies, felt four times a second.
function burn(game, dt) {
  const beat = ticks(game, dt, 4);
  for (const f of game.fires) {
    if (f.wait > 0) { f.wait -= dt; continue; } // the dragon is not there yet
    if (beat) for (const e of around(game, f, f.r)) { // acid, thorns and spinning blades lie on the ground just like fire
      if (e.def.flies) continue;
      if (f.acid) e.acid = f.acid;
      if (f.slow) chill(e, f.slow, 0.4);
      hurt(game, e, f.dmg / 4, f.kind ?? 'fire', true);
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

// A whirlwind drags them to its middle, but never over an edge.
function whirl(game, map, dt) {
  const beat = ticks(game, dt, 4);
  for (const w of game.whirls) {
    for (const e of around(game, w, w.r)) {
      if (e.def.king) continue;
      const [dx, dy] = [w.x - e.x, w.y - e.y];
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, ((e.def.size > 4 && !w.heavy ? 26 : 64) * dt) / d);
      if (e.def.flies || canStand(game, map, e.x + dx * k, e.y + dy * k)) { e.x += dx * k; e.y += dy * k; }
      if (beat) hurt(game, e, w.dmg / 4, w.kind ?? 'gale');
    }
    w.left -= dt;
  }
  const shut = game.whirls.filter((w) => w.left <= 0 && w.gathers);
  game.whirls = game.whirls.filter((w) => w.left > 0);
  for (const w of shut) { // all that was done inside comes out again, shared by whoever is there
    const near = around(game, w, w.r);
    game.events.push({ type: 'collapse', x: w.x, y: w.y, r: w.r });
    for (const e of near) hurt(game, e, w.sum / near.length, 'hole');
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
/** What a spell will cover when it is called down here, `to` being the end of a dragged line: for a Thorn wall and a Dragon ride the ends `a` and `b` of their line. Null where it can't go. */
export function aimed(game, power, x, y, to = null) {
  const p = powerOf(game, power);
  if (p.long) {
    const far = to ? Math.hypot(to.x - x, to.y - y) : 0;
    if (far < 15) { const way = wayAt(game, x, y); return { x, y, a: { x: x - (way.x * p.long) / 2, y: y - (way.y * p.long) / 2 }, b: { x: x + (way.x * p.long) / 2, y: y + (way.y * p.long) / 2 } }; } // a tap: along the road
    const k = Math.max(SHORTEST, Math.min(p.long, far)) / far;
    return { x, y, a: { x, y }, b: { x: x + (to.x - x) * k, y: y + (to.y - y) * k } };
  }
  if (!p.thorns && !p.men) return { x, y };
  const { solid } = mapOf(game);
  const free = (c) => !solid[c] && WALL_AT[c] < 0 && !TIDE_LAND[c];
  let [best, spot] = [30 ** 2, null];
  cells.forEach((q, c) => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < best && free(c)) [best, spot] = [d, q]; });
  if (!spot || p.men) return spot && { x: spot.x, y: spot.y };
  const way = wayAt(game, spot.x, spot.y);
  const [a, b] = [-1, 1].map((side) => {
    let n = 0;
    while (n < p.radius && free(cellAt(spot.x - way.y * side * (n + 2), spot.y + way.x * side * (n + 2)))) n += 2;
    return { x: spot.x - way.y * side * n, y: spot.y + way.x * side * n };
  });
  return { x: spot.x, y: spot.y, a, b };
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
  if (weak) game.strikes.push({ power, ...at, in: p.delay + (p.echo ?? ECHO), weak });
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
    if (p.pulls) game.whirls.push({ kind: s.power, x: s.x, y: s.y, r: p.radius, dmg: p.pulls * growth, left: p.lasts, lasts: p.lasts, heavy: p.heavy, gathers: p.gathers, sum: 0 });
    if (p.haste) game.furies.push({ x: s.x, y: s.y, r: p.radius, haste: p.haste * weak, stirs: p.stirs, left: p.lasts, lasts: p.lasts });
    if (p.thorns) growHedge(game, s, p, growth);
    if (p.hauls) event.at = banish(game, s, p.radius * Math.sqrt(weak), p);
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
      if (s.power === 'meteor' && stood) (event.at ??= []).push({ x: e.x, y: e.y, type: e.pig > 0 ? 'piglet' : e.type, aim: e.aim, fell: e.hp <= 0 });
      if (p.hold) e.frozen = Math.max(e.frozen, p.hold * weak);
      if (p.stun) daze(e, p.stun);
      if (p.gilds) { mark(e, p.lasts, p.marks * weak); gild(e, p.lasts, p.gilds * weak); e.hops = p.hops ?? false; }
      if (p.brittle) Object.assign(e, { brittle: p.brittle, brittleLeft: p.hold, burst: 0 });
    }
    if (p.fire) game.fires.push({ storm: s.power === 'firestorm', crater: s.power === 'meteor', x: s.x, y: s.y, r: p.radius, dmg: p.fire * growth, left: p.lasts, lasts: p.lasts });
    if (p.heals) bless(game, s, s.weak ? { ...p, heals: p.heals * weak, raises: 0 } : p);
    return false;
  });
}

// Back to the nearest gate they could have come from. A boss is only dragged back along the road.
function banish(game, s, r, { hauls, wounds }) {
  const from = [];
  for (const e of around(game, s, r)) {
    if (e.under || e.aloft) continue;
    const was = { x: e.x, y: e.y };
    from.push(was);
    if (e.def.king) { Object.assign(e, { haul: hauls, by: null }); continue; }
    const gate = gatesAt(game.wave, e.type).reduce((a, b) => (Math.hypot(b.x - e.x, b.y - e.y) < Math.hypot(a.x - e.x, a.y - e.y) ? b : a));
    const [x, y] = [gate.x + random(game) * 8 - 4, gate.y + random(game) * 24 - 12];
    Object.assign(was, { type: e.type, aim: e.aim, to: { x, y } });
    Object.assign(e, { x, y, px: x, py: y, over: false, bridge: e.def.flies ? 0 : chooseBridge(game, e.type, gate, () => 1 + random(game) * 0.3), held: null, haul: 0, tune: 0, shove: 0 });
    if (wounds) hurt(game, e, e.maxHp * wounds, 'banish');
  }
  return from;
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
  game.mana = Math.min(manaMax(game), game.mana + (MANA.perSecond + sum(boons(game, 'mana'))) * (1 + rank(game, 'wells') * 0.1) * dt);
  for (const key of Object.keys(game.care)) game.care[key] = Math.max(0, ...boons(game, key)); // the best Infirmary counts
  workHouses(game, dt);
  game.edge = 1 + Math.max(0, ...boons(game, 'edge')) + (game.charge > 0 ? best(game, 'runs')?.runs ?? 0 : 0); // only the best forge counts
  game.loot = 1 + sum(boons(game, 'bounty'));
  game.thorns = Math.max(0, ...boons(game, 'thorns'));
  game.tithes = buildings(game).filter(({ g }) => g.tithe).map(({ i, g, health }) => ({ x: SLOTS[i].x, y: SLOTS[i].y, r: g.reach, gold: g.tithe * health }));
  game.graves = game.built.flatMap((b, slot) => (b?.kind === 'bone' ? [{ slot, x: SLOTS[slot].x, y: SLOTS[slot].y, r: armsOf(game, b).range }] : []));
  for (const b of game.built) if (b?.full) b.full = Math.max(0, b.full - (armsOf(game, b).eats ?? 0) * dt);
  for (const g of game.queue) for (; g.count && g.at <= game.time; g.count--, g.at += g.gap) spawn(game, g.type);
  game.queue = game.queue.filter((g) => g.count);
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
  if (game.whirls.length) whirl(game, mapOf(game), dt);
  if (game.hedges.length) tendHedges(game, dt);
  if (game.furies.length) game.furies = game.furies.filter((f) => (f.left -= dt) > 0);
  workMagic(game, dt);
  mendWalls(game, dt);
  landPowers(game, dt);
  if (game.rocks.length) dropRocks(game, dt);
  trade(game, dt);
  fireCore(game, dt);
  game.enemies = game.enemies.filter((e) => e.hp > 0).concat(game.hatched);
  game.hatched = [];
  if (game.enemies.length || game.queue.length) return;

  for (const t of game.troops) if (t.own?.oath && t.hp > 0) leave(game, t); // the oath holds, even if the wave is over sooner
  game.shots = [];
  game.bodies = [];
  game.rocks = [];
  game.fires = [];
  game.whirls = [];
  game.strikes = [];
  game.furies = [];
  game.hedges = [];
  game.brush = null;
  game.alarm = game.charge = 0;
  for (const b of game.built) if (b) b.on = []; // the dead must not end up in the saved run
  settleWave(game);
  if (!game.hard) game.coreHp = Math.min(coreMax(game), game.coreHp + sum(boons(game, 'soothes')));
  if (game.wave === LAST_WAVE) {
    game.phase = 'won';
  } else {
    game.wave++;
    game.phase = 'build';
    sink(game);
    redraw(game); // the tide may have turned
    game.troops = [];
    game.built.forEach((b, i) => b && muster(game, i));
  }
}
