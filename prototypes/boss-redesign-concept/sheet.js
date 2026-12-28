// PROTOTYPE - NOT FOR PRODUCTION
// Every pose of the new bosses close up, then all of them beside a tower, a soldier and a devil at one scale.
import { newTower } from '../../js/forts.js';
import { ARMY } from '../../js/army.js';
import { paintCreatures } from '../../js/creatures.js';
import { ellipse } from '../../js/paint.js';
import { bellymaw, widow, warlord, webbed } from './bosses.js';

await document.fonts.load('20px Bangers');
const DPR = 1.5;
const [COL, ROW] = [330, 330];
const c = document.getElementById('sheet');
const [W, H] = [COL * 5, ROW * 3 + 400];
[c.width, c.height] = [W * DPR, H * DPR]; c.style.width = `${W}px`;
const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = '#b9a878'; g.fillRect(0, 0, W, H);
const at = (x, y, k, draw) => { g.save(); g.translate(x, y); g.scale(k, k); draw(g); g.restore(); };
const text = (s, x, y, size = 20) => { g.font = `${size}px Bangers`; g.textAlign = 'center'; g.fillStyle = '#2b1a14'; g.fillText(s, x, y); };
const shade = (w) => (h) => { h.fillStyle = 'rgba(30,14,20,.34)'; h.fill(ellipse(0, 0, w, w * 0.2)); };
const footman = (h) => ARMY.footman(h, { step: 0, lift: 0, reach: 0 }, 3);
const POSES = [['Walking', { step: 0.7 }], ['Winding up', { state: 'back' }], ['Striking', { state: 'blow' }], ['Special', { state: 'special' }], ['Dead', { state: 'dead' }]];
const BOSSES = [
  ['Bellymaw', bellymaw, 'Swallows soldiers and heals', { catches: (h) => { h.save(); h.rotate(1); footman(h); h.restore(); } }],
  ['Cinder Widow', widow, 'Webs towers shut', {}],
  ['Warlord', warlord, 'Drums: devils run faster', {}],
];
BOSSES.forEach(([name, draw, trick, extra], r) => POSES.forEach(([pose, p], i) => {
  const [x, y] = [COL * (i + 0.5), ROW * r + 272];
  at(x - (i === 3 && !r ? 42 : 0), y, 4.9, (h) => { shade(22)(h); draw(h, { ...p, ...extra }); });
  text(i === 3 ? trick : i ? pose : name, x, ROW * r + 316, i ? 18 : 26);
}));
const y = ROW * 3 + 250;
const line = [
  ['Tower', 24, (h) => newTower(h, 'bolt', 3, false)], ['Soldier', 14, (h) => { shade(4)(h); footman(h); }],
  ['Imp', 13, (h) => { const k = 8; const { imp } = paintCreatures(k, ['imp']); h.drawImage(imp.sheet, 0, 0, imp.cell, imp.cell, -imp.cell / 2 / k, -imp.foot / k, imp.cell / k, imp.cell / k); }],
  ...BOSSES.map(([name, draw]) => [name, 60, (h) => { shade(22)(h); draw(h, { step: 0.4 }); }]),
  ...[['Young maw', bellymaw], ['Widow\'s daughter', widow], ['Warlord\'s guard', warlord]].map(([name, draw]) => [name, 38, (h) => { h.scale(0.62, 0.62); shade(22)(h); draw(h, { step: 0.4 }, true); }]),
  ['Webbed tower', 30, (h) => { newTower(h, 'cannon', 3, false); webbed(h, 0); }],
];
const K = 3.9;
let x = 20;
for (const [name, w, draw] of line) { at(x + (w * K) / 2, y, K, draw); text(name, x + (w * K) / 2, y + 54, 17); x += w * K + 6; }
text('All at one scale, as in the game. The three small ones are the champions of wave 10: no special attack', W / 2, H - 50, 20);
document.body.dataset.done = '1';
