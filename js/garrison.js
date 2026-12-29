// Who stands on the walls: archers, spear throwers, bombardiers and mages. Built like the crews in js/folk.js.
// In game units, the feet on 0,0, looking right.
import { INK, darker, lighter, ellipse, shape, ink, line, glow } from './paint.js';
import { SKIN, BRASS, part, oval, curve, limbOf } from './craft.js';
import { lad, arm, helmet, town, banner } from './folk.js';
import { arrow, bowstave, cape, crest, held } from './army.js';

const SCARVES = ['#f3e6c8', '#2fae8a', '#e8a92e'];
const COLORS = {
  marksmen: '#9a5fd0', torch: '#f0702a', javelins: '#4fbccb', pinners: '#c8473a', barrage: '#e0893a', naphtha: '#e8d23a', stormers: '#ffd84a', hexers: '#b765e8',
};
/** Their scarves and the hem of their banner tell the level or the form. */
export const scarfOf = (level, form) => COLORS[form] ?? SCARVES[level - 1];
const rankOf = (level) => Math.min(level, 3);
const collar = (h, color) => part(h, [[-2, -4.8], [0.2, -3.9, 2, -4.6], [2.2, -3.5], [0.2, -2.9, -2.1, -3.7]], color, { w: 0.32, edge: 0.2 });

/** With his bow drawn. */
function archer(g, level, form) {
  const [coat, scarf, step] = [town(3), scarfOf(level, form), Math.min(level, 3)];
  g.save(); g.scale(1.16, 1.16);
  lad(g, 0, 0, {
    coat, bare: true, step: -0.4, trim: '#5a3520',
    before: (h) => { ink(h, shape([-2.6, -4.6], [-4.4, -4], [-4.2, -2.6], [-2, -3.4]), darker(scarf, 0.2), 0.3); held(h, [-2.4, -2.4], -0.4, (q) => { for (const x of [-0.5, 0.35]) ink(q, shape([x - 0.3, -1], [x - 0.5, -2.8], [x + 0.5, -2.8], [x + 0.3, -1]), '#f3e6c8', 0.24); part(q, [[-0.95, -1.4], [0.95, -1.4], [0.75, 2], [-0.75, 2]], '#8a5a34', { w: 0.32, edge: 0.18 }); }); },
    hat: (h) => {
      part(h, [[-2, -4.8], [0.2, -3.9, 2, -4.6], [2.2, -3.5], [0.2, -2.9, -2.1, -3.7]], scarf, { w: 0.32, edge: 0.2 });
      if (form) crest(h, scarf);
      helmet(['#8f97a8', '#b4bdca', '#dbe3ec'][step - 1], step > 2 ? BRASS : '#6d7588')(h);
    },
    after: (h) => {
      const [x, y] = [4.2, -4];
      bowstave(h, x, y, 4.6, 2, form ? BRASS : '#b9773a');
      arrow(h, x + 1.5, y, 4.4);
      if (form === 'torch') { glow(h, x + 2.4, y - 0.4, 2.4, '255,150,40', 0.9); ink(h, shape([x + 1, y + 0.8], [x + 0.6, y - 1, x + 2, y - 2.4], [x + 3.4, y - 0.8, x + 2.4, y + 0.9]), '#ff9d2e', 0.3, '#7c2a12'); }
      arm(h, [[1.4, -3.9], [2.8, -4], [x + 0.5, y]], coat); arm(h, [[-1.4, -3.9], [-1.8, -3.2], [x - 3.2, y + 0.1]], coat);
    },
  });
  g.restore();
}

