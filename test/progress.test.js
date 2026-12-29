// Stars, souls, the tech tree they pay for, and how that reaches a battle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORE, HARD, KINDS, LAST_WAVE, MANA, POWERS, REFUND, SLOTS, SPARED, START_GOLD, WALL, slotsOf } from '../js/data.js';
import { MAPS } from '../js/maps.js';
import { STEP, armsOf, build, cast, clearOut, coreMax, createGame, enemyHp, harvest, income, manaMax, price, repairCost, sell, sellValue, starsOf, startWave, step, upgrade } from '../js/sim.js';
import { BOARDS, GAIN, KIT, NODES, SCREEN, SOULS, TABS, allOpen, isKnown, powerOf } from '../js/tech.js';
import { PROFILES, backup, canLearn, crown, earned, erase, forget, isOpen, isReady, kitMax, learn, left, missing, nextCost, pack, peek, prizes, rankIn, readProgress, record, restore, runKey, saveProgress, techOf, glance, savedAt } from '../js/progress.js';

const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const TOWER = slotsOf('tower')[2];
const [PLOT] = slotsOf('plot');

test('a win opens the next map, and only a better result adds stars', () => {
  const p = readProgress(null);
  assert.deepEqual([isOpen(p, 1), isOpen(p, 2), earned(p)], [true, false, 0]);
  assert.equal(record(p, 1, 2, false), 2);
  assert.ok(isOpen(p, 2));
  assert.equal(record(p, 1, 1, false), 0);
  assert.equal(record(p, 1, 3, true), 0); // a trial counts only after three stars
  assert.equal(record(p, 1, 3, false), 1);
  assert.equal(record(p, 1, 1, true), 1);
  assert.deepEqual([earned(p), p.souls], [4, 4 * SOULS.star]);
});

test('battles can be added between others: the road decides the order, and nobody loses a battle already won', () => {
  const spots = MAPS.map((m) => m.spot);
  assert.ok(spots.every((s, i) => Number.isInteger(s) && s >= 1 && s <= 22 && (i === 0 || s > spots[i - 1])), `${spots}`); // js/realm.js has 22 places
  const old = readProgress(JSON.stringify({ stars: { 1: 2, 2: 1 } }));
  MAPS.splice(1, 0, { ...MAPS[0], id: 99, spot: 2 });
  try {
    const p = { ...old, stars: { ...old.stars, 99: 0 } };
    assert.deepEqual([1, 99, 2, 3, 4].map((id) => isOpen(p, id)), [true, true, true, true, false]);
    assert.equal(isOpen({ ...p, stars: { ...p.stars, 2: 0 } }, 2), false); // not won yet: the new one comes first
  } finally { MAPS.splice(1, 1); }
});

test('the tree hangs together: every kind, form and power is in it, and every node can be reached', () => {
  const shared = Object.entries(KINDS).filter(([kind, k]) => k.place !== kind);
  for (const id of [...shared.flatMap(([kind, k]) => [kind, ...Object.keys(k.forms)]), ...Object.keys(POWERS)]) assert.ok(NODES[id], id);
  for (const [kind, k] of shared) for (const form of Object.keys(k.forms)) assert.deepEqual([NODES[form].form, NODES[form].kind], [form, kind]); // no two nodes of one name
  for (const n of Object.values(NODES)) {
    assert.ok(TABS[n.tab] && n.name && (n.at || NODES[n.of]?.at), n.id);
    assert.ok(n.open || n.gift ? !n.costs.length : n.costs.length && n.costs.every((c) => c > 0), n.id);
    for (const o of [n.needs, n.also]) assert.ok(!o || NODES[o].tab === n.tab, n.id); // the line between them is drawn on one page
    if (n.at) { const [w, h] = BOARDS[n.tab] ?? SCREEN; assert.ok(n.at[0] > 24 && n.at[0] < w - 24 && n.at[1] > 24 && n.at[1] < h - 24, n.id); }
  }
  const p = { ...readProgress(null, 9), souls: 1e6 };
  for (let n = 0; n < 9; n++) for (const id of Object.keys(NODES)) while (learn(p, id));
  for (const id of Object.keys(NODES)) assert.equal(nextCost(p, id), null, id);
});

