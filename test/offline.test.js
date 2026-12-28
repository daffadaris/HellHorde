import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('every file of the game is kept for playing offline', () => {
  const root = new URL('../', import.meta.url);
  const kept = readFileSync(new URL('sw.js', root), 'utf8').match(/FILES = \[[^\n]*\n(.*?)\];/s)[1].match(/'[^']+'/g).map((name) => name.slice(1, -1)).sort();
  const files = ['js', 'assets'].flatMap((dir) => readdirSync(new URL(dir, root)).map((name) => `${dir}/${name}`)).filter((name) => !name.endsWith('.txt'));
  assert.deepEqual(kept, ['./', 'index.html', 'manifest.webmanifest', ...files].sort()); // one name too many would stop the whole download
});