/** A spear along +x, the hand on 0,0. `barbs` makes it a heavy one with hooks. */
function spear(h, step, barbs) {
  const steel = ['#a2aab8', '#c3ccd8', '#e6ecf4'][step - 1];
  line(h, [[-4.4, 0], [5, 0]], barbs ? 1.25 : 1); line(h, [[-4.4, 0], [5, 0]], barbs ? 0.75 : 0.52, '#c08a50'); line(h, [[-4, -0.14], [4.6, -0.14]], 0.16, '#ecc48a');
  if (barbs) {
    part(h, [[4.4, -0.7], [3.7, -1.65], [6.2, -1.1], [9.2, 0], [6.2, 1.1], [3.7, 1.65], [4.4, 0.7]], steel, { w: 0.38, edge: 0.24, shine: 0.9 }); line(h, [[4.8, 0], [8.2, 0]], 0.2, darker(steel, 0.4));
    line(h, [[3, -0.5], [3, 0.5]], 0.7, BRASS);
  } else { part(h, [[4.4, -0.45], [5.4, -1.05], [8, 0], [5.4, 1.05], [4.4, 0.45]], steel, { w: 0.34, edge: 0.2, shine: 0.9 }); line(h, [[4.1, -0.45], [4.1, 0.45]], 0.5, step > 2 ? BRASS : '#8a5a34'); }
}
/** His arm drawn back over his shoulder, the spear ready to fly. */
function thrower(g, level, form) {
  const [coat, scarf, step] = [town(3), scarfOf(level, form), rankOf(level)];
  const steel = ['#8f97a8', '#b4bdca', '#dbe3ec'][step - 1];
  const heavy = form === 'pinners';
  g.save(); g.scale(1.16, 1.16);
  lad(g, 0, 0, {
    coat, bare: true, step: -0.6, trim: '#5a3520', beard: heavy ? '#8a4a2a' : step > 1 ? '#7d4f2e' : null,
    before: (h) => {
      if (form === 'javelins') { // more of them in a sheath on his back
        for (const [x, a] of [[-3.3, -0.42], [-2.5, -0.26], [-1.8, -0.1]]) held(h, [x, -4.4], a - Math.PI / 2, (q) => { line(q, [[0, 0], [5.2, 0]], 0.8); line(q, [[0, 0], [5.2, 0]], 0.4, '#c08a50'); ink(q, shape([4.8, -0.7], [7.2, 0], [4.8, 0.7]), steel, 0.28); });
        part(h, [[-3.9, -5], [-1.4, -5], [-1.2, -0.9], [-2.9, -0.7]], '#8a5a34', { w: 0.36, edge: 0.2 });
        line(h, [[-3.6, -3.6], [-1.4, -3.6]], 0.42, BRASS);
      }
      if (heavy) cape(h, scarf);
      if (step > 1) ink(h, shape([-2.2, -4.6], [-4, -3.8], [-3.7, -2.5], [-1.8, -3.4]), darker(scarf, 0.2), 0.3);
    },
    hat: (h) => {
      collar(h, scarf);
      helmet(step > 1 ? steel : '#8a6242', step > 2 ? BRASS : step > 1 ? '#6d7588' : '#5e3f28')(h);
      part(h, [[-1.9, -6.2], [-1.1, -6.7], [-0.75, -4.7], [-1.7, -4.9]], step > 1 ? steel : '#8a6242', { w: 0.28, edge: 0.16 }); // over his cheek
    },
    after: (h) => {
      const r = [1.7, 1.9, 2.1][step - 1] + (form === 'javelins' ? 0.3 : 0);
      if (heavy) { // a coil of rope hangs from his belt, and a spike on his shoulder
        for (const k of [1.3, 0.75]) { h.lineWidth = 0.75; h.strokeStyle = INK; h.stroke(ellipse(2.1, -1.9, k, k * 1.1)); h.lineWidth = 0.4; h.strokeStyle = '#e2c79a'; h.stroke(ellipse(2.1, -1.9, k, k * 1.1)); }
        arm(h, [[1.5, -3.8], [2.9, -3.2], [4, -4.2]], coat);
      } else {
        held(h, [2.7, -2.5], 0, (q) => { part(q, oval(0, 0, r * 0.94, r), form ? BRASS : step > 1 ? steel : '#7a4f2e', { w: 0.38 }); part(q, oval(0, 0, r * 0.72, r * 0.78), banner(), { w: 0.22, edge: 0.2 }); part(q, oval(0, 0, 0.55), step > 2 ? BRASS : steel, { w: 0.24, edge: 0.18 }); });
      }
      held(h, [-2.5, heavy ? -10.4 : -9.9], heavy ? -0.1 : -0.05, (q) => spear(q, step, heavy));
      arm(h, [[-1.5, -4], [-3.4, -6.4], [-2.5, heavy ? -10.2 : -9.7]], coat);
      if (step > 2) part(h, [[-2.9, -4.4], [-2.3, -5.4, -0.8, -4.9], [-0.7, -3.6], [-2.6, -3.3]], steel, { w: 0.32, edge: 0.2, shine: 0.8 });
    },
  });
  g.restore();
}

