// The fifth map: two walled towns that share one heart, rocks from afar, and a caravan between the gates.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '5'; // read once, when js/data.js loads
const { AREA } = await import('../js/paint.js');
const { BRIDGES, CORE, CORES, ENEMIES, HOUSES, KINDS, LAST_WAVE, LINES, MAP, OUTPOSTS, PITS, PORTALS, ROCKS, SECTIONS, SLOTS, cliffs, highGround, outside, overRift, slotsOf, waveGroups } = await import('../js/data.js');
const { STEP, build, caravanAt, chooseBridge, createGame, previewRoute, startWave, step, upgrade } = await import('../js/sim.js');

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const devil = (type, x, y, hp = 1e9) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, px: x, py: y, bridge: 0, over: overRift(x, y), under: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: -9, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0, left: 100 });
function fight(enemies, setup = () => {}) {
  const game = createGame(1);
  game.gold = 5000;
  setup(game);
  startWave(game);
  return Object.assign(game, { queue: [], enemies });
}
const townOf = ({ x, y }) => (gap({ x, y }, CORES[0]) < gap({ x, y }, CORES[1]) ? 0 : 1);
const plotsOf = (t) => SLOTS.flatMap((s, i) => (s.place === 'plot' && !s.annex && townOf(s) === t ? [i] : []));

test('the plan is sound: free spots, both towns behind their own wall, no way around a wall', () => {
  assert.equal(MAP.id, 5);
  assert.equal(CORES.length, 2);
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
    if (place === 'plot') assert.ok(outside(x, y) < -10, `plot ${x},${y} is not in a town`);
    if (place === 'claim') assert.ok(outside(x, y) > 20 && overRift(x, y), `camp ${x},${y} is not on open land`);
    assert.ok(y > cliffs(x)[0] && y < cliffs(x)[1] && x > AREA.x0 && x < AREA.x1, `${place} ${x},${y} is off the field`);
  }
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 7, `${o.x},${o.y} is not on high ground`);
  for (const [x, y] of HOUSES) assert.ok(outside(x, y) < 0);
  for (const c of CORES) assert.ok(outside(c.x, c.y) < -20 && overRift(c.x, c.y));
  for (const s of SECTIONS) assert.ok(overRift(s.x, s.y));
  assert.ok(PORTALS.every((p) => !overRift(p.x, p.y)));
  assert.deepEqual([0, 1].map((t) => plotsOf(t).length), [3, 3]);
  for (const line of LINES) for (const c of [line[0], line.at(-1)]) assert.ok(Math.min(c.y - cliffs(c.x)[0], cliffs(c.x)[1] - c.y) < 12, `a way around the wall at ${c.x},${c.y}`);
});

test('every portal reaches a wall, towers at one crossing send them over the other, and both towns are attacked from the start', () => {
  const quiet = createGame(1);
  const ends = PORTALS.map((p) => previewRoute(quiet, 'imp', p).at(-1));
  for (const e of ends) assert.ok(Math.abs(outside(e.x, e.y)) < 30);
  assert.equal(new Set(ends.map(townOf)).size, 2);
  for (const portal of PORTALS) {
    const first = chooseBridge(quiet, 'imp', portal);
    const game = createGame(1);
    game.gold = 1e5;
    const near = SLOTS.map((s, i) => ({ i, s })).filter(({ s }) => s.place === 'tower').sort((a, b) => gap(a.s, BRIDGES[first]) - gap(b.s, BRIDGES[first]));
    for (const { i } of near.slice(0, 5)) { assert.ok(build(game, i, 'cannon')); upgrade(game, i); upgrade(game, i); }
    assert.notEqual(chooseBridge(game, 'imp', portal), first);
  }
});

test('a town without buildings has its core attacked, also while the other still has some, and both share one heart', () => {
  for (const bare of [0, 1]) {
    const { x, y } = CORES[bare];
    const game = fight([devil('imp', x + 45, y + 4)], (g) => { for (const i of plotsOf(1 - bare)) assert.ok(build(g, i, 'mine')); });
    const { coreHp } = game;
    run(game, 12);
    assert.ok(game.coreHp < coreHp, `the core of town ${bare} was left alone`);
  }
});

