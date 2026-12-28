// What stands on the first map only; test/map2.test.js has those of the second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGES, ENEMIES, KINDS, PORTALS, SLOTS, slotsOf } from '../js/data.js';
import { MAPS } from '../js/maps.js';
import { STEP, build, createGame, previewRoute, price, startWave, step } from '../js/sim.js';

const [SHRINE] = slotsOf('shrine');
const [CAVE] = slotsOf('cave');
const devil = (type, x, y) => ({ type, def: { takes: {}, ...ENEMIES[type] }, hp: 1e6, maxHp: 1e6, x, y, px: x, py: y, bridge: 0, over: true, cooldown: 0, rhythm: 0, slow: 0, slowLeft: 0, frozen: 99, left: 100 });
function fight(slot, enemies) {
  const game = createGame(1);
  game.gold = 5000;
  assert.ok(build(game, slot, SLOTS[slot].place));
  startWave(game);
  Object.assign(game, { queue: [], enemies });
  return game;
}

test('every map has special spots with a work of their own, paid for once', () => {
  for (const { id, relics } of MAPS) {
    assert.ok(relics.length, `map ${id}`);
    for (const [kind] of relics) assert.deepEqual([KINDS[kind].place, KINDS[kind].steps.length, KINDS[kind].forms], [kind, 1, undefined]);
  }
  const game = createGame(1);
  game.gold = 5000;
  assert.equal(build(game, SHRINE, 'bolt'), false);
  assert.equal(build(game, SHRINE, 'cave'), false);
  assert.ok(build(game, SHRINE, 'shrine'));
  assert.equal(price(game, 'shrine', 1), null);
});

test('lightning from the shrine jumps on, but not over a gap', () => {
  const { x, y } = SLOTS[SHRINE];
  const near = [0, 1, 2].map((i) => devil('imp', x - 40 + i * 20, y + 20));
  const far = devil('imp', x + 100, y + 20);
  near[0].left = 1; // it starts with whoever has come furthest
  const game = fight(SHRINE, [...near, far]);
  step(game);
  assert.ok(near.every((e) => e.hp < 1e6));
  assert.equal(far.hp, 1e6);
});

test('the horde does not plan around the giant, and he stops a crowd', () => {
  const ways = (game) => PORTALS.map((p) => BRIDGES.map((_, b) => previewRoute(game, 'imp', p, b)));
  const plain = ways(createGame(1));
  const game = fight(CAVE, []);
  assert.deepEqual(ways(game), plain);
  const { x, y } = game.built[CAVE].post;
  game.enemies = Array.from({ length: 10 }, (_, i) => ({ ...devil('imp', x + (i % 5) - 2, y + 4 + Math.floor(i / 5)), frozen: 0 }));
  for (let t = 0; t < 1.5 / STEP; t++) step(game);
  assert.equal(game.troops.length, 1);
  assert.ok(game.enemies.filter((e) => e.held === game.troops[0]).length >= 8);
  assert.ok(game.enemies.filter((e) => e.hp < 1e6).length >= 8);
});
