// PROTOTYPE - NOT FOR PRODUCTION
// The battle without a picture: areas, companies, devils, towers, mines, powers. No page needed, so bots can play it.
import { ENEMIES, KINDS, MEN, POWERS } from '../../js/data.js';
import { C } from './config.js';
import { at as on, groundOf, lineOf, turned } from './line.js';
import { MAP1 as M } from './map/layout.js';
import { ROADS } from './map/painter.js';
import { homeside, nearest as areaAt } from './map/scene.js';

export const STEP = 1 / 30;
export const TOWERS = ['barracks', 'bolt', 'cannon', 'frost', 'beam'];
export const GOODS = ['gold', 'iron', 'crystal'];
export const AREAS = M.areas;
export const POWER_LIST = ['smite', 'meteor', 'freeze', 'blessing', 'knights', 'dragon'];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const xy = ([x, y]) => ({ x, y });

// ---------- the roads as a net of steps ----------
export const NODES = [];
{
  const near = (p, r) => NODES.reduce((best, n) => (far(n, p) < r && (!best || far(n, p) < far(best, p)) ? n : best), null);
  const link = (a, b) => { if (a !== b && !a.next.includes(b.i)) { a.next.push(b.i); b.next.push(a.i); } };
  for (const road of [[...M.town.streets[0].slice().reverse()], ...ROADS]) {
    let [last, left] = [null, 0];
    road.forEach((p, i) => {
      const steps = i ? Math.ceil(Math.hypot(p[0] - road[i - 1][0], p[1] - road[i - 1][1]) / 2) : 1;
      for (let s = 1; s <= steps; s++) {
        const q = i ? { x: road[i - 1][0] + ((p[0] - road[i - 1][0]) * s) / steps, y: road[i - 1][1] + ((p[1] - road[i - 1][1]) * s) / steps } : xy(p);
        const end = !last || (i === road.length - 1 && s === steps);
        if (!end && far(q, last) < 11) continue;
        let n = near(q, end ? 13 : 7);
        if (!n) { n = { i: NODES.length, x: q.x, y: q.y, next: [] }; NODES.push(n); }
        if (last) link(last, n);
        last = n;
      }
    });
  }
  for (const n of NODES) n.area = homeside(n.x, n.y) ? -1 : areaAt(n.x, n.y);
}
const closest = (p) => NODES.reduce((a, b) => (far(b, p) < far(a, p) ? b : a)).i;
export const HOME = NODES[closest(xy(M.town.middle))];
/** What companies can take: the four outposts first, then the hell gates. `foot` is where men stand before it. */
export const SITES = [
  ...M.areas.map((a, i) => ({ kind: 'outpost', area: i, name: a.name, x: a.outpost[0], y: a.outpost[1], foot: closest({ x: a.outpost[0], y: a.outpost[1] + 24 }) })),
  ...M.gates.map(([x, y], g) => ({ kind: 'gate', area: M.areas.findIndex((a) => a.gate === g), name: 'The hell gate', x, y, foot: closest({ x, y: y + 8 }) })),
];
const MUSTER = closest({ x: M.town.middle[0] + 64, y: M.town.middle[1] }); // on the street inside the gate: the company of the town starts here
const roadAt = groundOf(NODES, M.painted);
export const SPOTS = [
  ...M.town.spots.map(([x, y]) => ({ x, y, place: 'tower', area: -1 })),
  ...M.spots.map(([x, y]) => ({ x, y, place: 'tower', area: areaAt(x, y) })),
  ...M.mines.map(([good, x, y]) => ({ x, y, place: 'mine', good, area: areaAt(x, y) })),
].map((s, i) => ({ ...s, i, door: closest(s) }));

/** Steps from every node to the closest of `goals`, each step as long as `cost` says. */
function flow(goals, cost = () => 1) {
  const dist = new Float64Array(NODES.length).fill(Infinity);
  const queue = goals.map((i) => { dist[i] = 0; return i; });
  while (queue.length) { // short lists: a sorted queue would not be faster
    let k = 0;
    for (let j = 1; j < queue.length; j++) if (dist[queue[j]] < dist[queue[k]]) k = j;
    const i = queue.splice(k, 1)[0];
    for (const n of NODES[i].next) {
      const d = dist[i] + far(NODES[i], NODES[n]) * cost(n);
      if (d < dist[n] - 1e-9) { if (!queue.includes(n)) queue.push(n); dist[n] = d; }
    }
  }
  return dist;
}
export const TO = SITES.map((s) => flow([s.foot]));
const TO_HOME = [0, 1, 2, 3].map((v) => flow([HOME.i], (n) => 1 + 0.9 * Math.abs(Math.sin(NODES[n].x * 0.013 + v * 1.7 + NODES[n].y * 0.027)))); // four versions, so that they use all roads

