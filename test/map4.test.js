// The fourth map: the town under the mountain, a gate that opens halfway, and a devil that raises the dead.
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '4'; // read once, when js/data.js loads
const { BONES, BRIDGES, CORE, CORNERS, ENEMIES, HOUSES, LAST_WAVE, MAP, OUTPOSTS, PITS, PORTALS, ROCKS, SECTIONS, SLOTS, cliffs, gatesAt, highGround, opening, outside, overRift, slotsOf, waveGroups } = await import('../js/data.js');
const { STEP, build, chooseBridge, createGame, previewRoute, startWave, step } = await import('../js/sim.js');

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(game); } };
const devil = (type, x, y, hp = 1e9) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp, maxHp: hp, x, y, px: x, py: y, bridge: 0, over: false, under: false, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 0, stun: -9, shove: 0, burn: 0, burnLeft: 0, brittle: 1, brittleLeft: 0, hurt: 0, aim: 0, left: 100 });
function fight(enemies, setup = () => {}) {
  const game = createGame(1);
  game.gold = 5000;
  setup(game);
  startWave(game);
  return Object.assign(game, { queue: [], enemies });
}
const LATE = PORTALS[4];
const FAR = PORTALS[0]; // nothing shoots there

test('the plan is sound: spots are free, outposts out of reach, the town between the wall and the mountain', () => {
  assert.equal(MAP.id, 4);
  for (const { place, x, y, annex } of SLOTS) {
    for (const [rx, ry, w, h] of [...ROCKS, ...PITS, ...BONES]) assert.ok(((x - rx) / w) ** 2 + ((y - ry) / h) ** 2 > 1, `${place} ${x},${y} is on a boulder or over a pit`);
    if (place === 'plot' && !annex) for (const [hx, hy, w, h] of HOUSES) assert.ok(Math.hypot(x - hx, y - hy) > 8 + Math.min(w, h) / 2, `plot ${x},${y} is under a house`);
    if (place === 'plot') assert.ok(outside(x, y) < -10, `plot ${x},${y} is not in the town`);
    if (place === 'claim') assert.ok(outside(x, y) > 20 && overRift(x, y), `camp ${x},${y} is not between the wall and the rift`);
    assert.ok(y > cliffs(x)[0] && y < cliffs(x)[1], `${place} ${x},${y} is off the field`);
  }
  for (const o of OUTPOSTS) assert.ok(highGround(o.x, o.y) > 7, `${o.x},${o.y} is not on high ground`);
  for (const [x, y] of HOUSES) assert.ok(outside(x, y) < 0);
  for (const s of SECTIONS) assert.ok(overRift(s.x, s.y));
  assert.deepEqual(PORTALS.map((p) => overRift(p.x, p.y)), [false, false, false, false, true]);
  for (const c of [CORNERS[0], CORNERS.at(-1)]) assert.ok(c.y - cliffs(c.x)[0] < 8, 'there is a way around the end of the wall');
});

test('every gate leads to the wall over every crossing, and at first each crossing is used', () => {
  const quiet = createGame(1);
  for (const gate of PORTALS.slice(0, 4)) {
    BRIDGES.forEach((bridge, b) => {
      const route = previewRoute(quiet, 'imp', gate, b);
      assert.ok(route.some((p) => gap(p, bridge) < 6) && Math.abs(outside(route.at(-1).x, route.at(-1).y)) < 30, `no way from ${gate.x},${gate.y} over crossing ${b}`);
    });
  }
  assert.equal(new Set(PORTALS.slice(0, 4).map((p) => chooseBridge(quiet, 'imp', p))).size, BRIDGES.length);
});

test('the skull gate stays shut until its wave, and from there they walk straight to the wall', () => {
  assert.ok(opening > LAST_WAVE / 2 && opening < LAST_WAVE - 5);
  for (const wave of [opening - 1, opening]) {
    const game = Object.assign(createGame(3), { wave });
    let came = 0;
    startWave(game);
    const seen = new Set();
    run(game, 14, (g) => { for (const e of g.enemies) { if (!seen.has(e)) { seen.add(e); if (gap(e, LATE) < 25) came++; } e.hp = 1e9; } });
    if (wave < opening) assert.equal(came, 0);
    else assert.ok(came > seen.size / 10 && came < seen.size / 3, `${came} of ${seen.size}`);
  }
  const route = previewRoute(createGame(1), 'imp', LATE);
  assert.ok(route.length > 40 && route.every((p) => overRift(p.x, p.y)));
});

test('a Hell King only fits through the two great gates', () => {
  for (let wave = 1; wave <= LAST_WAVE; wave++) assert.deepEqual(gatesAt(wave, 'boss'), PORTALS.slice(0, 2));
  assert.equal(gatesAt(opening, 'imp').length, 5);
});