function flame(g, x, y, k = 1) {
  glow(g, x, y - k, 2.6 * k, '255,150,40', 0.85);
  ink(g, shape([x - 0.9 * k, y + 0.2 * k], [x - 1.2 * k, y - 1.4 * k, x - 0.1 * k, y - 2.8 * k], [x + 0.2 * k, y - 1.7 * k], [x + 1.2 * k, y - 1.3 * k, x + 0.8 * k, y + 0.3 * k]), '#ff9d2e', 0.28, '#7c2a12');
  g.fillStyle = '#ffe9a0'; g.fill(ellipse(x, y - 0.5 * k, 0.36 * k, 0.62 * k));
}
/** A pot of fire on 0,0: clay, then with iron hoops, then of iron. */
function pot(h, step, r = 1.85) {
  const color = ['#b8683c', '#a4583a', '#4a5062'][step - 1];
  part(h, oval(0, 0, r, r * 0.95), color, { w: 0.4, edge: 0.36 });
  if (step > 1) for (const y of [-0.42, 0.42]) { const w = r * Math.sqrt(1 - y * y); line(h, curve([-w, y * r], [0, y * r + 0.55], [w, y * r], 6), 0.62); line(h, curve([-w, y * r], [0, y * r + 0.55], [w, y * r], 6), 0.34, step > 2 ? BRASS : '#8f97a8'); }
  h.fillStyle = lighter(color, 0.55); h.fill(ellipse(-r * 0.42, -r * 0.42, r * 0.24, r * 0.16));
  part(h, [[-0.75, -r * 0.8], [0.75, -r * 0.8], [0.95, -r * 1.25], [-0.95, -r * 1.25]], step > 2 ? BRASS : darker(color, 0.12), { w: 0.3, edge: 0.16 });
}
/** Fire in a bottle: a tall jar that glows. */
function jar(h) {
  glow(h, 0, 0, 3, '255,190,40', 0.55);
  part(h, [[-0.6, -2.7], [0.6, -2.7], [0.7, -1.6], [1.9, -0.6, 1.4, 0.9], [0.6, 2.1], [-0.6, 2.1], [-1.4, 0.9], [-1.9, -0.6, -0.7, -1.6]], '#ffb52e', { w: 0.38, edge: 0.32, shine: 0.9 });
  h.fillStyle = '#fff0b0'; h.fill(ellipse(-0.45, -0.1, 0.28, 0.75));
  line(h, [[-0.8, -2.4], [0.8, -2.4]], 0.7, BRASS);
}
/** A burning pot in the air, or a jar of naphtha. */
export function firepot(g, bottle) { if (bottle) { g.scale(0.85, 0.85); jar(g); flame(g, 0, -2.6, 0.8); } else { pot(g, 2, 1.9); flame(g, 0, -2.3, 0.9); } }
/** In a leather apron, a pot with a burning rag in his raised hand. */
function bombardier(g, level, form) {
  const [coat, scarf, step] = [town(3), scarfOf(level, form), rankOf(level)];
  const burner = form === 'naphtha';
  const leather = ['#8a5a34', '#7a4a2c', '#5e3a28'][step - 1];
  g.save(); g.scale(1.16, 1.16);
  lad(g, 0, 0, {
    coat, bare: true, step: -0.4, apron: leather, beard: burner ? null : ['#54362a', '#a8582c', '#d8cfc4'][step - 1],
    before: (h) => {
      if (form === 'barrage') { // a basket of pots on his back
        for (const [x, y] of [[-3.7, -6.5], [-2.3, -7.2]]) held(h, [x, y], 0, (q) => pot(q, 3, 1.25));
        part(h, [[-5, -6.2], [-1.4, -6.2], [-1.6, -1.6], [-4.4, -1.6]], '#a8713f', { w: 0.4, edge: 0.25 });
        for (const y of [-5, -3.6, -2.4]) line(h, [[-4.8 + (y + 6.2) * 0.12, y], [-1.6, y]], 0.24, '#6f4528');
      } else ink(h, shape([-2, -4.7], [-4, -4], [-3.6, -2.7], [-1.7, -3.5]), darker(scarf, 0.2), 0.3);
    },
    hat: (h) => {
      if (burner) { // a hood against the heat, with a glass to look through
        part(h, [[-2.5, -3.6], [-2.9, -8.9, 0.1, -9.2], [3, -8.9, 2.6, -3.7], [0.2, -2.7, -2.5, -3.6]], '#6a4a3a', { w: 0.42, edge: 0.32, shine: 0.6 });
        part(h, [[-1, -7], [2.5, -7], [2.4, -5], [-0.8, -5]], BRASS, { w: 0.32, edge: 0.18 });
        part(h, [[-0.6, -6.6], [2, -6.6], [1.95, -5.4], [-0.45, -5.4]], '#ffcf4a', { w: 0.2, edge: 0.2 }); line(h, [[-0.1, -6.3], [0.5, -5.7]], 0.22, '#fff6d8');
        for (const x of [0.1, 0.8, 1.5]) line(h, [[x, -4.4], [x, -3.7]], 0.32, '#2b1a18');
        line(h, curve([-2.6, -4], [0.2, -3], [2.6, -4.1], 6), 0.5, scarf);
        return;
      }
      if (step < 2) collar(h, scarf);
      helmet(['#5a4434', '#6d7588', '#454c5e'][step - 1], step > 2 && BRASS)(h);
      line(h, [[-2.2, -7.3], [2.3, -7.6]], 0.7, '#3a2620'); // his goggles, pushed up
      for (const x of [0, 1.55]) { part(h, oval(x, -7.75, 0.78, 0.72, 12), BRASS, { w: 0.26, edge: 0.14 }); h.fillStyle = '#bfe8f2'; h.fill(ellipse(x, -7.75, 0.42, 0.38)); }
    },
    after: (h) => {
      line(h, [[-1.8, -4.3], [1.9, -1.6]], 0.85); line(h, [[-1.8, -4.3], [1.9, -1.6]], 0.45, scarf);
      const [x, y] = [3.9, -6.2];
      if (burner) { held(h, [x + 0.2, y - 2.4], 0.2, jar); flame(h, x + 0.8, y - 5.2, 0.8); } else { held(h, [x + 0.2, y - 2], 0.12, (q) => pot(q, step)); flame(h, x + 0.5, y - 4.4, 0.85); }
      arm(h, [[1.4, -3.8], [3.3, -4], [x, y]], coat, burner ? '#5e3a28' : SKIN);
      if (form === 'barrage') held(h, [-1.6, -0.9], 0, (q) => pot(q, 3, 1.35));
      else if (step > 1) for (const px of [-1.3, 0.2]) held(h, [px, -1], 0, (q) => part(q, oval(0, 0, 0.72, 0.68, 12), ['', '#a4583a', '#4a5062'][step - 1], { w: 0.26, edge: 0.2 }));
      arm(h, [[-1.5, -3.8], [-2.4, -2.9], [-1.8, -2]], coat, burner ? '#5e3a28' : SKIN);
    },
  });
  g.restore();
}