export function create(seed = 1, powers = ['smite', 'meteor']) {
  const game = {
    seed: (seed * 48271 + 11) % 2147483647, time: 0, ...C.start, heart: C.heart, mana: C.mana.start, powers, phase: 'play', events: [], built: SPOTS.map(() => null),
    troops: [], devils: [], waiting: [], companies: [], strikes: [], fires: [], graves: [], n: 0, debt: 0, turn: 0,
    sites: SITES.map((s, i) => { const hp = s.kind === 'gate' ? C.gate.hp[i - AREAS.length] : C.lair[i]; return { hp, max: hp, ours: false, warned: 0, taken: 0 }; }),
    taken: [], kills: 0, lost: 0, best: 0,
  };
  AREAS.forEach((_, a) => guard(game, a, 1));
  for (let n = 0; n < 60; n++) { apart(game.devils); for (const e of game.devils) keepOn(e, 1); }
  for (const e of game.devils) { [e.post.x, e.post.y] = [e.x, e.y]; [e.px, e.py] = [e.x, e.y]; }
  raise(game, null, MUSTER);
  return game;
}
export const rnd = (game) => (game.seed = (game.seed * 48271) % 2147483647) / 2147483647;
export const holds = (game, area) => area < 0 || game.sites[area].ours;
export const shut = (game) => game.sites.filter((s, i) => i >= AREAS.length && s.hp <= 0).length;
export const anger = (game) => (game.time / 60) * C.anger.minute + game.best * C.anger.area + shut(game) * C.anger.gate;
export const priceOf = (kind, level = 1) => {
  if (C.mines[kind]) return level === 1 ? { gold: C.mines[kind].cost } : null;
  const gold = KINDS[kind].steps[level - 1]?.cost;
  return gold ? { gold, ...Object.fromEntries(Object.entries(C.also[kind] ?? {}).map(([k, v]) => [k, v * level])) } : null;
};
export const canPay = (game, price) => Object.entries(price).every(([k, v]) => game[k] >= v);
const pay = (game, price) => Object.entries(price).forEach(([k, v]) => { game[k] -= v; });
export const income = (game) => C.pay.base + C.pay.area * AREAS.filter((_, a) => holds(game, a)).length + game.built.filter((b) => b?.kind === 'gold').length * (C.mines.gold.load / C.every);
/** Whether this place can be taken now. */
export function open(game, s) {
  const { kind, area } = SITES[s];
  if (kind === 'gate') return holds(game, area) && game.sites[s].hp > 0;
  return holds(game, area) || area === 0 || (area === 3 ? holds(game, 1) || holds(game, 2) : holds(game, 0));
}
export function build(game, i, kind) {
  const [price, s] = [priceOf(kind), SPOTS[i]];
  if (game.phase !== 'play' || game.built[i] || !holds(game, s.area) || !canPay(game, price) || (s.place === 'mine' ? kind !== s.good : !TOWERS.includes(kind)) || (kind === 'barracks' && full(game))) return false;
  pay(game, price);
  game.built[i] = { kind, level: 1, spent: price.gold, cool: kind === 'barracks' ? 1 : C.mines[kind] ? C.every : 0, aim: 0 };
  return true;
}
export function upgrade(game, i) {
  const b = game.built[i];
  const price = b && priceOf(b.kind, b.level + 1);
  if (!price || !canPay(game, price) || game.phase !== 'play') return false;
  pay(game, price); b.level++; b.spent += price.gold;
  if (b.company) for (const t of b.company.men) { const { life, dmg } = C.company[b.level - 1]; t.hp += life - t.max; Object.assign(t, { max: life, dmg, level: b.level }); } // better gear for everyone at once
  return true;
}
export function sell(game, i) {
  const b = game.built[i];
  if (!b) return false;
  game.gold += Math.floor(b.spent * C.sell); game.built[i] = null;
  return true;
}