test('nodes cost souls, need the one before them, and all of it comes back', () => {
  const p = readProgress(null);
  p.souls = 600;
  assert.deepEqual([canLearn(p, 'lookout'), canLearn(p, 'prism'), isReady(p, 'prism')], [true, false, false]);
  assert.ok(learn(p, 'beam') && learn(p, 'prism'));
  assert.equal(left(p), 600 - NODES.beam.costs[0] - NODES.prism.costs[0]);
  assert.equal(learn(p, 'beam'), false); // once is enough
  assert.ok(learn(p, 'bolt+'));
  assert.equal(learn(p, 'lookout'), false); // too dear now
  forget(p);
  assert.equal(left(p), 600);
});

test('a combined form needs both its parents', () => {
  const p = { ...readProgress(null), souls: 1e5 };
  assert.deepEqual(missing(p, 'runes'), ['school']); // the Forge is there from the start
  p.stars[5] = 1;
  assert.ok(learn(p, 'runes'));
  assert.deepEqual(missing(p, 'slinger'), ['hook']);
  p.stars[3] = 1;
  assert.ok(learn(p, 'slinger'));
  assert.deepEqual(readProgress(JSON.stringify(p)).tech, p.tech);
});

test('spells: two are won, and two upgrades need two spells', () => {
  const p = { ...readProgress(null), souls: 1e5 };
  const lacks = (...ids) => ids.map((id) => missing(p, id));
  assert.deepEqual(lacks('dragon', 'knights', 'blessing', 'conductor'), [[2], [4], ['wells'], ['freeze']]);
  assert.ok(learn(p, 'freeze') && learn(p, 'conductor'));
  p.kit.powers = ['smite'];
  record(p, 2, 1);
  assert.ok(rankIn(p, 'dragon') && isReady(p, 'dragon') && p.kit.powers.includes('dragon')); // whatever else is still shut
  assert.ok(learn(p, 'homeward'));
  assert.equal(powerOf({ tech: techOf(p) }, 'dragon').passes, 2);
  assert.deepEqual(missing(p, 'oath'), ['knights', 'blessing']);
  p.stars[4] = 1;
  assert.ok(learn(p, 'wells') && learn(p, 'blessing') && learn(p, 'oath'));
});

test('some things are won: a gift comes with the first win, goes along and was never paid for', () => {
  const p = { ...readProgress(null), souls: 1e5 };
  assert.deepEqual([missing(p, 'hook'), techOf(p).hook, pack(p, 'hook')], [[3], undefined, false]);
  record(p, 3, 1, false);
  assert.deepEqual([techOf(p).hook, p.kit.towers.includes('hook'), left(p)], [1, true, 1e5 + SOULS.star]);
  pack(p, 'hook');
  record(p, 3, 3, false);
  assert.ok(!p.kit.towers.includes('hook')); // left at home on purpose
  forget(p);
  assert.equal(techOf(p).hook, 1);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => prizes(n).gifts.map((g) => g.id)), [['tavern'], ['dragon'], ['hook'], ['knights'], ['school']]);
  assert.equal(readProgress('{"stars":{"3":2},"souls":0}').stars[3] && techOf(readProgress('{"stars":{"3":2},"souls":0}')).hook, 1); // battles won long ago count
});

test('a kingdom chooses its color once, a profile from before there were colors too', () => {
  const old = readProgress('{"stars":{"1":3},"souls":50}');
  assert.deepEqual([readProgress(null).kingdom, old.kingdom], [null, null]); // both are asked
  assert.equal(crown(old, 'crimson'), false);
  assert.ok(crown(old, 'green'));
  assert.equal(crown(old, 'white'), false);
  const back = readProgress(JSON.stringify(old)); // as from a file or an account
  assert.deepEqual([back.kingdom, crown(back, 'white')], ['green', false]);
  assert.equal(readProgress('{"kingdom":"toString"}').kingdom, null);
});

