// PROTOTYPE - NOT FOR PRODUCTION
// Shows every tower, level and form, the crew and the soldiers on one page: close up, at phone size and as outlines. The drawing itself is the game's own.
import { KINDS } from '../../js/data.js';
import { KINGDOMS, dress } from '../../js/kingdom.js';
import { newTower } from '../../js/forts.js';
import { CREW } from '../../js/folk.js';
import { ARMY, archer } from '../../js/army.js';
import { paintCreatures } from '../../js/creatures.js';

const TOWERS = ['bolt', 'cannon', 'frost', 'barracks', 'hook', 'beam'];
const looks = (kind) => [[1], [2], [3], ...Object.keys(KINDS[kind].forms).flatMap((form) => [[4, form], [5, form]])];
const only = new URLSearchParams(location.search).get('levels'); // ?levels=3 leaves the forms out
const DPR = 2;
await document.fonts.load('20px Bangers');
function board(id, w, h, color) {
  const c = document.getElementById(id);
  [c.width, c.height] = [w * DPR, h * DPR]; c.style.width = `${w}px`;
  const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = color; g.fillRect(0, 0, w, h); return g;
}
const at = (g, x, y, k, draw, flip = 1) => { g.save(); g.translate(x, y); g.scale(k * flip, k); draw(g); g.restore(); };
const text = (g, s, x, y, size = 20, align = 'left') => { g.font = `${size}px Bangers`; g.textAlign = align; g.fillStyle = '#2b1a14'; g.fillText(s, x, y); };
const shown = (kind) => looks(kind).filter(([l]) => !only || l <= Number(only));
const columns = Math.max(...TOWERS.map((k) => shown(k).length));

{ // close up
  const [COL, ROW] = [210, 250];
  const g = board('close', COL * columns, ROW * TOWERS.length, '#d3c08c');
  TOWERS.forEach((kind, r) => shown(kind).forEach(([level, form], c) => {
    at(g, COL * (c + 0.5), ROW * r + 178, 5.9, (h) => newTower(h, kind, level, false, form));
    text(g, `${form ? KINDS[kind].forms[form].name : KINDS[kind].name} ${level}`, COL * (c + 0.5), ROW * r + 238, 17, 'center');
  }));
}
{ // the people on one line
  const g = board('people', 1500, 200, '#e8e0cc');
  const row = [['Soldier', (h) => ARMY.footman(h, {}, 2)], ...Object.entries(CREW).map(([name, draw]) => [name, (h) => draw(h, 0, 0, 2, true)]), ['archer', (h) => archer(h, 2)]];
  g.fillStyle = 'rgba(43,26,20,.35)'; g.fillRect(40, 150, 1420, 1.5);
  row.forEach(([name, draw], i) => { at(g, 90 + i * 160, 150, 8, draw); text(g, name, 90 + i * 160, 178, 15, 'center'); });
}
{ // every soldier in every pose, as the game paints them
  const K = 4.4;
  const names = ['footman', 'footman2', 'footman3', ...Object.keys(ARMY).slice(1)];
  const sheets = paintCreatures(K, names);
  const rows = names.map((n) => sheets[n].cell * 0.78);
  const g = board('army', 1500, rows.reduce((a, b) => a + b, 0) / DPR + 20, '#c9b67f');
  let y = 0;
  names.forEach((n, i) => { const { sheet, cell, foot } = sheets[n]; y += rows[i]; g.save(); g.scale(1 / DPR, 1 / DPR); for (let f = 0; f < 8; f++) g.drawImage(sheet, f * cell, 0, cell, cell, 330 * f + 340 - cell / 2, y - foot, cell, cell); g.restore(); text(g, n, 8, y / DPR, 15); });
}
{ // phone size (0.88 css pixels a unit, as on a screen 844 wide), both ways, and outlines
  const g = board('small', 27 * columns * TOWERS.length + 40, 330, '#e8e0cc');
  const spot = (a, c) => 24 + (a * columns + c) * 27;
  ['#93b52f', '#514c55'].forEach((ground, i) => { g.fillStyle = ground; g.fillRect(0, i * 80, 4000, 78); TOWERS.forEach((k, a) => shown(k).forEach(([l, f], c) => at(g, spot(a, c), 58 + i * 80, 0.88, (h) => newTower(h, k, l, false, f), i ? -1 : 1))); });
  const dark = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 300; const h = c.getContext('2d'); h.translate(150, 210); h.scale(5, 5); draw(h); const d = h.getImageData(0, 0, 300, 300); for (let i = 0; i < d.data.length; i += 4) d.data.set([43, 26, 20, d.data[i + 3] > 200 ? 255 : 0], i); h.putImageData(d, 0, 0); return c; };
  TOWERS.forEach((k, a) => shown(k).slice(2).forEach(([l, f], c) => g.drawImage(dark((h) => newTower(h, k, l, true, f)), (a * (columns - 2) + c) * 34 % 1400, 165 + Math.floor(((a * (columns - 2) + c) * 34) / 1400) * 70, 70, 70)));
}
{ // the kingdom in every color a player can choose
  const g = board('realms', 1500, 330, '#dccb98');
  Object.entries(KINGDOMS).forEach(([id, { name }], i) => {
    dress(id); text(g, name, i * 300 + 14, 30, 24);
    at(g, i * 300 + 80, 160, 4.4, (h) => newTower(h, 'bolt', 3)); at(g, i * 300 + 210, 160, 4.4, (h) => newTower(h, 'barracks', 3));
    [1, 2, 3].forEach((l) => at(g, i * 300 + l * 75, 300, 5, (h) => ARMY.footman(h, {}, l)));
  });
  dress('blue');
}
document.title = 'ready';