// ---------- companies: rows of men across a road ----------
export const full = (game) => game.companies.length + game.built.filter((b) => b?.kind === 'barracks' && !b.company).length >= C.companies;
const statsOf = (game, c) => (c.spot === null ? C.militia : game.built[c.spot]?.company === c ? C.company[game.built[c.spot].level - 1] : null); // null: its Barracks is gone, so nobody new comes
/** How many men a company has when it is complete. */
export const strength = (game, c) => statsOf(game, c)?.men ?? c.was;
const ranked = (c) => c.men.filter((t) => t.slot !== undefined);
const deep = (c) => Math.max(0, Math.ceil(ranked(c).length / c.wide) - 1) * C.rows;
/** The middle of a company. */
export const middleOf = (c) => on(c.road, c.s - deep(c) / 2);
/** Puts a company on the road that leads from the heart of the town to `node`. */
function post(game, c, node) {
  c.door = node; c.road = lineOf([HOME.i, ...wayTo(flow([node]), HOME.i)].map((n) => NODES[n])); c.s = c.goal = c.road.long; c.site = null; c.marching = false;
  clear(game, c); c.s = c.goal;
}
function wayTo(field, from) { const list = []; for (let i = from; ;) { let next = i; for (const n of NODES[i].next) if (field[n] < field[next]) next = n; if (next === i) return list; list.push(i = next); } }
function raise(game, spot, node) {
  const no = Array.from({ length: C.companies }, (_, i) => i + 1).find((n) => !game.companies.some((c) => c.no === n));
  const c = { id: game.n++, no, spot, men: [], wide: 3, wait: 0, fought: -9, lag: 0, next: 0, was: 0 };
  if (spot !== null) game.built[spot].company = c;
  game.companies.push(c); post(game, c, node);
  const { men, life, dmg, every } = statsOf(game, c); c.next = every;
  for (let i = 0; i < men; i++) { c.men.push(man(game, c, 0, 0, node, life, dmg, spot === null ? 1 : game.built[spot].level)); c.men[i].slot = i; }
  for (const t of c.men) { const q = placeOf(c, t.slot); [t.x, t.y] = [q.x, q.y]; [t.px, t.py] = [q.x, q.y]; t.aim = q.way; }
  return c;
}
function man(game, c, x, y, node, life, dmg, level, more) { const t = unit(game, x, y, node, MEN.footman, { type: 'footman', level, hp: life, max: life, dmg, c, on: 0, ...more }); game.troops.push(t); return t; }
/** Where the man in place `slot` stands: row after row, the first row in front. */
function placeOf(c, slot) { const [row, n] = [Math.floor(slot / c.wide), slot % c.wide]; return on(c.road, c.s - row * C.rows, (n - (c.wide - 1) / 2) * C.row); }
/** The company turns round where it stands: its last row is the first now. */
function about(c) {
  const d = deep(c); const rows = Math.round(d / C.rows);
  c.road = turned(c.road); c.s = c.road.long - (c.s - d); c.goal = c.s;
  for (const t of ranked(c)) t.slot = (rows - Math.floor(t.slot / c.wide)) * c.wide + (c.wide - 1 - (t.slot % c.wide));
}
/** The man behind steps up into an empty place. */
function fill(c, slot) { for (let k = slot; ;) { const next = [k + c.wide, k + c.wide + 1, k + c.wide - 1].map((n) => c.men.find((t) => t.slot === n)).find(Boolean); if (!next) return; [next.slot, k] = [k, next.slot]; } }
const close2 = (c, o, r) => far(on(c.road, c.goal - deep(c) / 2), on(o.road, o.goal - deep(o) / 2)) < r + (deep(c) + deep(o)) / 2;
/** Stops behind the company that stands there already. */
function clear(game, c) { for (let n = 0; n < 30 && game.companies.some((o) => o !== c && o.road && close2(c, o, 9)); n++) c.goal -= 6; }
/** What lies at a place for a company: an outpost or a gate close by, or the road. `closed` when other land has to be taken first. */
export function aimAt(game, x, y) {
  const site = SITES.findIndex((s, i) => game.sites[i].hp > 0 && Math.hypot(s.x - x, s.y - y) < 26);
  const node = site >= 0 ? SITES[site].foot : closest({ x, y }); const { area } = NODES[node];
  return { site: site >= 0 ? site : null, node, closed: !(holds(game, area) || open(game, area)) || (site >= 0 && !open(game, site)) };
}
/** Sends a company along the roads to a place. It stays there. Gives its way, or null when it can't go. */
export function order(game, c, x, y) {
  const { site, node, closed } = aimAt(game, x, y);
  if (game.phase !== 'play' || closed || !c.men.length) return null;
  const field = flow([node]);
  const ahead = (from) => { const list = [from, ...wayTo(field, from)]; if (list.length > 1 && far(on(c.road, c.s), NODES[list[1]]) < far(NODES[list[0]], NODES[list[1]])) list.shift(); return list; };
  let list = ahead(closest(on(c.road, c.s)));
  const [front, first] = [on(c.road, c.s), NODES[list[Math.min(1, list.length - 1)]]];
  if ((first.x - front.x) * Math.cos(front.way) + (first.y - front.y) * Math.sin(front.way) < 0) { about(c); list = ahead(closest(on(c.road, c.s))); }
  const trail = []; for (let b = deep(c) + 12; b >= 0; b -= 4) trail.push(on(c.road, c.s - b)); // the last rows follow where the first ones stand
  const start = lineOf(trail).long;
  c.road = lineOf([...trail, ...list.map((n) => NODES[n])]); c.s = start; c.goal = c.road.long; c.site = site; c.marching = true; c.field = null;
  clear(game, c); c.goal = Math.max(c.goal, c.s);
  return list.map((n) => NODES[n]);
}
function manage(game, c, devils, dt) {
  const stats = statsOf(game, c); const front = on(c.road, c.s);
  const narrow = M.bridges.some(([x, y]) => Math.hypot(x - front.x, y - front.y) < 30);
  const line = ranked(c);
  if (c.wide !== (narrow ? 2 : 3)) { c.wide = narrow ? 2 : 3; line.sort((a, b) => a.slot - b.slot).forEach((t, i) => { t.slot = i; }); }
  else if (game.time - c.fought > 1.5 && Math.floor(game.time * 2) !== Math.floor((game.time - dt) * 2)) line.sort((a, b) => a.slot - b.slot).forEach((t, i) => { t.slot = i; });
  // new men for those who fell
  if (stats) { c.was = stats.men; if (c.men.length < stats.men) { if ((c.next -= dt) <= 0) { c.next = stats.every; const n = NODES[c.door]; c.men.push(man(game, c, ...beside(game, n, 4), c.door, stats.life, stats.dmg, c.spot === null ? 1 : game.built[c.spot].level)); } } else c.next = stats.every; }
  if (!line.length && c.men.length && c.site !== 'home') { post(game, c, c.door); c.site = 'home'; game.events.push({ type: 'broken', no: c.no }); } // all who stood there fell: the others gather at home
  if (line.length && c.site === 'home') c.site = null;
  if (c.s < c.goal) {
    const met = nearest(devils, front.x + Math.cos(front.way) * 4, front.y + Math.sin(front.way) * 4, 9, (o) => !o.def.flies);
    const friend = game.companies.some((o) => { // who fights or is held up on the same way ahead: wait behind them
      if (o === c || !(game.time - o.fought < 1.5 || o.held) || !ranked(o).length) return false;
      const [tail, head] = [on(o.road, o.s - deep(o)), on(o.road, o.s)]; if (Math.cos(head.way - front.way) < 0) return false;
      const ahead = (q) => (q.x - front.x) * Math.cos(front.way) + (q.y - front.y) * Math.sin(front.way);
      return Math.min(far(tail, front), far(middleOf(o), front), far(head, front)) < 16 && ahead(head) > 1;
    });
    c.held = friend || Boolean(met);
    if (!c.held) { const own = homeside(front.x, front.y) || holds(game, areaAt(front.x, front.y)); c.s = Math.min(c.goal, c.s + C.march * (own ? C.own : 1) * (c.lag > 10 ? 0.35 : 1) * dt); }
  } else c.held = false;
  if (c.s >= c.goal && c.marching) { // it has arrived, and looks away from the town
    c.marching = false; const [a, b] = [closest(on(c.road, c.s + 8)), closest(on(c.road, c.s - deep(c) - 8))];
    if (TO_HOME[0][a] < TO_HOME[0][b] && game.time - c.fought > 1) about(c);
  }
  c.lag = 0;
  if (c.men.length > line.length && (c.looks = (c.looks ?? 0) - dt) <= 0) { c.looks = 0.7; c.field = flow([closest(middleOf(c))]); }
}

