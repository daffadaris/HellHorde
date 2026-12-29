// The units on the walls: which come along, and what the core orders for all walls at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, SLOTS, WALL, slotsOf } from '../js/data.js';
import { KIT, allOpen, canUse } from '../js/tech.js';
import { build, clearOut, createGame, order, orderPlan, price, upgrade } from '../js/sim.js';
import { learn, pack, readProgress } from '../js/progress.js';

const POSTS = slotsOf('wall');
const battle = (tech = {}, gold = 1e6, kit) => Object.assign(createGame(1, { tech: allOpen({ builders: 1, muster: 1, ...tech }), kit }), { gold });
const levels = (game) => POSTS.map((i) => game.built[i]?.level ?? 0);
const all = (value) => POSTS.map(() => value);

test('without the tech the core gives no orders', () => {
  const game = battle({ builders: 0, muster: 0 });
  for (const wish of [{ what: 'walls' }, { what: 'fill', kind: 'archers' }, { what: 'raise' }]) {
    assert.deepEqual(orderPlan(game, wish), { at: [], cost: 0 });
    assert.equal(order(game, wish), false);
  }
});

test('one order raises every wall by a level, or none if the gold does not reach', () => {
  const cost = SECTIONS.length * WALL.cost[1];
  const poor = battle({}, cost - 1);
  assert.equal(order(poor, { what: 'walls' }), false);
  assert.deepEqual([poor.gold, new Set(poor.walls.map((w) => w.level)).size], [cost - 1, 1], 'nothing was built or paid');
  const game = battle({}, cost);
  assert.ok(order(game, { what: 'walls' }));
  assert.equal(game.gold, 0);
  assert.ok(game.walls.every((w) => w.level === 2 && w.hp === WALL.hp[1]));
});

test('breached walls are left out, and the best ones too', () => {
  const game = battle();
  game.walls[0].hp = 0;
  assert.equal(orderPlan(game, { what: 'walls' }).at.length, SECTIONS.length - 1);
  order(game, { what: 'walls' });
  order(game, { what: 'walls' });
  assert.deepEqual([game.walls[0].level, game.walls[1].level], [1, 3]);
  assert.equal(orderPlan(game, { what: 'walls' }).at.length, 0);
  assert.ok(!orderPlan(game, { what: 'fill', kind: 'archers' }).at.includes(POSTS.find((i) => SLOTS[i].section === 0)), 'nobody can stand on a breach');
});

test('one order fills the empty walls and leaves the others as they are', () => {
  const game = battle();
  build(game, POSTS[0], 'mages');
  const plan = orderPlan(game, { what: 'fill', kind: 'spears' });
  assert.deepEqual(plan, { at: POSTS.slice(1), cost: (POSTS.length - 1) * price(game, 'spears') });
  const { gold } = game;
  assert.ok(order(game, { what: 'fill', kind: 'spears' }));
  assert.equal(gold - game.gold, plan.cost);
  assert.deepEqual(POSTS.map((i) => game.built[i].kind), ['mages', ...all('spears').slice(1)]);
});

test('one order trains everyone by a level, up to the choice of a form, and those with a form to its last level', () => {
  const game = battle();
  order(game, { what: 'fill', kind: 'archers' });
  order(game, { what: 'raise' });
  assert.deepEqual(levels(game), all(2));
  order(game, { what: 'raise' });
  assert.equal(order(game, { what: 'raise' }), false, 'they wait for their form');
  upgrade(game, POSTS[0], 'marksmen');
  assert.ok(order(game, { what: 'raise' }));
  assert.deepEqual(levels(game), [5, ...all(3).slice(1)]);
  assert.ok(order(game, { what: 'form', kind: 'archers', form: 'torch' }));
  assert.deepEqual(POSTS.map((i) => game.built[i].form), ['marksmen', ...all('torch').slice(1)]);
});

test('an order asks for units that came along and forms that are known', () => {
  const game = battle({ torch: 0 }, 1e6, ['bolt', 'archers', 'pots', 'mages']);
  assert.deepEqual(KIT.walls.all.filter((id) => canUse(game, id)), ['archers', 'pots', 'mages']);
  assert.equal(order(game, { what: 'fill', kind: 'spears' }), false);
  order(game, { what: 'fill', kind: 'archers' });
  order(game, { what: 'raise' });
  order(game, { what: 'raise' });
  assert.equal(order(game, { what: 'form', kind: 'archers', form: 'torch' }), false);
});

test('three of the four units come along, and one always has to', () => {
  const p = readProgress(JSON.stringify({ souls: 1e5, stars: { 1: 3 } }));
  assert.deepEqual(p.kit.walls, ['archers']);
  assert.ok(!pack(p, 'archers'), 'somebody has to stand on the walls');
  for (const id of ['spears', 'pots', 'mages']) assert.ok(learn(p, id), id);
  assert.deepEqual(p.kit.walls, ['archers', 'spears', 'pots']);
  assert.ok(!pack(p, 'mages'), 'no room');
  assert.ok(pack(p, 'archers') && pack(p, 'mages'));
  assert.deepEqual(p.kit.walls, ['spears', 'pots', 'mages']);
});

test('a profile and a battle from before there was a choice keep their archers', () => {
  const p = readProgress(JSON.stringify({ souls: 0, kit: { powers: ['smite'], towers: ['bolt'], buildings: ['mine'] } }));
  assert.deepEqual([p.kit.walls, p.kit.towers], [['archers'], ['bolt']]);
  const game = createGame(1, { kit: ['bolt', 'gone', 'mine'] });
  clearOut(game);
  assert.ok(canUse(game, 'archers'));
});
