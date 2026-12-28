// Simple players for the balance checks. They build between waves and call down powers during them.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { SLOTS, ANNEX, sunk, PITS, KINDS, FORM_LEVEL, gear, ENEMIES, PORTALS, gatesAt, BRIDGES, POWERS, LAST_WAVE, slotsOf, waveGroups } from '../js/data.js';
import { STEP, starsOf, enemyHp, createGame, step, startWave, build, upgrade, upgradeWall, wallPrice, repairAll, price, previewRoute, cast, isShut } from '../js/sim.js';
import { allOpen, canUse, isKnown } from '../js/tech.js';

const PLOTS = [...slotsOf('plot'), ...ANNEX];
const CLAIMS = slotsOf('claim');
const PLAN = ['mine', 'mine', 'forge', 'mine', 'treasury', 'mine'];
const ARMS = ['bolt', 'cannon', 'frost', 'gale', 'beam', 'barracks', 'bone', 'archers', 'tar', 'spikes'];

// How many enemies one shot of a kind usually hits, by how tightly they pack.
const CROWD = { mite: 1.5, imp: 1, hound: 0.8, raider: 0.7, brute: 0.45, boss: 0.1, bomber: 0.7, shaman: 0.4, winged: 0.7, brood: 0.45, furnace: 0.1, digger: 0.55, caller: 0.4, risen: 1, scorpion: 0.5, salamander: 0.5, archfiend: 0.1 };
const reach = (g) => (g.sweeps ? 20 : g.bounces ?? g.hexes) || Math.min(g.pierce, 9) * 0.6 * (1 + ((g.fan ?? 1) - 1) * 0.6) || g.arrows || ((g.splash ?? g.range * 0.35) / 6) ** 2;

// How well a kind works on the enemies of the next three waves, weighted by their health.
function fit(game, kind, g) {
  let [good, all] = [0, 0];
  for (let w = game.wave; w <= Math.min(LAST_WAVE, game.wave + 2); w++) {
    for (const { type, count } of waveGroups(w)) {
      const { hp, takes } = ENEMIES[type];
      all += hp * count;
      good += hp * count * (takes?.[g.as ?? kind] ?? 1) * Math.max(1, reach(g) * CROWD[type]);
    }
  }
  return good / all;
}

// How much of the coming health sits on enemies big enough for a beam.
function tough(game) {
  let [big, all] = [0, 0];
  for (let w = game.wave; w <= Math.min(LAST_WAVE, game.wave + 2); w++) for (const { type, count } of waveGroups(w)) { const n = ENEMIES[type].hp * count; all += n; big += n * Math.min(1, ENEMIES[type].hp / 100); }
  return big / all;
}

// The points the coming wave plans to walk through, and the ways it could dodge to once towers stand there, with how
// often each is passed. The last one counts many times, because the horde piles up at the wall.
function routes(game) {
  const spots = new Map();
  const pass = ({ x, y }, n) => { const key = x * 1000 + y; spots.set(key, { x, y, n: (spots.get(key)?.n ?? 0) + n }); };
  for (const p of gatesAt(game.wave)) {
    for (const way of [...waveGroups(game.wave).filter(({ type }) => gatesAt(game.wave, type).includes(p)).map(({ type }) => previewRoute(game, type, p)), ...BRIDGES.map((_, b) => previewRoute(game, 'imp', p, b)).filter((w) => w.length > 1)]) { // some bridges can't be reached from every gate
      for (const q of way) if (Math.hypot(q.x - p.x, q.y - p.y) > 110) pass(q, 1);
      pass(way.at(-1), CLAIMS.some((i) => Math.hypot(SLOTS[i].x - way.at(-1).x, SLOTS[i].y - way.at(-1).y) < 20) ? 8 : 40);
    }
  }
  return [...spots.values()];
}

