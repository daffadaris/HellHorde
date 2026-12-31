// PROTOTYPE - NOT FOR PRODUCTION
// The battle without a picture: land, troops, devils, towers. No page needed, so bots can play it.
import { CORE, ENEMIES, KINDS, MAP, MEN, PORTALS, ROADS, SLOTS, curve, slotsOf } from '../../js/data.js';
import { C } from './config.js';

export const STEP = 1 / 30;
export const TOWERS = ['barracks', 'bolt', 'cannon', 'frost', 'beam'];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- the roads as a net of steps ----------
export const NODES = [];
{
  const near = (p, r) => NODES.reduce((best, n) => (far(n, p) < r && (!best || far(n, p) < far(best, p)) ? n : best), null);
  const link = (a, b) => { if (a !== b && !a.next.includes(b.i)) { a.next.push(b.i); b.next.push(a.i); } };
  const streets = MAP.streets.slice(0, 2).map((s) => s.map(([x, y]) => ({ x, y })));
  for (const road of [...ROADS, ...streets]) {
    const line = curve(road);
    const keep = line.filter((p, i) => i === 0 || i === line.length - 1 || i % 2 === 0 || road.includes(p));
    let last = null;
    for (const p of keep) {
      let n = near(p, 6);
      if (!n) { n = { i: NODES.length, x: p.x, y: p.y, next: [], town: p.x > 836 }; NODES.push(n); }
      if (last) link(last, n);
      last = n;
    }
  }
}
export const HOME = NODES.reduce((a, b) => (far(b, MAP.coreAt ?? CORE) < far(a, MAP.coreAt ?? CORE) ? b : a));
export const GATES = PORTALS.map((p) => NODES.reduce((a, b) => (far(b, p) < far(a, p) ? b : a)).i);
export const SPOTS = [...slotsOf('tower').map((i) => ({ ...SLOTS[i], place: 'tower' })), ...slotsOf('claim').map((i) => ({ ...SLOTS[i], place: 'mine' }))].map((s, i) => {
  const close = NODES.filter((n) => far(n, s) < 46);
  return { ...s, i, ground: (close.length ? close : [NODES.reduce((a, b) => (far(b, s) < far(a, s) ? b : a))]).map((n) => n.i), door: NODES.reduce((a, b) => (far(b, s) < far(a, s) ? b : a)).i, town: s.x > 815 };
});
/** Steps from every node to the closest of `goals` ({ i: head start }), each step as long as `cost` says. */
function flow(goals, cost = () => 1) {
  const dist = new Float64Array(NODES.length).fill(Infinity);
  const queue = Object.entries(goals).map(([i, d]) => { dist[i] = d; return +i; });
  while (queue.length) { // short lists: a sorted queue would not be faster
    let k = 0;
    for (let j = 1; j < queue.length; j++) if (dist[queue[j]] < dist[queue[k]]) k = j;
    const i = queue.splice(k, 1)[0];
    for (const n of NODES[i].next) {
      const d = dist[i] + far(NODES[i], NODES[n]) * cost(n);
      if (d < dist[n] - 1e-9) { if (dist[n] === Infinity || !queue.includes(n)) queue.push(n); dist[n] = d; }
    }
  }
  return dist;
}
const HOPS = flow({ [HOME.i]: 0 });
const LAND = NODES.filter((n) => !n.town);
const HELL = flow(Object.fromEntries(GATES.map((i) => [i, 0])));
const GRIP = NODES.map((n) => C.grip + (1 - C.grip) * Math.min(1, HELL[n.i] / 420));