test('saved progress survives, old saves get souls for their stars, and nonsense is thrown out', () => {
  const p = readProgress(null);
  record(p, 1, 3, false);
  p.souls += 500;
  learn(p, 'freeze');
  assert.deepEqual(readProgress(JSON.stringify(p)), p);
  assert.equal(readProgress(null, 1).stars[1], 1);
  assert.ok(readProgress('{"stars":{"1":3},"perks":{"arms":2}}').souls >= 1000);
  for (const bad of ['{', 'null', '[]', '{"stars":{"1":99,"2":-4},"trials":{"2":true},"souls":-5,"tech":{"beam":99,"x":1}}', '{"souls":"many","tech":{"heart":3}}', '{"souls":9999,"tech":{"prism":1}}']) {
    const q = readProgress(bad);
    assert.ok(left(q) >= 0 && q.stars[1] <= 3 && q.stars[2] === 0 && !q.trials[2] && !Object.keys(q.tech).length, bad);
  }
});

test('three stars for a spotless win, two for a core above half, one for any win', () => {
  const game = createGame(1);
  assert.equal(starsOf(game), 3);
  game.lost = SPARED + 1;
  assert.equal(starsOf(game), 2);
  Object.assign(game, { lost: 0, low: CORE.hp - 1 });
  assert.equal(starsOf(game), 2);
  game.low = CORE.hp / 2 - 1;
  assert.equal(starsOf(game), 1);
});

test('a blow to the core and a fallen building are remembered after repairs', () => {
  const game = createGame(1);
  build(game, PLOT, 'mine');
  for (const w of game.walls) w.hp = 0;
  startWave(game);
  for (let t = 0; t < 120 / STEP && game.phase === 'fight' && game.low === CORE.hp; t++) { step(game); for (const e of game.enemies) e.hp = 1e6; }
  assert.deepEqual([game.lost, game.low < CORE.hp], [1, true]);
  const { low } = game;
  game.coreHp = CORE.hp;
  step(game);
  assert.ok(game.low <= low);
});

test('a new player cannot build, upgrade to or cast what is not researched', () => {
  const game = createGame(1, { tech: {} });
  game.gold = 9999;
  assert.equal(build(game, TOWER, 'beam'), false);
  assert.ok(build(game, TOWER, 'bolt') && upgrade(game, TOWER) && upgrade(game, TOWER));
  const { gold } = game;
  assert.equal(upgrade(game, TOWER, 'storm'), false);
  assert.equal(game.gold, gold);
  startWave(game);
  game.mana = 100;
  assert.deepEqual([cast(game, 'freeze', 300, 200), cast(game, 'smite', 300, 200)], [false, true]);
  assert.ok(isKnown(createGame(1), 'storm')); // a battle begun before there was a tree keeps everything
});

test('what is researched reaches the battle', () => {
  const plain = createGame(1, { tech: allOpen() });
  const best = createGame(1, { tech: allOpen({ 'bolt+': 5, drill: 5, blades: 5, chest: 5, wells: 5, heart: 5, mortar: 5, quarry: 1, thunder: 1 }), hard: true });
  assert.equal(best.gold, START_GOLD + 150);
  assert.deepEqual([coreMax(best), best.coreHp, best.walls[0].level], [CORE.hp + 50, CORE.hp + 50, 2]);
  assert.equal(best.walls[0].hp, WALL.hp[1] * 1.4);
  for (const g of [plain, best]) { g.gold = 1000; build(g, TOWER, 'barracks'); build(g, slotsOf('tower')[3], 'bolt'); startWave(g); g.mana = 0; run(g, 1); }
  assert.ok(best.troops[0].life > plain.troops[0].life * 1.4);
  assert.ok(best.mana > plain.mana * 1.4 && plain.mana <= MANA.perSecond * 1.1);
  assert.equal(armsOf(best, { kind: 'bolt', level: 1 }).dmg, Math.round(KINDS.bolt.steps[0].dmg * 1.4));
  assert.deepEqual([powerOf(best, 'smite').stun, powerOf(plain, 'smite').stun], [1.2, undefined]);
  assert.ok(Math.abs(best.enemies[0].maxHp - enemyHp('imp', 1) * HARD) <= 1);
  best.phase = 'build';
  best.coreHp = 50;
  assert.equal(repairCost(best, 'core'), 0); // no mending the core in a trial
  assert.equal(LAST_WAVE, 20);
});

