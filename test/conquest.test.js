// Conquest (prototypes/conquest-concept) draws and plays with files from js/. These tests fail when a change to js/ would stop it from starting.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const CONQUEST = '../prototypes/conquest-concept/';
const MINUTE = 60; // long enough for a squad to march, a tower to shoot and a power to fall

test('Conquest finds everything it asks of the game files, up to the point where it needs a page', async () => {
  // Without a page its start ends at the first use of `document`. A name or file that is gone from js/ ends it sooner, with another error.
  const end = await import(`${CONQUEST}main.js`).then(() => null, (error) => error);
  assert.match(String(end), /^ReferenceError: document is not defined/);
});

test('Conquest plays a minute of battle with the devils, soldiers, towers and powers of the game', async () => {
  const { POWER_LIST, SITES, SPOTS, STEP, TOWERS, build, cast, create, holds, send, step } = await import(`${CONQUEST}sim.js`);
  for (let i = 0; i < POWER_LIST.length; i += 2) {
    const game = create(1, POWER_LIST.slice(i, i + 2));
    Object.assign(game, { gold: 1e6, iron: 1e6, crystal: 1e6 });
    const kinds = TOWERS.slice(i % TOWERS.length);
    SPOTS.filter((s) => s.place === 'tower' && holds(game, s.area)).slice(0, kinds.length).forEach((s, n) => assert.ok(build(game, s.i, kinds[n]), kinds[n]));
    let sent = 0;
    for (let t = 0; t < MINUTE / STEP; t++) {
      step(game);
      if (send(game, 0)) sent++;
      if (t === Math.round(MINUTE / STEP / 2)) for (const p of game.powers) { game.mana = 1e6; assert.ok(cast(game, p, SITES[0].x, SITES[0].y + 20), `${p} does not fall`); }
    }
    assert.ok(sent > 0, 'no squad went out');
    assert.ok(game.kills > 0, 'nothing was defeated');
    assert.ok(Number.isFinite(game.heart) && game.devils.every((d) => Number.isFinite(d.x + d.y + d.hp)), 'a number went missing');
  }
});

test('squads of Conquest that wait in the town stand beside each other, and not behind the tower of the gate', async () => {
  const { MUSTERS, SPOTS, STEP, TOWERS, build, create, ready, step } = await import(`${CONQUEST}sim.js`);
  const { GATE_TOWER } = await import(`${CONQUEST}map/painter.js`);
  const SETTLED = 24; // seconds: every squad has reached its place, and none is tired of waiting yet
  const game = create(1);
  game.gold = 1e6;
  SPOTS.filter((s) => s.place === 'tower' && s.area < 0).forEach((s) => assert.ok(build(game, s.i, TOWERS[0])));
  for (let t = 0; t < SETTLED / STEP; t++) { game.devils.length = 0; step(game); }
  const men = game.troops.filter((t) => ready(game).includes(t.q) && t.x === t.px && t.y === t.py);
  assert.ok(new Set(men.map((t) => t.q)).size >= 4, 'too few squads wait');
  for (const t of men) {
    assert.ok(t.x < GATE_TOWER[0] - 17, `a soldier waits behind the tower of the gate, ${Math.round(t.x - MUSTERS.x)} from the middle of the place`);
    for (const o of men) assert.ok(o === t || Math.hypot(o.x - t.x, o.y - t.y) > 4.5, 'two soldiers stand on each other');
  }
});