function worth(game, way, slot, kind, level, form) {
  const k = KINDS[kind];
  const arms = gear({ kind, level: level + 1, form });
  const range = arms.range ?? k.radius;
  let [near, all] = [0, 0];
  for (const p of way) { all += p.n; if (Math.hypot(p.x - SLOTS[slot].x, p.y - SLOTS[slot].y) < range) near += p.n; }
  near /= all;
  if (!near) return 0;
  if (arms.drag) return near * (260 * arms.drag + 12 * (arms.burn ?? 0) + 160 * (arms.hold ?? 0));
  const swallows = (g) => (g ? g.room + 20 * (g.eats ?? 0) + 400 * (g.wound ?? 0) : 0);
  if (arms.room) return Math.min(1, near * 12) * (swallows(arms) - swallows(level ? gear({ kind, level, form }) : null)) * 0.5;
  const chills = game.built.filter((b) => b?.kind === 'frost').length; // the first one or two are worth most
  const squads = game.built.filter((b, i) => (b?.kind === 'barracks' || b?.kind === 'kennel') && i !== slot).length; // soldiers hold them for the other towers, so they need some
  const power = (g) => {
    if (!g) return 0;
    if (g.men) return g.men * (g.dmg * g.holds * (g.as ? tough(game) * 2 : 0.6) + g.life * 0.15) / (1 + squads * 0.5);
    if (g.push) { // worth most where there is an edge to throw them over
      const edge = [...BRIDGES, ...PITS.map(([x, y]) => ({ x, y }))].some((p) => Math.hypot(p.x - SLOTS[slot].x, p.y - SLOTS[slot].y) < g.range * 0.6);
      return g.catches * g.rate * enemyHp('imp', game.wave) * (edge ? 0.6 : 0.2);
    }
    if (g.lasts && g.splash && kind === 'gale') return g.dmg * g.lasts * g.rate * 8;
    // Towers without plain damage: what they undo or hold up counts as if it were killed.
    if (g.haste) return 0;
    if (g.hexes) return g.hexes * g.rate * enemyHp('imp', game.wave) * 1.2;
    if (g.pulls || g.slings) return ((g.hooks ?? 1) * (g.dmg + enemyHp('brute', game.wave) * (g.slings ? 1 : 0.25))) * g.rate * (g.slings ? 4 : 1);
    if (g.sweeps) return (g.dmg + (g.burn ?? 0) * 2) * g.sweeps * (g.rays ?? 1) * 0.16 * fit(game, kind, g) + (g.sears ?? 0) * 2;
    if (kind === 'bramble') return g.dmg * g.lasts * g.rate * fit(game, kind, g) * 3;
    if (g.warm) return g.dmg * g.most * (g.rays ?? 1) * (1 + (g.feeds ?? 0) * 8) * tough(game) * 2;
    const dmg = g.dmg + ((g.fire ?? 0) + (g.pool ?? 0) + (g.saw ?? 0)) * (g.lasts ?? 0) * 0.5 + (g.burn ?? 0) * 2;
    return (g.per ? g.most * g.cut * g.holds : 0) + dmg * g.rate * fit(game, kind, g) * (g.slow ? 4 / (1 + chills) : 1) * (g.brittle ?? 1) * (g.stun ? 1.3 : 1);
  };
  return near * (power(arms) - power(level ? gear({ kind, level, form }) : null));
}

// The forms open to the next level of `kind`: a choice after level 3, otherwise the one it has.
const formsOf = (game, kind, { level = 0, form } = {}, avoid) => (level === FORM_LEVEL - 1 ? Object.keys(KINDS[kind].forms).filter((f) => isKnown(game, f) && !avoid.includes(f)) : [form]);

function buyArms(game, kinds, avoid) {
  const way = routes(game);
  const pick = SLOTS.flatMap(({ place }, slot) => {
    if (sunk(slot, game.wave)) return [];
    const b = game.built[slot];
    return (b ? [b.kind] : kinds.filter((kind) => KINDS[kind].place === place && canUse(game, kind))).flatMap((kind) => {
      if (gear({ kind, level: 1 }).hp) return []; // buildings have their own turn
      const level = b?.level ?? 0;
      return formsOf(game, kind, b ?? undefined, avoid).flatMap((form) => {
        const cost = price(game, kind, level, form);
        return cost === null || cost > game.gold ? [] : [{ slot, kind, form, b, value: worth(game, way, slot, kind, level, form) / Math.max(1, cost) }];
      });
    });
  }).sort((p, q) => q.value - p.value)[0];
  if (!pick?.value) return false;
  return pick.b ? upgrade(game, pick.slot, pick.form) : build(game, pick.slot, pick.kind);
}

function buyEcon(game, plan, avoid, claims = []) {
  const guarded = (i) => game.built.some((b, j) => b && SLOTS[j].place === 'tower' && Math.hypot(SLOTS[j].x - SLOTS[i].x, SLOTS[j].y - SLOTS[i].y) < 72);
  const camp = claims.map((n) => CLAIMS[n]).filter((i) => guarded(i) && (game.built[i]?.level ?? 0) < Math.min(FORM_LEVEL + 1, game.wave / 3)).sort((a, b) => (game.built[a]?.level ?? 0) - (game.built[b]?.level ?? 0))[0];
  if (camp !== undefined && (game.built[camp] ? upgrade(game, camp, formsOf(game, 'camp', game.built[camp], avoid)[0]) : build(game, camp, 'camp'))) return true;
  const empty = PLOTS.findIndex((p, i) => isKnown(game, plan[i]) && plan[i] && !isShut(game, p) && !game.built[p]);
  if (empty >= 0) return build(game, PLOTS[empty], plan[empty]);
  const lowest = PLOTS.filter((p) => game.built[p]?.level < FORM_LEVEL + 1 && formsOf(game, game.built[p].kind, game.built[p], avoid).length).sort((a, b) => game.built[a].level - game.built[b].level)[0];
  return lowest !== undefined && upgrade(game, lowest, formsOf(game, game.built[lowest].kind, game.built[lowest], avoid)[0]);
}