test('mana, taxes, sales, the first tower and souls: what the smaller nodes give', () => {
  const plain = createGame(1, { tech: allOpen() });
  const best = createGame(1, { tech: allOpen({ pool: 4, vials: 4, dew: 4, taxes: 5, salvage: 4, gather: 4, founding: 1 }) });
  assert.deepEqual([plain.mana, best.mana, manaMax(best)], [MANA.start, MANA.start + 4 * (GAIN.pool + GAIN.vials), MANA.max + 4 * GAIN.pool]);
  assert.ok(best.mana <= manaMax(best));
  assert.equal(income(best).wave - income(plain).wave, 5 * GAIN.taxes);

  const [first, second] = slotsOf('tower');
  assert.equal(price(best, 'cannon'), 0);
  assert.ok(price(best, 'mine') > 0); // only a tower is free
  assert.ok(build(best, first, 'cannon'));
  assert.equal(best.gold, START_GOLD);
  assert.deepEqual([sellValue(best, best.built[first]), price(best, 'cannon')], [0, price(plain, 'cannon')]); // no gold out of a gift
  sell(best, first);
  assert.ok(price(best, 'cannon') > 0); // and it comes once
  build(best, second, 'cannon');
  assert.equal(sellValue(best, best.built[second]), Math.floor(best.built[second].spent * (REFUND + 4 * GAIN.salvage)));

  for (const g of [plain, best]) { g.built = g.built.map(() => null); Object.assign(g, { gold: 0, mana: 10 }); startWave(g); g.queue = []; step(g); assert.equal(g.phase, 'build'); }
  assert.ok(Math.abs(best.mana - plain.mana - 4 * GAIN.dew) < 0.01);
  for (const g of [plain, best]) Object.assign(g, { kills: 1000, paid: 0, phase: 'lost' });
  assert.equal(harvest(best), Math.round(harvest(plain) * (1 + 4 * GAIN.gather)));
});

test('Supply wagons take every kind of tower along, and forgetting them takes the room away', () => {
  const p = { ...readProgress(null), souls: 1e5, stars: { ...readProgress(null).stars, 3: 1 } };
  learn(p, 'beam');
  const kinds = KIT.towers.all.filter((id) => rankIn(p, id));
  assert.equal(kinds.length, KIT.towers.all.length);
  while (p.kit.towers.length < KIT.towers.max) pack(p, kinds.find((id) => !p.kit.towers.includes(id)));
  const extra = kinds.find((id) => !p.kit.towers.includes(id));
  assert.equal(pack(p, extra), false);
  assert.ok(learn(p, 'wagons') && p.kit.towers.includes(extra)); // there is nothing left to choose, so it comes by itself
  assert.deepEqual([kitMax(p, 'towers'), kitMax(p, 'buildings'), kitMax(p, 'powers')], [KIT.towers.max + 1, KIT.buildings.max, KIT.powers.max]);
  assert.equal(readProgress(JSON.stringify(p)).kit.towers.length, KIT.towers.max + 1);
  forget(p);
  assert.ok(p.kit.towers.length <= KIT.towers.max);
});

test('no two big nodes of a tab lie on each other, nor on the root in the middle', () => {
  for (const tab of Object.keys(TABS)) {
    const [w, h] = BOARDS[tab] ?? SCREEN;
    const spots = [['root', w / 2, h / 2], ...Object.values(NODES).filter((n) => n.tab === tab && n.at).map((n) => [n.id, ...n.at])];
    spots.forEach(([a, x, y], i) => { for (const [b, x2, y2] of spots.slice(0, i)) assert.ok(Math.hypot(x - x2, y - y2) > 60, `${a} lies on ${b}`); });
  }
});

