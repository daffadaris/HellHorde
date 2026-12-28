// The land of the big map: what js/world.js holds must fit the battles, and art/world.js must be able to make it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld } from '../art/world.js';
import { MAPS } from '../js/maps.js';
import { TILES, around, pieces, tileAt } from '../js/tiles.js';
import { WORLD } from '../js/world.js';

const places = WORLD.way.filter((p) => p[2]);
const isLand = (t) => WORLD.kinds[t] !== '~' && WORLD.kinds[t] !== 'i';
const lands = pieces(isLand);
const landOf = (i) => lands.findIndex((land) => land.includes(tileAt(...places[i])));

test('the same seed makes the same land as the saved one', () => {
  const { share, ...made } = makeWorld(WORLD.seed);
  assert.ok(share > 0.3 && share < 0.7, `${share} of it is land`);
  assert.deepEqual(JSON.parse(JSON.stringify(made)), WORLD);
});

test('the road has 22 places on dry land, on the screen, with room for a flag each', () => {
  assert.equal(places.length, 22);
  places.forEach(([x, y], i) => {
    assert.ok(x > 30 && x < 930 && y > 85 && y < 485, `place ${i + 1} at ${x}, ${y}`);
    assert.ok(isLand(tileAt(x, y)), `place ${i + 1} is in the sea`);
    places.slice(0, i).forEach((p, j) => assert.ok(Math.hypot(p[0] - x, p[1] - y) >= 38, `places ${j + 1} and ${i + 1}`));
  });
});

test('four places stand on islands of their own', () => {
  const on = places.map((_, i) => landOf(i));
  assert.deepEqual(on.flatMap((l, i) => (on.filter((m) => m === l).length === 1 ? [i + 1] : [])), [6, 7, 10, 11]);
  assert.notEqual(landOf(0), landOf(21), 'the first land hangs together with the continent');
});

test('every battle stands at its own landmark, in its own country', () => {
  assert.deepEqual(MAPS.map((m) => m.spot), WORLD.spots.slice(0, MAPS.length));
  MAPS.forEach(({ spot }, i) => assert.equal(WORLD.owners[tileAt(...places[spot - 1])], `${i}`, `battle ${i + 1}`));
});

test('tiles fit together', () => {
  assert.equal(WORLD.kinds.length, TILES);
  assert.equal(WORLD.owners.length, TILES);
  for (let t = 0; t < TILES; t++) around(t).forEach((q, n) => { if (q >= 0) assert.equal(around(q)[(n + 3) % 6], t, `tiles ${t} and ${q}`); });
});
