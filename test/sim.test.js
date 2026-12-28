import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGES, CORE, ENEMIES, GUARD, KINDS, LAST_WAVE, MANA, OUTPOSTS, PITS, PORTALS, POWERS, ROADS, ROCKS, SECTIONS, SLOTS, WALL, HOUSES, cliffs, highGround, nextDoor, onBridge, outside, slotsOf, waveGroups } from '../js/data.js';
import {
  STEP, createGame, step, startWave, earlyBonus, enemiesLeft, build, upgrade, sell, sellValue, repair, repairAll, repairCost, repairPlan,
  price, income, maxHp, chooseBridge, previewRoute, upgradeWall, wallPrice, cast, rally,
} from '../js/sim.js';
import { MAPS } from '../js/maps.js';

const [TOWER] = slotsOf('tower');
const [WALLSLOT] = slotsOf('wall');
const TRAP = slotsOf('trap')[4];
const [PLOT, PLOT2] = slotsOf('plot');
const [, GATE, GATE2] = PORTALS; // far from anything that shoots
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Works on finished waves too: the wave under test holds only what `spots` lists, as [type, x, y].
function fight(spots, setup = () => {}) {
  const game = createGame(1);
  game.gold = 5000;
  setup(game);
  startWave(game);
  game.queue = [];
  game.enemies = spots.map(([type, x, y, hp = 1e9]) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, bridge: 0, over: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, hurt: 0, aim: 0, striking: false, left: Infinity }));
  return game;
}
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const wreck = (game) => { for (const w of game.walls) w.hp = 0; };

test('the plan of the town is sound: nothing sits on a road block', () => {
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
  }
});

test('enemies take the short bridge, and another one when it is stacked with towers', () => {
  const game = createGame(1);
  const [gate] = PORTALS;
  const open = chooseBridge(game, 'imp', gate);
  assert.equal(open, 0);
  game.gold = 1e6;
  for (const slot of slotsOf('tower').filter((t) => gap(SLOTS[t], BRIDGES[open]) < 220)) for (let k = build(game, slot, 'bolt'); k; k = upgrade(game, slot, 'storm'));
  assert.notEqual(chooseBridge(game, 'raider', gate), open);
});

test('the shown route is the one enemies plan: from the gate, over the chosen bridge, up to the wall', () => {
  const game = createGame(1);
  for (const gate of PORTALS) {
    const route = previewRoute(game, 'imp', gate);
    const bridge = BRIDGES[chooseBridge(game, 'imp', gate)];
    assert.ok(Math.hypot(route[0].x - gate.x, route[0].y - gate.y) < 6);
    assert.ok(route.some((p) => Math.abs(p.x - bridge.x) < 4 && Math.abs(p.y - bridge.y) < bridge.wide));
    assert.ok(Math.abs(outside(route.at(-1).x, route.at(-1).y)) < 30);
  }
});

test('every gate has a way over every bridge, and nobody counts as across before crossing one', () => {
  const quiet = createGame(1);
  for (const gate of PORTALS) {
    BRIDGES.forEach((bridge, b) => {
      const route = previewRoute(quiet, 'imp', gate, b);
      assert.ok(route.some((p) => gap(p, bridge) < 6) && Math.abs(outside(route.at(-1).x, route.at(-1).y)) < 30, `no way from ${gate.x},${gate.y} over bridge ${b}`);
    });
  }
  const game = createGame(2);
  startWave(game);
  const crossed = new Set();
  run(game, 45, (g) => {
    for (const e of g.enemies) {
      if (BRIDGES.some((b) => Math.abs(e.x - b.x) <= b.long && Math.abs(e.y - b.y) <= b.wide + 1)) crossed.add(e);
      assert.ok(!e.over || crossed.has(e), `across at ${Math.round(e.x)},${Math.round(e.y)} without a bridge`);
    }
  });
  assert.ok(crossed.size > 30);
});

test('the same seed gives the same game', () => {
  const [a, b] = [1, 1].map((seed) => { const g = createGame(seed); build(g, TOWER, 'bolt'); startWave(g); run(g, 30); return g; });
  assert.deepEqual(a, b);
  assert.ok(a.kills > 0);
});

test('a horde goes around boulders and pits, and spreads out instead of stacking', () => {
  const game = createGame(3);
  game.wave = 6;
  startWave(game);
  run(game, 20, (g) => {
    for (const e of g.enemies) {
      assert.ok(e.y >= cliffs(e.x)[0] - 4, `${e.type} walked up the cliff`);
      assert.ok(![...ROCKS, ...PITS].some(([x, y, rx, ry]) => ((e.x - x) / rx) ** 2 + ((e.y - y) / ry) ** 2 < 0.4), `${e.type} is inside a boulder or over a pit`);
    }
  });
  const near = game.enemies.map((e) => Math.min(...game.enemies.filter((o) => o !== e).map((o) => Math.hypot(e.x - o.x, e.y - o.y))));
  assert.ok(near.length > 100);
  assert.ok(near.reduce((a, b) => a + b) / near.length > 1.5, 'enemies stand inside one another');
});

test('the horde keeps to its roads, however many towers stand by them', () => {
  const game = createGame(1);
  game.gold = 1e6;
  for (const slot of slotsOf('tower')) for (let k = build(game, slot, 'bolt'); k; k = upgrade(game, slot, 'storm'));
  const hilly = (list) => list.filter((p) => outside(p.x, p.y) > 26 && highGround(p.x, p.y) > 0).length;
  for (const gate of PORTALS) BRIDGES.forEach((_, b) => assert.equal(hilly(previewRoute(game, 'imp', gate, b)), 0, `from ${gate.x},${gate.y} over bridge ${b} the way leads over a hill`));
  const horde = createGame(3);
  horde.wave = 6;
  startWave(horde);
  let [off, all] = [0, 0];
  run(horde, 30, (g) => { off += hilly(g.enemies); all += g.enemies.length; });
  assert.ok(off < all * 0.03, `${off} of ${all} off the roads`);
});

