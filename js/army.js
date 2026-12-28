// Your own side in arms: the soldiers of the Barracks, whoever comes out of the Tavern, those for hire and the archers on the walls. Built like the crews in js/folk.js.
// In game units, the feet on 0,0, looking right. js/creatures.js paints every pose of them once, next to the horde.
import { INK, darker, lighter, ellipse, shape, ink, line, glow } from './paint.js';
import { SKIN, IRON, STEEL, BRASS, part, oval, curve, limbOf, rivet } from './craft.js';
import { lad, arm, helmet, town, banner } from './folk.js';
import { kingdom, worn } from './kingdom.js';

const steelOf = (level) => ['#a2aab8', '#bcc6d3', '#dbe3ec'][level - 1];
/** What a pose of js/creatures.js means for a man: `rest` while he walks or stands, `back` with his arm drawn back, `blow` as he strikes, `dead`. */
const stateOf = ({ reach = 0, raised, dead }) => (dead ? 'dead' : raised ? 'back' : reach > 0.5 ? 'blow' : 'rest');
const held = (g, [x, y], angle, draw) => { g.save(); g.translate(x, y); g.rotate(angle); draw(g); g.restore(); };

/** Where the hand goes and how the weapon points, for one hand and for two. A weapon lies along +x from the hand. */
const ONE = { rest: [[-2.7, -2.5], -1.95], back: [[-2.9, -6.1], -2.65], blow: [[3.3, -3.7], 0.04] };
const TWO = { rest: [[2.9, -2.6], -1.38], back: [[-2.7, -6.8], -2.5], blow: [[3.3, -3], 0.16] };
/** A man in arms, `k` times as large as one of a crew. `shield` is drawn round 0,0, `weapon` as in ONE; `both` hands on it if set. */
function fighter(g, pose, k, { weapon, shield, both = false, before, after, sleeve, hand = SKIN, coat, ...looks }) {
  const state = stateOf(pose);
  const grip = (both ? TWO : ONE)[state];
  const cloth = sleeve ?? coat;
  const wield = (h) => weapon && held(h, ...grip, weapon);
  const reach = (h, far = false) => { // the arm that holds it; `far` is the other one, for two hands
    if (!weapon) return;
    const [x, y] = grip[0];
    if (far) arm(h, state === 'back' ? [[1.3, -4.2], [0, -6.4], [x + 0.9, y - 0.5]] : [[1.5, -3.8], [2.2, -3], [x + 0.2, y - 0.6]], cloth, hand);
    else if (state === 'back') arm(h, [[-1.5, -3.8], [-2.9, -4.7], [x, y]], cloth, hand);
    else if (state === 'blow') arm(h, [[-1.4, -3.9], [0.9, -3.3], [x, y]], cloth, hand);
    else arm(h, both ? [[-1.4, -3.7], [0.6, -2.2], [x - 0.2, y + 0.9]] : [[-1.8, -3.7], [-2.7, -3.3], [x, y]], cloth, hand);
  };
  g.save(); g.scale(k, k);
  if (state === 'dead') { // on his back, his arms beside him
    if (weapon) held(g, [0.6, 0.5], 0.05, weapon);
    g.translate(4.4, -2.1); g.rotate(-Math.PI / 2);
    lad(g, 0, 0, { ...looks, coat, bare: true, out: true, before: (h) => before?.(h, state), after: (h) => { after?.(h, state); arm(h, [[0.4, -3.4], [1.2, -2.4], [0.8, -1.3]], cloth, hand); } });
  } else {
    lad(g, 0, 0, {
      ...looks, coat, bare: true, step: state === 'blow' ? -1 : state === 'back' ? -0.5 : pose.step ?? 0, lift: (pose.lift ?? 0) * 3, lean: state === 'blow' ? 0.13 : state === 'back' ? -0.1 : 0,
      before: (h) => { if (state === 'back') { wield(h); if (both) reach(h, true); } before?.(h, state); if (state === 'back') reach(h); },
      after: (h) => {
        after?.(h, state);
        if (!both && state === 'rest') { wield(h); reach(h); }
        if (shield) held(h, state === 'blow' ? [0.5, -1.9] : [2.3, -2.3], 0, shield);
        if (!both && state === 'blow') { wield(h); reach(h); }
        if (both && state !== 'back') { wield(h); reach(h, true); reach(h); }
      },
    });
  }
  g.restore();
}

// ---------- what they carry ----------