test('no rank makes room for more kinds than there are', () => {
  for (const { max, more, all } of Object.values(KIT)) if (more) assert.ok(max + NODES[more].costs.length <= all.length);
});

test('Bigger town needs Supply wagons and the third battle', () => {
  const p = { ...readProgress(null), souls: 1e5 };
  assert.deepEqual(missing(p, 'annex'), ['wagons', 3]);
  p.stars[3] = 1;
  assert.ok(learn(p, 'wagons') && learn(p, 'annex') && learn(p, 'annex') && !learn(p, 'annex'));
  assert.equal(techOf(p).annex, 2);
});

test('souls are paid once for every kill, lost or won, and more in a trial', () => {
  const game = createGame(1);
  game.kills = 105;
  assert.deepEqual([harvest(game), harvest(game)], [10, 0]);
  Object.assign(game, { kills: 200, phase: 'lost' });
  assert.equal(harvest(game), 10);
  assert.equal(harvest({ ...createGame(1, { hard: true }), kills: 200, phase: 'won' }), 30 + SOULS.won);
});

test('Quick relief brings the fallen back sooner, and Crossbowmen shoot', () => {
  const back = (relief) => {
    const game = createGame(1, { tech: allOpen({ relief }) });
    game.gold = 1e5;
    build(game, TOWER, 'barracks');
    startWave(game);
    run(game, 3);
    let fell = 0;
    run(game, 5, ({ troops: [man], enemies: [foe] }) => {
      if (man.hp <= 0) fell ||= man.back;
      else if (!fell) { man.hp = 0.001; Object.assign(foe, { x: man.x + 3, y: man.y, hp: 1e9 }); }
    });
    return fell;
  };
  assert.ok(back(4) < back(0) * 0.7 && back(4) > 0);
  const game = createGame(1);
  game.gold = 1e5;
  build(game, TOWER, 'barracks');
  while (upgrade(game, TOWER, 'crossbow'));
  assert.deepEqual([...new Set(game.troops.map((t) => t.type))], ['crossbow']);
  startWave(game);
  run(game, 4);
  Object.assign(game.enemies[0], { x: game.troops[0].x - 40, y: game.troops[0].y, hp: 1e9, frozen: 1e9 });
  run(game, 3);
  assert.ok(game.enemies[0].hp < 1e9);
});

test('a Burning crater burns the ground, and a Blessing mends walls, buildings and men', () => {
  const game = createGame(1, { tech: allOpen({ rebuild: 1, crater: 1 }) });
  game.gold = 1e5;
  build(game, PLOT, 'mine');
  build(game, TOWER, 'barracks');
  startWave(game);
  run(game, 3);
  Object.assign(game.enemies[0], { hp: 1e9, frozen: 1e9 });
  game.mana = 100;
  assert.ok(cast(game, 'meteor', game.enemies[0].x, game.enemies[0].y));
  run(game, 3);
  assert.ok(game.enemies[0].hp < 1e9 - POWERS.meteor.dmg - 20);
  game.built[PLOT].hp = 10;
  Object.assign(game.walls[1], { hp: 0 });
  const wall = SLOTS[1];
  for (const [x, y] of [[SLOTS[PLOT].x, SLOTS[PLOT].y], [wall.x, wall.y]]) { game.mana = 100; assert.ok(cast(game, 'blessing', x, y)); run(game, 0.3); }
  assert.ok(game.built[PLOT].hp >= 40);
  assert.equal(game.walls[1].hp, WALL.hp[0] * 0.4);
});

test('the Last stand saves the core once', () => {
  const game = createGame(1, { tech: allOpen({ stand: 1 }) });
  game.wave = 12; // enough of them to reach the core, whatever the first waves are
  for (const w of game.walls) w.hp = 0;
  startWave(game);
  let stood = 0;
  for (let t = 0; t < 400 / STEP && game.phase === 'fight'; t++) { step(game); stood += game.events.filter((e) => e.type === 'stand').length; if (t % 30 === 0) game.coreHp = Math.min(game.coreHp, 2); if (stood) for (const e of game.enemies) e.hp = 1e6; }
  assert.deepEqual([stood, game.phase], [1, 'lost']);
});