test('a devil thrown back over the rift, behind many towers, finds its way across again', () => { // two of them once stood on the road for good
  const [far] = [BRIDGES[3]];
  const game = fight([['imp', far.x - 40, far.y + 12], ['imp', far.x - 70, far.y + 26]], (g) => { g.gold = 1e6; for (const slot of slotsOf('tower')) build(g, slot, 'frost'); });
  for (const e of game.enemies) Object.assign(e, { bridge: 3, over: true });
  run(game, 40);
  for (const e of game.enemies) assert.ok(e.x > far.x + far.long, `still at ${Math.round(e.x)},${Math.round(e.y)}`);
});

test('high ground is slow going, and an outpost stands out of reach', () => {
  const spots = [ROADS[0][5], { x: 580, y: 376 }]; // on the northern road, and on a hill
  const game = fight(spots.map(({ x, y }) => ['imp', x, y]));
  assert.deepEqual(spots.map(({ x, y }) => highGround(x, y) > 0), [false, true]);
  run(game, 1);
  const [road, hill] = game.enemies.map((e, i) => gap(e, spots[i]));
  assert.ok(hill < road * 0.7 && hill > road * 0.4, `${hill} on the hill, ${road} on the road`);
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 8, `${o.x},${o.y} is not on high ground`);
});

test('a guard finishes off a straggler at any section, but archers replace it', () => {
  SECTIONS.forEach(({ x, y }, i) => {
    const game = fight([['imp', x - 14, y, 10]]);
    run(game, 6);
    assert.equal(game.walls[i].hp > 0 && game.kills, 1, `section ${i}`);
  });
  const game = fight([['imp', SECTIONS[3].x - 14, SECTIONS[3].y]], (g) => build(g, slotsOf('wall')[3], 'archers'));
  let volleys = 0;
  run(game, 3, (g) => { volleys += g.events.filter((e) => e.type === 'volley' && e.x === SECTIONS[3].x && e.at.length === 1).length; });
  assert.equal(volleys, 0);
});

test('money: no debts, no profit from selling, prices follow the forge', () => {
  const game = createGame(1);
  game.gold = 60;
  assert.ok(!build(game, TOWER, 'mine') && !build(game, PLOT, 'bolt') && !build(game, TOWER, 'cannon'));
  assert.ok(build(game, TOWER, 'bolt'));
  assert.equal(game.gold, 0);
  assert.ok(!upgrade(game, TOWER) && !build(game, TOWER, 'frost') && !upgradeWall(game, 0));
  assert.ok(sellValue(game, game.built[TOWER]) < 60);
  assert.ok(sell(game, TOWER) && !game.built[TOWER]);
  game.gold = 1000;
  const [tower, archers, tar] = ['cannon', 'archers', 'tar'].map((k) => price(game, k));
  build(game, PLOT, 'forge');
  assert.ok(price(game, 'cannon') < tower && price(game, 'archers') < archers);
  assert.equal(price(game, 'tar'), tar);
  assert.equal(price(game, 'bolt', 3), null);
});

test('buildings pay by their health', () => {
  const game = createGame(1);
  game.gold = 1000;
  build(game, PLOT, 'mine');
  const full = income(game);
  assert.equal(full.town, KINDS.mine.steps[0].pay);
  game.built[PLOT].hp /= 2;
  assert.equal(income(game).town, KINDS.mine.steps[0].pay / 2);
  build(game, PLOT2, 'treasury');
  assert.equal(income(game).interest, KINDS.treasury.steps[0].cap);
});

test('walls hold the horde back, get upgraded, and break', () => {
  const { x, y } = SECTIONS[2];
  const game = fight([['brute', x - 16, y]]);
  assert.equal(game.walls[2].hp, WALL.hp[0]);
  run(game, 5);
  assert.ok(game.enemies[0].x < x + 4, 'it walked through a standing wall');
  const hit = game.walls.findIndex((w) => w.hp < WALL.hp[0]);
  assert.ok(hit >= 0);
  const breaches = [];
  run(game, 40, (g) => breaches.push(...g.events.filter((e) => e.type === 'breach')));
  assert.equal(breaches.length, 1);
  assert.ok(game.enemies[0].x > x + 8, 'it did not use the breach');

  const calm = createGame(1);
  calm.gold = 1000;
  assert.ok(upgradeWall(calm, 0));
  assert.deepEqual(calm.walls[0], { level: 2, hp: WALL.hp[1] });
  calm.walls[1].hp = 0;
  assert.ok(!upgradeWall(calm, 1), 'a breached section has to be repaired first');
  assert.equal(repairCost(calm, 'wall1'), WALL.repair[0]);
  assert.ok(repair(calm, 'wall1') && upgradeWall(calm, 1) && upgradeWall(calm, 1));
  assert.equal(wallPrice(calm, 1), null);
});

test('intruders smash the buildings first, then the core, and the game ends', () => {
  const game = fight([['brute', SECTIONS[4].x + 2, SECTIONS[4].y - 2], ['brute', SECTIONS[1].x + 8, SECTIONS[1].y + 9]], (g) => { wreck(g); build(g, PLOT, 'mine'); build(g, PLOT2, 'forge'); });
  let last;
  run(game, 200, (g) => {
    if (g.built[PLOT] || g.built[PLOT2]) assert.equal(g.coreHp, CORE.hp);
    last = g.events.find((e) => e.type === 'ruin') ?? last;
  });
  assert.ok(last);
  assert.equal(game.phase, 'lost');
});

