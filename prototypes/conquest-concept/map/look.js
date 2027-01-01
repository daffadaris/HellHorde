// PROTOTYPE - NOT FOR PRODUCTION
// One look for everything on the map. The towers and creatures come from the game itself, where they are drawn with thin lines and fine detail;
// here they get the line, the ground and the shadow of forms.js, without a change to the game's own files.
import { INK, ellipse, lighter } from '../../../js/paint.js';
import { newTower } from '../../../js/forts.js';
import { LINE } from '../../../js/solids.js';

/** The stone of the kingdom, warm like the land around it: walls, outposts, bridges and the seat of the town heart. */
export const STONE = { wall: '#c6b692', pale: '#dfd2b0', dark: '#a8966f' };
/** Burnt earth under a gate of hell, and its rim. Under everything else the earth is part of the map, so that it ends at a river or a wall. */
export const SCORCHED = ['#4b3d45', '#1a1015'];
/** The measure of everything: a soldier is about 14 map units high, a door 10 to 12, a wall that keeps devils out at least 18, and a tree is higher than a house. */
export const TALL = 1.5; // the towers of the game, so that the men on them are as large as those on the road

const [WIDTH, STROKE] = ['lineWidth', 'strokeStyle'].map((n) => Object.getOwnPropertyDescriptor(globalThis.CanvasRenderingContext2D?.prototype ?? {}, n)); // none outside a browser
/** Everything `draw` paints on `g` gets lines `k` times as thick, in the one dark color. */
function bold(g, k, draw) {
  Object.defineProperty(g, 'lineWidth', { configurable: true, get() { return WIDTH.get.call(g) / k; }, set(v) { WIDTH.set.call(g, v * k); } });
  Object.defineProperty(g, 'strokeStyle', { configurable: true, get() { return STROKE.get.call(g); }, set(v) { STROKE.set.call(g, v === INK ? LINE : v); } });
  draw(g); delete g.lineWidth; delete g.strokeStyle;
}
const copy = (c) => Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
/** The solid part of a picture in one flat color; glows and soft shadows are left out. */
function flat(c, color) {
  const out = copy(c); const g = out.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0);
  const p = g.getImageData(0, 0, c.width, c.height); for (let i = 3; i < p.data.length; i += 4) p.data[i] = p.data[i] < 190 ? 0 : 255;
  g.putImageData(p, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return out;
}
const around = (g, c, r) => { const n = Math.max(8, Math.ceil(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; g.drawImage(c, Math.cos(a) * r, Math.sin(a) * r); } };

/** Gives a picture from the game the clear colors of the map: wood like the timber of the houses, cloth like the blue of the banners. In the game itself both are greyer. */
function tune(c) {
  const g = c.getContext('2d', { willReadFrequently: true }); const p = g.getImageData(0, 0, c.width, c.height); const d = p.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, n, b] = [d[i], d[i + 1], d[i + 2]]; const [v, low] = [Math.max(r, n, b), Math.min(r, n, b)]; if (!d[i + 3] || v === low) continue;
    const s = 1 - low / v; const a = (r === v ? (n - b) / (v - low) : n === v ? 2 + (b - r) / (v - low) : 4 + (r - n) / (v - low)) * 60; // how strong the color is, and which
    const wood = a > 12 && a < 50 ? Math.min(1, Math.max(0, (s - 0.16) / 0.12)) : 0; const cloth = a > 203 && a < 235 ? Math.min(1, Math.max(0, (s - 0.2) / 0.12)) : 0;
    const more = Math.min(1 + wood * 0.42 + cloth * 0.75, Math.max(s, 0.72) / s); const up = Math.min(1 + (wood * 0.13 + cloth * 0.1) * Math.min(1, v / 110), 255 / v);
    for (const [k, q] of [[0, r], [1, n], [2, b]]) d[i + k] = Math.max(0, v - (v - q) * more) * up;
  }
  g.putImageData(p, 0, 0);
}

/** A round patch of bare earth. */
export const ground = (g, rx, ry, [color, rim], width = 0.9) => { g.fillStyle = rim; g.fill(ellipse(0, 0, rx + width, ry + width)); g.fillStyle = color; g.fill(ellipse(0, 0, rx, ry)); g.fillStyle = lighter(color, 0.16); g.fill(ellipse(-rx * 0.05, -ry * 0.07, rx * 0.86, ry * 0.8)); };

/** A tower of the game with its feet at the origin of `g`, turned to the `left` or not; its shadow always falls to the right. */
export function tower(g, kind, level, bare = false, left = false) {
  const c = copy(g.canvas); const h = c.getContext('2d'); const m = g.getTransform(); h.setTransform(m); h.scale(left ? -TALL : TALL, TALL);
  bold(h, 1.12, () => newTower(h, kind, level, true)); tune(c);
  if (!bare) {
    g.save(); const foot = m.f + 5.5 * m.d; g.setTransform(1, 0, -0.6, -0.3, 0.6 * foot, foot * 1.3); g.globalAlpha = 0.34; g.drawImage(flat(c, '#1c0c14'), 0, 0); g.restore(); // its shadow, thrown to the right like all others
  }
  h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'soft-light'; h.fillStyle = 'rgba(255,244,214,.42)'; h.fillRect(0, 0, c.width, c.height); // as bright as the buildings beside it
  const solid = flat(c, LINE); h.setTransform(1, 0, 0, 1, 0, 0); h.globalCompositeOperation = 'destination-in'; h.drawImage(solid, 0, 0); // no glow around it
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); around(g, solid, 0.7 * m.a); g.drawImage(c, 0, 0); g.restore();
}
/** The creatures of the game, each with a firmer line around it; `ours` are the soldiers, in the colors of the kingdom. */
export function firm(sheets, k, ours = []) {
  const out = {};
  for (const type of Object.keys(sheets)) Object.defineProperty(out, type, { enumerable: true, configurable: true, get() {
    const { sheet, cell, foot } = sheets[type]; const c = copy(sheet); const g = c.getContext('2d');
    around(g, flat(sheet, LINE), 0.36 * k); if (ours.includes(type)) { const own = copy(sheet); own.getContext('2d').drawImage(sheet, 0, 0); tune(own); g.drawImage(own, 0, 0); } else g.drawImage(sheet, 0, 0);
    const value = { sheet: c, cell, foot }; Object.defineProperty(out, type, { value, enumerable: true }); return value;
  } });
  return out;
}
