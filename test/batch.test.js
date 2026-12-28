import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batch, shelves } from '../js/batch.js';

test('pictures never overlap on a page, and a full one is told', () => {
  const room = shelves(64, 2);
  const put = [];
  for (let i = 0; i < 200; i++) {
    const [w, h] = [5 + (i * 7) % 13, 5 + (i * 5) % 11];
    const at = room(w, h);
    if (at) put.push({ ...at, w, h });
  }
  assert.ok(put.length > 20 && put.length < 200, `${put.length} fit`);
  for (const p of put) assert.ok(p.page < 2 && p.x + p.w <= 64 && p.y + p.h <= 64);
  for (const [i, p] of put.entries()) for (const q of put.slice(i + 1)) assert.ok(p.page !== q.page || p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y);
  assert.equal(shelves(64, 2)(65, 5), null, 'too wide for any page');
});

// A canvas and WebGL that only write down what they are told.
class Canvas { constructor() { this.width = this.height = 90; } }
function setUp(webgl) {
  const told = [];
  class Paper {
    canvas = new Canvas();
    save() {} restore() {} setTransform() {} clip() {}
    getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; }
    drawImage(img) { told.push(img.name ?? 'crowd'); }
    fill() { told.push('path'); }
  }
  const gl = new Proxy({ isContextLost: () => false, drawArraysInstanced: (mode, first, four, n) => told.push(n) }, { get: (o, key) => o[key] ?? (key === key.toUpperCase() ? 1 : () => 1) });
  globalThis.HTMLCanvasElement = Canvas;
  globalThis.document = { createElement: () => Object.assign(new Canvas(), { getContext: (kind) => (kind === '2d' ? new Paper() : webgl ? gl : null), addEventListener() {} }) };
  const picture = (name, size = 10) => Object.assign(new Canvas(), { name, width: size, height: size });
  return { crowd: batch(new Paper()), told, picture };
}

test('without WebGL the canvas is used as before', () => {
  assert.equal(setUp(false).crowd.begin(), false);
});

test('a crowd is drawn in one go, and what cannot be collected keeps its place in the order', () => {
  const { crowd, told, picture } = setUp(true);
  assert.ok(crowd.begin());
  const imp = picture('imp');
  for (let i = 0; i < 3000; i++) crowd.drawImage(imp, i, 0);
  crowd.end();
  assert.deepEqual(told, [3000, 'crowd']);

  told.length = 0;
  crowd.begin();
  crowd.drawImage(imp, 0, 0);
  crowd.fill();
  crowd.drawImage(imp, 0, 0);
  crowd.drawImage(picture('giant', 5000), 0, 0); // larger than a page
  crowd.save();
  crowd.clip();
  crowd.drawImage(imp, 0, 0); // cut off, so straight onto the canvas
  crowd.restore();
  crowd.drawImage(imp, 0, 0);
  crowd.end();
  assert.deepEqual(told, [1, 'crowd', 'path', 1, 'crowd', 'giant', 'imp', 1, 'crowd']);
});