test('raiders run for the most valuable building', () => {
  const game = fight([['raider', SECTIONS[4].x + 2, SECTIONS[4].y - 2]], (g) => { wreck(g); build(g, PLOT, 'mine'); build(g, PLOT2, 'mine'); upgrade(g, PLOT); });
  run(game, 40, (g) => { if (!g.built[PLOT]) g.phase = 'done'; });
  assert.equal(game.phase, 'done');
  assert.equal(game.built[PLOT2].hp, maxHp(game.built[PLOT2]));
});

test('every arm does its job', () => {
  const { x, y } = SLOTS[TOWER];
  const row = (n) => Array.from({ length: n }, (_, i) => ['imp', x - 40 - i * 4, y]);
  const hurtBy = (kind, slot = TOWER, spots = row(8)) => {
    const game = fight(spots, (g) => build(g, slot, kind));
    run(game, 1.2);
    return game.enemies.filter((e) => e.hp < 1e9);
  };
  assert.ok(hurtBy('bolt').length >= 2, 'a bolt goes through several');
  assert.ok(hurtBy('cannon').length >= 4, 'a shell hits a crowd');
  assert.ok(hurtBy('frost').every((e) => e.slowLeft > 0));
  const w = SLOTS[WALLSLOT];
  assert.ok(hurtBy('archers', WALLSLOT, Array.from({ length: 8 }, (_, i) => ['imp', w.x - 30, w.y + 5 + i * 5])).length >= 2);
});

test('after level 3 comes a choice of two forms, made once, and a last level that masters it', () => {
  const game = createGame(1);
  game.gold = 5000;
  build(game, TOWER, 'bolt');
  assert.ok(upgrade(game, TOWER, 'storm') && upgrade(game, TOWER, 'storm'));
  assert.equal(game.built[TOWER].form, undefined, 'level 3 has no form yet');
  const { gold } = game;
  assert.ok(!upgrade(game, TOWER) && !upgrade(game, TOWER, 'quake') && !upgrade(game, TOWER, 'constructor'));
  assert.equal(game.gold, gold);
  assert.ok(upgrade(game, TOWER, 'impaler') && upgrade(game, TOWER, 'storm'));
  assert.deepEqual([game.built[TOWER].form, game.built[TOWER].level], ['impaler', 5]);
  assert.ok(!upgrade(game, TOWER) && price(game, 'bolt', 5, 'impaler') === null);
});

// A tower raised to a form, against what `spots` lists.
function versus(kind, form, level, spots, seconds) {
  const slot = KINDS[kind].place === 'wall' ? WALLSLOT : TOWER;
  const { x, y } = SLOTS[slot];
  const game = fight(spots.map(([type, dx, dy, hp]) => [type, x + dx, y + dy, hp]), (g) => { build(g, slot, kind); while (g.built[slot].level < level) upgrade(g, slot, form); });
  const all = [...game.enemies];
  const lost = () => all.map((e) => e.maxHp - e.hp);
  if (seconds) run(game, seconds);
  return { game, all, lost };
}

test('every form does something the plain tower can not', () => {
  const crowdOf = (n, type = 'imp', hp) => Array.from({ length: n }, (_, i) => [type, -40 - (i % 6) * 4, Math.floor(i / 6) * 4 - 6, hp]);

  const wide = versus('bolt', 'storm', 4, [['imp', -40, 0]]).game;
  step(wide);
  assert.equal(wide.shots.length, 3);

  const [brute, imp] = ['brute', 'imp'].map((type) => versus('bolt', 'impaler', 4, [[type, -40, 0]], 0.6).lost()[0]);
  assert.deepEqual([brute, imp], [KINDS.bolt.forms.impaler.steps[0].dmg, brute], 'an Impaler ignores armor');

  const shaken = versus('cannon', 'quake', 4, [...crowdOf(6), ['boss', -46, 0]], 0.5).all;
  assert.ok(shaken.slice(0, 6).some((e) => e.stun > 0) && !(shaken[6].stun > 0), 'Hell Kings stay on their feet');

  const fire = versus('cannon', 'hellfire', 4, crowdOf(6), 0.6);
  const before = fire.lost();
  assert.ok(fire.game.fires.length > 0);
  run(fire.game, 0.6); // the next shell is still being loaded
  assert.ok(fire.lost().some((l, i) => l > before[i]), 'the ground keeps burning');

  const cold = versus('frost', 'blizzard', 4, [['imp', -40, 0], ['imp', 30, 30], ['imp', -20, -40]], 0.2).all;
  assert.ok(cold.every((e) => e.slowLeft > 0), 'a Blizzard reaches all around');
  assert.ok(versus('frost', 'blizzard', 5, crowdOf(6), 8.2).all.every((e) => e.frozen > 0), 'and freezes when mastered');
  const gusts = (level) => { const { game } = versus('frost', 'blizzard', level, crowdOf(6, 'brute', 1e6)); const holds = []; for (let i = 0; i < 8.2 / STEP; i++) { step(game); holds.push(...game.events.filter((e) => e.type === 'gust').map((e) => e.hold)); } return holds; };
  assert.deepEqual([gusts(4), gusts(5)].map((all) => all.filter(Boolean)), [[], [2]], 'its frost is drawn for as long as it holds, and only when mastered');

  const glass = versus('frost', 'shatter', 5, [['imp', -40, 0], ['imp', -44, 0]], 0.6);
  const [a, b] = glass.all;
  assert.ok(a.brittleLeft > 0 && b.brittleLeft > 0);
  a.hp = 1; // the next hit kills it, and its shards hurt the other one
  const whole = b.hp;
  run(glass.game, 1.3);
  assert.ok(whole - b.hp > a.maxHp * 0.12, 'the brittle burst when they die');

  const aimed = versus('archers', 'marksmen', 5, [['brute', -30, 0], ...crowdOf(12, 'imp', 1e6), ['brute', -30, 10, 1e9]], 0.1).all;
  assert.ok(aimed[0].hp < 1e9 && aimed[13].hp < 1e9, 'Marksmen pick the toughest');
  assert.equal(versus('archers', 'marksmen', 5, [['brute', -30, 0, 120]], 0.1).game.kills, 1, 'and finish off the wounded');

  const lit = versus('archers', 'torch', 5, [['imp', -30, 0], ['imp', -32, 0]], 0.1);
  lit.all[1].burnLeft = 0;
  lit.all[0].hp = 0.1;
  run(lit.game, 0.5);
  assert.ok(lit.all[1].burnLeft > 0, 'fire jumps from the dead');
});