// Thickens the section that suffered most, or the weakest one.
function buyWall(game) {
  const i = game.walls.map((w, k) => ({ k, w })).filter(({ w, k }) => w.hp && wallPrice(game, k) !== null).sort((a, b) => a.w.level - b.w.level || a.w.hp - b.w.hp)[0]?.k;
  return i !== undefined && upgradeWall(game, i);
}

/** `claims` are the camps it takes (0 north, 1 middle, 2 south), `avoid` lists forms it never picks, `econ` is how many economy purchases it makes a wave. A sensible player: two towers first, economy purchases until wave `until`, walls now and then, the rest on arms. */
export const planner = ({ kinds = ARMS, plan = PLAN, until = 11, walls = true, avoid = [], econ = 1, claims = [] } = {}) => (game) => {
  if (walls && game.wave > 3 && game.wave % 3) buyWall(game);
  repairAll(game);
  if (game.wave === 1) { buyArms(game, kinds, avoid); buyArms(game, kinds, avoid); }
  if (game.wave <= until) for (let n = 0; n < econ; n++) buyEcon(game, plan, avoid, claims);
  while (buyArms(game, kinds, avoid));
};

export const BOTS = {
  nothing() {},
  econOnly(game) { repairAll(game); while (buyEcon(game, PLAN, [])); },
  armsOnly: planner({ plan: [] }),
  mixed: planner(),
};

// Drops a meteor or a smite where most enemies stand, and freezes them when they reach the wall.
export function caster(game) {
  const spot = (power) => {
    let best = { n: 0 };
    for (let i = 0; i < game.enemies.length; i += Math.ceil(game.enemies.length / 12)) {
      const e = game.enemies[i];
      if (PORTALS.some((p) => Math.hypot(p.x - e.x, p.y - e.y) < 30)) continue;
      let n = 0;
      for (const o of game.enemies) if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 < POWERS[power].radius ** 2) n += Math.min(5, o.hp / 10);
      if (n > best.n) best = { n, x: e.x, y: e.y };
    }
    return best;
  };
  if (game.mana < POWERS.meteor.mana) return;
  const m = spot('meteor');
  if (m.n > 12) cast(game, 'meteor', m.x, m.y);
}

/** What someone has researched who won the first battles: every door open, and a little of everything better. */
export const SOME_TECH = allOpen({ 'bolt+': 2, 'cannon+': 2, 'frost+': 1, 'beam+': 2, 'archers+': 2, drill: 2, blades: 1, chest: 3 });
/** The two spells, five towers and six buildings they take along. */
export const SOME_KIT = ['smite', 'meteor', 'bolt', 'cannon', 'frost', 'beam', 'barracks', 'mine', 'treasury', 'forge', 'market', 'mason', 'infirmary'];

/** Plays a whole game. `early` calls every wave as soon as the game allows it. */
export function play(bot, seed, { early = false, hands = caster, setup } = {}) {
  const game = createGame(seed, setup);
  const waves = []; // per wave: seconds, most enemies alive, whether the wall fell, buildings lost, gold left unspent
  let ticks = 0;
  const begin = () => { startWave(game); waves.push({ ticks: 0, peak: 0, chips: 0, breaches: 0, ruins: 0, camps: 0, core: game.coreHp, unspent: Math.floor(game.gold) }); };
  while (game.phase === 'build' || game.phase === 'fight') {
    if (game.phase === 'build') { bot(game); begin(); }
    step(game);
    const w = waves.at(-1);
    w.ticks++;
    w.peak = Math.max(w.peak, game.enemies.length);
    for (const e of game.events) { if (e.type === 'chip') w.chips++; if (e.type === 'breach') w.breaches++; if (e.type === 'ruin') { if (e.camp) w.camps++; else w.ruins++; } }
    if (ticks % 30 === 0) hands(game);
    if (early && game.phase === 'fight' && !game.queue.length && game.wave < LAST_WAVE) { bot(game); begin(); }
    if (++ticks * STEP > 3600) throw new Error(`stuck in wave ${game.wave}: ${game.enemies.length} left`);
  }
  return { game, minutes: (ticks * STEP) / 60, waves };
}

/** Plays the same plan with several seeds at once, each in its own thread. `plan` is a name from BOTS or the options of a planner, `setup` the tech tree and the hard trial. */
export const playAll = (plan, seeds, setup) => Promise.all(seeds.map((seed) => new Promise((done, fail) => {
  new Worker(new URL(import.meta.url), { workerData: { plan, seed, setup } }).once('message', done).once('error', fail);
})));
if (!isMainThread && workerData?.plan) {
  const { plan, seed, setup } = workerData;
  const { game, minutes, waves } = play(BOTS[plan] ?? planner(plan), seed, { setup });
  const { phase, wave, built, low, lost } = game;
  parentPort.postMessage({ phase, wave, built, minutes, waves, low, lost, kills: game.kills, stars: starsOf(game) });
}