export function create(seed = 1) {
  const game = {
    seed: (seed * 48271 + 11) % 2147483647, time: 0, gold: C.gold, heart: C.heart, phase: 'play', aim: null, events: [], built: SPOTS.map(() => null), troops: [], devils: [], waiting: [], n: 0,
    own: NODES.map((n) => (n.town || HOPS[n.i] < 190 ? 1 : 0)), side: NODES.map((n) => (n.town || HOPS[n.i] < 190 ? 1 : 0)),
    gates: GATES.map((i) => ({ i, hp: C.gate.hp, max: C.gate.hp, debt: 0 })), most: 0, militia: 2, ways: [], paths: [], thought: 0, kills: 0, lost: 0, shots: [],
  };
  game.most = share(game);
  think(game);
  return game;
}
export const rnd = (game) => (game.seed = (game.seed * 48271) % 2147483647) / 2147483647;
export const share = (game) => LAND.reduce((s, n) => s + game.own[n.i], 0) / LAND.length;
export const shut = (game) => game.gates.filter((g) => g.hp <= 0).length;
export const anger = (game) => (game.time / 60) * C.anger.minute + Math.max(0, game.most) * C.anger.land + shut(game) * C.anger.gate;
export const greenOf = (game, spot) => spot.ground.reduce((s, i) => s + game.own[i], 0) / spot.ground.length;
export const isGreen = (game, i) => SPOTS[i].town || greenOf(game, SPOTS[i]) > 0.5;
export const income = (game) => C.pay.base + share(game) * C.pay.land + game.built.filter((b) => b?.kind === 'mine').length * C.pay.mine;
export const priceOf = (kind, level = 1) => (kind === 'mine' ? (level === 1 ? C.mine.cost : null) : KINDS[kind].steps[level - 1]?.cost ?? null);

export function build(game, i, kind) {
  const cost = priceOf(kind);
  if (game.phase !== 'play' || game.built[i] || !isGreen(game, i) || game.gold < cost || (SPOTS[i].place === 'mine') !== (kind === 'mine')) return false;
  game.gold -= cost;
  game.built[i] = { kind, level: 1, spent: cost, cool: kind === 'barracks' ? 1 : 0, stands: C.fall, aim: Math.PI };
  return true;
}
export function upgrade(game, i) {
  const b = game.built[i];
  const cost = b && priceOf(b.kind, b.level + 1);
  if (!cost || game.gold < cost || game.phase !== 'play') return false;
  game.gold -= cost; b.level++; b.spent += cost;
  return true;
}
export function sell(game, i) {
  const b = game.built[i];
  if (!b) return false;
  game.gold += Math.floor(b.spent * C.sell); game.built[i] = null;
  return true;
}
/** Points all troops at one gate of hell, or at whatever is closest again. */
export function point(game, k) { game.aim = game.aim === k || !(game.gates[k]?.hp > 0) ? null : k; game.thought = 0; }

// Where everybody wants to go. Four versions of each, so that they spread over the roads.
function think(game) {
  const open = game.gates.map((g, k) => ({ ...g, k })).filter((g) => g.hp > 0 && (game.aim === null || game.aim === g.k));
  const toHell = flow(Object.fromEntries(open.map((g) => [g.i, 0])));
  const goals = {};
  for (const n of NODES) if (game.own[n.i] < 0.95 || open.some((g) => g.i === n.i)) goals[n.i] = toHell[n.i] * 0.55; // burnt land, sooner if it leads to a gate
  game.ways = [0, 1, 2].map((v) => flow(goals, (n) => 1 + 0.5 * Math.abs(Math.sin(NODES[n].x * 0.021 + v * 2.1 + NODES[n].y * 0.034))));
  game.paths = [0, 1, 2, 3].map((v) => flow({ [HOME.i]: 0 }, (n) => 1 + 0.9 * Math.abs(Math.sin(NODES[n].x * 0.013 + v * 1.7 + NODES[n].y * 0.027 + Math.floor(game.time / 40)))));
  game.thought = 0.6;
}

function unit(game, node, def, more) {
  const n = NODES[node];
  const [a, r] = [rnd(game) * 6.28, rnd(game) * 6];
  return { id: game.n++, at: node, to: node, x: n.x + Math.cos(a) * r, y: n.y + Math.sin(a) * r, px: n.x, py: n.y, side: (rnd(game) - 0.5) * 17, cool: rnd(game), way: Math.floor(rnd(game) * 12), aim: 0, hurt: 0, def, ...more };
}
export function spawn(game, k, type, tough = 1 + anger(game) * C.tough) {
  if (game.devils.length >= C.devils) return;
  const def = ENEMIES[type];
  const hp = def.hp * tough * (def.king ? C.champion : C.weak);
  game.devils.push(unit(game, game.gates[k].i, def, { type, hp, max: hp, slow: 0, slowLeft: 0 }));
}
function muster(game, node, { men, life, dmg }, level) {
  for (let m = 0; m < men && game.troops.length < C.troops; m++) game.troops.push(unit(game, node, MEN.footman, { type: 'footman', level, hp: life, max: life, dmg }));
}