test('nobody is stunned twice within three seconds', () => {
  const { game, all } = versus('cannon', 'quake', 5, [['brute', -60, 0]]);
  let down = 0;
  run(game, 12, () => { if (all[0].stun > 0) down += STEP; });
  assert.ok(down > 1.4 && down < 5, `down for ${down} of 12 seconds`);
});

test('armor, hounds and the boss shrug off the wrong weapon', () => {
  assert.ok(ENEMIES.brute.takes.bolt < 0.5 && ENEMIES.hound.takes.cannon < 0.5);
  const { x, y } = SLOTS[TOWER];
  const lost = (type) => { const g = fight([[type, x - 40, y]], (s) => build(s, TOWER, 'bolt')); run(g, 0.6); return 1e9 - g.enemies[0].hp; };
  assert.ok(Math.abs(lost('brute') / lost('imp') - ENEMIES.brute.takes.bolt) < 0.01);
});

test('tar slows, spikes kill until the pit is full, and both are ready again next wave', () => {
  const { x, y } = SLOTS[TRAP];
  const crossed = (kind) => { const g = fight([['imp', x - 14, y]], (s) => kind && build(s, TRAP, kind)); g.enemies[0].over = true; run(g, 0.8); return g.enemies[0]?.x; };
  assert.ok(crossed('tar') < crossed(null) - 2);
  assert.equal(crossed('spikes'), undefined);

  const game = fight(Array.from({ length: 60 }, (_, i) => ['imp', x - 8 + (i % 8) * 2, y - 6 + Math.floor(i / 8) * 2]), (g) => build(g, TRAP, 'spikes'));
  for (const e of game.enemies) e.over = true;
  run(game, 3);
  assert.equal(game.kills, KINDS.spikes.steps[0].room);
  Object.assign(game, { phase: 'build', enemies: [], wave: 2 });
  startWave(game);
  assert.equal(game.built[TRAP].full, 0);
});

// Raises what stands on a slot to a level of a form.
const raise = (game, slot, kind, level, form) => { build(game, slot, kind); while (game.built[slot].level < level) assert.ok(upgrade(game, slot, form)); };

test('every form of a trap does something the plain trap can not', () => {
  const { x, y } = SLOTS[TRAP];
  const over = (form, level, spots) => {
    const game = fight(spots.map(([type, dx, hp]) => [type, x + dx, y, hp]), (g) => raise(g, TRAP, KINDS.tar.forms[form] ? 'tar' : 'spikes', level, form));
    for (const e of game.enemies) e.over = true;
    return game;
  };
  const pitch = over('pitch', 4, [['imp', 0]]);
  run(pitch, 1);
  const [lit] = pitch.enemies;
  const { burn } = KINDS.tar.forms.pitch.steps[0];
  assert.ok(Math.abs(1e9 - lit.hp - burn) <= burn / 4, `burned for ${1e9 - lit.hp} in a second, not ${burn}`);
  assert.ok(lit.burnLeft > 0);

  const held = over('grasp', 4, [['imp', 0], ['boss', 4]]);
  run(held, 1);
  assert.ok(Math.abs(held.enemies[0].x - x) < 3 && held.enemies[0].stun > 0 && !(held.enemies[1].stun > 0), 'hands hold all but Hell Kings');

  const maw = over('maw', 4, [['imp', 0]]);
  maw.built[TRAP].full = KINDS.spikes.forms.maw.steps[0].room;
  run(maw, 0.5);
  assert.equal(maw.kills, 1, 'a full maw makes room again');

  const grave = over('grave', 4, [['brute', 0], ['boss', 2]]);
  const [, king] = grave.enemies;
  run(grave, 2);
  assert.equal(grave.built[TRAP].full, 1);
  assert.equal(Math.round(king.hp / 1e6), 900, 'it wounds a Hell King once');
});

test('every form of a building does something the plain building can not', () => {
  const town = (kind, form, level) => { const g = createGame(1); g.gold = 1e5; raise(g, PLOT, kind, level, form); return g; };
  assert.ok(income(town('mine', 'vein', 4)).town > income(town('mine', undefined, 3)).town);
  assert.ok(income(town('treasury', 'vault', 4)).interest > income(town('treasury', undefined, 3)).interest);
  assert.ok(price(town('forge', 'guild', 4), 'bolt') < price(town('forge', undefined, 3), 'bolt'));

  const gain = (kind, form, health = 1) => { // mana, gold for a kill and damage of a Bolt over half a second
    const { x, y } = SLOTS[TOWER];
    const g = fight([['imp', x - 40, y], ['imp', GATE.x, GATE.y, 1]], (s) => { raise(s, PLOT, kind, form ? 4 : 3, form); s.built[PLOT].hp *= health; build(s, TOWER, 'bolt'); });
    const { mana, gold } = g;
    g.enemies[1].burn = 100;
    g.enemies[1].burnLeft = 1;
    run(g, 0.5);
    return { mana: g.mana - mana, gold: g.gold - gold, dmg: 1e9 - g.enemies[0].hp };
  };
  const plain = gain('mine');
  assert.ok(plain.gold > 0 && plain.dmg > 0);
  assert.ok(Math.abs(gain('mine', 'well').mana - plain.mana - KINDS.mine.forms.well.steps[0].mana / 2) < 0.05);
  assert.ok(Math.abs(gain('mine', 'well', 0.5).mana - plain.mana - KINDS.mine.forms.well.steps[0].mana / 4) < 0.05, 'a damaged building gives less');
  assert.ok(Math.abs(gain('treasury', 'bounty').gold / plain.gold - 1.2) < 1e-6);
  assert.ok(Math.abs(gain('forge', 'war').dmg / plain.dmg - 1.1) < 1e-6);
});