test('a battle takes two spells and five towers along, and every building', () => {
  const p = { ...readProgress(null), souls: 1e5 };
  assert.deepEqual(p.kit, { powers: ['smite', 'meteor'], towers: ['bolt', 'cannon', 'frost', 'barracks'], walls: ['archers'], buildings: ['mine', 'forge', 'mason'] });
  p.stars[3] = 1;
  for (const id of ['freeze', 'beam']) assert.ok(learn(p, id));
  assert.deepEqual([p.kit.powers.length, p.kit.towers.includes('beam')], [2, true]); // the fifth place went to the first new one
  assert.equal(pack(p, 'hook'), false);
  assert.ok(pack(p, 'bolt') && pack(p, 'hook') && pack(p, 'smite') && pack(p, 'freeze'));
  assert.equal(pack(p, 'blessing'), false); // not researched
  assert.deepEqual(readProgress(JSON.stringify(p)).kit, p.kit);
  assert.deepEqual(readProgress(JSON.stringify({ ...p, kit: { powers: ['smite', 'smite', 'hook', 'freeze', 'meteor'], towers: 'x' } })).kit.powers, ['smite', 'freeze']);

  const game = createGame(1, { tech: techOf(p), kit: Object.values(p.kit).flat() });
  game.gold = 9999;
  assert.equal(build(game, TOWER, 'bolt'), false);
  assert.ok(build(game, TOWER, 'beam') && build(game, PLOT, 'mine'));
  startWave(game);
  game.mana = 100;
  assert.equal(cast(game, 'smite', 100, 100), false);
  assert.ok(cast(game, 'freeze', 100, 100));

  assert.ok(learn(p, 'lookout') && p.kit.buildings.includes('lookout'));
  assert.ok(KIT.buildings.all.length <= KIT.buildings.max); // nothing to choose
  for (const id of [...p.kit.towers]) pack(p, id);
  assert.equal(p.kit.towers.length, 1); // one tower always stays
  forget(p);
  assert.ok(p.kit.towers.length === 5 && !p.kit.towers.includes('beam') && !p.kit.powers.includes('freeze'));
});

test('souls spent on what the game no longer has come back, and its places in the kit are filled', () => {
  const kept = { tech: { 'bolt+': 2, storm: 1, freeze: 1 }, stars: { 1: 3, 2: 1 }, souls: 9000 };
  const old = { ...kept, tech: { ...kept.tech, gale: 1, tempest: 1, drum: 1, 'gale+': 5, fury: 1, hedge: 1 }, kit: { powers: ['fury', 'freeze'], towers: ['gale', 'bolt', 'drum'], buildings: ['treasury', 'market', 'mine'] } };
  const [p, plain] = [old, kept].map((o) => readProgress(JSON.stringify(o)));
  assert.deepEqual([p.tech, left(p)], [plain.tech, left(plain)]);
  assert.deepEqual(p.kit, { powers: ['freeze', 'smite'], towers: ['bolt', 'cannon', 'frost', 'barracks'], walls: ['archers'], buildings: ['mine', 'forge', 'mason', 'tavern'] });
  const chosen = { powers: ['freeze'], towers: ['cannon'], walls: ['archers'], buildings: ['mine'] }; // nothing of it is gone: towers and spells stay as they were packed
  assert.deepEqual(readProgress(JSON.stringify({ ...kept, kit: chosen })).kit, { ...chosen, buildings: ['mine', 'forge', 'mason', 'tavern'] });
});