/** Which kinds come at this anger, as a type picked by chance. */
function pick(game, a) {
  const can = Object.keys(C.from).filter((t) => C.from[t] <= a);
  let r = rnd(game) * can.reduce((s, t) => s + (t === 'imp' ? 9 : 1.6 / Math.sqrt(C.worth[t])), 0);
  return can.find((t) => (r -= t === 'imp' ? 9 : 1.6 / Math.sqrt(C.worth[t])) <= 0) ?? 'imp';
}
function surge(game, points, k) {
  const a = anger(game);
  for (let left = points; left > 0;) { const type = pick(game, a); left -= C.worth[type]; game.waiting.push({ type, k, in: rnd(game) * C.surge.seconds + 1.5 }); }
  game.events.push({ type: 'surge', k });
}

const CELL = 24;
const COLS = 48;
const cell = (x, y) => Math.floor(x / CELL) + 2 + (Math.floor(y / CELL) + 2) * COLS;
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

function walk(e, field, speed, dt) {
  const goal = NODES[e.to];
  // The place beside the middle of the road that is its own.
  const [ax, ay] = [goal.x - NODES[e.at].x, goal.y - NODES[e.at].y];
  const long = Math.hypot(ax, ay) || 1;
  const [gx, gy] = [goal.x - (ay / long) * e.side * 0.5, goal.y + (ax / long) * e.side * 0.5];
  const d = Math.hypot(gx - e.x, gy - e.y);
  if (d < 4 || e.at === e.to) {
    let next = e.to;
    for (const n of NODES[e.to].next) if (field[n] < field[next]) next = n;
    e.at = e.to; e.to = next;
    if (e.at === e.to) return false;
  }
  if (d > 0.01) { e.aim = Math.atan2(gy - e.y, gx - e.x); const s = Math.min(d, speed * dt); e.x += Math.cos(e.aim) * s; e.y += Math.sin(e.aim) * s; }
  return true;
}
const hurt = (game, e, dmg, by) => {
  if (e.hp <= 0) return;
  e.hp -= dmg * (e.def.takes?.[by] ?? 1); e.hurt = 0.12;
  if (e.hp > 0) return;
  game.kills++; game.gold += e.def.bounty * C.bounty;
  game.events.push({ type: 'death', of: e.type, x: e.x, y: e.y, left: Math.cos(e.aim) < 0 });
  if (e.def.brood) for (let i = 0; i < e.def.brood; i++) game.waiting.push({ type: 'mite', at: e.to, x: e.x, y: e.y, in: 0 });
};

