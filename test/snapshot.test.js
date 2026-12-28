import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP, createGame, startWave, step } from '../js/sim.js';
import { MAPS } from '../js/maps.js';
import { backup, erase, nowKey, readProgress, restore, saveProgress, store } from '../js/progress.js';
import { freeze, thaw } from '../js/snapshot.js';
import { BOTS, SOME_KIT, SOME_TECH, caster } from './bots.js';

test('a battle picked up in the middle of a wave goes on exactly as it would have', () => {
  const game = createGame(5, { tech: SOME_TECH, kit: SOME_KIT });
  let looked = 0;
  for (let i = 0; game.wave < 6 && (game.phase === 'build' || game.phase === 'fight'); i++) {
    if (game.phase === 'build' || !game.queue.length) { BOTS.mixed(game); startWave(game); } // early, as soon as it may
    step(game);
    if (i % 30 === 0) caster(game);
    if (i % 300 !== 299 || !game.enemies.length) continue;
    const [back, twin] = [thaw(freeze(game)), structuredClone(game)]; // not the game itself: that one still walks by how the walls were at the last horn
    assert.ok(freeze(back) === freeze(game));
    for (let t = 0; t < 4; t += STEP) { step(back); step(twin); }
    assert.ok(freeze(back) === freeze(twin), `it went another way in wave ${game.wave}`);
    looked++;
  }
  assert.ok(looked > 2, `only ${looked} looks`);
});

test('moments of battles make room for the stars, and go with their profile but not into its file', () => {
  const kept = new Map();
  globalThis.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    removeItem: (key) => { kept.delete(key); },
    setItem(key, text) { if ([...kept].reduce((sum, [k, t]) => sum + (k === key ? 0 : t.length), text.length) > 5000) throw new Error('full'); kept.set(key, text); },
  };
  try {
    const [first, second] = MAPS.map((m) => nowKey(m.id));
    const progress = JSON.stringify(readProgress(null));
    store(first, 'x'.repeat(4990));
    saveProgress(readProgress(null));
    assert.deepEqual([kept.has(first), kept.get('hellhorde-progress')], [false, progress]);
    store(first, 'x'.repeat(3000));
    store(second, 'y'.repeat(3000)); // the newest battle stays
    assert.deepEqual([kept.has(first), kept.has(second)], [false, true]);
    assert.throws(() => store(second, 'y'.repeat(6000)));
    store(second, 'y');
    const file = backup(1);
    assert.ok(!file.includes(second));
    assert.ok(restore(1, file) && !kept.has(second));
    store(second, 'y');
    erase(1);
    assert.equal(kept.size, 0);
  } finally { delete globalThis.localStorage; }
});

test('what JSON has no word for comes back too', () => {
  const devil = { hp: Infinity, aim: undefined };
  devil.self = devil;
  const back = thaw(freeze({ on: [devil], shot: { at: devil }, brush: Uint8Array.of(0, 255), odd: [NaN, -Infinity, null, ''] }));
  assert.equal(back.on[0], back.shot.at);
  assert.equal(back.on[0].self, back.on[0]);
  assert.deepEqual([back.on[0].hp, 'aim' in back.on[0], back.brush, back.odd], [Infinity, true, Uint8Array.of(0, 255), [NaN, -Infinity, null, '']]);
});