test('a battle with things the game no longer has goes on without them, and their gold comes back', () => {
  const game = createGame(1, { tech: allOpen(), kit: ['fury', 'smite', 'gale', 'treasury', 'mine'] });
  assert.equal(clearOut(createGame(1)), false);
  game.gold = 100;
  game.built[TOWER] = { kind: 'gale', level: 4, form: 'tempest', spent: 500 };
  game.built[PLOT] = { kind: 'treasury', level: 1, spent: 90, hp: 60 };
  game.troops = [{ slot: TOWER, type: 'dog', hp: 5 }, { slot: null, type: 'knight', hp: 5 }];
  assert.ok(clearOut(game));
  assert.deepEqual([game.gold, game.built[TOWER], game.built[PLOT], game.troops.length], [690, null, null, 1]);
  assert.ok(game.kit.includes('smite') && !game.kit.includes('fury') && KIT.buildings.all.every((id) => game.kit.includes(id)));
  assert.ok(build(game, TOWER, KIT.towers.all[0])); // it had no other tower: there is always something to build
  assert.equal(clearOut(game), false);
  const beasts = createGame(1);
  beasts.gold = 1e5;
  build(beasts, TOWER, 'barracks');
  Object.assign(beasts.built[TOWER], { level: 4, form: 'beasts' });
  assert.ok(clearOut(beasts) && !beasts.built[TOWER] && !beasts.troops.length && beasts.gold === 1e5);
});

// A store like the one of the browser that holds `room` characters.
function withStorage(room, check) {
  const kept = new Map();
  globalThis.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    removeItem: (key) => { kept.delete(key); },
    setItem(key, text) {
      if ([...kept].reduce((sum, [k, t]) => sum + (k === key ? 0 : t.length), String(text).length) > room) throw new Error('full');
      kept.set(key, String(text));
    },
  };
  try { check(kept); } finally { delete globalThis.localStorage; }
}
const played = (stars) => { const p = readProgress(null); record(p, 1, stars, false); return p; };

test('what was saved before there were profiles is profile 1, and the others start empty', () => withStorage(1e6, () => {
  localStorage.setItem('hellhorde-progress', JSON.stringify(played(2)));
  assert.deepEqual(PROFILES.map((n) => peek(n) && earned(peek(n))), [2, null, null]);
  assert.equal(runKey(3), 'hellhorde-run-4-3');
}));

test('a profile goes into a file and comes back into another one, running battle and all', () => withStorage(1e6, (kept) => {
  saveProgress(played(3));
  localStorage.setItem(runKey(2), '{"wave":7}');
  assert.ok(restore(2, backup(1)));
  assert.deepEqual(peek(2), peek(1));
  assert.equal(kept.get('hellhorde-run-4-2@2'), '{"wave":7}');
  erase(1);
  assert.deepEqual(PROFILES.map((n) => peek(n) && earned(peek(n))), [null, 3, null]);
}));

test('loading replaces all of a profile, and only what belongs to one', () => withStorage(1e6, (kept) => {
  saveProgress(played(1));
  const file = JSON.parse(backup(1));
  file.saves.other = '1';
  localStorage.setItem('hellhorde-won', '4'); // would give stars that the file does not have
  localStorage.setItem(runKey(2), '{"wave":7}');
  assert.ok(restore(1, JSON.stringify(file)));
  assert.deepEqual([...kept.keys()], ['hellhorde-progress']);
  assert.equal(earned(peek(1)), 1);
}));

test('a file that is no profile, or does not fit, changes nothing', () => {
  let file;
  withStorage(1e6, () => { saveProgress(played(3)); localStorage.setItem(runKey(1), JSON.stringify('x'.repeat(2000))); file = backup(1); });
  withStorage(1500, (kept) => {
    saveProgress(played(1));
    const before = new Map(kept); // the order of the keys does not matter
    for (const text of ['', 'null', '[]', '{}', '{"hellhorde":1}', '{"hellhorde":1,"saves":{"other":"1"}}', '{"hellhorde":2,"saves":{"hellhorde-progress":"{}"}}', '{"hellhorde":1,"saves":{"hellhorde-progress":"{oops"}}', file]) {
      assert.equal(restore(1, text), false, text.slice(0, 60));
      assert.deepEqual(kept, before);
    }
  });
});

test('a backup shows its stars and souls, and a profile knows when it was saved', () => withStorage(1e6, () => {
  assert.equal(savedAt(1), null);
  saveProgress(played(3));
  assert.ok(savedAt(1) > 0);
  assert.deepEqual(glance(backup(1)), peek(1));
  assert.equal(earned(glance('{oops')), 0);
}));