test('powers cost mana, land where they are called, and mana comes back', () => {
  const game = fight([['imp', GATE.x, GATE.y], ['imp', GATE2.x, GATE2.y], ['brute', GATE.x + 4, GATE.y - 2]]);
  assert.ok(cast(game, 'freeze', GATE.x, GATE.y));
  assert.equal(game.mana, MANA.start - POWERS.freeze.mana);
  assert.ok(!cast(game, 'meteor', GATE.x, GATE.y), 'not enough mana');
  run(game, 0.3);
  const [a, far, b] = game.enemies;
  assert.ok(a.frozen > 0 && b.frozen > 0 && !(far.frozen > 0));
  const { x } = a;
  run(game, 1);
  assert.equal(a.x, x);
  run(game, 60);
  assert.ok(game.mana > 90);
  const target = game.enemies[1];
  cast(game, 'meteor', target.x, target.y);
  run(game, 1, (g) => { if (target.hp < 1e9) g.phase = 'done'; });
  assert.equal(game.phase, 'done');
  assert.ok(!cast(createGame(1), 'smite', 10, 10), 'only during a fight');
});

test('calling a wave early pays a bonus and stacks the hordes', () => {
  const game = createGame(1);
  startWave(game);
  assert.equal(earlyBonus(game), null);
  assert.equal(enemiesLeft(game), waveGroups(1)[0].count);
  while (game.queue.length) step(game);
  const [gold, bonus] = [game.gold, earlyBonus(game)];
  assert.ok(bonus > 0 && startWave(game));
  assert.equal(game.wave, 2);
  assert.equal(game.gold, gold + game.payout.total);
  assert.ok(game.enemies.length && game.queue.length);
});

test('repair all fixes what the gold covers, walls first', () => {
  const game = createGame(1);
  game.gold = 1000;
  build(game, PLOT, 'mine');
  game.built[PLOT].hp = 10;
  game.walls[2].hp = 0;
  game.coreHp = 40;
  const plan = repairPlan(game);
  assert.deepEqual(plan.parts, ['wall2', PLOT, 'core']);
  game.gold = repairCost(game, 'wall2') + 1;
  assert.deepEqual([repairPlan(game).parts, repairPlan(game).left], [['wall2'], 2]);
  game.gold = 1000;
  repairAll(game);
  assert.equal(game.gold, 1000 - plan.cost);
  assert.ok(!repairPlan(game).parts.length && game.coreHp === CORE.hp && game.walls[2].hp === WALL.hp[0]);
});

test('clearing a wave pays out, and clearing the last one wins', () => {
  const game = createGame(1);
  startWave(game);
  Object.assign(game, { queue: [], enemies: [] });
  const before = game.gold;
  step(game);
  assert.deepEqual([game.phase, game.wave, game.gold], ['build', 2, before + game.payout.total]);
  game.wave = LAST_WAVE;
  startWave(game);
  Object.assign(game, { queue: [], enemies: [] });
  step(game);
  assert.equal(game.phase, 'won');
});

test('a run between waves survives being saved and loaded', () => {
  const game = createGame(5);
  build(game, TOWER, 'bolt');
  startWave(game);
  run(game, 150);
  assert.equal(game.phase, 'build');
  const copy = JSON.parse(JSON.stringify(game));
  for (const g of [game, copy]) { startWave(g); run(g, 10); }
  assert.deepEqual(JSON.parse(JSON.stringify(game)), JSON.parse(JSON.stringify(copy)));
});

test('nobody is left behind: every wave ends', () => {
  for (const wave of [1, 5, 8, 11]) {
    const game = createGame(wave);
    game.wave = wave;
    startWave(game);
    for (const e of game.queue) e.count = Math.min(e.count, 40);
    for (const w of game.walls) w.hp = 1e5;
    run(game, 60);
    for (const e of game.enemies) assert.ok(outside(e.x, e.y) < 40, `${e.type} is still at ${Math.round(e.x)},${Math.round(e.y)} in wave ${wave}`);
  }
});

// ---------- gale, soul beam, market and masons ----------

// A spot near a ravine or the rift where a gale from this tower throws an imp over the edge, found by trying.
function overTheEdge(kind, form, level, type) {
  for (const slot of slotsOf('tower')) {
    const { x, y } = SLOTS[slot];
    for (let k = 0; k < 24; k++) {
      const [ex, ey] = [x + Math.cos(k / 3.82) * 45, y + Math.sin(k / 3.82) * 45];
      const game = fight([[type, ex, ey]], (g) => raise(g, slot, kind, level, form));
      let fell = false;
      run(game, 0.5, () => { fell ||= game.events.some((e) => e.type === 'fall'); });
      if (fell) return game;
    }
  }
  return null;
}

test('a gale throws devils over the edge, a Tempest Brutes too, and nothing moves a Hell King', () => {
  assert.equal(overTheEdge('gale', undefined, 3, 'imp')?.kills, 1);
  assert.equal(overTheEdge('gale', 'tempest', 5, 'brute')?.kills, 1);
  assert.equal(overTheEdge('gale', 'tempest', 5, 'boss'), null);
});