test('a Bonecaller raises the dead around it once, and they are worth nothing', () => {
  const near = (n) => Array.from({ length: n }, (_, i) => Object.assign(devil('imp', FAR.x - 20 - i * 4, FAR.y + 14, 1), { burn: 0 }));
  const game = fight([devil('caller', FAR.x, FAR.y), ...near(3)]);
  for (const e of game.enemies.slice(1)) Object.assign(e, { shove: 0 });
  game.shots.push({ kind: 'cannon', arms: { dmg: 1e3, splash: 40 }, x: FAR.x - 24, y: FAR.y + 14, px: 0, py: 0, dx: 1, dy: 0, go: 0.1 });
  step(game);
  const { gold } = game;
  let most = 0;
  run(game, 2.5, (g) => { most = Math.max(most, g.enemies.filter((e) => e.type === 'risen').length); });
  assert.equal(most, 3);
  for (const e of game.enemies) if (e.type === 'risen') e.hp = 0.001;
  game.shots.push({ kind: 'cannon', arms: { dmg: 10, splash: 60 }, x: FAR.x - 24, y: FAR.y + 14, px: 0, py: 0, dx: 1, dy: 0, go: 0.1 });
  run(game, 5);
  assert.equal(game.enemies.filter((e) => e.type === 'risen').length, 0, 'they got up a second time');
  assert.equal(game.gold, gold);
});

test('burnt bodies, and those far away, stay down', () => {
  const [x, y] = [FAR.x - 20, FAR.y + 14];
  const burnt = fight([devil('caller', FAR.x, FAR.y), devil('imp', x, y, 1)]);
  burnt.fires.push({ x, y, r: 12, dmg: 1e3, left: 1 });
  run(burnt, 5);
  assert.deepEqual(burnt.enemies.map((e) => e.type), ['caller']);
  const away = fight([devil('caller', FAR.x, FAR.y), devil('imp', x - 90, y, 1)]);
  away.shots.push({ kind: 'cannon', arms: { dmg: 1e3, splash: 20 }, x: x - 90, y, px: 0, py: 0, dx: 1, dy: 0, go: 0.1 });
  Object.assign(away.enemies[0], { frozen: 0, slow: 1, slowLeft: 99 });
  run(away, 5);
  assert.deepEqual(away.enemies.map((e) => e.type), ['caller']);
});

test('the bell reaches flyers too, stops everyone for a moment and breaks the risen', () => {
  const [slot] = slotsOf('chapel');
  const { x, y } = SLOTS[slot];
  const game = fight([devil('imp', x + 40, y + 30), devil('winged', x + 50, y + 20), devil('risen', x + 40, y + 40), devil('boss', x + 60, y + 30), devil('imp', x + 300, y)], (g) => assert.ok(build(g, slot, 'chapel')));
  step(game);
  const [imp, winged, risen, king, far] = game.enemies.map((e) => 1e9 - e.hp);
  assert.ok(imp > 0 && winged === imp && king > 0 && far === 0);
  assert.ok(risen > imp * 3);
  assert.deepEqual(game.enemies.map((e) => e.stun > 0), [true, true, true, false, false]);
});

test('the knights ride through a whole column and hit nobody twice', () => {
  const [slot] = slotsOf('tomb');
  const { x, y } = SLOTS[slot];
  const row = Array.from({ length: 8 }, (_, i) => devil('imp', x - 40 - i * 12, y - 20 - i * 6));
  const game = fight(row, (g) => assert.ok(build(g, slot, 'tomb')));
  for (const e of row) e.frozen = 99;
  row.forEach((e, i) => { e.left = 1000 + i; });
  row.at(-1).left = 1;
  run(game, 2.5);
  const dmg = 130;
  assert.ok(row.filter((e) => e.hp < 1e9).length >= 6);
  for (const e of row) assert.ok(1e9 - e.hp <= dmg * 2 + 0.01, 'two riders at most pass over the same spot');
});

test('the first Bonecallers come in a small wave, and the wave with the new gate is an easy one', () => {
  const first = Array.from({ length: LAST_WAVE }, (_, w) => w + 1).find((w) => waveGroups(w).some(({ type }) => type === 'caller'));
  assert.ok(first < 6 && waveGroups(first).find(({ type }) => type === 'caller').count < 4);
  const health = (w) => waveGroups(w).reduce((sum, { type, count }) => sum + ENEMIES[type].hp * count, 0);
  assert.ok(health(opening) < health(opening - 1) && health(opening) < health(opening + 1));
  assert.ok(CORE.x < 300 && CORE.y < 200);
});

const { checkAnnex } = await import('./annex.js');
checkAnnex();