export function step(game, dt = STEP) {
  if (game.phase !== 'play') return;
  game.time += dt;
  game.gold += income(game) * dt;
  const a = anger(game);

  // ---------- hell ----------
  const open = game.gates.flatMap((g, k) => (g.hp > 0 ? [k] : []));
  for (const k of open) {
    const g = game.gates[k];
    g.debt += ((C.trickle.base + a * C.trickle.anger) * dt) / open.length;
    const at = NODES[g.i];
    g.fire = Math.max(0, (g.fire ?? 0) - dt);
    if (!g.fire && game.troops.some((t) => far(t, at) < C.gate.r + 4)) {
      g.fire = C.gate.fire.every;
      for (const t of game.troops) if (far(t, at) < C.gate.fire.r) hit(t, C.gate.fire.dmg * (1 + a * 0.06));
      game.events.push({ type: 'spit', x: at.x, y: at.y, r: C.gate.fire.r });
    }
    while (g.debt > 0) { const type = pick(game, a); g.debt -= C.worth[type]; spawn(game, k, type); }
  }
  game.waiting = game.waiting.filter((w) => {
    if ((w.in -= dt) > 0) return true;
    if (w.k !== undefined) spawn(game, game.gates[w.k].hp > 0 ? w.k : open[0] ?? 0, w.type);
    else { game.devils.push(unit(game, w.at, ENEMIES[w.type], { type: w.type, hp: 4 * (1 + a * C.tough), max: 5, slow: 0, slowLeft: 0, x: w.x + rnd(game) * 6 - 3, y: w.y + rnd(game) * 6 - 3 })); }
    return false;
  });
  const now = share(game);
  if (now > game.most + C.surge.every) { game.most += C.surge.every; const k = open[Math.floor(rnd(game) * open.length)]; surge(game, C.surge.size + a * C.surge.anger, k); }

  // ---------- your side ----------
  if ((game.militia -= dt) <= 0) { game.militia = C.militia.every; muster(game, HOME.i, C.militia, 1); }
  if ((game.thought -= dt) <= 0) think(game);
  const [devils, troops] = [sort(game.devils), sort(game.troops)];
  const flags = new Float64Array(NODES.length); // who stands where: soldiers count up, devils down
  const crowd = new Uint8Array(NODES.length);
  const block = (list, sign) => { for (const o of list) if (!o.def.flies) { flags[o.to] += sign * (sign < 0 ? Math.min(4, Math.sqrt(o.def.size / 2.3)) : 1); crowd[o.to] |= sign > 0 ? 1 : 2; } };
  block(game.troops, 1); block(game.devils, -1);

  for (const t of game.troops) {
    t.px = t.x; t.py = t.y; t.cool = Math.max(0, t.cool - dt); t.busy = false; t.hurt -= dt;
    const foe = nearest(devils, t.x, t.y, C.reach + 9, (o) => !o.def.flies);
    if (foe) {
      t.busy = true; t.aim = Math.atan2(foe.y - t.y, foe.x - t.x);
      if (Math.hypot(foe.x - t.x, foe.y - t.y) - foe.def.size * 0.6 > C.reach) { t.x += Math.cos(t.aim) * 22 * dt; t.y += Math.sin(t.aim) * 22 * dt; }
      else if (!t.cool) { t.cool = 1; hurt(game, foe, t.dmg, 'men'); chip(game, t, t.dmg * C.gate.men, C.gate.r + 6); }
      continue;
    }
    const gate = game.gates.find((g) => g.hp > 0 && far(NODES[g.i], t) < C.gate.r);
    if (gate) { t.busy = true; t.aim = Math.atan2(NODES[gate.i].y - t.y, NODES[gate.i].x - t.x); if (!t.cool) { t.cool = 1; batter(game, gate, t.dmg * C.gate.men); } continue; }
    if (crowd[t.to] !== 1 || game.own[t.to] > 0.9 || flags[t.to] > 6) walk(t, game.ways[t.way % 3], MEN.footman.speed, dt); // else it stays until the land here is won
  }
  for (const e of game.devils) {
    e.px = e.x; e.py = e.y; e.cool = Math.max(0, e.cool - dt); e.busy = false; e.hurt -= dt; e.slowLeft -= dt;
    const pace = e.def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1);
    const foe = e.def.flies ? null : nearest(troops, e.x, e.y, C.reach + e.def.size * 0.6);
    if (foe && !(e.def.king && e.cool > 0.4)) {
      e.busy = true; e.aim = Math.atan2(foe.y - e.y, foe.x - e.x);
      if (!e.cool) {
        e.cool = 1;
        if (e.def.blast) { game.events.push({ type: 'blast', x: e.x, y: e.y, r: 16 }); for (const o of game.troops) if (far(o, e) < 18) hit(o, e.def.blast); e.hp = 0; continue; }
        hit(foe, (e.def.king ? 34 : e.def.atk) * (1 + a * 0.06) * 1.6);
        if (e.def.king) for (const o of game.troops) if (o !== foe && far(o, foe) < 12) hit(o, 22);
      }
      continue;
    }
    if (e.def.heals && !e.cool) { e.cool = 1; for (const o of game.devils) if (o.hp < o.max && far(o, e) < e.def.reach) o.hp = Math.min(o.max, o.hp + o.max * e.def.heals); }
    if (!walk(e, game.paths[e.way % 4], pace, dt) || far(e, HOME) < 14) { // at the heart
      game.heart -= e.def.king ? 45 : Math.max(1, Math.sqrt(e.def.atk) * 1.2);
      game.events.push({ type: 'heart', x: e.x, y: e.y }); e.hp = 0; e.gone = true;
    }
  }

  // ---------- the land ----------
  for (const n of NODES) {
    if (n.town) continue;
    const i = n.i;
    const hell = game.gates.some((g) => g.hp > 0 && far(NODES[g.i], n) < 26);
    if (flags[i] > 0 && crowd[i] === 1 && !hell) game.own[i] = Math.min(1, game.own[i] + Math.min(5, flags[i]) * C.claim * GRIP[i] * dt);
    else if (crowd[i] === 2) game.own[i] = Math.max(0, game.own[i] + Math.max(-9, flags[i]) * C.burn * dt);
    else if (!crowd[i] && game.own[i] > 0.5) game.own[i] = Math.min(1, game.own[i] + C.regrow * dt);
    if (game.side[i] && game.own[i] < 0.1) game.side[i] = 0; else if (!game.side[i] && game.own[i] > 0.9) { game.side[i] = 1; game.events.push({ type: 'won', x: n.x, y: n.y }); }
  }

  // ---------- towers ----------
  game.built.forEach((b, i) => {
    if (!b) return;
    const s = SPOTS[i];
    if (!s.town && greenOf(game, s) < 0.35) { if ((b.stands -= dt) <= 0) { game.built[i] = null; game.lost++; game.events.push({ type: 'fell', x: s.x, y: s.y, b }); return; } } else b.stands = Math.min(C.fall, b.stands + dt);
    if (b.kind === 'mine') return;
    b.cool -= dt;
    if (b.kind === 'barracks') { if (b.cool <= 0) { const q = C.squad[b.level - 1]; b.cool = q.every; muster(game, s.door, q, b.level); game.events.push({ type: 'squad', i }); } return; }
    const g = KINDS[b.kind].steps[b.level - 1];
    if (b.cool > 0) return;
    const by = b.kind;
    // Whoever is furthest on its way to the town, the biggest for a beam.
    let [foe, best] = [null, Infinity];
    const field = game.paths[0];
    for (const e of game.devils) {
      if (e.hp <= 0 || e.def.takes?.[by] === 0 || (e.x - s.x) ** 2 + (e.y - s.y) ** 2 > g.range ** 2) continue;
      const v = by === 'beam' ? -e.hp : by === 'frost' && e.slowLeft > 0.5 ? field[e.to] + 1000 : field[e.to];
      if (v < best) [foe, best] = [e, v];
    }
    const gate = !foe && game.gates.find((q) => q.hp > 0 && far(NODES[q.i], s) < g.range);
    if (!foe && !gate) { b.on = null; return; }
    const at = foe ?? NODES[gate.i];
    b.aim = Math.atan2(at.y - s.y, at.x - s.x); b.cool = 1 / g.rate; b.on = { x: at.x, y: at.y, e: foe, until: game.time + 0.25 };
    if (gate) { batter(game, gate, by === 'beam' ? (g.dmg * 2.5) / g.rate : g.dmg * 1.5); game.events.push({ type: 'shot', by, i, x: at.x, y: at.y, r: 8 }); return; }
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

  game.devils = game.devils.filter((e) => e.hp > 0);
  game.troops = game.troops.filter((t) => t.hp > 0 || (game.events.push({ type: 'man', x: t.x, y: t.y, level: t.level, left: Math.cos(t.aim) < 0 }), false));
  if (game.heart <= 0) { game.heart = 0; game.phase = 'lost'; game.events.push({ type: 'lost' }); }
}
const hit = (t, dmg) => { t.hp -= dmg; t.hurt = 0.12; };
// There is always a fresh devil at a hell gate: whatever hits one right there hurts the gate too, or it would never fall.
function chip(game, at, dmg, r = 30) { const gate = game.gates.find((g) => g.hp > 0 && far(NODES[g.i], at) < r); if (gate) batter(game, gate, dmg); }
function batter(game, gate, dmg) {
  if (gate.hp <= 0) return;
  gate.hp -= dmg; gate.hit = game.time;
  if (gate.hp > 0) return;
  gate.hp = 0;
  const at = NODES[gate.i];
  game.events.push({ type: 'shut', x: at.x, y: at.y });
  if (game.aim !== null && game.gates[game.aim] === gate) game.aim = null;
  for (const e of game.devils) if (far(e, at) < 70) hurt(game, e, 1e6, 'men');
  game.thought = 0;
  const open = game.gates.filter((g) => g.hp > 0);
  if (!open.length) { game.phase = 'won'; for (const e of game.devils) hurt(game, e, 1e6, 'men'); game.events.push({ type: 'victory' }); return; }
  for (const g of open) { g.hp += C.gate.more; g.max += C.gate.more; }
  const champion = C.champions[shut(game) - 1];
  const k = game.gates.indexOf(open[Math.floor(rnd(game) * open.length)]);
  spawn(game, k, champion, 1 + anger(game) * 0.05);
  surge(game, C.surge.size + anger(game) * C.surge.anger, k);
  game.events.push({ type: 'champion', of: champion });
}
