// PROTOTYPE - NOT FOR PRODUCTION
// node --test prototypes/frontline-concept/rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { KITTED, HOLDS } from './world.js';
import { SLOTS, PORTALS } from '../../js/data.js';
import { C } from './config.js';
import { createGame, step, build, upgrade, send, setWaits, squadsAt, squadOf, isShut, income, alsoFor, STEP } from './sim.js';
import { play } from './bot.mjs';

const fresh = () => Object.assign(createGame(3, { kit: KITTED(['meteor', 'freeze']) }), { gold: 9999 });
const claim = (good) => SLOTS.findIndex((s) => s.good === good);
const tower = () => SLOTS.findIndex((s) => s.place === 'tower' && s.hold === undefined && s.x < 800);
const run = (game, seconds, each = () => {}) => { for (let t = 0; t < seconds / STEP && game.phase === 'fight'; t++) { step(game); each(); } };
const clear = (game, hold) => { game.enemies = game.enemies.filter((e) => e.guards !== hold); };

test('mines pay by the second, each in its own good', () => {
  const game = fresh();
  assert.ok(build(game, claim('iron'), 'ironworks'));
  assert.ok(build(game, claim('crystal'), 'crystals'));
  assert.equal(income(game).iron, C.yields.ironworks[0]);
  run(game, 10);
  assert.ok(Math.abs(game.iron - 10 * C.yields.ironworks[0]) < 0.1);
});

test('a Cannon and a better Barracks need iron, the first Barracks does not', () => {
  const game = fresh();
  assert.equal(build(game, tower(), 'cannon'), false);
  assert.ok(build(game, tower(), 'barracks'));
  assert.equal(Boolean(upgrade(game, tower())), false);
  game.iron = alsoFor('barracks', 2).iron;
  assert.ok(upgrade(game, tower()));
  assert.equal(game.iron, 0);
});

test('every level of a Barracks adds a soldier to the squads', () => {
  const game = fresh();
  assert.equal(squadOf(game).length, C.squad.men);
  build(game, tower(), 'barracks');
  assert.equal(squadOf(game).length, C.squad.men + 1);
});

test('a squad takes an outpost and its tower spots open; a second one goes on, or waits when told to', () => {
  const game = fresh();
  const spot = SLOTS.findIndex((s) => s.hold === 0);
  clear(game, 0);
  assert.ok(isShut(game, spot));
  assert.ok(send(game, 0));
  run(game, 60, () => { game.enemies = game.enemies.filter((e) => e.guards !== undefined); });
  assert.ok(game.holds[0].own);
  assert.ok(!isShut(game, spot));
  setWaits(game, 0, true);
  send(game, 0);
  const calm = () => { game.enemies = game.enemies.filter((e) => e.guards !== undefined); };
  run(game, 60, calm);
  assert.equal(squadsAt(game, 0), 2);
  setWaits(game, 0, false);
  run(game, 3, calm);
  assert.equal(squadsAt(game, 0), 1);
  assert.ok(game.troops.some((t) => t.task?.gate !== undefined));
});

test('only soldiers of the base hurt a gate, and all gates shut is a win', () => {
  const game = fresh();
  run(game, 40);
  assert.ok(game.gates.every((g) => g.hp === C.gate.hp));
  game.gates.forEach((g) => { g.hp = 0; });
  game.enemies = [];
  run(game, 1);
  assert.equal(game.phase, 'won');
});

test('who does nothing loses', () => assert.equal(play(1, 'nothing').phase, 'lost'));
test('the same start gives the same battle', () => { const [a, b] = [play(2, 'slow', 4), play(2, 'slow', 4)]; assert.deepEqual([a.kills, a.gold], [b.kills, b.gold]); });
test('three gates and two outposts', () => assert.deepEqual([PORTALS.length, HOLDS.length], [3, 2]));
