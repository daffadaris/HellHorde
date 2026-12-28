// The plots of Bigger town, checked on every map: js/data.js knows one map at a time, so each map's test file calls this.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANNEX, CORES, MAP, SLOTS, cliffs, nextDoor, outside, slotsOf } from '../js/data.js';
import { STEP, build, createGame, isShut, startWave, step } from '../js/sim.js';
import { allOpen } from '../js/tech.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function checkAnnex() {
  test(`map ${MAP.id}: Bigger town opens one plot a rank, inside the walls and clear of everything`, () => {
    const games = [0, 1, 2].map((annex) => createGame(1, { tech: allOpen({ annex }) }));
    assert.deepEqual(games.map((g) => ANNEX.map((i) => isShut(g, i))), [[true, true], [false, true], [false, false]]);
    for (const g of games) for (const i of ANNEX) assert.equal(build(g, i, 'mine'), !isShut(g, i));
    assert.ok(ANNEX.every((i) => isShut(createGame(1), i) && i >= SLOTS.length - ANNEX.length)); // saved runs count the spots before them
    for (const i of ANNEX) {
      const s = SLOTS[i];
      assert.ok(outside(s.x, s.y) < -10 && s.y > cliffs(s.x)[0] + 12 && s.y < cliffs(s.x)[1] - 12, `${s.x},${s.y} is not in the town`);
      SLOTS.forEach((o, j) => assert.ok(i === j || gap(s, o) > 22, `${s.x},${s.y} is too close to ${o.place} ${o.x},${o.y}`));
      assert.ok(CORES.every((c) => gap(s, c) > 36));
      assert.ok(slotsOf('plot').every((j) => !nextDoor(i, j) && !nextDoor(j, i))); // no Market reaches it
    }
  });

  test(`map ${MAP.id}: the horde finds what stands on the plots of Bigger town`, () => {
    for (const i of ANNEX) {
      const game = createGame(1, { tech: allOpen({ annex: 2 }) });
      game.gold = 1e5;
      assert.ok(build(game, i, 'mine'));
      game.walls.forEach((w) => { w.hp = 0; });
      startWave(game);
      const before = game.built[i].hp;
      const home = CORES.reduce((a, b) => (gap(SLOTS[i], a) < gap(SLOTS[i], b) ? a : b));
      while (game.enemies.length < 6) step(game);
      game.queue = [];
      game.enemies.forEach((e, n) => { const [x, y] = [home.x + 24 * Math.cos(n), home.y + 24 * Math.sin(n)]; Object.assign(e, { x, y, px: x, py: y, over: true, hp: 1e9, maxHp: 1e9 }); });
      for (let t = 0; t < 40 / STEP && game.phase === 'fight' && game.built[i]?.hp === before; t++) step(game);
      assert.ok((game.built[i]?.hp ?? 0) < before, `nobody reached ${SLOTS[i].x},${SLOTS[i].y}`);
    }
  });
}