/** Uses a power at a place. The dragon burns the road that runs through it. */
export function cast(game, power, x, y) {
  const p = POWERS[power];
  if (game.phase !== 'play' || !game.powers.includes(power) || game.mana < p.mana) return false;
  game.mana -= p.mana;
  let line = null;
  if (power === 'dragon') { // the way toward the town from a little further out
    let i = closest({ x, y });
    const half = p.long / 2;
    const back = []; let [n, d] = [i, 0];
    while (d < half) { const up = NODES[n].next.filter((m) => TO_HOME[0][m] > TO_HOME[0][n] && !back.includes(m)).sort((a, b) => Math.hypot(NODES[a].x - x, NODES[a].y - y) - Math.hypot(NODES[b].x - x, NODES[b].y - y))[0]; if (up === undefined) break; d += far(NODES[n], NODES[up]); n = up; back.push(n); }
    line = [...back.reverse(), i]; d = 0;
    while (d < half) { const down = NODES[i].next.reduce((a, b) => (TO_HOME[0][b] < TO_HOME[0][a] ? b : a), i); if (down === i) break; d += far(NODES[i], NODES[down]); i = down; line.push(i); }
    line = line.map((m) => ({ x: NODES[m].x, y: NODES[m].y }));
    line.forEach((q, m) => game.fires.push({ ...q, wait: 0.25 + m * 0.07, left: p.lasts }));
  } else game.strikes.push({ power, x, y, in: p.delay });
  game.events.push({ type: 'cast', power, x, y, r: p.radius, line });
  return true;
}
function strike(game, { power, x, y }) {
  const p = POWERS[power]; const at = { x, y };
  if (power === 'smite' || power === 'meteor') {
    for (const e of game.devils) if (far(e, at) < p.radius + e.def.size) hurt(game, e, p.dmg * C.power[power] * (1 + anger(game) * C.tough * 0.6), power);
    game.sites.forEach((s, i) => { if (!s.ours && s.hp > 0 && far(SITES[i], at) < p.radius + 18) batter(game, i, p.dmg * C.power[power]); });
  }
  if (power === 'freeze') for (const e of game.devils) if (far(e, at) < p.radius) e.held = p.hold;
  if (power === 'blessing') {
    for (const t of game.troops) if (far(t, at) < p.radius) t.hp = Math.min(t.max, t.hp + t.max * p.heals);
    game.sites.forEach((s, i) => { if (s.ours && far(SITES[i], at) < p.radius + 20) s.hp = s.max; });
    for (const g of game.graves) if (far(g, at) < p.radius && !g.up && game.companies.includes(g.c)) { g.up = true; const t = man(game, g.c, g.x, g.y, g.at, g.life, g.dmg, g.level); t.hp = g.life / 2; g.c.men.push(t); }
  }
  if (power === 'knights') for (let i = 0; i < p.men; i++) man(game, null, x + Math.cos(i * 1.26) * 9, y + Math.sin(i * 1.26) * 6, closest(at), p.life * 2.2, p.blow * 3, 1, { type: 'knight', def: MEN.knight, leaves: game.time + p.lasts, home: { x: x + Math.cos(i * 1.26) * 9, y: y + Math.sin(i * 1.26) * 6 } });
  game.events.push({ type: 'power', power, x, y, r: p.radius });
}