test('with buildings in it, a town loses those before its core', () => {
  const { x, y } = CORES[0];
  const game = fight([devil('imp', x + 45, y + 4)], (g) => { for (const i of [...plotsOf(0), ...plotsOf(1)]) assert.ok(build(g, i, 'mine')); });
  const { coreHp } = game;
  run(game, 12);
  assert.equal(game.coreHp, coreHp);
  assert.ok(plotsOf(0).some((i) => (game.built[i]?.hp ?? 0) < game.built[plotsOf(1)[0]].hp));
});

test('a Scorpion breaks a wall from afar and only walks on when it is down', () => {
  const s = SECTIONS.find((o) => o.gate);
  const i = SECTIONS.indexOf(s);
  const foe = devil('scorpion', s.x - 90, s.y);
  const game = fight([foe]);
  const full = game.walls.map((w) => w.hp);
  const events = [];
  run(game, 9, (g) => { events.push(...g.events.splice(0)); });
  const hurls = events.filter((e) => e.type === 'hurl');
  assert.ok(hurls.length >= 2 && events.some((e) => e.type === 'rock'));
  assert.ok(gap(foe, s) > 60, 'it walked up to the wall');
  assert.ok(game.walls.some((w, k) => w.hp < full[k]));
  game.walls.forEach((w) => { w.hp = 0; });
  game.rocks = [];
  const before = { x: foe.x, y: foe.y };
  run(game, 6);
  assert.ok(gap(foe, before) > 20 && i >= 0, 'nothing left to throw at, but it stays');
});

test('late in a wave the last Scorpion stops throwing and comes to the wall', () => {
  const gate = SECTIONS.find((o) => o.gate);
  const late = devil('scorpion', gate.x - 90, gate.y);
  const game = fight([late]);
  let rocks = 0;
  const count = (g) => { g.walls.forEach((w) => { w.hp = Math.max(w.hp, 100); }); rocks += g.events.filter((e) => e.type === 'hurl').length; };
  run(game, 70, count);
  assert.ok(rocks > 3);
  const from = outside(late.x, late.y);
  game.time = 81;
  rocks = 0;
  run(game, 12, count);
  assert.equal(rocks, 0);
  assert.ok(outside(late.x, late.y) < from - 10, `it stayed at ${Math.round(from)}`);
});

test('the caravan pays at the end of each trip, turns back, and waits while devils are near', () => {
  const [slot] = slotsOf('caravan');
  const game = fight([devil('imp', PORTALS[0].x, PORTALS[0].y)], (g) => assert.ok(build(g, slot, 'caravan')));
  Object.assign(game.enemies[0], { frozen: 1e9 });
  const b = game.built[slot];
  const { gold } = game;
  const from = caravanAt(b);
  run(game, 25);
  assert.equal(game.gold, gold + KINDS.caravan.steps[0].fare);
  assert.ok(b.home && gap(caravanAt(b), from) > 200);
  const here = caravanAt(b);
  const near = devil('imp', here.x + 20, here.y);
  near.frozen = 1e9;
  game.enemies.push(near);
  run(game, 5);
  assert.ok(gap(caravanAt(b), here) < 1);
  game.enemies.pop();
  const { gold: before } = game;
  run(game, 5);
  assert.ok(Math.abs(gap(caravanAt(b), here) - 5 * KINDS.caravan.steps[0].pace) < 15 && game.gold === before, 'it does not keep its pace');
});

test('the mangonel throws at the toughest in reach, not at the first', () => {
  const [slot] = slotsOf('mangonel');
  const { x, y } = SLOTS[slot];
  const [weak, tough] = [devil('imp', x + 40, y, 1e4), devil('brute', x - 120, y, 1e5)];
  for (const e of [weak, tough]) e.frozen = 1e9;
  weak.left = 1;
  const game = fight([weak, tough], (g) => assert.ok(build(g, slot, 'mangonel')));
  run(game, 3);
  assert.equal(weak.hp, 1e4);
  assert.ok(tough.hp < 1e5);
});

test('the first Scorpions are few, and there is always something to do besides', () => {
  const first = Array.from({ length: LAST_WAVE }, (_, w) => w + 1).find((w) => waveGroups(w).some(({ type }) => type === 'scorpion'));
  assert.ok(first < 6 && waveGroups(first).find(({ type }) => type === 'scorpion').count < 4);
  for (let w = 1; w <= LAST_WAVE; w++) assert.ok(waveGroups(w).length <= 4);
  assert.ok(CORE.x > 700);
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();
