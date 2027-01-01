// PROTOTYPE - NOT FOR PRODUCTION
// The battle without a picture: areas, squads, devils, towers, mines, powers. No page needed, so bots can play it.
import { ENEMIES, KINDS, MEN, POWERS } from '../../js/data.js';
import { C } from './config.js';
import { MAP1 as M } from './map/layout.js';
import { TRAILS } from './map/painter.js';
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
  for (const road of [[...M.town.streets[0].slice().reverse()], ...TRAILS]) {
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
/** What squads can be sent to: the four outposts first, then the hell gates. `foot` is where men stand before it. */
export const SITES = [
  ...M.areas.map((a, i) => ({ kind: 'outpost', area: i, name: a.name, x: a.outpost[0], y: a.outpost[1], foot: closest({ x: a.outpost[0], y: a.outpost[1] + 24 }) })),
  ...M.gates.map(([x, y], g) => ({ kind: 'gate', area: M.areas.findIndex((a) => a.gate === g), name: 'The hell gate', x, y, foot: closest({ x, y: y + 8 }) })),
];
const MUSTER = closest({ x: M.town.middle[0] + 64, y: M.town.middle[1] }); // on the street inside the gate, where no tower hides them
export const MUSTERS = NODES[MUSTER];
const START = closest({ x: M.town.middle[0] + 32, y: M.town.middle[1] }); // beside the heart, not on it
/** Where the squads that wait stand, each in a block of its own, beside the middle of their place. */
const BLOCKS = { town: [[22, 0], [-16, 0], [22, -13], [-16, -13], [22, 13], [-16, 13]], post: [[0, -4], [37, -4], [-37, -4], [0, 12], [-37, 12], [37, 12]] };
const blockOf = (q, rank) => { const all = q.post === null ? BLOCKS.town : BLOCKS.post; const again = Math.floor(q.block / all.length); const [x, y] = all[q.block % all.length]; return [x + ((rank % 4) - 1.5) * 9 + again * 4.5, y + (Math.floor(rank / 4) - 0.5) * 6.5 + again * 3.2]; };
/** Gives every squad that waits a free block. `post` is where they wait, null in the town. */
function settle(game, post) {
  const taken = new Set();
  const stays = (q) => (q.goal === null ? post : typeof q.goal === 'number' && game.sites[q.goal].ours ? q.goal : undefined);
  for (const q of game.squads) { const at = stays(q); if (at === undefined || at !== q.post) q.block = undefined; q.post = at; if (q.block !== undefined) { if (taken.has(`${at} ${q.block}`)) q.block = undefined; else taken.add(`${at} ${q.block}`); } }
  for (const q of game.squads) if (q.post !== undefined && q.block === undefined) { let n = 0; while (taken.has(`${q.post} ${n}`)) n++; q.block = n; taken.add(`${q.post} ${n}`); }
}
/** Sets a squad on its way behind the others that leave now, so that they march in a column and not in a heap. */
function leave(game, q) {
  const men = game.troops.filter((t) => t.q === q); const rows = Math.ceil(men.length / 3);
  game.column = Math.max(game.column, game.time);
  for (const [i, t] of men.entries()) t.wait = game.column - game.time + Math.floor(i / 3) * 0.42;
  game.column += rows * 0.42 + 0.2;
}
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
const TO_MUSTER = flow([MUSTER]);
const TO_HOME = [0, 1, 2, 3].map((v) => flow([HOME.i], (n) => 1 + 0.9 * Math.abs(Math.sin(NODES[n].x * 0.013 + v * 1.7 + NODES[n].y * 0.027)))); // four versions, so that they use all roads

export function create(seed = 1, powers = ['smite', 'meteor']) {
  const game = {
    seed: (seed * 48271 + 11) % 2147483647, time: 0, ...C.start, heart: C.heart, mana: C.mana.start, powers, phase: 'play', events: [], built: SPOTS.map(() => null),
    troops: [], devils: [], waiting: [], squads: [], strikes: [], fires: [], graves: [], n: 0, militia: 1, looked: 0, column: 0, debt: 0, turn: 0,
    sites: SITES.map((s, i) => { const hp = s.kind === 'gate' ? C.gate.hp[i - AREAS.length] : C.lair[i]; return { hp, max: hp, ours: false, warned: 0, taken: 0 }; }),
    taken: [], kills: 0, lost: 0, best: 0,
  };
  AREAS.forEach((_, a) => guard(game, a, 1));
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
/** Whether a squad can be sent to this place now. */
export function open(game, s) {
  const { kind, area } = SITES[s];
  if (kind === 'gate') return holds(game, area) && game.sites[s].hp > 0;
  return holds(game, area) || area === 0 || (area === 3 ? holds(game, 1) || holds(game, 2) : holds(game, 0));
}
/** Where squads without an order stand: the outpost taken last, or before the gate of the town. */
export const rally = (game) => game.taken.at(-1) ?? null;
export const ready = (game) => game.squads.filter((q) => q.goal === null && q.men > 0);

export function build(game, i, kind) {
  const [price, s] = [priceOf(kind), SPOTS[i]];
  if (game.phase !== 'play' || game.built[i] || !holds(game, s.area) || !canPay(game, price) || (s.place === 'mine' ? kind !== s.good : !TOWERS.includes(kind))) return false;
  pay(game, price);
  game.built[i] = { kind, level: 1, spent: price.gold, cool: kind === 'barracks' ? 1.5 : C.mines[kind] ? C.every : 0, aim: 0 };
  return true;
}
export function upgrade(game, i) {
  const b = game.built[i];
  const price = b && priceOf(b.kind, b.level + 1);
  if (!price || !canPay(game, price) || game.phase !== 'play') return false;
  pay(game, price); b.level++; b.spent += price.gold;
  return true;
}
export function sell(game, i) {
  const b = game.built[i];
  if (!b) return false;
  game.gold += Math.floor(b.spent * C.sell); game.built[i] = null;
  return true;
}
/** Sends one waiting squad to an outpost or a hell gate. Gives the squad, or null if none is ready. */
export function send(game, s) {
  if (game.phase !== 'play' || !open(game, s)) return null;
  const men = (q) => game.troops.find((t) => t.squad === q.id);
  const free = ready(game).filter((q) => men(q)).sort((a, b) => TO[s][men(a).to] - TO[s][men(b).to]);
  if (!free.length) return null;
  free[0].goal = s; leave(game, free[0]);
  return free[0];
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
    for (const g of game.graves) if (far(g, at) < p.radius && !g.up) { g.up = true; const q = form(game, g.goal); recruit(game, q, g, { ...g.def, life: g.life / 2, dmg: g.dmg }, g.level); }
  }
  if (power === 'knights') { const q = form(game, 'stand'); for (let i = 0; i < p.men; i++) recruit(game, q, { x: x + Math.cos(i * 1.26) * 9, y: y + Math.sin(i * 1.26) * 6, at: closest(at) }, { life: p.life * 2.2, dmg: p.blow * 3 }, 1, { type: 'knight', def: MEN.knight, leaves: game.time + p.lasts, home: at }); }
  game.events.push({ type: 'power', power, x, y, r: p.radius });
}

// ---------- everybody ----------
function unit(game, x, y, node, def, more) {
  return { id: game.n++, at: node, to: node, x, y, px: x, py: y, side: (rnd(game) - 0.5) * 34, wait: 0, cool: rnd(game), way: Math.floor(rnd(game) * 12), aim: 0, hurt: 0, held: 0, slow: 0, slowLeft: 0, def, ...more };
}
const about = (game, n, r = 6) => { const [a, l] = [rnd(game) * 6.28, rnd(game) * r]; return [n.x + Math.cos(a) * l, n.y + Math.sin(a) * l * 0.7]; };
function devil(game, type, node, x, y, more = {}) {
  if (game.devils.length >= C.devils) return null;
  const def = ENEMIES[type]; const hp = def.hp * C.weak * (1 + anger(game) * C.tough);
  const e = unit(game, x, y, node, def, { type, hp, max: hp, raid: null, post: null, seen: false, ...more });
  game.devils.push(e);
  return e;
}
/** The gate `s` lets one out. Some go for the closest outpost you hold, the others for the town. */
export function spawn(game, s, type, raid = rnd(game) < C.raid) {
  const node = SITES[s].foot;
  const e = devil(game, type, node, ...about(game, NODES[node]));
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
  const near = NODES.filter((n) => TO[a][n.i] < 74 && n.area === a && Math.abs(n.x - SITES[a].x) < 95);
  for (let left = C.guards[a] * share; left > 0;) {
    const type = pick(game, 1.3 + a * 0.9 + anger(game) * 0.6, ['winged', 'bomber']);
    left -= C.worth[type];
    const n = near[Math.floor(rnd(game) * near.length)];
    const [x, y] = [n.x + (rnd(game) - 0.5) * 22, n.y + (rnd(game) - 0.5) * 18];
    devil(game, type, n.i, x, y, { post: { x, y, a }, aim: rnd(game) * 6.28 });
  }
}
function form(game, goal = null) { const q = { id: game.n++, goal, men: 0, since: game.time }; game.squads.push(q); return q; }
function recruit(game, q, at, { life, dmg }, level, more = {}) {
  if (game.troops.length >= C.troops) return;
  const node = at.at ?? closest(at);
  game.troops.push(unit(game, at.x, at.y, node, MEN.footman, { type: 'footman', level, hp: life, max: life, dmg, squad: q.id, q, rank: q.men, place: [((q.id * 17) % 57) - 28 + ((q.men % 3) - 1) * 8, ((q.id * 7) % 15) - 5 + Math.floor(q.men / 3) * 5], ...more }));
  q.men++;
}
function muster(game, node, { men, life, dmg }, level) {
  if (game.troops.length + men > C.troops) return false;
  const q = form(game);
  for (let m = 0; m < men; m++) recruit(game, q, { x: NODES[node].x + ((m % 3) - 1) * 7, y: NODES[node].y + Math.floor(m / 3) * 5 - 2, at: node }, { life, dmg }, level, { side: ((m % 3) - 1) * 15, wait: Math.floor(m / 3) * 0.42 }); // three abreast, row after row
  return true;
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
/** Nobody stands on anybody: steps aside from whoever is too close. */
function room(t, grid, dt) {
  const c = cell(t.x, t.y);
  for (const o of grid.get(c) ?? []) {
    if (o === t) continue;
    const [dx, dy] = [t.x - o.x, (t.y - o.y) * 1.5]; const d = Math.hypot(dx, dy);
    if (d < 7.5) { const s = ((7.5 - d) / 7.5) * 16 * dt; if (d < 0.1) t.x += t.id > o.id ? s : -s; else { t.x += (dx / d) * s; t.y += (dy / d) * s * 0.7; } }
  }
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

  // ---------- squads ----------
  if ((game.militia -= dt) <= 0) game.militia = muster(game, START, C.militia, 1) ? C.militia.every : 1;
  const [devils, troops] = [sort(game.devils), sort(game.troops)];
  if ((game.looked -= dt) <= 0) { // now and then: who can be seen in the smoke, and which squad is tired of waiting
    game.looked = 0.2;
    for (const e of game.devils) { const land = homeside(e.x, e.y) ? -1 : areaAt(e.x, e.y); e.seen = holds(game, land) || Boolean(nearest(troops, e.x, e.y, C.sight)); }
    for (const q of game.squads) q.men = 0;
    for (const t of game.troops) t.q.men++;
    game.squads = game.squads.filter((q) => q.men);
    for (const q of game.squads) {
      if (typeof q.goal === 'number') {
        const s = game.sites[q.goal];
        if (!s.ours && s.hp > 0 && open(game, q.goal)) continue;
        if (s.ours && (s.hp < s.max || game.time - (q.kept ??= game.time) < 12)) continue; // it guards an outpost until that is safe
        q.goal = null; q.since = game.time; q.kept = undefined;
      } else if (q.goal === null && game.time - q.since > C.patience) {
        const from = game.troops.find((t) => t.q === q).to;
        const goals = SITES.flatMap((_, s) => (open(game, s) && !game.sites[s].ours ? [s] : [])).sort((p, r) => TO[p][from] - TO[r][from]);
        if (goals.length) { q.goal = goals[0]; leave(game, q); } else q.since = game.time;
      }
    }
  }
  const post = rally(game);
  if (game.looked === 0.2) settle(game, post);
  for (const t of game.troops) {
    t.px = t.x; t.py = t.y; t.cool = Math.max(0, t.cool - dt); t.busy = false; t.hurt -= dt;
    if (t.leaves < game.time) { t.hp = 0; t.gone = true; continue; }
    const goal = t.q.goal;
    const s = typeof goal === 'number' ? goal : post; // where it goes: its order, or the others at the front
    const foot = t.home ?? NODES[s === null ? MUSTER : SITES[s].foot];
    const near = far(foot, t) < 40;
    const foe = nearest(devils, t.x, t.y, C.reach + (near ? 26 : 11), (o) => !o.def.flies);
    room(t, troops, dt);
    if ((t.wait -= dt) > 0 && !foe) continue;
    if (foe) {
      t.busy = true; t.aim = Math.atan2(foe.y - t.y, foe.x - t.x);
      if (Math.hypot(foe.x - t.x, foe.y - t.y) - foe.def.size * 0.6 > C.reach) { t.busy = false; go(t, foe.x, foe.y, C.march * 1.15, dt); t.at = t.to; }
      else if (!t.cool) { t.cool = 1; hurt(game, foe, t.dmg, 'men'); chip(game, t, t.dmg * C.gate.men, C.gate.r + 6); }
      continue;
    }
    if (typeof goal === 'number' && !game.sites[goal].ours && game.sites[goal].hp > 0 && far(foot, t) < C.gate.r) { // at the foot of what it was sent to
      const top = SITES[goal]; t.busy = true; t.aim = Math.atan2(top.y - t.y, top.x - t.x);
      if (!t.cool) { t.cool = 1; batter(game, goal, t.dmg * (top.kind === 'gate' ? C.gate.men : 1)); }
      continue;
    }
    const [u, v] = t.q.block !== undefined && !t.home ? blockOf(t.q, t.rank) : t.place;
    if (near || t.home || far({ x: foot.x + u, y: foot.y + v }, t) < 16) go(t, foot.x + u, foot.y + v, C.march, dt);
    else walk(t, s === null ? TO_MUSTER : TO[s], (t.def === MEN.footman ? 1 : 1.6) * C.march, dt);
  }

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
    const foe = e.def.flies ? null : nearest(troops, e.x, e.y, (e.post ? 34 : C.reach) + e.def.size * 0.6);
    if (foe && Math.hypot(foe.x - e.x, foe.y - e.y) > C.reach + e.def.size) { go(e, foe.x, foe.y, pace, dt); continue; } // guards come out to meet them
    if (foe) {
      e.busy = true; e.aim = Math.atan2(foe.y - e.y, foe.x - e.x);
      if (!e.cool) {
        e.cool = 1;
        if (e.def.blast) { game.events.push({ type: 'blast', x: e.x, y: e.y, r: 16 }); for (const o of game.troops) if (far(o, e) < 18) hit(o, e.def.blast); e.hp = 0; continue; }
        hit(foe, e.def.atk * (1 + a * C.fierce) * 1.6);
      }
      continue;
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
    if (b.kind === 'barracks') { if (b.cool <= 0) { const q = C.squad[b.level - 1]; if (muster(game, s.door, q, b.level)) { b.cool = q.every; game.events.push({ type: 'squad', i }); } else b.cool = 1; } return; }
    if (b.cool > 0) return;
    const g = KINDS[b.kind].steps[b.level - 1];
    const by = b.kind;
    let [foe, best] = [null, Infinity]; // whoever is furthest on its way to the town, the biggest for a beam
    for (const e of game.devils) {
      if (e.hp <= 0 || !e.seen || e.def.takes?.[by] === 0 || (e.x - s.x) ** 2 + (e.y - s.y) ** 2 > g.range ** 2) continue;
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
  game.graves = game.graves.filter((g) => !g.up && g.until > game.time);
  game.troops = game.troops.filter((t) => {
    if (t.hp > 0) return true;
    game.events.push({ type: t.gone ? 'leave' : 'man', x: t.x, y: t.y, level: t.level, left: Math.cos(t.aim) < 0 });
    if (!t.gone && t.type === 'footman') game.graves.push({ x: t.x, y: t.y, at: t.to, life: t.max, dmg: t.dmg, level: t.level, goal: typeof t.q.goal === 'number' ? t.q.goal : null, until: game.time + 8 });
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
  for (const q of game.squads) if (q.goal === null) { q.since = game.time; if (q.block !== undefined) leave(game, q); }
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
