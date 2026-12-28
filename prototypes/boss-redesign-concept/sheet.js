// PROTOTYPE - NOT FOR PRODUCTION
// Every pose of the bosses and champions close up, then all of them beside a tower, a soldier and a devil at one scale. Draws what the game itself uses.
import { newTower } from '../../js/forts.js';
import { ARMY } from '../../js/army.js';
import { paintCreatures } from '../../js/creatures.js';
import { ellipse } from '../../js/paint.js';
import { BOSSES, MOUTH, net, tongue, webbed } from '../../js/bosses.js';

await document.fonts.load('20px Bangers');
const DPR = 1.5;
const [COL, ROW] = [350, 310];
const c = document.getElementById('sheet');
const [W, H] = [COL * 6, ROW * 6 + 400];
[c.width, c.height] = [W * DPR, H * DPR]; c.style.width = `${W}px`;
const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = '#b9a878'; g.fillRect(0, 0, W, H);
const at = (x, y, k, draw) => { g.save(); g.translate(x, y); g.scale(k, k); draw(g); g.restore(); };
const text = (s, x, y, size = 20) => { g.font = `${size}px Bangers`; g.textAlign = 'center'; g.fillStyle = '#2b1a14'; g.fillText(s, x, y); };
const shade = (w) => (h) => { h.fillStyle = 'rgba(30,14,20,.34)'; h.fill(ellipse(0, 0, w, w * 0.2)); };
const footman = (h) => ARMY.footman(h, { step: 0, lift: 0, reach: 0 }, 3);
const caught = (h) => { h.save(); h.rotate(0.45); h.translate(0, 5); footman(h); h.restore(); };
const POSES = [['Walking', { step: 0.7 }], ['Winding up', { state: 'back' }], ['Striking', { state: 'blow' }], ['Special', { state: 'special' }], ['After', { state: 'after' }], ['Dead', { state: 'dead' }]];
const ROWS = [['Bellymaw', 'maw', 'Tongue takes a soldier'], ['Cinder Widow', 'widow', 'Throws a web at a tower'], ['Warlord', 'warlord', 'Drums: devils run faster'], ['Tusker', 'tusker'], ['Headsman', 'headsman'], ['Gatehound', 'gatehound']];
ROWS.forEach(([name, type, trick], r) => POSES.forEach(([pose, p], i) => {
  if ((i === 3 && !trick) || (i === 4 && r)) return;
  const [x, y] = [COL * (i + 0.5), ROW * r + 256];
  at(x - (i === 3 && r < 2 ? 60 : 0), y, trick ? 4.7 : 5.4, (h) => {
    shade(trick ? 22 : 15)(h); BOSSES[type](h, p);
    if (i === 3 && !r) tongue(h, MOUTH, [44, -9], caught);
    if (i === 3 && r === 1) { h.save(); h.translate(50, -24); net(h, 5.4); h.restore(); }
  });
  text(i === 3 ? trick : i === 4 ? 'Swallows and heals' : i ? pose : name, x, ROW * r + 300, i ? 18 : 26);
}));
const y = ROW * 6 + 240;
const line = [
  ['Tower', 26, (h) => newTower(h, 'bolt', 3, false)], ['Soldier', 14, (h) => { shade(4)(h); footman(h); }],
  ['Imp', 12, (h) => { const k = 8; const { imp } = paintCreatures(k, ['imp']); h.drawImage(imp.sheet, 0, 0, imp.cell, imp.cell, -imp.cell / 2 / k, -imp.foot / k, imp.cell / k, imp.cell / k); }],
  ...ROWS.map(([name, type, trick]) => [name, trick ? 62 : 42, (h) => { shade(trick ? 22 : 15)(h); BOSSES[type](h, { step: 0.4 }); }]),
  ['Webbed', 30, (h) => { newTower(h, 'cannon', 3, false); webbed(h, 0); }], ['Two taps later', 30, (h) => { newTower(h, 'cannon', 3, false); webbed(h, 2); }],
];
const K = 3.9;
let x = 6;
for (const [name, w, draw] of line) { at(x + (w * K) / 2, y, K, draw); text(name, x + (w * K) / 2, y + 54, 17); x += w * K + 1; }
text('All at one scale, as in the game', W / 2, H - 50, 20);
document.body.dataset.done = '1';