/** In a long robe and a pointed hat, the light of his staff ready. */
function wizard(g, level, form) {
  const [scarf, step] = [scarfOf(level, form), rankOf(level)];
  const hexer = form === 'hexers';
  const robe = hexer ? '#4a3560' : town(3);
  const trim = form ? BRASS : ['#cfc6b4', '#dfe3ea', BRASS][step - 1];
  const light = { stormers: ['#ffe45a', '255,225,90', '#fffbe0'], hexers: ['#d07aff', '200,110,255', '#f8e6ff'] }[form] ?? ['#8fe8ff', '130,225,255', '#f2fdff'];
  g.save(); g.scale(1.16, 1.16);
  lad(g, 0, 0, {
    coat: robe, robe: true, bare: true, beard: hexer ? null : ['#7d5a3c', '#a8a4a8', '#f1eef4'][step - 1],
    before: (h) => {
      if (form === 'stormers') part(h, [[-0.8, -4.9], [-3, -5, -4.4, -4.1], [-5.4, -3.5, -6.5, -4], [-6.2, -2.8, -5.3, -2.3], [-5.9, -1.5, -6.3, -0.9], [-4.4, -0.3, -3, -0.7], [-2, -0.9, -1, -0.3]], darker(scarf, 0.08), { round: true, w: 0.38, edge: 0.28 }); // his cloak in the wind
      if (hexer) cape(h, town(3), 0.3);
    },
    hat: (h) => {
      if (hexer) { // a deep hood, two lights in its shade
        part(h, [[-2.4, -3.7], [-3, -7.8, -1.4, -9.2], [-1, -10.8, -2.4, -12.2], [0.9, -11.6, 1.5, -9.2], [3.1, -8.4, 2.6, -3.8], [0.2, -2.8, -2.4, -3.7]], robe, { round: true, w: 0.44, edge: 0.32 });
        part(h, [[-1.5, -4.4], [-1.9, -7.8, 0.4, -8.4], [2.4, -7.8, 2.1, -4.4], [0.3, -3.6, -1.5, -4.4]], BRASS, { w: 0.24, edge: 0.14 });
        ink(h, shape([-1.1, -4.6], [-1.4, -7.4, 0.4, -7.9], [2, -7.4, 1.7, -4.6], [0.3, -4, -1.1, -4.6]), '#1f1228', 0.2);
        for (const x of [-0.2, 1.05]) { glow(h, x, -6, 0.9, light[1], 0.8); h.fillStyle = light[2]; h.fill(ellipse(x, -6, 0.32, 0.4)); }
        return;
      }
      const cloth = form === 'stormers' ? '#33415f' : robe;
      h.save(); h.translate(0, -0.85); // clear of his eyes
      part(h, [[-1.95, -7], [-1.4, -9.6, -1.2, -11.4], [-1.6, -12.8, -3.4, -13.2], [-0.2, -14.6, 0.9, -11.6], [1.7, -9.4, 2.3, -7.1], [0.2, -6.4, -1.95, -7]], cloth, { round: true, w: 0.42, edge: 0.32 });
      if (step > 1) { h.fillStyle = trim; for (const [x, y, r] of [[-0.5, -9.8, 0.34], [0.6, -10.8, 0.28], [0.2, -8.9, 0.24]]) h.fill(ellipse(x, y, r)); }
      part(h, [[-3.4, -6.5], [0.2, -5.7, 3.7, -6.7], [3.6, -7.3], [2.2, -7.5], [0.2, -7, -1.9, -7.4], [-3.4, -7.1]], cloth, { w: 0.38, edge: 0.25 }); // its brim
      line(h, curve([-1.95, -7.5], [0.2, -6.9], [2.25, -7.6], 6), 0.62, trim);
      h.restore();
    },
    after: (h) => {
      line(h, curve([-2.1, -0.2], [0, 0.75], [2.1, -0.2], 8), 0.55, trim);
      if (step > 1 && !hexer) { line(h, [[-1.7, -3.9], [1.7, -1.7]], 0.75); line(h, [[-1.7, -3.9], [1.7, -1.7]], 0.42, scarf); }
      const [x, y] = [3.6, -3.7]; // the staff
      line(h, [[x, 0.4], [x + 0.1, -8.4]], 1.15); line(h, [[x, 0.4], [x + 0.1, -8.4]], 0.62, ['#8a5a34', '#6f4a38', '#5a4452'][step - 1]);
      glow(h, x + 0.1, -10, step > 2 ? 4 : 3.2, light[1], 0.85);
      if (form === 'stormers') { // a fork that holds the lightning
        for (const s of [-1, 1]) part(h, limbOf(curve([x + 0.1, -8], [x + 0.1 + s * 2.6, -8.6], [x + 0.1 + s * 1.5, -12], 7), (q) => 0.5 * (1 - q * 0.75)), BRASS, { w: 0.3, edge: 0.16 });
        ink(h, shape([x + 0.5, -13], [x - 0.9, -10.4], [x - 0.1, -10.4], [x - 0.5, -8.4], [x + 1.2, -11], [x + 0.35, -11]), light[0], 0.3, '#7a5208');
      } else if (hexer) { // a moon, its light between the horns
        part(h, [[x - 1, -8.4], [x - 2.9, -10.4, x - 0.9, -12.7], [x - 1.5, -10.4, x + 0.1, -9.6], [x + 1.7, -10.4, x + 1.1, -12.7], [x + 3.1, -10.4, x + 1.2, -8.4], [x + 0.1, -7.9, x - 1, -8.4]], BRASS, { w: 0.32, edge: 0.2 });
        ink(h, ellipse(x + 0.1, -11.1, 0.95, 1), light[0], 0.3); h.fillStyle = light[2]; h.fill(ellipse(x - 0.15, -11.4, 0.36, 0.34));
      } else {
        for (const s of step > 1 ? [-1, 1] : []) part(h, limbOf(curve([x + 0.1, -7.9], [x + 0.1 + s * 2.1, -8.6], [x + 0.1 + s * 1.1, -10.6], 6), (q) => 0.45 * (1 - q * 0.8)), step > 2 ? BRASS : '#8f97a8', { w: 0.28, edge: 0.14 });
        ink(h, shape([x - 0.9, -9.7], [x + 0.1, -12.3 - step * 0.3], [x + 1.1, -9.7], [x + 0.1, -8]), light[0], 0.34, '#24607a');
        h.fillStyle = light[2]; h.fill(shape([x - 0.5, -9.7], [x, -11.6], [x + 0.1, -8.8]));
      }
      if (step > 2) part(h, [[-2.5, -3.3], [-2, -4.9, 0, -4.5], [2, -4.9, 2.5, -3.3], [0, -2.2, -2.5, -3.3]], hexer ? '#6a4f86' : lighter(robe, 0.18), { w: 0.32, edge: 0.2 });
      arm(h, [[1.4, -3.8], [2.5, -3.2], [x, y]], robe);
      if (form) { arm(h, [[-1.5, -3.8], [-3, -4.2], [-3.9, -5.8]], robe); glow(h, -4.1, -7.2, 2.2, light[1], 0.9); ink(h, ellipse(-4.1, -7.2, 0.8), light[2], 0.26, darker(light[0], 0.4)); } else arm(h, [[-1.4, -3.7], [-0.6, -2.5], [0.7, -2.6]], robe);
    },
  });
  g.restore();
}

