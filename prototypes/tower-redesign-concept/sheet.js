// PROTOTYPE - NOT FOR PRODUCTION
// Lays the towers out: close up, at phone size on grass and ash, and as outlines. Overlaps go to window.overlaps.
import { towerPicture, deckHeight, archer } from '../../js/works.js';
import { paintCreatures, FRAMES } from '../../js/creatures.js';
import { SLOTS } from '../../js/data.js';
import { newTower, crewLine, drumHeight } from './towers.js';

const KINDS = { bolt: 'Bolt', cannon: 'Cannon', blade: 'Blade thrower', hook: 'Hook', beam: 'Soul beam' };
const all = Object.keys(KINDS);
const DPR = 2;
const oldTower = (g, kind, level) => { g.save(); g.translate(0, -5); towerPicture(g, kind, level); g.restore(); };
await document.fonts.load('20px Bangers');
function board(id, w, h) {
  const c = document.getElementById(id);
  [c.width, c.height] = [w * DPR, h * DPR]; c.style.width = `${w}px`;
  const g = c.getContext('2d'); g.scale(DPR, DPR); return g;
}
const at = (g, x, y, k, draw, flip = 1) => { g.save(); g.translate(x, y); g.scale(k * flip, k); draw(g); g.restore(); };
const text = (g, s, x, y, size = 20, align = 'left') => { g.font = `${size}px Bangers`; g.textAlign = align; g.fillStyle = '#2b1a14'; g.fillText(s, x, y); };