// ---------- everybody ----------
function unit(game, x, y, node, def, more) {
  return { id: game.n++, at: node, to: node, x, y, px: x, py: y, side: (rnd(game) - 0.5) * 34, wait: 0, cool: rnd(game), way: Math.floor(rnd(game) * 12), aim: 0, hurt: 0, held: 0, slow: 0, slowLeft: 0, def, ...more };
}
const beside = (game, n, r = 6) => { const [a, l] = [rnd(game) * 6.28, rnd(game) * r]; return [n.x + Math.cos(a) * l, n.y + Math.sin(a) * l * 0.7]; };
function devil(game, type, node, x, y, more = {}) {
  if (game.devils.length >= C.devils) return null;
  const def = ENEMIES[type]; const hp = def.hp * C.weak * (1 + anger(game) * C.tough);
  const e = unit(game, x, y, node, def, { type, hp, max: hp, raid: null, post: null, foe: null, wait: 0, ...more });
  game.devils.push(e);
  return e;
}
/** The gate `s` lets one out. Some go for the closest outpost you hold, the others for the town. */
export function spawn(game, s, type, raid = rnd(game) < C.raid) {
  const node = SITES[s].foot;
  const e = devil(game, type, node, ...beside(game, NODES[node]));
  if (e && raid) e.raid = aimRaid(game, node);
  return e;
}
const aimRaid = (game, node) => AREAS.reduce((best, _, a) => (holds(game, a) && (best === null || TO[a][node] < TO[best][node]) ? a : best), null);
function pick(game, a, but = []) {
  const can = Object.keys(C.from).filter((t) => C.from[t] <= a && !but.includes(t));
  const often = (t) => (t === 'imp' ? 9 : (C.often[t] ?? 1.6) / Math.sqrt(C.worth[t]));
  let r = rnd(game) * can.reduce((s, t) => s + often(t), 0);
  return can.find((t) => (r -= often(t)) <= 0) ?? 'imp';
}
/** The crowd around an outpost of hell: everyone has a place of its own beside the road there. */
function guard(game, a, share) {
  const near = NODES.filter((n) => TO[a][n.i] < 92 && n.area === a);
  for (let left = C.guards[a] * share; left > 0;) {
    const type = pick(game, 1.3 + a * 0.9 + anger(game) * 0.6, ['winged', 'bomber']);
    left -= C.worth[type];
    const n = near[Math.floor(rnd(game) * near.length)];
    const [x, y] = [n.x + (rnd(game) - 0.5) * 22, n.y + (rnd(game) - 0.5) * 18];
    devil(game, type, n.i, x, y, { post: { x, y, a }, aim: rnd(game) * 6.28 });
  }
}
const CELL = 24;
const COLS = 80;
const cell = (x, y) => Math.floor(x / CELL) + 14 + (Math.floor(y / CELL) + 8) * COLS;
function nearest(grid, x, y, r, ok) {
  let [best, d] = [null, r];
  const span = Math.ceil(r / CELL);
  const c = cell(x, y);
  for (let j = -span; j <= span; j++) for (let i = -span; i <= span; i++) for (const o of grid.get(c + i + j * COLS) ?? []) {
    if (o.hp <= 0 || (ok && !ok(o))) continue;
    const l = Math.hypot(o.x - x, o.y - y) - o.def.size * 0.6;
    if (l < d) [best, d] = [o, l];
  }
  return best;
}
function sort(list) {
  const grid = new Map();
  for (const o of list) { const c = cell(o.x, o.y); const box = grid.get(c); if (box) box.push(o); else grid.set(c, [o]); }
  return grid;
}
/** Nobody stands on anybody: devils push each other apart, and whoever walks up to somebody that waits has to wait too. */
function apart(devils) {
  const boxes = new Map();
  const [all, key] = [devils.filter((e) => !e.def.flies && e.hp > 0), (x, y) => Math.floor(x / 12) * 4096 + Math.floor(y / 12)];
  for (const e of all) { e.behind = 0; const c = key(e.x, e.y); const box = boxes.get(c); if (box) box.push(e); else boxes.set(c, [e]); }
  for (const e of all) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const o of boxes.get(key(e.x + u * 12, e.y + v * 12)) ?? []) {
    if (o.id <= e.id) continue;
    let [dx, dy] = [o.x - e.x, o.y - e.y]; const want = (e.def.size + o.def.size) * 1.32; let d = Math.hypot(dx, dy);
    if (d < want + 2.5) {
      if (o.wait && Math.cos(e.aim) * dx + Math.sin(e.aim) * dy > d * 0.6) e.behind = Math.max(e.behind, o.wait);
      if (e.wait && Math.cos(o.aim) * dx + Math.sin(o.aim) * dy < -d * 0.6) o.behind = Math.max(o.behind, e.wait);
    }
    if (d >= want) continue;
    if (d < 0.01) { [dx, dy, d] = [Math.cos(e.id), Math.sin(e.id), 1]; }
    const [a, b] = [e.def.size * (e.busy ? 5 : 1), o.def.size * (o.busy ? 5 : 1)]; const push = ((want - d) / d) * 0.35; // who fights or is heavy moves less
    e.x -= dx * push * (b / (a + b)); e.y -= dy * push * (b / (a + b)); o.x += dx * push * (a / (a + b)); o.y += dy * push * (a / (a + b));
  }
}
/** Everybody keeps to the road, and to the yard around an outpost. */
function keepOn(e, hard = 0.25) {
  const q = roadAt(e.x, e.y); if (!q) return;
  const [dx, dy] = [e.x - q[0], e.y - q[1]]; const d = Math.hypot(dx, dy);
  const yard = SITES.some((s) => Math.hypot(s.x - e.x, s.y + 12 - e.y) < 34); const bridge = M.bridges.some(([x, y]) => Math.hypot(x - e.x, y - e.y) < 24);
  const wide = (bridge ? 7.5 : yard ? 18 : 11) - e.def.size * 0.5;
  if (d > wide) { e.x -= (dx / d) * (d - wide) * hard; e.y -= (dy / d) * (d - wide) * hard; }
}
/** One step along the road down `field`. False at its end. */
function walk(e, field, speed, dt) {
  const goal = NODES[e.to];
  const [ax, ay] = [goal.x - NODES[e.at].x, goal.y - NODES[e.at].y]; // it keeps its own place beside the middle of the road
  const long = Math.hypot(ax, ay) || 1;
  const [gx, gy] = [goal.x - (ay / long) * e.side * 0.5, goal.y + (ax / long) * e.side * 0.5];
  const d = Math.hypot(gx - e.x, gy - e.y);
  if (d < 4 || e.at === e.to) {
    let next = e.to;
    for (const n of NODES[e.to].next) if (field[n] < field[next]) next = n;
    e.at = e.to; e.to = next;
    if (e.at === e.to) return false;
  }
  go(e, gx, gy, speed, dt);
  return true;
}
function go(e, x, y, speed, dt) {
  const d = Math.hypot(x - e.x, y - e.y);
  if (d < 1.2) return true;
  e.aim = Math.atan2(y - e.y, x - e.x);
  const s = Math.min(d, speed * dt); e.x += Math.cos(e.aim) * s; e.y += Math.sin(e.aim) * s;
  return false;
}
const hurt = (game, e, dmg, by) => {
  if (e.hp <= 0) return;
  e.hp -= dmg * (e.def.takes?.[by] ?? 1); e.hurt = 0.12;
  if (e.hp > 0) return;
  game.kills++; game.gold += e.def.bounty * C.bounty;
  game.events.push({ type: 'death', of: e.type, x: e.x, y: e.y, left: Math.cos(e.aim) < 0 });
  if (e.def.brood) for (let i = 0; i < e.def.brood; i++) game.waiting.push({ type: 'mite', at: e.to, x: e.x, y: e.y, in: 0, post: e.post, raid: e.raid });
};
const weight = (e) => (e.def.size > 4 ? 2 : 1);
const hit = (t, dmg) => { t.hp -= dmg; t.hurt = 0.12; };