const MEN = { archers: archer, spears: thrower, pots: bombardier, mages: wizard };
/** Somebody of the unit `kind` on the wall. */
export const defender = (g, kind, level, form) => MEN[kind](g, level, form);
/** What their banner shows, about 6 high round 0,0. */
export const SIGNS = {
  archers: (g, c) => { line(g, [[0, 2.6], [0, -2.4]], 1, c); g.fillStyle = c; g.fill(shape([-1.8, -1], [0, -3.8], [1.8, -1])); },
  spears: (g, c) => { for (const s of [-1, 1]) { line(g, [[s * -1.6, 2.6], [s * 1.3, -1.8]], 0.7, c); g.fillStyle = c; g.fill(shape([s * 0.5, -1.7], [s * 2.3, -3.5], [s * 1.9, -0.8])); } },
  pots: (g, c) => { g.fillStyle = c; g.fill(ellipse(0, 1, 2, 1.8)); g.fill(shape([-0.9, -1.6], [0.9, -1.6], [0.7, -0.4], [-0.7, -0.4])); g.fill(shape([-0.7, -1.9], [-0.7, -3, 0.2, -3.9], [0.9, -2.8, 0.6, -1.9])); },
  mages: (g, c) => { g.fillStyle = c; g.fill(shape(...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 - Math.PI / 2; const r = i % 2 ? 0.95 : 3.1; return [Math.cos(a) * r, Math.sin(a) * r - 0.3]; }))); },
};