{ // close up
  const [W, ROW] = [1400, 312];
  const g = board('close', W, 60 + ROW * 5 + 190);
  g.fillStyle = '#c9b27a'; g.fillRect(0, 0, W, 60 + ROW * 5);
  g.fillStyle = '#dccb98'; g.fillRect(W / 2, 0, W / 2, 60 + ROW * 5);
  text(g, 'Now', W / 4, 38, 30, 'center'); text(g, 'Proposed', (W * 3) / 4, 38, 30, 'center');
  all.forEach((kind, r) => {
    const y = 60 + r * ROW;
    if (r) { g.fillStyle = 'rgba(43,26,20,.25)'; g.fillRect(0, y, W, 1.5); }
    text(g, KINDS[kind], 14, y + 28, 24);
    for (const level of [1, 2, 3]) {
      at(g, 125 + (level - 1) * 225, y + 236, 5.9, (h) => oldTower(h, kind, level));
      at(g, W / 2 + 125 + (level - 1) * 225, y + 236, 5.9, (h) => newTower(h, kind, level));
      for (const x of [0, W / 2]) text(g, `Level ${level}`, x + 125 + (level - 1) * 225, y + 303, 16, 'center');
    }
  });
}
{ // everybody on one line: the soldier and the wall archer are the game's own
  const g = document.getElementById('close').getContext('2d');
  const [y, k] = [60 + 312 * 5, 8];
  g.fillStyle = '#e8e0cc'; g.fillRect(0, y, 1400, 190);
  text(g, 'Crew size', 14, y + 28, 24);
  g.fillStyle = 'rgba(43,26,20,.35)'; g.fillRect(130, y + 150, 1240, 1.5); g.fillRect(130, y + 150 - 11 * k, 1240, 1);
  const { sheet, cell, foot } = paintCreatures(k * DPR, ['footman']).footman;
  g.drawImage(sheet, FRAMES.walk * cell, 0, cell, cell, 200 - cell / DPR / 2, y + 150 - foot / DPR, cell / DPR, cell / DPR);
  at(g, 345, y + 150, k * 1.25, (h) => archer(h, 1));
  g.save(); g.translate(0, y + 150); g.scale(k, k); crewLine(g, 1).forEach((draw, i) => draw((500 + i * 155) / k)); g.restore();
  ['Soldier (today)', 'Wall archer (today)', 'Bowman', 'Gunner', 'Loader', 'Smith', 'Winch man', 'Mage'].forEach((name, i) => text(g, name, [200, 345, 500, 655, 810, 965, 1120, 1275][i], y + 177, 16, 'center'));
}
{ // phone size (0.88 css pixels a unit, as on a screen 844 wide) and outlines
  const [W, H] = [1000, 850];
  const g = board('small', W, H);
  g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, W, H);
  const K = 0.88;
  const rows = [['Now, phone size', oldTower, 1], ['Proposed, phone size', newTower, 1], ['Proposed, facing left', newTower, -1]];
  rows.forEach(([name, draw, flip], r) => {
    text(g, name, 14, 24 + r * 78, 17);
    for (const [i, ground] of ['#93b52f', '#514c55'].entries()) {
      g.fillStyle = ground; g.fillRect(170 + i * 415, 4 + r * 78, 405, 70);
      all.forEach((k, a) => { for (const l of [1, 2, 3]) at(g, 184 + i * 415 + (a * 3 + l - 1) * 27, 58 + r * 78, K, (h) => draw(h, k, l), flip); });
    }
  });
  const dark = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 400; const h = c.getContext('2d'); h.translate(200, 280); h.scale(6, 6); draw(h); h.setTransform(1, 0, 0, 1, 0, 0); const d = h.getImageData(0, 0, 400, 400); for (let i = 0; i < d.data.length; i += 4) { const solid = d.data[i + 3] > 200; d.data.set([43, 26, 20, solid ? 255 : 0], i); } h.putImageData(d, 0, 0); return c; };
  const masks = {};
  [['Now', oldTower], ['Proposed', newTower]].forEach(([name, draw], r) => {
    text(g, `${name}, outlines`, 14, 258 + r * 130, 17); masks[name] = {};
    all.forEach((k, a) => { for (const l of [1, 2, 3]) { const c = dark((h) => draw(h, k, l)); masks[name][k + l] = c.getContext('2d').getImageData(0, 0, 400, 400).data; g.drawImage(c, (a * 3 + l - 1) * 65 - 4, 248 + r * 130, 94, 94); } });
    all.forEach((k, a) => text(g, KINDS[k], a * 195 + 108, 352 + r * 130, 15, 'center'));
  });
  // the most crowded tower spots of battle 1, close up
  const spots = SLOTS.filter((s) => s.place === 'tower');
  const crowd = spots.filter((a) => spots.some((b) => a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 32)).sort((a, b) => a.y - b.y);
  const [mx, my] = [crowd.reduce((n, s) => n + s.x, 0) / crowd.length, crowd.reduce((n, s) => n + s.y, 0) / crowd.length];
  window.crowd = crowd.map(({ x, y }) => [x, y]);
  [['Now', oldTower], ['Proposed', newTower]].forEach(([name, draw], i) => {
    text(g, `${name}, most crowded spots of battle 1`, 14 + i * 500, 520, 17);
    g.save(); g.beginPath(); g.rect(14 + i * 500, 530, 472, 306); g.clip(); g.fillStyle = '#93b52f'; g.fillRect(0, 530, W, 306);
    crowd.forEach((s, n) => at(g, 250 + i * 500 + (s.x - mx) * 1.5, 702 + (s.y - my) * 1.5, 1.5, (h) => draw(h, all[n % 5], 1 + (n % 3))));
    g.restore();
  });
  const top = (draw, k, l) => { const c = document.createElement('canvas'); c.width = c.height = 400; const h = c.getContext('2d'); h.translate(200, 200); h.scale(6, 6); h.translate(0, draw === newTower ? drumHeight(k, l) - 2.6 : deckHeight(k, l)); draw(h, k, l); const d = h.getImageData(0, 0, 400, 400).data; for (let p = 3; p < d.length; p += 4) d[p] = d[p] > 200 && p < 4 * 400 * 200 ? 255 : 0; return d; };
  const tall = (m) => { let lo = 400; for (let p = 3; p < m.length; p += 4) if (m[p]) { lo = Math.floor(p / 1600); break; } return +((280 - lo) / 6).toFixed(1); };
  const same = (a, b) => { let [i, u] = [0, 0]; for (let p = 3; p < a.length; p += 4) { i += a[p] && b[p] ? 1 : 0; u += a[p] || b[p] ? 1 : 0; } return Math.round((100 * i) / u); };
  const wide = (m) => { let [lo, hi] = [400, 0]; for (let p = 3; p < m.length; p += 4) if (m[p]) { const x = ((p - 3) / 4) % 400; lo = Math.min(lo, x); hi = Math.max(hi, x); } return [+((lo - 200) / 6).toFixed(1), +((hi - 200) / 6).toFixed(1)]; };
  window.overlaps = Object.fromEntries(Object.entries(masks).map(([n, m]) => [n, { towers: all.flatMap((a, i) => all.slice(i + 1).map((b) => `${a}-${b} ${same(m[a + 3], m[b + 3])}`)), levels: all.map((k) => `${k} ${same(m[k + 1], m[k + 3])}`), wide: all.map((k) => `${k} ${wide(m[k + 3])} high ${tall(m[k + 3])}`) }]));
  window.overlaps.tops = [['Now', oldTower], ['Proposed', newTower]].map(([n, draw]) => { const q = Object.fromEntries(all.map((k) => [k, top(draw, k, 3)])); return `${n}: ${all.flatMap((a, i) => all.slice(i + 1).map((b) => `${a}-${b} ${same(q[a], q[b])}`)).join(', ')}`; });
}
document.title = 'ready';