export function step(game, dt = STEP) {
  if (game.phase !== 'play') return;
  game.time += dt;
  game.gold += (C.pay.base + C.pay.area * AREAS.filter((_, a) => holds(game, a)).length) * dt;
  game.mana = Math.min(C.mana.most, game.mana + C.mana.fill * dt);
  const a = anger(game);

  // ---------- hell ----------
  const gates = game.sites.flatMap((s, i) => (i >= AREAS.length && s.hp > 0 ? [i] : []));
  game.debt += (C.trickle.base + a * C.trickle.anger) * dt;
  while (game.debt > 0 && gates.length) { const type = pick(game, a); game.debt -= C.worth[type]; spawn(game, gates[game.turn++ % gates.length], type); }
  for (const s of gates) {
    const [g, at] = [game.sites[s], NODES[SITES[s].foot]];
    g.fire = Math.max(0, (g.fire ?? 0) - dt);
    if (!g.fire && game.troops.some((t) => far(t, at) < C.gate.r + 4)) {
      g.fire = C.gate.fire.every;
      for (const t of game.troops) if (far(t, at) < C.gate.fire.r) hit(t, C.gate.fire.dmg * (1 + a * 0.05));
      game.events.push({ type: 'spit', x: at.x, y: at.y, r: C.gate.fire.r });
    }
  }
  game.waiting = game.waiting.filter((w) => {
    if ((w.in -= dt) > 0) return true;
    if (w.s !== undefined) { if (gates.length) spawn(game, game.sites[w.s].hp > 0 ? w.s : gates[0], w.type); }
    else devil(game, w.type, w.at, w.x + rnd(game) * 6 - 3, w.y + rnd(game) * 6 - 3, { post: w.post, raid: w.raid });
    return false;
  });

  // ---------- companies ----------
  const [devils, troops] = [sort(game.devils), sort(game.troops)];
  for (const c of game.companies) manage(game, c, devils, dt);
  game.companies = game.companies.filter((c) => c.men.length || statsOf(game, c));
  for (const t of game.troops) {
    t.px = t.x; t.py = t.y; t.cool = Math.max(0, t.cool - dt); t.busy = false; t.hurt -= dt; t.on = 0;
    if (t.leaves < game.time) { t.hp = 0; t.gone = true; continue; }
    const foe = nearest(devils, t.x, t.y, t.home ? 40 : C.reach + 1.5, (o) => !o.def.flies);
    const close = foe && Math.hypot(foe.x - t.x, foe.y - t.y) - foe.def.size * 0.6 <= C.reach + 1.5;
    if (close) {
      t.busy = true; t.aim = Math.atan2(foe.y - t.y, foe.x - t.x); if (t.c) t.c.fought = game.time;
      if (!t.cool) { t.cool = 1; hurt(game, foe, t.dmg, 'men'); chip(game, t, t.dmg * C.gate.men, C.gate.r + 6); }
    }
    const aim = t.aim;
    if (t.home) { if (!close) go(t, ...(foe && far(foe, t.home) < 46 ? [foe.x, foe.y] : [t.home.x, t.home.y]), C.march * 1.6, dt); continue; } // the knights
    const { c } = t;
    if (t.slot === undefined) { // on the way to the company
      if (far(t, middleOf(c)) < 18) { let n = 0; while (c.men.some((o) => o.slot === n)) n++; t.slot = n; } else if (!close && c.field) walk(t, c.field, C.march * C.own * 1.25, dt);
      continue;
    }
    const q = placeOf(c, t.slot); const d = far(q, t); c.lag = Math.max(c.lag, d);
    go(t, q.x, q.y, C.march * C.own * (d > 12 ? 1.6 : 1.3), dt);
    if (close) t.aim = aim;
    else if (d < 1.5) {
      t.aim = q.way;
      if (typeof c.site === 'number' && !c.marching && !game.sites[c.site].ours && game.sites[c.site].hp > 0) { // nobody is left to fight: the place itself
        const top = SITES[c.site]; t.busy = true; t.aim = Math.atan2(top.y - t.y, top.x - t.x);
        if (!t.cool) { t.cool = 1; batter(game, c.site, t.dmg * (top.kind === 'gate' ? C.gate.men : 1)); }
      }
    }
  }
  for (const e of game.devils) if (e.foe) { if (e.foe.hp > 0 && e.hp > 0 && far(e.foe, e) < 24) e.foe.on += weight(e); else e.foe = null; }

  // ---------- devils ----------
  for (const f of game.fires) f.wait > 0 ? (f.wait -= dt) : (f.left -= dt);
  game.fires = game.fires.filter((f) => f.left > 0);
  const burning = game.fires.filter((f) => f.wait <= 0);
  const beside = AREAS.map(() => 0);
  for (const e of game.devils) {
    e.px = e.x; e.py = e.y; e.hurt -= dt;
    for (const f of burning) if (far(f, e) < POWERS.dragon.radius + e.def.size) { hurt(game, e, POWERS.dragon.fire * C.power.dragon * dt, 'dragon'); break; }
    if (e.hp <= 0) continue;
    if (e.held > 0) { e.held -= dt; continue; }
    e.cool = Math.max(0, e.cool - dt); e.busy = false; e.slowLeft -= dt;
    const pace = e.def.speed * C.pace * (e.slowLeft > 0 ? 1 - e.slow : 1);
    if (!e.def.flies) {
      const size = e.def.size * 0.6; const was = e.wait; e.wait = 0;
      const near = nearest(troops, e.x, e.y, (e.post ? 36 : 16) + size);
      if (near && !e.foe) { const free = nearest(troops, e.x, e.y, C.reach + 8 + size, (t) => t.on + weight(e) <= C.onOne); if (free) { e.foe = free; free.on += weight(e); } } // each man has only so much room around him
      const foe = e.foe;
      if (foe) {
        const aim = Math.atan2(foe.y - e.y, foe.x - e.x);
        if (far(foe, e) - size > C.reach) { go(e, foe.x, foe.y, pace, dt); e.wait = 1; continue; }
        e.busy = true; e.aim = aim; e.wait = 1;
        if (!e.cool) {
          e.cool = 1;
          if (e.def.blast) { game.events.push({ type: 'blast', x: e.x, y: e.y, r: 16 }); for (const o of game.troops) if (far(o, e) < 18) hit(o, e.def.blast); e.hp = 0; continue; }
          hit(foe, e.def.atk * (1 + a * C.fierce) * C.blow);
        }
        continue;
      }
      if (near) { // no room at the front: it waits behind, or comes closer
        const held = near.c && near.slot !== undefined && ranked(near.c).length >= C.holds; const d = far(near, e);
        if (held && d < 16 + size) { e.wait = 1; e.aim = Math.atan2(near.y - e.y, near.x - e.x); continue; }
        if (e.post && far(e.post, e) < 60 && !(e.behind && e.behind < 40)) { go(e, near.x, near.y, pace, dt); continue; }
      }
      if (e.behind && e.behind < 40) { e.wait = e.behind + 1; continue; }
    }
    if (e.def.heals && !e.cool) { e.cool = 1; for (const o of game.devils) if (o.hp < o.max && o.hp > 0 && far(o, e) < e.def.reach) o.hp = Math.min(o.max, o.hp + o.max * e.def.heals); }
    if (e.post) { go(e, e.post.x, e.post.y, pace * 0.6, dt); continue; }
    if (e.raid !== null && !holds(game, e.raid)) e.raid = null;
    if (e.raid !== null) {
      const foot = NODES[SITES[e.raid].foot];
      if (far(foot, e) < C.fort.r - 6) { beside[e.raid]++; e.busy = !go(e, foot.x + e.side * 1.5, foot.y - 4 + (e.way % 4) * 3, pace, dt) ? false : true; if (e.busy) { e.aim = Math.atan2(SITES[e.raid].y - e.y, SITES[e.raid].x - e.x); if (!e.cool) e.cool = 1; } continue; }
      walk(e, TO[e.raid], pace, dt);
      continue;
    }
    if (!walk(e, TO_HOME[e.way % 4], pace, dt) || far(e, HOME) < 16) { game.heart -= Math.max(1, Math.sqrt(e.def.atk) * 1.2); game.events.push({ type: 'heart', x: e.x, y: e.y }); e.hp = 0; }
  }

  // ---------- your outposts ----------
  AREAS.forEach((_, i) => {
    const s = game.sites[i];
    if (!s.ours) return;
    const guarded = game.troops.some((t) => far(t, NODES[SITES[i].foot]) < C.fort.r);
    if (beside[i] && !guarded) {
      s.hp -= Math.min(C.fort.most, beside[i]) * C.fort.burn * dt;
      if (s.hp < s.max * 0.92 && game.time > s.warned) { s.warned = game.time + 14; game.events.push({ type: 'raided', i }); }
      if (s.hp <= 0) lose(game, i);
    } else s.hp = Math.min(s.max, s.hp + C.fort.heal * dt);
  });

  // ---------- towers and mines ----------
  game.built.forEach((b, i) => {
    if (!b) return;
    const s = SPOTS[i];
    b.cool -= dt;
    if (C.mines[b.kind]) { if (b.cool <= 0) { b.cool += C.every; game[b.kind] += C.mines[b.kind].load; game.events.push({ type: 'load', i, good: b.kind, much: C.mines[b.kind].load }); } return; }
    if (b.kind === 'barracks') { if (b.cool <= 0 && !b.company) { raise(game, i, s.door); game.events.push({ type: 'squad', i }); } return; }
    if (b.cool > 0) return;
    const g = KINDS[b.kind].steps[b.level - 1];
    const by = b.kind;
    let [foe, best] = [null, Infinity]; // whoever is furthest on its way to the town, the biggest for a beam
    for (const e of game.devils) {
      if (e.hp <= 0 || e.def.takes?.[by] === 0 || (e.x - s.x) ** 2 + (e.y - s.y) ** 2 > g.range ** 2) continue;
      const way = TO_HOME[0][e.to];
      const v = by === 'beam' ? -e.hp : by === 'frost' && e.slowLeft > 0.5 ? way + 1000 : way;
      if (v < best) [foe, best] = [e, v];
    }
    const site = foe ? -1 : SITES.findIndex((q, n) => !game.sites[n].ours && game.sites[n].hp > 0 && (n >= AREAS.length ? holds(game, q.area) : nearest(troops, q.x, q.y + 12, C.sight)) && far(q, s) < g.range + 8);
    if (!foe && site < 0) { b.on = null; return; }
    const at = foe ?? { x: SITES[site].x, y: SITES[site].y - 14 };
    b.aim = Math.atan2(at.y - s.y, at.x - s.x); b.cool = 1 / g.rate; b.on = { x: at.x, y: at.y, e: foe, until: game.time + 0.25 };
    if (!foe) { batter(game, site, by === 'beam' ? (g.dmg * 2.5) / g.rate : g.dmg * 1.5); game.events.push({ type: 'shot', by, i, x: at.x, y: at.y, r: 8 }); return; }
    if (by === 'beam') { b.heat = b.last === foe.id ? Math.min(g.most, (b.heat ?? 1) + (g.most - 1) / g.warm / g.rate) : 1; b.last = foe.id; chip(game, foe, (g.dmg * b.heat) / g.rate); hurt(game, foe, (g.dmg * b.heat) / g.rate, by); return; }
    if (by === 'bolt') {
      const [c, n] = [Math.cos(b.aim), Math.sin(b.aim)];
      const line = game.devils.filter((e) => { if (e.hp <= 0) return false; const [dx, dy] = [e.x - s.x, e.y - s.y]; const l = dx * c + dy * n; return l > 0 && l < g.range + 12 && Math.abs(dx * n - dy * c) < 3 + e.def.size; }).sort((p, q) => far(p, s) - far(q, s)).slice(0, g.pierce);
      for (const e of line) { chip(game, e, g.dmg); hurt(game, e, g.dmg, by); }
      game.events.push({ type: 'shot', by, i, x: s.x + c * (g.range + 8), y: s.y + n * (g.range + 8) });
      return;
    }
    chip(game, foe, g.dmg);
    for (const e of game.devils) if (e.hp > 0 && far(e, foe) < g.splash) { hurt(game, e, g.dmg, by); if (g.slow) [e.slow, e.slowLeft] = [g.slow, 2.4]; }
    game.events.push({ type: 'shot', by, i, x: foe.x, y: foe.y, r: g.splash });
  });
  game.strikes = game.strikes.filter((s) => { if ((s.in -= dt) > 0) return true; strike(game, s); return false; });

  game.devils = game.devils.filter((e) => e.hp > 0);
  apart(game.devils); for (const e of game.devils) if (!e.def.flies) keepOn(e);
  game.graves = game.graves.filter((g) => !g.up && g.until > game.time);
  game.troops = game.troops.filter((t) => {
    if (t.hp > 0) return true;
    game.events.push({ type: t.gone ? 'leave' : 'man', x: t.x, y: t.y, level: t.level, left: Math.cos(t.aim) < 0 });
    if (!t.gone && t.type === 'footman') game.graves.push({ x: t.x, y: t.y, at: closest(t), life: t.max, dmg: t.dmg, level: t.level, c: t.c, until: game.time + 8 });
    if (t.c) { t.c.men = t.c.men.filter((o) => o !== t); if (t.slot !== undefined) fill(t.c, t.slot); }
    return false;
  });
  if (game.heart <= 0) { game.heart = 0; game.phase = 'lost'; game.events.push({ type: 'lost' }); }
}
// There is always a fresh devil at a hell gate: whatever hits one right there hurts the gate too, or it would never fall.
function chip(game, at, dmg, r = 30) { const s = SITES.findIndex((q, i) => q.kind === 'gate' && game.sites[i].hp > 0 && holds(game, q.area) && far(NODES[q.foot], at) < r); if (s >= 0) batter(game, s, dmg); }
function batter(game, s, dmg) {
  const o = game.sites[s];
  if (o.hp <= 0 || o.ours || game.phase !== 'play') return;
  o.hp -= dmg; o.hit = game.time;
  if (o.hp > 0) return;
  if (SITES[s].kind === 'outpost') take(game, s); else close(game, s);
}
function surge(game, points, s) {
  for (let left = points; left > 0;) { const type = pick(game, anger(game)); left -= C.worth[type]; game.waiting.push({ type, s, in: 3 + rnd(game) * C.surge.seconds }); }
}
function take(game, a) {
  const o = game.sites[a];
  Object.assign(o, { ours: true, hp: C.fort.hp, max: C.fort.hp, taken: game.time, warned: 0 });
  game.taken = [...game.taken.filter((b) => b !== a), a];
  for (const e of game.devils) if (e.post?.a === a) e.post = null; // whoever is left of the crowd runs for the town
  game.events.push({ type: 'taken', a });
  const again = game.taken.length <= game.best;
  game.best = Math.max(game.best, game.taken.length);
  const own = SITES.findIndex((q, i) => q.kind === 'gate' && q.area === a && game.sites[i].hp > 0);
  const s = own >= 0 ? own : SITES.findIndex((q, i) => q.kind === 'gate' && game.sites[i].hp > 0);
  if (s >= 0 && !again) surge(game, C.surge.size + anger(game) * C.surge.anger, s);
}
function lose(game, a) {
  Object.assign(game.sites[a], { ours: false, hp: C.lair[a], max: C.lair[a], taken: game.time });
  game.taken = game.taken.filter((b) => b !== a);
  let fell = 0;
  SPOTS.forEach((s, i) => { if (s.area === a && game.built[i]) { game.events.push({ type: 'fell', x: s.x, y: s.y }); game.built[i] = null; fell++; } });
  game.lost += fell;
  guard(game, a, C.guardAgain);
  game.events.push({ type: 'retaken', a, fell });
}
function close(game, s) {
  const { x, y } = SITES[s];
  game.sites[s].hp = 0;
  game.events.push({ type: 'shut', x, y, left: AREAS.length - 1 - shut(game) });
  for (const e of game.devils) if (Math.hypot(e.x - x, e.y - y) < 70) hurt(game, e, 1e6, 'men');
  if (shut(game) < M.gates.length) return;
  game.phase = 'won';
  for (const e of game.devils) hurt(game, e, 1e6, 'men');
  game.events.push({ type: 'victory' });
}