test('a whirlwind drags a crowd together', () => {
  const spread = ({ all }) => { const mid = all.reduce((s, e) => s + e.y, 0) / all.length; return all.reduce((s, e) => s + Math.abs(e.y - mid), 0); };
  const spots = [-24, -16, -8, 0, 8, 16, 24].map((dy) => ['imp', -40, dy]);
  const [pulled, free] = [versus('gale', 'whirl', 4, spots, 1), versus('frost', undefined, 1, spots, 1)];
  assert.ok(spread(pulled) < spread(free) * 0.7, `${spread(pulled)} against ${spread(free)}`);
  assert.ok(pulled.lost().every((l) => l > 0));
});

test('a soul beam picks the toughest and burns hotter; its forms split it or feed it', () => {
  const plain = versus('beam', undefined, 3, [['imp', -40, 0, 1e6], ['boss', -44, 0]], 1);
  assert.ok(plain.lost()[1] > 80 && plain.lost()[0] <= 3 * GUARD.dmg, 'only guards shoot at the imp');
  const first = plain.lost()[1];
  run(plain.game, 3);
  const later = plain.lost()[1];
  run(plain.game, 1);
  assert.ok(plain.lost()[1] - later > first * 1.8, 'hotter after four seconds');

  const split = versus('beam', 'prism', 4, [['imp', -40, 0], ['imp', -44, 6], ['imp', -40, -6], ['imp', -46, 0]], 0.3);
  assert.equal(split.lost().filter((l) => l > 0).length, 3);

  const fed = versus('beam', 'eater', 4, [['imp', -40, 0, 5], ['boss', -60, 0]]);
  fed.all[1].hp = 1; // the imp counts as the toughest
  fed.all[1].maxHp = 1;
  run(fed.game, 1);
  assert.ok(fed.game.kills > 0);
  assert.ok(fed.game.built[TOWER].fed > 0, 'every kill makes a Soul eater stronger');
});

test('a Market lifts the plots next to it, only the best one counts, and a Soul trader buys mana', () => {
  const plots = slotsOf('plot');
  const mine = plots.find((p) => plots.filter((o) => nextDoor(p, o)).length >= 2);
  const [near, near2] = plots.filter((o) => nextDoor(mine, o));
  const far = plots.find((o) => o !== mine && !nextDoor(mine, o));
  const town = (...works) => { const g = createGame(1); g.gold = 1e5; g.mana = 0; for (const w of works) raise(g, ...w); return income(g).town; };
  const { pay } = KINDS.mine.steps[0];
  const [one, , three] = KINDS.market.steps;
  assert.equal(town([mine, 'mine', 1], [far, 'market', 1]), pay + one.pay);
  assert.equal(town([mine, 'mine', 1], [near, 'market', 3]), Math.round(pay * (1 + three.share)) + three.pay);
  const both = [[near, 'market', 3], [near2, 'market', 1]];
  assert.equal(town([mine, 'mine', 1], ...both) - town(...both), Math.round(pay * (1 + three.share)));

  const g = createGame(1);
  g.gold = 1e5;
  raise(g, near, 'market', 4, 'trader');
  g.mana = 0;
  const poor = income(g).town;
  g.mana = 50;
  assert.equal(income(g).town - poor, Math.round(50 * KINDS.market.forms.trader.steps[0].buys));
});

test('Masons mend the worst wall, Wall raisers rebuild a fallen one, and Spiked walls hurt attackers', () => {
  const works = (level, form, spots = [['imp', GATE.x, GATE.y]]) => fight(spots, (g) => raise(g, PLOT, 'mason', level, form));
  const mended = works(1);
  mended.walls[2].hp = 50;
  run(mended, 1);
  assert.ok(Math.abs(mended.walls[2].hp - 50 - KINDS.mason.steps[0].mends) < 0.5);

  const down = (form, level) => { const g = works(level, form); g.walls[2].hp = 0; run(g, 11); return g.walls[2].hp; };
  assert.equal(down(undefined, 3), 0, 'plain Masons leave a breach');
  assert.ok(down('raiser', 4) >= WALL.hp[0] * KINDS.mason.forms.raiser.steps[0].raises);

  const s = SECTIONS[2];
  const bitten = (form, level) => { const g = works(level, form, [['imp', s.x - 14, s.y]]); g.enemies[0].over = true; for (const w of g.walls) w.hp = 1e6; g.built[PLOT2] = null; run(g, 4); return 1e9 - g.enemies[0].hp; };
  assert.ok(bitten('thorn', 4) >= bitten(undefined, 3) + KINDS.mason.forms.thorn.steps[0].thorns);
});

// A Barracks at the tower spot nearest to the middle of a road, with its squad out.
const ROADSIDE = slotsOf('tower').find((t) => Math.hypot(SLOTS[t].x - SLOTS[slotsOf('claim')[1]].x, SLOTS[t].y - SLOTS[slotsOf('claim')[1]].y) < 60);
const garrison = (level, form, enemies) => {
  let post;
  const probe = createGame(1);
  probe.gold = 1e5;
  raise(probe, ROADSIDE, 'barracks', level, form);
  post = probe.built[ROADSIDE].post;
  return { post, game: fight(enemies(post), (g) => raise(g, ROADSIDE, 'barracks', level, form)) };
};

test('soldiers stand on a road, hold devils up and kill them, and more than they can hold walk on', () => {
  const { post, game } = garrison(1, undefined, ({ x, y }) => Array.from({ length: 30 }, (_, i) => ['imp', x - 14 - (i % 3) * 3, y + (i % 5) - 2, 200]));
  const { men, holds } = KINDS.barracks.steps[0];
  assert.equal(game.troops.length, men);
  assert.ok(Math.hypot(post.x - SLOTS[ROADSIDE].x, post.y - SLOTS[ROADSIDE].y) <= KINDS.barracks.steps[0].range);
  let most = 0;
  run(game, 3, (g) => { most = Math.max(most, g.enemies.filter((e) => e.held).length); });
  assert.ok(most >= holds && most <= men * holds, `held ${most}`);
  const alone = fight([['imp', post.x - 14, post.y, 200]]);
  const { game: met } = garrison(1, undefined, ({ x, y }) => [['imp', x - 14, y, 200]]);
  for (const g of [alone, met]) run(g, 3);
  assert.ok(met.enemies[0].hp < 200 && met.enemies[0].x < alone.enemies[0].x - 20);
});