const blade = (long, w, steel, hilt = IRON) => (h) => {
  part(h, [[0.5, -w], [long, -w], [long + w * 2.1, 0], [long, w], [0.5, w]], steel, { w: 0.36, edge: 0.2, shine: 0.9 }); line(h, [[1, 0.1], [long, 0.1]], 0.2, darker(steel, 0.4));
  part(h, [[-1.2, -0.4], [0.4, -0.4], [0.4, 0.4], [-1.2, 0.4]], '#5a3520', { w: 0.26, edge: 0.1 }); part(h, [[0.1, -w * 2.2], [0.8, -w * 2.2], [0.8, w * 2.2], [0.1, w * 2.2]], hilt, { w: 0.3, edge: 0.18 });
};
/** The sign of the town, a tower with battlements. */
const sign = (h, k = 1) => { h.fillStyle = kingdom === 'white' ? '#4a4654' : '#f4f1e6'; h.fill(shape(...[[-0.85, 0.95], [-0.6, -0.35], [-0.95, -0.45], [-0.95, -1.35], [-0.5, -1.35], [-0.5, -0.95], [-0.2, -0.95], [-0.2, -1.35], [0.2, -1.35], [0.2, -0.95], [0.5, -0.95], [0.5, -1.35], [0.95, -1.35], [0.95, -0.45], [0.6, -0.35], [0.85, 0.95]].map(([x, y]) => [x * k, y * k]))); };
const kite = (rim) => (h) => {
  const q = (k) => [[-1.76 * k, -2.2 * k], [0, -2.64 * k, 1.76 * k, -2.2 * k], [1.85 * k, 0.53 * k, 0, 2.64 * k], [-1.85 * k, 0.53 * k, -1.76 * k, -2.2 * k]];
  part(h, q(1), rim, { w: 0.4 }); part(h, q(0.74), banner(), { w: 0.22, edge: 0.22 }); sign(h, 0.86);
};
const boards = (steel) => (h) => { // round and wooden, with a boss
  part(h, oval(0, 0, 1.9, 2.07), '#7a4f2e', { w: 0.38 }); part(h, oval(0, 0, 1.54, 1.72), '#a8713f', { w: 0.2, edge: 0.2 });
  for (const u of [-0.66, 0.05, 0.75]) line(h, [[u, -1.4 + Math.abs(u) * 0.3], [u, 1.4 - Math.abs(u) * 0.3]], 0.2, '#6a4426');
  part(h, oval(0, 0, 0.7), steel, { w: 0.28, edge: 0.22 });
};
const bowstave = (h, x, y, tall, pull, wood) => { // a bow held upright at x, y, its string drawn back by `pull`
  line(h, [[x - 1.1, y - tall], [x - 1.1 - pull, y], [x - 1.1, y + tall]], 0.22, '#f3e6c8');
  part(h, limbOf([...curve([x - 1.2, y - tall], [x + 0.6, y - tall * 0.7], [x + 0.5, y], 7), ...curve([x + 0.5, y], [x + 0.6, y + tall * 0.7], [x - 1.2, y + tall], 7).slice(1)], (q) => 0.18 + Math.sin(q * Math.PI) * 0.32), wood, { w: 0.32, edge: 0.18 });
};
const arrow = (h, x, y, tail, point = '#e6ecf4') => { line(h, [[x - tail, y], [x, y]], 0.62); line(h, [[x - tail, y], [x, y]], 0.28, '#e2c79a'); ink(h, shape([x - 0.2, y - 0.6], [x + 1.3, y], [x - 0.2, y + 0.6]), point, 0.28); };
const crest = (h, color) => part(h, [[0, -8], [-1.4, -10.6, -3.9, -9.6], [-3.4, -9.1], [-4, -7.4], [-2.2, -7.9, -1.3, -7]], color, { w: 0.36, edge: 0.25 });
const cape = (h, color, long = -0.2) => part(h, [[-1.4, -4.6], [-3.4, -3, -3.9, long], [-2.5, long - 0.5], [-1.4, long + 0.3], [0.6, -3.4]], color, { w: 0.36, edge: 0.25 });
/** A hood with a point that hangs back; the face looks out of its shade. */
const cowl = (color, rim) => (h) => {
  part(h, [[-2.3, -3.9], [-2.8, -7.6, -1.2, -8.8], [-1.6, -9.8, -3.4, -9.7], [-0.6, -11.4, 1.2, -8.9], [2.7, -8.2, 2.5, -6.3], [1.6, -7.3, 0.4, -7.1], [-1.3, -6.8, -1, -4.4], [-1.5, -3.6, -2.3, -3.9]], color, { w: 0.42, edge: 0.32 });
  if (rim) line(h, [[2.3, -6.6], [1.4, -7.2], [0.4, -7], [-0.8, -6.3], [-1, -4.7]], 0.42, rim);
};

// ---------- the soldiers ----------

