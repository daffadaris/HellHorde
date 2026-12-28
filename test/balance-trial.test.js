import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.HELL_MAP = '2'; // the harder of the two; the players' threads inherit it
const { SOME_TECH, playAll } = await import('./bots.js');

test('the hard trial can be won with a few upgrades, and is a fight', async () => {
  const games = await playAll('mixed', [2, 3, 4], { hard: true, tech: SOME_TECH });
  assert.ok(games.filter((g) => g.phase === 'won').length >= 2);
  for (const { waves } of games) assert.ok(waves.filter((w) => w.breaches).length >= 3, 'the wall hardly ever falls');
});