test('fallen soldiers come back from their Barracks, the living heal, and a Hell King walks through them', () => {
  const { game } = garrison(1, undefined, ({ x, y }) => [['imp', -40, 0]]);
  const [t] = game.troops;
  t.hp = 0;
  t.back = 1;
  game.troops[1].hp = 5;
  run(game, 0.5);
  assert.ok(t.hp <= 0);
  run(game, 12);
  assert.equal(t.hp, KINDS.barracks.steps[0].life);
  assert.ok(Math.hypot(t.x - t.hx, t.y - t.hy) < 2, 'back at his post');
  assert.ok(game.troops[1].hp > 40);

  const { game: king } = garrison(3, undefined, ({ x, y }) => [['boss', x - 26, y]]);
  run(king, 1);
  const { left } = king.enemies[0];
  run(king, 5);
  assert.ok(king.enemies[0].left < left - 100, 'nobody stops a Hell King');
  assert.ok(king.troops.some((o) => o.hp < o.life), 'but he hits them');
});

test('a squad can be sent elsewhere within reach, and leaves when its Barracks is sold', () => {
  const { post, game } = garrison(2, undefined, () => [['imp', -40, 0]]);
  assert.ok(!rally(game, ROADSIDE, post.x + 300, post.y));
  assert.ok(!rally(game, TOWER, post.x, post.y));
  const { x, y } = SLOTS[ROADSIDE];
  const around = Array.from({ length: 16 }, (_, i) => ({ x: x + 55 * Math.cos(i * 0.3927), y: y + 55 * Math.sin(i * 0.3927) })).sort((p, q) => Math.hypot(q.x - post.x, q.y - post.y) - Math.hypot(p.x - post.x, p.y - post.y));
  const to = around.find((p) => rally(game, ROADSIDE, p.x, p.y));
  assert.ok(Math.hypot(to.x - post.x, to.y - post.y) > 30);
  run(game, 9);
  for (const t of game.troops) assert.ok(Math.hypot(t.x - to.x, t.y - to.y) < 26);
  const copy = JSON.parse(JSON.stringify(game));
  run(copy, 2);
  assert.equal(copy.troops.length, game.troops.length, 'and they outlive a save');
  sell(game, ROADSIDE);
  assert.equal(game.troops.length, 0);
});

test('a Shieldwall takes less, Demon hunters cut down Brutes', () => {
  const taken = (form) => { const { game } = garrison(4, form, ({ x, y }) => [['brute', x - 10, y]]); run(game, 2.5); return [game.troops.reduce((s, t) => s + t.life - t.hp, 0), 1e9 - game.enemies[0].hp]; };
  const [shields, hunters] = ['shields', 'hunters'].map(taken);
  assert.ok(shields[0] > 0 && hunters[0] > 0);
  assert.ok(hunters[1] > shields[1] * 1.5);
  assert.equal(KINDS.barracks.forms.shields.steps[0].armor, 0.3);
});

test('a Bone tower raises skeletons from the dead, a Colossus from many, and the plagued burst', () => {
  const { x, y } = SLOTS[ROADSIDE];
  const { post } = garrison(1, undefined, () => [['imp', -40, 0]]);
  const dying = (level, form, count) => {
    const g = fight([['imp', -40, 0], ...Array.from({ length: count }, (_, i) => ['imp', post.x + (i % 5) - 2, post.y, 0.01])], (o) => { raise(o, ROADSIDE, 'bone', level, form); });
    cast(g, 'smite', post.x, post.y);
    run(g, 1.2);
    return g;
  };
  const [one] = KINDS.bone.steps;
  assert.equal(dying(1, undefined, one.per - 1).troops.length, 0);
  const g = dying(1, undefined, one.per * 3);
  assert.ok(g.troops.length >= 2 && g.troops.length <= one.most);
  assert.ok(g.troops.every((t) => t.type === 'bones' && Math.hypot(t.x - x, t.y - y) < one.range + 20));
  run(g, one.lasts);
  assert.equal(g.troops.length, 0, 'they crumble in the end');
  assert.deepEqual(dying(4, 'colossus', 40).troops.map((t) => t.type), ['giant']);

  const plague = dying(4, 'plague', 3);
  const [t] = plague.troops;
  plague.enemies.push({ ...plague.enemies[0], x: t.x + 6, y: t.y, over: true });
  Object.assign(t, { left: 0.01, cooldown: 9 });
  run(plague, 0.1);
  assert.ok(1e9 - plague.enemies.at(-1).hp >= KINDS.bone.forms.plague.steps[0].pops);
});

test('between waves the squads stand at their posts in full health, and the skeletons are gone', () => {
  const { game } = garrison(1, undefined, () => [['imp', -40, 0, 1]]);
  game.troops[0].hp = 0;
  game.troops[0].back = 99;
  game.enemies = [];
  step(game);
  assert.equal(game.phase, 'build');
  assert.ok(game.troops.length && game.troops.every((t) => t.hp === t.life && t.x === t.hx && t.goal === null));
});

const [NORTH, MIDDLE, SOUTH] = slotsOf('claim');
const beside = (type, slot, hp) => [type, SLOTS[slot].x - 30, SLOTS[slot].y, hp];