/** Who fights on foot or on a horse for the town: `(g, pose, level)`, with poses as in js/creatures.js or `{ dead: true }`. Only the footman has levels, those of his Barracks. */
export const ARMY = {
  footman: (g, pose, level = 1) => fighter(g, pose, 1.3, {
    coat: town(level), trim: level > 2 ? BRASS : '#6a4426', beard: '#7d4f2e',
    weapon: blade(4.2 + level * 0.35, 0.62 + level * 0.06, steelOf(level), level > 2 ? BRASS : IRON), shield: level === 1 ? boards(steelOf(1)) : kite(level > 2 ? BRASS : steelOf(2)),
    hat: (h) => {
      if (level > 2) crest(h, banner());
      helmet(['#8a6242', '#a3adbd', '#cdd6e1'][level - 1], ['#5e3f28', '#6d7588', BRASS][level - 1])(h);
      if (level > 1) part(h, [[0.6, -7], [1.15, -7], [1.1, -5.1], [0.65, -5.1]], level > 2 ? BRASS : '#a3adbd', { w: 0.22, edge: 0.12 }); // the bar over his nose
    },
    before: (h) => { if (level > 2) cape(h, darker(town(3), 0.15)); },
    after: (h) => { if (level > 1) part(h, oval(-1.75, -3.8, 1, 0.85, 14), steelOf(level), { w: 0.3, edge: 0.2 }); },
  }),
  // The wall of shields: a helmet that shows only his eyes, and a shield he can hide behind.
  shield: (g, pose) => fighter(g, pose, 1.36, {
    coat: town(3), trim: BRASS, weapon: blade(3.9, 0.7, STEEL, BRASS),
    hat: (h) => {
      part(h, [[-2.1, -4.1], [-2.5, -8.8, 0.2, -8.9], [2.7, -8.8, 2.4, -4.5], [0.8, -3.6, -2.1, -4.1]], '#aeb9ca', { w: 0.42, edge: 0.32, shine: 0.85 });
      h.fillStyle = '#22161c'; h.fill(shape([-0.5, -6.5], [2.4, -6.4], [2.4, -5.3], [1.2, -5.3], [1.1, -4.2], [0.5, -4.2], [0.4, -5.3], [-0.5, -5.4]));
      for (const e of [0.2, 1.7]) { h.fillStyle = '#fff3d8'; h.fill(ellipse(e, -5.9, 0.24, 0.3)); }
      part(h, [[-2.9, -7.2], [-2.9, -10.9, 0.4, -10.7], [2.2, -10.4, 2.4, -8.2], [1.2, -9, 0.1, -8.9], [-1.8, -8.9, -2.9, -7.2]], banner(), { w: 0.38, edge: 0.26 });
    },
    after: (h) => part(h, oval(-1.75, -3.8, 1.15, 1, 14), '#aeb9ca', { w: 0.3, edge: 0.2 }),
    shield: (h) => {
      const q = (k) => [[-1.9 * k, -3.6 * k], [0, -4.1 * k, 1.9 * k, -3.6 * k], [2 * k, 2.2 * k], [0, 2.9 * k, -2 * k, 2.2 * k]];
      part(h, q(1), BRASS, { w: 0.42, edge: 0.28, shine: 0.85 }); part(h, q(0.8), banner(), { w: 0.22, edge: 0.24 });
      h.save(); h.translate(0, -0.8); sign(h, 0.95); h.restore(); for (const [x, y] of [[-1.5, -3.1], [1.5, -3.1], [-1.55, 1.7], [1.55, 1.7]]) rivet(h, x, y, 0.3, '#8a5f1c');
    },
  }),
  // The demon hunter: the patched hood of his house, a mask, and a sword for two hands.
  hunter: (g, pose) => { const cloth = worn('#33447a'); fighter(g, pose, 1.36, {
    coat: darker(cloth, 0.12), trim: BRASS, both: true, weapon: blade(7.2, 1, '#d5dde9', BRASS),
    before: (h) => cape(h, darker(cloth, 0.35), 0.2),
    hat: (h) => {
      part(h, [[-1.7, -5.2], [0.4, -4.8, 2, -5.2], [1.8, -3.7], [0.3, -3.1], [-1.5, -3.6]], '#8a3b34', { w: 0.3, edge: 0.2 }); // the mask
      part(h, [[-2.7, -6.1], [-2.4, -8.6, -1.3, -10.2], [-1.5, -11.6, -3.6, -12.4], [0.6, -12.6, 1.4, -9.6], [2.3, -8.2, 2.9, -6.8], [0.4, -7.5, -2.7, -6.1]], cloth, { w: 0.42, edge: 0.32 });
      line(h, [[-2.5, -6.4], [0.2, -7.3], [2.6, -6.9]], 1.15); line(h, [[-2.5, -6.4], [0.2, -7.3], [2.6, -6.9]], 0.62, BRASS);
      part(h, [[-0.7, -9.6], [0.6, -9.8], [0.7, -8.6], [-0.6, -8.4]], darker(cloth, 0.28), { w: 0.2, edge: 0.12 }); line(h, [[-0.9, -9], [-0.4, -9]], 0.2, '#c8cfe4'); line(h, [[0.4, -9.2], [0.9, -9.2]], 0.2, '#c8cfe4');
    },
    after: (h) => { part(h, [[-2.9, -4.5], [-3.7, -5.6, -3.1, -7], [-2.6, -5.4, -1.5, -4.9]], '#b8453a', { w: 0.3, edge: 0.16 }); part(h, oval(-1.8, -4, 1.05, 0.85, 14), '#ece3cd', { w: 0.3, edge: 0.2 }); }, // the horn of his last devil
  }); },
  // The crossbowman: a hat like a bowl, his shield on his back.
  crossbow(g, pose) {
    const state = stateOf(pose);
    const shot = state === 'blow';
    const bow = (h) => {
      part(h, [[-2.2, -0.2], [-1.8, -0.75], [4.4, -0.5], [4.4, 0.45], [-0.6, 0.6], [-2, 1.1]], '#8a5530', { w: 0.36, edge: 0.2 });
      line(h, [[2.9, -2.7], [shot ? 2.9 : 0.8, -0.5], [2.9, 1.9]], 0.24, '#f3e6c8');
      if (!shot) arrow(h, 5.1, -0.7, 4.2);
      part(h, limbOf([...curve([2.7, -3], [4.6, -2.2], [4.5, -0.3], 6), ...curve([4.5, -0.3], [4.6, 1.5], [2.7, 2.2], 6).slice(1)], (q) => 0.24 + Math.sin(q * Math.PI) * 0.4), '#aeb9ca', { w: 0.34, edge: 0.2, shine: 0.85 });
    };
    const at = { rest: [[1.1, -2.6], 0.12], back: [[1.6, -4], -0.02], blow: [[1.1, -4], -0.08] }[state];
    fighter(g, pose, 1.36, {
      coat: town(3), trim: '#cf5a30', beard: '#a8582c', apron: '#cf6a3a', weapon: state === 'dead' ? bow : null,
      before: (h) => { if (state === 'dead') return; part(h, [[-4.6, -6.6], [-3, -7.6, -1.2, -6.8], [-1, -1], [-2.8, -0.2, -4.6, -1.2]], BRASS, { w: 0.4 }); part(h, [[-4, -6.1], [-2.9, -6.8, -1.6, -6.2], [-1.4, -1.6], [-2.8, -1, -4, -1.7]], banner(), { w: 0.2, edge: 0.2 }); },
      hat: (h) => { part(h, [[-1.7, -6.8], [-1.8, -9.4, 0.2, -9.4], [2.2, -9.4, 2.2, -6.8]], '#aeb9ca', { w: 0.42, edge: 0.3, shine: 0.85 }); part(h, [[-3.3, -6], [-1.8, -7.6, 0.3, -7.6], [2.4, -7.6, 3.7, -6.2], [0.4, -6.9, -3.3, -6]], '#aeb9ca', { w: 0.4, edge: 0.26, shine: 0.85 }); },
      after: (h) => { if (state === 'dead') return; held(h, ...at, bow); arm(h, [[1.5, -3.7], [2.4, -2.8], [at[0][0] + 2.4, at[0][1] + 0.7]], town(3)); arm(h, [[-1.4, -3.7], [-1, -2.6], [at[0][0] - 0.3, at[0][1] + 0.6]], town(3)); },
    });
  },
  ranger(g, pose) { // for hire: a green hood and a bow as tall as he is
    const state = stateOf(pose);
    const [green, pull] = ['#4c9a55', state === 'back' ? 1.7 : 0];
    fighter(g, pose, 1.36, {
      coat: '#6f8a4a', trim: '#5e3f28', beard: '#c98a4a', weapon: state === 'dead' ? (h) => held(h, [2, 0], 1.57, (q) => bowstave(q, 0, 0, 4.4, 0, '#9a5f34')) : null,
      before: (h) => { cape(h, darker(green, 0.2), 0); held(h, [-2.6, -4.6], -0.35, (q) => { for (const x of [-0.5, 0.35]) ink(q, shape([x - 0.3, -1.6], [x - 0.6, -3.3], [x + 0.6, -3.3], [x + 0.3, -1.6]), '#f3e6c8', 0.26); part(q, [[-1, -2], [1, -2], [0.8, 2.4], [-0.8, 2.4]], '#7a4f2e', { w: 0.34, edge: 0.2 }); }); },
      hat: cowl(green, '#dfeac0'),
      after: (h) => {
        if (state === 'dead') return;
        const [x, y] = state === 'rest' ? [3.7, -3.2] : [4.1, -4.1];
        bowstave(h, x, y, 4.5, pull, '#a5643a');
        if (state === 'back') arrow(h, x + 1.6, y, 4.2);
        arm(h, [[1.5, -3.8], [2.6, y + 0.3], [x + 0.4, y]], green); arm(h, state === 'back' ? [[-1.4, -3.8], [-1.7, -2.9], [x - 1.1 - pull, y + 0.1]] : [[-1.5, -3.8], [-2.3, -2.8], [-1.6, -1.8]], green);
      },
    });
  },
  // From the tavern: bald, a moustache wider than his head, and the stool he sat on.
  brawler: (g, pose) => fighter(g, pose, 1.42, {
    coat: '#e0913c', trim: '#5a3520', sleeve: SKIN, both: true,
    weapon: (h) => { // held by one leg
      for (const s of [-1, 1]) { line(h, [[4.7, s * 0.9], [1.1, s * 1.9]], 1); line(h, [[4.7, s * 0.9], [1.1, s * 1.9]], 0.5, '#9a6238'); }
      line(h, [[-0.8, 0], [4.8, 0]], 1.25); line(h, [[-0.8, 0], [4.8, 0]], 0.7, '#b57a48'); part(h, [[4.4, -2.4], [6, -2.2], [6, 2.2], [4.4, 2.4]], '#c78a50', { w: 0.42, edge: 0.3 });
    },
    after: (h) => { part(h, [[0.2, -4.9], [0.9, -5.2, 1.6, -4.9], [2.6, -4.4, 3.4, -5.3], [3.4, -3.7, 1.8, -3.6], [1, -3.6, 0.8, -4.1], [0.4, -3.4, -0.6, -3.5], [-1.8, -3.6, -1.8, -5], [-0.8, -4.3, 0.2, -4.9]], '#8a4a26', { w: 0.32, edge: 0.2 }); ink(h, ellipse(-1.55, -5.5, 0.45, 0.6), SKIN, 0.26); line(h, [[-0.3, -6.8], [0.6, -6.5]], 0.36, '#8a4a26'); line(h, [[1.1, -6.5], [1.8, -6.7]], 0.36, '#8a4a26'); }, // an ear and his brows
  }),
  // The old demon hunter: a beard to the belt, a horned skull on his shoulder and a scythe.
  slayer: (g, pose) => fighter(g, pose, 1.72, {
    coat: '#5d3568', trim: BRASS, both: true, beard: null,
    weapon: (h) => {
      part(h, [[6.6, -0.5], [8, -0.3], [8.4, 3, 4.2, 5.4], [6.2, 2.8, 6.4, 0.4]], '#e4dfd2', { w: 0.36, edge: 0.22, shine: 0.85 });
      line(h, [[-3, 0], [7.6, 0]], 0.95); line(h, [[-3, 0], [7.6, 0]], 0.5, '#8a5a3a'); part(h, [[6.4, -0.8], [7.6, -0.8], [7.6, 0.8], [6.4, 0.8]], BRASS, { w: 0.28, edge: 0.16 });
    },
    before: (h) => cape(h, '#3f2448', 0.2), hat: cowl('#7b3f86', BRASS),
    after: (h) => {
      part(h, [[-0.9, -5.4], [0.2, -4.6, 0.9, -4.8], [1.6, -4.7, 2.1, -5.3], [2.2, -3, 1, -0.6], [-0.6, -2.6, -0.9, -5.4]], '#f3eee6', { w: 0.3, edge: 0.2 }); for (const x of [0.2, 1]) line(h, [[x, -4.2], [0.9 * x + 0.1, -2.2]], 0.16, '#a89ca8');
      for (const [a, b, c] of [[[-2.6, -4.9], [-4.4, -5.6], [-3.9, -7.6]], [[-1.4, -5], [-0.9, -6.4], [-1.7, -7.4]]]) part(h, limbOf(curve(a, b, c, 6), (q) => 0.5 * (1 - q * 0.9)), '#b8453a', { w: 0.28, edge: 0.14 });
      part(h, [[-3.2, -4.6], [-2.9, -5.6, -2, -5.6], [-1, -5.6, -0.9, -4.6], [-1.3, -3.9], [-1.5, -3.1], [-2.5, -3.1], [-2.7, -3.9]], '#f1ead8', { w: 0.3, edge: 0.18 }); for (const x of [-2.5, -1.5]) { h.fillStyle = '#2a1620'; h.fill(ellipse(x, -4.5, 0.3, 0.38)); }
    },
  }),
  // The shield maiden: wings on her helmet, a braid to her belt. White and gold, as no devil is.
  maiden: (g, pose) => fighter(g, pose, 1.62, {
    coat: '#f1ebda', trim: BRASS, weapon: blade(4.9, 0.74, '#e6edf5', BRASS),
    before: (h) => { cape(h, '#d9cfb8'); part(h, [[0.2, -8.2], [-1, -9.6], [-1.6, -11.6], [-2.4, -10.4], [-3.4, -11], [-3.4, -9.5], [-4.4, -9.2], [-2.8, -7.6], [-1, -7]], '#fffaf0', { w: 0.36, edge: 0.24 }); for (const [a, b] of [[[-1, -8.2], [-2, -10]], [[-1.4, -7.8], [-3, -9.2]]]) line(h, [a, b], 0.2, '#b9ac94'); },
    hat: (h) => {
      for (const [x, y, r] of [[-1.9, -4.3, 0.85], [-2.3, -3.1, 0.75], [-2.4, -2, 0.62]]) part(h, oval(x, y, r * 1.1, r, 12), '#f0b83c', { w: 0.28, edge: 0.16 }); ink(h, shape([-2.8, -1.6], [-2, -1.6], [-2.3, -0.2]), '#f0b83c', 0.26);
      part(h, [[-2, -5], [-2.2, -7, -0.6, -7.2], [1.8, -7.4, 2.1, -6.2], [0.6, -6.8, -0.4, -6.3], [-1.2, -5.8, -1.1, -4.8]], '#f0b83c', { w: 0.28, edge: 0.18 });
      helmet('#e9c25a', '#fff3cc')(h);
    },
    after: (h) => { for (const e of [0.2, 1.35]) line(h, [[e - 0.4, -6], [e + 0.05, -6.2], [e + 0.45, -6]], 0.2, '#2b1a18'); },
    shield: (h) => { part(h, oval(0, 0, 2.2, 2.4), '#b07a2c', { w: 0.4 }); part(h, oval(0, 0, 1.8, 1.98), '#fbf6ea', { w: 0.2, edge: 0.2 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; line(h, [[Math.cos(a) * 0.9, Math.sin(a) * 1], [Math.cos(a) * 1.55, Math.sin(a) * 1.7]], 0.36, '#e0a83a'); } part(h, oval(0, 0, 0.85, 0.92), '#ffc93c', { w: 0.28, edge: 0.2 }); },
  }),
  // One of the fallen: his helmet, sword and shoulders as they were, below the belt only mist.
  ghost: (g, pose) => fighter(g, pose, 1.36, {
    coat: '#7fd0e6', skin: '#c9f3fb', hand: '#c9f3fb', eyes: '#16506a', beard: '#e6fbff', mist: true, weapon: blade(4.6, 0.7, '#e6fbff', '#5fb4cf'),
    hat: (h) => { crest(h, '#e6fbff'); helmet('#a6e8f7', '#ffffff')(h); },
    before: (h) => part(h, [[-2, -2.4], [-3, -0.6, -4.4, -0.4], [-3, 0.2], [-1.8, -0.2], [-1.2, 0.5], [0, -0.1], [0.9, 0.5], [1.2, -0.3], [2.2, -1.2, 2, -2.4]], '#a6e8f7', { w: 0.36, edge: 0.24 }),
  }),
  drunkard(g, pose) { // the drunken giant: a belly over his belt, and a barrel that is weapon and drink
    const state = stateOf(pose);
    const { step = 0, lift = 0 } = pose;
    const barrel = (h) => {
      part(h, [[-6, -3.6], [0, -5.4, 6, -3.6], [7.4, 0, 6, 3.6], [0, 5.4, -6, 3.6], [-7.4, 0, -6, -3.6]], '#9a6238', { w: 0.7, edge: 0.5 });
      for (const y of [-2, 0.4, 2.4]) line(h, [[-6.2, y], [0, y * 1.25], [6.2, y]], 0.28, '#5e3a20');
      for (const x of [-3.6, 3.6]) for (const [w, c] of [[1.9, INK], [1.15, '#8f97a8']]) line(h, [[x, -4.3], [x * 1.16, 0], [x, 4.3]], w, c);
      part(h, oval(0, -4.3, 0.9, 0.7, 12), '#d8b880', { w: 0.34, edge: 0.18 });
    };
    const limb = (h, points, c = SKIN, r = 1.75) => { part(h, limbOf(points, (q) => r * (1 - q * 0.18)), c, { w: 0.62, edge: 0.4 }); part(h, oval(...points.at(-1), r * 1.05, r, 16), SKIN, { w: 0.5, edge: 0.32 }); };
    const body = (h) => {
      const at = { rest: [-9.4, -22.4], back: [-0.6, -34], blow: [13.4, -9.6], dead: null }[state];
      if (state === 'rest') held(h, at, -0.32, barrel);
      if (state !== 'blow') limb(h, state === 'back' ? [[5.6, -17.6], [8.6, -23], [5.4, -30.6]] : state === 'dead' ? [[5.8, -17], [9.6, -13], [9, -8]] : [[5.6, -17.4], [9.6, -13.6], [8.2, -9.4]]);
      part(h, [[-6.4, -18.4], [0, -21.6, 6.2, -18.6], [10.2, -12, 8.6, -6.4], [0.4, -3, -7.4, -6], [-9, -12, -6.4, -18.4]], SKIN, { round: true, w: 0.7, edge: 0.5 }); // the belly
      ink(h, ellipse(4.6, -9.4, 0.5, 0.7), '#c98a66', 0.26, '#a5684a');
      part(h, [[-8.2, -7.4], [0, -4, 9, -7.6], [8.8, -3.6], [6.4, -4.6], [4.8, -2], [2.2, -4], [0, -1.6], [-2.6, -4], [-5, -1.8], [-7, -4]], '#8a5a36', { w: 0.6, edge: 0.4 }); // a hide round his hips
      line(h, [[-8, -7.4], [0, -4.4], [8.8, -7.6]], 1.6); line(h, [[-8, -7.4], [0, -4.4], [8.8, -7.6]], 0.9, '#4b2f22'); part(h, [[0, -6.2], [2.8, -6.6], [3, -3.8], [0.2, -3.4]], BRASS, { w: 0.4, edge: 0.24 });
      part(h, [[-7, -17.6], [-4, -21.4, 0.6, -20.6], [1.6, -16.4], [-0.6, -14.8], [0, -12], [-2.6, -12.8], [-4, -10.4], [-5.4, -13], [-7.8, -12.4]], '#e9dcc0', { w: 0.6, edge: 0.4 }); // the pelt over his shoulder
      part(h, oval(2.2, -22.2, 4.5, 4.3, 22), SKIN, { w: 0.66, edge: 0.42, dark: 0.3 });
      part(h, [[-2.6, -20.6], [-3.6, -24.4], [-2.4, -27.2], [-0.4, -26.8], [1.4, -28.4], [3.2, -26.9], [5.6, -27.4], [6.4, -24.6], [2.4, -25, -0.4, -23.6], [-0.6, -21]], '#a5542c', { w: 0.6, edge: 0.4 });
      part(h, [[-1.8, -21.8], [0.4, -20.2, 2.4, -20.9], [4.8, -21, 6.8, -22], [8.2, -17.6, 5.4, -14.6], [4.2, -15.4], [2.6, -13.2], [1.2, -15], [-1, -14.4], [-2.4, -18, -1.8, -21.8]], '#b8602f', { w: 0.6, edge: 0.4 });
      for (const e of [2.2, 5]) if (state === 'dead') line(h, [[e - 0.7, -22.6], [e + 0.7, -22.6]], 0.4); else { h.fillStyle = '#fff6e4'; h.fill(ellipse(e, -22.6, 0.75, 0.85)); h.fillStyle = INK; h.fill(ellipse(e + 0.2, -22.4, 0.34, 0.45)); line(h, [[e - 0.9, -23.2], [e + 0.9, -23.1]], 0.5, '#c98a66'); }
      ink(h, shape([1.8, -18.8], [4, -18.2, 6.2, -19], [4, -16.6, 1.8, -18.8]), '#4a1a18', 0.3); h.fillStyle = '#fff6e4'; h.fill(shape([3.2, -18.5], [4.1, -18.4], [3.7, -17.6]));
      part(h, oval(4.2, -21, 1.5, 1.2, 14), '#e8806a', { w: 0.4, edge: 0.24 }); // his nose has seen it all
      if (state === 'back') held(h, at, -0.06, barrel);
      if (state === 'blow') { limb(h, [[5.4, -17], [9.6, -15.4], [13.6, -13.6]]); held(h, at, 0.18, barrel); }
      limb(h, { rest: [[-5.6, -17.6], [-10.6, -15.4], [-8.6, -19.4]], back: [[-5.6, -17.6], [-9, -23.4], [-5.4, -30.6]], blow: [[-5, -17], [1.6, -11.4], [8, -9.4]], dead: [[-4.8, -17], [-1, -11.4], [2.4, -9.4]] }[state]);
    };
    g.save();
    if (state === 'dead') { held(g, [-6, -4.4], 0, barrel); g.translate(14, -8.4); g.rotate(-Math.PI / 2); g.scale(0.92, 0.92); }
    const spread = state === 'blow' ? -1 : state === 'back' ? -0.5 : step;
    for (const s of [1, -1]) part(g, [[s * (3.6 - spread * 3) - 2.4, -7 - lift * 4], [s * (3.6 - spread * 3) + 2.4, -7 - lift * 4], [s * (3.6 - spread * 3) + 3.2, 0], [s * (3.6 - spread * 3) - 2.4, 0]], '#5a3d2e', { w: 0.6, edge: 0.4 });
    g.translate(0, -lift * 4); if (state !== 'dead') g.rotate(state === 'blow' ? 0.12 : state === 'back' ? -0.06 : step * 0.03); // he sways as he goes
    body(g);
    g.restore();
  },
  titan(g, pose) { // the giant of the cave: blocks of rock with moss on them, and a tree for a club
    const state = stateOf(pose);
    const [rock, moss] = ['#aca491', '#7fa83a'];
    if (state === 'dead') { // a heap of stones again
      for (const [x, y, r] of [[-9, -5, 6], [8, -4.6, 5.4], [0, -8, 7], [-14, -2.4, 3], [14.6, -2.2, 2.8]]) part(g, [[x - r, y + r * 0.7], [x - r * 0.9, y - r * 0.3], [x - r * 0.3, y - r * 0.8], [x + r * 0.6, y - r * 0.6], [x + r, y + r * 0.2], [x + r * 0.8, y + r * 0.75]], rock, { w: 0.7, edge: 0.6 });
      part(g, [[-6, -11.6], [-3, -14, 0.4, -13.4], [5, -12.4], [3, -10.4], [0.6, -11.6], [-2, -9.6], [-4, -11.2]], moss, { w: 0.5, edge: 0.36 });
      return;
    }
    const { step = 0, lift = 0 } = pose;
    const chunk = (h, pts, c = rock) => part(h, pts, c, { w: 0.72, edge: 0.62 });
    const club = (h) => { part(h, [[-4, -1.3], [8, -1.6], [15, -3.2], [17.6, -0.6], [15.6, 3], [8, 1.8], [-4, 1.3]], '#7a5236', { w: 0.7, edge: 0.5 }); part(h, [[9.6, -1.8], [11, -4.8], [12.6, -2.6]], '#7a5236', { w: 0.6, edge: 0.3 }); for (const y of [-0.6, 0.7]) line(h, [[-2, y], [6, y * 1.2], [14, y * 1.6]], 0.3, '#4a2f20'); for (const [x, y] of [[11.4, -5.4], [16.8, -2.6]]) part(h, oval(x, y, 1.9, 1.5, 10), moss, { w: 0.44, edge: 0.26 }); };
    const spread = state === 'blow' ? -1 : state === 'back' ? -0.5 : step;
    g.save();
    for (const s of [1, -1]) { const x = s * (4.8 - spread * 3.4); chunk(g, [[x - 3.4, -9 - lift * 4], [x + 3.2, -9 - lift * 4], [x + 3.8, -4.6], [x + 4.6, 0], [x - 3.4, 0], [x - 3.8, -4.4]], darker(rock, s > 0 ? 0.3 : 0.14)); }
    g.translate(0, -lift * 4); g.rotate(state === 'blow' ? 0.1 : state === 'back' ? -0.07 : step * 0.02);
    const [at, a] = { rest: [[-10.6, -8.6], -1.95], back: [[-7, -29], -2.5], blow: [[13.6, -10], 0.2] }[state];
    if (state !== 'blow') held(g, at, a, club);
    for (const p of [[[8.6, -21], [13.6, -21.6], [14.6, -14], [9.6, -13.4]], [[9.6, -14], [15.2, -14.4], [16, -7.4], [12.6, -5.2], [9, -7.6]]]) chunk(g, p, darker(rock, 0.22)); // the far arm
    chunk(g, [[-9, -10], [-10.6, -20], [-6, -26], [4, -26.4], [10, -21.6], [9.4, -10.6], [4.6, -7], [-4.4, -6.8]]);
    for (const q of [[[-5, -12], [-2, -15], [-3.4, -18]], [[5.4, -10.4], [6.6, -14], [4.6, -16.4]], [[-2, -9], [1.4, -10.6]]]) { line(g, q, 0.42, darker(rock, 0.5)); line(g, q.map(([x, y]) => [x + 0.4, y + 0.4]), 0.24, lighter(rock, 0.4)); }
    chunk(g, [[0, -20.4], [0.2, -28.4], [3.4, -31.4], [9.4, -30.6], [12, -26.6], [11.4, -20.8], [6.4, -18.6]], lighter(rock, 0.08)); // the head
    chunk(g, [[1.4, -26.6], [12.8, -26.4], [12.4, -28.6], [6.6, -29.6], [1.2, -28.6]], darker(rock, 0.12)); // one brow over both eyes
    for (const e of [5, 9.6]) { glow(g, e, -25, 2, '255,190,70', 0.7); ink(g, ellipse(e, -25, 1.1, 0.95), '#ffd35a', 0.36); }
    line(g, [[4, -21.6], [6.4, -22.2], [8, -21.4], [10.6, -22]], 0.6);
    part(g, [[0, -29], [0.6, -33.4, 5, -33.2], [10.6, -33.4, 10.8, -29.6], [9, -30.8], [7.6, -28.6], [5.6, -30.6], [3.6, -28.4], [2.2, -30.2]], moss, { w: 0.56, edge: 0.4 });
    part(g, [[-11, -19.6], [-10.4, -26.8, -4, -27.6], [1, -27, 1, -23], [-0.6, -24.2], [-2, -20.8], [-4.4, -23.4], [-6.4, -19.6], [-8.4, -22.4]], moss, { w: 0.56, edge: 0.4 });
    if (state === 'blow') held(g, at, a, club);
    const [e1, h1] = { rest: [[-13, -15], at], back: [[-13.6, -22.6], at], blow: [[2.6, -14], [11.6, -10.6]] }[state];
    const [sx, sy] = [-7.6, -20];
    chunk(g, limbOf([[sx, sy], e1], () => 3.3)); chunk(g, limbOf([[e1[0] * 0.92 + h1[0] * 0.08, e1[1] * 0.92 + h1[1] * 0.08], h1], () => 3.7)); part(g, oval(...h1, 3, 2.7, 9), lighter(rock, 0.06), { w: 0.6, edge: 0.44 });
    g.restore();
  },
  knight(g, pose) { // rides in when he is called: a white horse under a long cloth, and a lance
    const state = stateOf(pose);
    const lance = (h) => { line(h, [[-4.4, 0], [14.6, 0]], 1.25); line(h, [[-4.4, 0], [14.6, 0]], 0.72, '#f1e6cc'); for (let x = 3; x < 13; x += 2.6) line(h, [[x, 0.3], [x + 1.1, -0.3]], 0.62, banner()); part(h, [[14.2, -0.9], [17.4, 0], [14.2, 0.9]], STEEL, { w: 0.32, edge: 0.18 }); part(h, [[0.6, -1.7], [2.8, -0.6], [2.8, 0.6], [0.6, 1.7]], BRASS, { w: 0.32, edge: 0.2 }); };
    const rider = { coat: town(3), trim: BRASS, hat: (h) => { crest(h, banner()); part(h, [[-2.1, -4.1], [-2.5, -8.8, 0.2, -8.9], [2.9, -8.8, 3, -5.6], [1.6, -3.7, -2.1, -4.1]], '#dbe3ec', { w: 0.42, edge: 0.32, shine: 0.85 }); line(h, [[0.2, -6], [2.7, -5.8]], 0.62); for (const x of [1.1, 1.9]) line(h, [[x, -5], [x, -4.4]], 0.26); } };
    if (state === 'dead') { fighter(g, pose, 1.36, { ...rider, weapon: (h) => held(h, [-5, 0], 0, lance) }); return; }
    const { step = 0, lift = 0 } = pose;
    const [white, blow] = ['#f4eee0', state === 'blow'];
    const s = blow ? 1.2 : step;
    const leg = (x, d, c) => { part(g, limbOf([[x, -7], [x + d * 1.4, -3.6], [x + d * 2.6, -0.8]], (q) => 1.25 - q * 0.35), c, { w: 0.44, edge: 0.26 }); ink(g, shape([x + d * 2.6 - 1, 0], [x + d * 2.6 - 0.8, -1.3], [x + d * 2.6 + 0.8, -1.3], [x + d * 2.6 + 1.3, 0]), '#5a4a44', 0.32); };
    g.save(); g.translate(-0.6, 0);
    leg(4.2, s, darker(white, 0.24)); leg(-4.4, -s, darker(white, 0.24));
    g.translate(0, -lift * 4); if (state === 'back') g.rotate(-0.07);
    part(g, [[-6, -10.6], [-9.6, -11, -10.2, -4.4 - lift * 3], [-8.4, -5.6, -7.4, -5.2], [-7, -8, -5.6, -8.4]], '#e4d6b8', { w: 0.42, edge: 0.26 }); // the tail
    leg(5.6, -s, white); leg(-5.8, s, white);
    part(g, [[4, -7.4], [4, -13, 6.6, -16.4], [7.4, -17.4], [8.6, -16.6], [11.4, -15, 12.6, -12.6], [12.8, -10.8], [11, -10.6], [9, -12.2], [8.4, -9.6, 7, -6.6]], white, { w: 0.5, edge: 0.36 }); // neck and head
    part(g, [[7, -16.2], [7.2, -18.6], [8.6, -16.4]], white, { w: 0.36, edge: 0.2 })
    g.fillStyle = INK; g.fill(ellipse(9, -14.6, 0.42, 0.55)); g.fill(ellipse(12, -11.9, 0.3, 0.26));
    part(g, [[7, -17], [4.6, -16.4, 3.4, -11], [4.6, -11.6], [4.8, -9.4], [6, -11.4], [6.2, -13.4], [7.2, -14.4]], '#e4d6b8', { w: 0.4, edge: 0.26 }); // the mane
    part(g, [[-7, -9.6], [-6.4, -12, -2, -11.6], [2.6, -11.4], [5.4, -12.4, 7.4, -9.4], [8.2, -3.8 - s * 0.3], [5.8, -4.8], [4, -2.8], [1.8, -4.6], [-0.4, -2.6], [-2.6, -4.6], [-4.8, -2.8], [-6.4, -4.4], [-8, -3.4 + s * 0.3]], banner(), { w: 0.52, edge: 0.4 }); // the cloth
    const hem = [[8, -4.8], [5.8, -5.8], [4, -3.8], [1.8, -5.6], [-0.4, -3.6], [-2.6, -5.6], [-4.8, -3.8], [-6.4, -5.4], [-7.7, -4.6]]; line(g, hem, 0.72, BRASS);
    g.save(); g.translate(0.4, -7.6); sign(g, 1.3); g.restore();
    line(g, [[10.8, -12], [6.4, -12.6], [2.4, -13.4]], 0.42, '#5a3520');
    g.save(); g.translate(-1.4, -9.4); g.scale(1.22, 1.22);
    const [at, a] = { rest: [[2.2, -3], -0.62], back: [[1.4, -3.6], -0.85], blow: [[3, -3], 0.05] }[state];
    lad(g, 0, 0, { ...rider, bare: true, mist: true, lean: blow ? 0.14 : 0, before: (h) => cape(h, darker(town(3), 0.15), 0.6), after: (h) => { part(h, oval(-1.75, -3.8, 1.1, 0.95, 14), '#dbe3ec', { w: 0.3, edge: 0.2 }); held(h, at, a, lance); arm(h, [[-1.3, -3.8], [0.2, -2.4], at], town(3), '#aeb9ca'); } });
    g.restore();
    part(g, [[-2.4, -9.6], [0.4, -9.8], [0.8, -6], [2.2, -5.2], [1.8, -4.2], [-1.4, -4.4], [-1.6, -6.4]], '#aeb9ca', { w: 0.42, edge: 0.26, shine: 0.85 }); // his leg
    g.restore();
  },
};

// ---------- the archer on the wall ----------

const SCARVES = ['#f3e6c8', '#2fae8a', '#e8a92e'];
/** The scarf of the archers and the hem of their banner tell the level or the form. */
export const scarfOf = (level, form) => ({ marksmen: '#9a5fd0', torch: '#f0702a' }[form] ?? SCARVES[level - 1]);
/** An archer of the town with his bow drawn, his feet on 0,0, looking right. */
export function archer(g, level, form) {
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
