// PROTOTYPE - NOT FOR PRODUCTION
// Every ordinary devil close up, then all at one scale beside a tower, a soldier and a boss, then a crowd at game size on the real map: as it is now, and redrawn.
import { newTower } from '../../js/forts.js';
import { ARMY } from '../../js/army.js';
import { BOSSES } from '../../js/bosses.js';
import { paintCreatures } from '../../js/creatures.js';
import { ellipse } from '../../js/paint.js';
import { MOBS } from './mobs.js';

await document.fonts.load('20px Bangers');
const DPR = 1.5;
/** Name, half the width of the shadow, size on the sheet. */
const LIST = [['imp', 'Devil', 3.2, 12], ['risen', 'Bone devil', 3.2, 12], ['mite', 'Mite', 3.6, 14], ['hound', 'Hound', 5.8, 9.4], ['raider', 'Raider', 4.6, 8.6], ['bomber', 'Bomber', 4.4, 7.4], ['shaman', 'Shaman', 5.4, 7.6], ['winged', 'Winged devil', 4.2, 7], ['digger', 'Digger', 8, 7.2], ['caller', 'Bonecaller', 5.4, 7], ['salamander', 'Salamander', 10, 6.6], ['brood', 'Broodmother', 11, 6], ['brute', 'Brute', 9.6, 6.8], ['scorpion', 'Scorpion', 9.6, 5.6]];
const POSES = [['Walking', { step: 0.8 }], ['Winding up', { step: -0.5, lift: 0.05, state: 'back' }], ['Striking', { step: 0.7, state: 'blow' }], ['Dead', { state: 'dead' }]];
const [COL, ROW] = [240, 226];
const c = document.getElementById('sheet');
const [W, H] = [COL * 8, ROW * 8 + 330 + 760];
[c.width, c.height] = [W * DPR, H * DPR]; c.style.width = `${W}px`;
const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = '#b9a878'; g.fillRect(0, 0, W, H);
const at = (x, y, k, draw) => { g.save(); g.translate(x, y); g.scale(k, k); draw(g); g.restore(); };
const text = (s, x, y, size = 20) => { g.font = `${size}px Bangers`; g.textAlign = 'center'; g.fillStyle = '#2b1a14'; g.fillText(s, x, y); };
const shade = (h, w) => { h.fillStyle = 'rgba(30,14,20,.34)'; h.fill(ellipse(0, -0.1, w, Math.min(w * 0.26, 2.6))); };
const middle = { brood: 5, scorpion: 1, caller: -1, raider: -2 }; // they are not centered over their feet
LIST.forEach(([type, name, wide, k], n) => POSES.forEach(([pose, p], i) => {
  const [x, y] = [COL * ((n % 2) * 4 + i + 0.5), ROW * (n >> 1) + 186];
  if (p.state === 'dead') {
    const o = Object.assign(document.createElement('canvas'), { width: 700, height: 500 }); const h = o.getContext('2d'); h.translate(350, 420); h.scale(k * DPR, k * DPR); MOBS[type](h, p); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(40,20,30,.32)'; h.fillRect(-90, -90, 180, 180);
    at(x, y, 1, (q) => { q.save(); q.scale(k, k); shade(q, wide); q.restore(); q.drawImage(o, -350 / DPR, -420 / DPR, 700 / DPR, 500 / DPR); });
  } else at(x + (middle[type] ?? 0) * k, y, k, (h) => { shade(h, wide); MOBS[type](h, p); });
  text(i ? pose : name, x, y + 32, i ? 16 : 25);
}));
{ // how they look in between: in the lava, hit, and the shaman's ring
  const y = ROW * 7 + 176;
  const flash = (type, x, k, wide) => { const o = Object.assign(document.createElement('canvas'), { width: 900, height: 600 }); const h = o.getContext('2d'); h.translate(450, 520); h.scale(k * DPR, k * DPR); MOBS[type](h, { step: 0.4, lift: 0.3, state: 'hurt' }); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(255,250,240,.5)'; h.fillRect(-90, -90, 180, 180); at(x, y, 1, (q) => { q.save(); q.scale(k, k); shade(q, wide); q.restore(); q.drawImage(o, -450 / DPR, -520 / DPR, 900 / DPR, 600 / DPR); }); };
  g.fillStyle = '#ff7a1e'; g.fill(ellipse(230, y - 24, 210, 74)); g.fillStyle = '#ffb63a'; for (const [x, v, w] of [[120, -50, 40], [330, -34, 52], [210, 18, 60], [80, -8, 26]]) g.fill(ellipse(x, y + v, w, 7));
  [-1, 1].forEach((step, i) => at(126 + i * 208, y - 14 + i * 10, 6, (h) => { h.fillStyle = '#b52f16'; h.fill(ellipse(0.6, -0.2, 13.6, 3)); h.fillStyle = '#e4521c'; h.fill(ellipse(0.6, -0.2, 12.4, 2.3)); h.save(); h.beginPath(); h.rect(-20, -30, 40, 30.2); h.clip(); MOBS.salamander(h, { step, state: 'swim' }); h.restore(); }));
  text('Salamander in the lava', 230, y + 42, 18);
  at(600, y, 7.6, (h) => { h.fillStyle = 'rgba(255,120,160,.3)'; h.strokeStyle = '#ff8fb0'; h.lineWidth = 0.7; h.beginPath(); h.ellipse(0, 0, 9, 4, 0, 0, 7); h.fill(); h.stroke(); MOBS.shaman(h, { step: 0 }); }); text('Shaman: his ring turns rose', 600, y + 42, 18);
  [['imp', 11, 3.2], ['hound', 9, 5.8], ['brute', 6.4, 9.6], ['brood', 6, 11], ['scorpion', 5, 9.6]].forEach(([type, k, wide], i) => flash(type, 860 + i * 220, k, wide)); text('Just hit', 1300, y + 42, 18);
}
{
  const y = ROW * 8 + 210; const K = 4.6; let x = 24;
  const row = [[24, (h) => newTower(h, 'bolt', 3, false), 'Tower'], [15, (h) => { shade(h, 4.6); ARMY.footman(h, { step: 0, lift: 0, reach: 0 }, 3); }, 'Soldier'],
    ...LIST.map(([type, name, wide]) => [{ imp: 15, risen: 14, mite: 12, hound: 20, raider: 20, bomber: 16, shaman: 19, winged: 21, digger: 27, caller: 24, salamander: 32, brood: 37, brute: 28, scorpion: 38 }[type], (h) => { h.translate(middle[type] ?? 0, 0); shade(h, wide); MOBS[type](h, { step: 0.4 }); }, name]), [54, (h) => { shade(h, 20); BOSSES.maw(h, { step: 0.4 }); }, 'Boss']];
  const k = Math.min(K, (W - 30) / row.reduce((a, [w]) => a + w, 0));
  for (const [w, draw, name] of row) { at(x + (w * k) / 2, y, k, draw); text(name, x + (w * k) / 2, y + 34, 13); x += w * k; }
  text('All at one scale, as in the game', W / 2, y + 76, 20);
}
{ // the crowd: what the player sees
  const map = new Image(); map.src = '../../assets/map-1.webp'; await map.decode().catch(() => {});
  const y0 = ROW * 8 + 330; const wide = W / 2 - 30; const high = 680; const k = 3; // about a phone or a laptop with the map at its normal size
  const old = paintCreatures(k * DPR, LIST.map(([t]) => t));
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const weights = ['imp', 'imp', 'imp', 'imp', 'imp', 'imp', 'mite', 'mite', 'mite', 'hound', 'hound', 'raider', 'bomber', 'winged', 'risen', 'risen', 'shaman', 'digger', 'caller', 'salamander', 'brood', 'brute', 'scorpion'];
  const crowd = Array.from({ length: 74 }, (_, i) => { const u = rnd(); return { type: i < 23 ? weights[i] : weights[Math.floor(rnd() * 14)], x: 24 + u * (wide / k - 48), y: 34 + rnd() * (high / k - 46), f: Math.floor(rnd() * 4), left: rnd() < 0.2 }; }).sort((a, b) => a.y - b.y);
  const steps = [[0, 0.16], [0.8, 0], [0, 0.16], [-0.8, 0]];
  for (const fresh of [false, true]) {
    const x0 = fresh ? W / 2 + 10 : 20;
    g.save(); g.beginPath(); g.rect(x0, y0, wide, high); g.clip();
    g.fillStyle = '#8f8a86'; g.fillRect(x0, y0, wide, high); if (map.width) { const cut = map.width * 0.24; g.drawImage(map, map.width * 0.18, map.height * 0.4, cut, (cut * high) / wide, x0, y0, wide, high); }
    for (const m of crowd) at(x0 + m.x * k, y0 + m.y * k, k, (h) => {
      if (m.left) h.scale(-1, 1);
      if (fresh) { shade(h, LIST.find(([t]) => t === m.type)[2]); MOBS[m.type](h, { step: steps[m.f][0], lift: steps[m.f][1] }); } else { const o = old[m.type]; const q = o.cell / k / DPR; h.drawImage(o.sheet, m.f * o.cell, 0, o.cell, o.cell, -q / 2, -o.foot / k / DPR, q, q); }
    });
    g.restore(); text(fresh ? 'New, at game size' : 'Now, at game size', x0 + wide / 2, y0 + high + 34, 22);
  }
}
document.body.dataset.done = '1';