test('hounds turn on a camp beside their road, the rest march by, and the camp gone they march on', () => {
  for (const slot of [NORTH, MIDDLE, SOUTH]) {
    const lost = (type) => { const g = fight([beside(type, slot)], (o) => build(o, slot, 'camp')); run(g, 8); return maxHp(g.built[slot]) - g.built[slot].hp; };
    assert.ok(lost('hound') > 0, `hounds leave the camp at ${slot} alone`);
    assert.equal(lost('imp'), 0);
  }
  for (const [camp, road] of [[NORTH, MIDDLE], [NORTH, SOUTH], [MIDDLE, NORTH], [MIDDLE, SOUTH], [SOUTH, NORTH], [SOUTH, MIDDLE]]) {
    const far = fight([['hound', SLOTS[road].x, SLOTS[road].y]], (g) => build(g, camp, 'camp'));
    run(far, 12);
    assert.equal(far.built[camp].hp, maxHp(far.built[camp]), `hounds at ${road} leave their road for the camp at ${camp}`);
  }

  const game = fight([beside('hound', MIDDLE)], (g) => { build(g, MIDDLE, 'camp'); g.built[MIDDLE].hp = 2; });
  let fell;
  run(game, 20, (g) => { fell = g.events.find((e) => e.type === 'ruin') ?? fell; });
  assert.ok(fell.camp);
  assert.deepEqual([fell.was.kind, fell.was.level], ['camp', 1], 'the screen shows what fell');
  assert.ok(outside(game.enemies[0].x, game.enemies[0].y) < 20, 'the hound went on to the wall');
});

test('raiders run for a camp when it is the most valuable building, and it never shields the core', () => {
  const game = fight([['raider', BRIDGES[3].x + 40, BRIDGES[3].y]], (g) => { build(g, PLOT, 'mine'); raise(g, SOUTH, 'camp', 2); });
  run(game, 15);
  assert.ok(game.built[SOUTH].hp < maxHp(game.built[SOUTH]));
  assert.equal(game.built[PLOT].hp, maxHp(game.built[PLOT]));

  const inside = fight([['brute', CORE.x - CORE.r - 12, CORE.y]], (g) => { wreck(g); build(g, NORTH, 'camp'); });
  run(inside, 10);
  assert.ok(inside.coreHp < CORE.hp);
});

test('camps pay by their health, a Gold keep shoots, and only the best Reaper camp pays for a kill', () => {
  const game = createGame(1);
  game.gold = 1000;
  build(game, NORTH, 'camp');
  const { pay } = KINDS.camp.steps[0];
  assert.equal(income(game).town, pay);
  game.built[NORTH].hp /= 2;
  assert.equal(income(game).town, pay / 2);

  const shot = (form, level) => { const g = fight([beside('imp', MIDDLE)], (o) => raise(o, MIDDLE, 'camp', level, form)); run(g, 2); return 1e9 - g.enemies[0].hp; };
  assert.equal(shot(undefined, 3), 0);
  assert.ok(shot('keep', 4) > 0);

  const kill = (...camps) => {
    const g = fight([beside('imp', MIDDLE, 0.01), ['imp', -40, 0]], (o) => { for (const c of camps) raise(o, ...c); build(o, slotsOf('tower').find((t) => Math.hypot(SLOTS[t].x - SLOTS[MIDDLE].x, SLOTS[t].y - SLOTS[MIDDLE].y) < 60), 'bolt'); });
    const before = g.gold;
    run(g, 6);
    assert.equal(g.enemies.length, 1);
    return g.gold - before;
  };
  const { tithe } = KINDS.camp.forms.reaper.steps[1];
  const plain = kill([MIDDLE, 'camp', 3]);
  assert.ok(Math.abs(kill([MIDDLE, 'camp', 5, 'reaper']) - plain - tithe) < 1e-6);
  assert.ok(Math.abs(kill([MIDDLE, 'camp', 5, 'reaper'], [NORTH, 'camp', 5, 'reaper']) - plain - tithe) < 1e-6);
});

test('a finished wave leaves nothing of the dead in the saved run', () => {
  const { game } = versus('beam', 'prism', 5, [['imp', -40, 0, 500], ['imp', -44, 6, 500]], 20);
  assert.equal(game.phase, 'build');
  assert.ok(game.built.every((b) => !b?.on?.length));
});

test('every gate, road, build spot and the core lie inside the view that is always on the screen', () => {
  for (const { id, view, painted, portals, roads, corners, towers, outposts, traps, plots, annex, claims, core } of MAPS) {
    for (const [x, y] of [...portals, ...roads.flat(), ...corners, ...towers, ...outposts, ...traps, ...plots, ...annex, ...claims, [core.x, core.y]]) {
      assert.ok(x > view.x0 + 10 && x < view.x1 - 10 && y > view.y0 + 10 && y < view.y1 - 10, `map ${id}: ${x}, ${y}`);
    }
    assert.ok(painted.x0 <= view.x0 && painted.x1 >= view.x1, `map ${id}: the picture is narrower than the view`);
  }
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();

test('two big devils who meet head-on where the road forks get past each other', () => {
  const game = createGame(1);
  startWave(game);
  while (game.enemies.length < 2) step(game);
  game.queue = [];
  game.enemies = game.enemies.slice(0, 2);
  const brute = { takes: {}, ...ENEMIES.brute };
  for (const [i, x, y, bridge] of [[0, 96.08, 251.71, 1], [1, 95.82, 244.09, 2]]) Object.assign(game.enemies[i], { type: 'brute', def: brute, x, y, px: x, py: y, bridge, over: false, hp: 1e9, maxHp: 1e9 });
  for (let t = 0; t < 20 / STEP; t++) step(game);
  for (const e of game.enemies) assert.ok(Math.hypot(e.x - 96, e.y - 248) > 60, `still at ${e.x}, ${e.y}`);
});
