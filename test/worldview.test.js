// The whole world: moving a continent must not make it touch another, lose its lock or close off a piece of sea.
import test from 'node:test';
import assert from 'node:assert/strict';

const nothing = new Proxy({}, { get: () => () => false, set: () => true });
globalThis.Path2D = class { moveTo() {} lineTo() {} quadraticCurveTo() {} closePath() {} addPath() {} ellipse() {} roundRect() {} rect() {} arc() {} bezierCurveTo() {} };
globalThis.document = { createElement: () => ({ getContext: () => nothing }) };
const { LOCKED, HIGH, STRAIT, chart, clumps } = await import('../js/worldview.js');
const { every, homes, shores } = chart();
const gap = (a, b) => Math.min(...a.map(([x, y]) => Math.min(...b.map(([u, v]) => Math.hypot(u - x, v - y)))));

test('every locked continent has land, and its lock and all its ovals lie on it', () => {
  LOCKED.forEach(({ name, lock, blobs }, i) => {
    assert.ok(shores[i].length > 100, name);
    assert.ok(gap([lock], shores[i]) < HIGH, `the lock ${name}`);
    for (const [x, y, w, h] of blobs) assert.ok(shores[i].some(([u, v]) => Math.hypot((u - x) / w, (v - y) / h) < 1), `the oval at ${x}, ${y} ${name}`);
  });
});

test('there is a strait between any two continents', () => {
  const all = [homes, ...shores];
  all.forEach((a, i) => all.slice(0, i).forEach((b, j) => assert.ok(gap(a, b) >= STRAIT + HIGH, `${j} and ${i}`)));
});

test('the sea is one piece', () => {
  const dry = new Set(shores.flat());
  assert.equal(clumps(every.filter((p) => !dry.has(p))).length, 1);
});
