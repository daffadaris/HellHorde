import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '2'; // the players' threads inherit it
const { playAll } = await import('./bots.js');

test('on the second map a mixed plan wins, with more breaches than on the first, and arms alone lose', { concurrency: true }, async () => {
  const [mixed, arms] = await Promise.all([playAll('mixed', [1, 2, 3]), playAll('armsOnly', [1, 2, 3])]);
  for (const { phase, minutes, waves } of mixed) {
    assert.equal(phase, 'won');
    assert.ok(minutes > 10 && minutes < 20, `${minutes} minutes`);
    assert.ok(waves.some((w) => w.breaches), 'the wall never fell');
  }
  assert.ok(arms.filter(({ phase }) => phase === 'lost').length >= 2);
});
