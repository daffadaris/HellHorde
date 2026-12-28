// The towers, each built around its weapon, with their crew on them. They face right; js/craft.js holds how they are painted.
import { INK, FLAT, darker, lighter, ellipse, shape, rect, ink, line, glow } from './paint.js';
import { DARKWOOD, IRON, BRASS, SKIN, FOOT, TURN, beat, part, limbOf, oval, curve, rivet, dim, soft, on, wall, wider, band, planks, stones, plating, deck, crown, earth, shard, finger, house } from './craft.js';
import { FORMS } from './forms.js';
import { CREW, banner } from './folk.js';

const FORT = {
  bolt(g, level) { // a round fort that is itself a crossbow: the bow lies across its front, the bolt points out over the road
    const t = { foot: 9, top: 7.9, h: 10.6 };
    const lip = { foot: 8.5, top: 9.2, h: 2.8, y: FOOT - 7.2 };
    const metal = ['#8f6238', '#8b94a6', BRASS][level - 1];
    if (level === 1) planks(g, t, 0, 1, '#a5713f', 11, 4); else stones(g, t, 0, 1, ['', '#a39d8f', '#b3ad9d'][level - 1], 5, level);
    band(g, t, 0, 0.17, ['#7a4f2e', '#767f90', '#5f687c'][level - 1], level > 1 ? 9 : 0);
    for (const s of [-1, 1]) { const [x, y] = on(t, s * 0.62, 0.42); part(g, [[x - 1, y + 1.6], [x - 1, y - 1.4], [x, y - 2.6, x + 1, y - 1.4], [x + 1, y + 1.6]], level > 1 ? '#7d8698' : '#8a5c36', { w: 0.35 }); ink(g, shape([x - 0.45, y + 1.4], [x - 0.45, y - 1.2], [x, y - 1.8, x + 0.45, y - 1.2], [x + 0.45, y + 1.4]), '#1f1518', 0); }
    g.save(); g.translate(0, -1.6);
    // the gallery leans out over the wall
    if (level === 1) planks(g, lip, 0, 1, '#8a5a34', 13, 9); else wall(g, lip, 0, 1, ['', '#8f8a80', '#6b7488'][level - 1]);
    if (level > 1) { for (let i = 0; i < 9; i++) { const u = Math.sin(-1.3 + (i / 8) * 2.6); const [x, y] = on(lip, u, 0); part(g, [[x - 0.6, y + 0.1], [x + 0.6, y + 0.1], [x + 0.3, y + 1.5], [x - 0.3, y + 1.5]], dim('#8f8a80', u), { w: 0.28, edge: 0.2 }); } for (const u of [-0.88, -0.6, 0.6, 0.88]) rivet(g, ...on(lip, u, 0.5), 0.5); }
    deck(g, lip, ['#b98a55', '#b9b4a8', '#98a2b4'][level - 1], '#6b4630');
    if (level > 1) crown(g, lip, ['', '#a8a296', '#8a94a8'][level - 1], false, 9, level > 2 && BRASS);
    if (level > 2) { line(g, [[6.6, -6.4], [6.6, -17.6]], 1.25); line(g, [[6.6, -6.4], [6.6, -17.6]], 0.6, '#c08a50'); part(g, [[6.2, -17.4], [3.6, -18.4, 1.2, -16.8], [2.4, -15.6], [1.2, -14], [3.8, -15, 6.2, -13.6]], banner(), { w: 0.4 }); rivet(g, 6.6, -17.9, 0.65, BRASS); }
    CREW.bowman(g, -3.6, -4.9, level, true); CREW.bowman(g, 2.6, -4.7, level, false);
    if (level > 1) crown(g, lip, ['', '#a8a296', '#8a94a8'][level - 1], true, 9, level > 2 && BRASS);
    else for (const u of [-0.86, -0.5, 0, 0.5, 0.86]) { const [x, y] = on(lip, u, 1); part(g, [[x - 0.95, y + 1.6], [x - 0.95, y - 1.3], [x, y - 2.7], [x + 0.95, y - 1.3], [x + 0.95, y + 1.6]], dim('#a5713f', u), { w: 0.4 }); }
    // the great bow
    const spine = [...curve([-12.4, -9.4], [-11.4, -1.8], [0, 1.6], 9), ...curve([0, 1.6], [11.4, -1.8], [12.4, -9.4], 9).slice(1)];
    for (const s of [-1, 1]) { line(g, [[s * 12.2, -8.8], [s * 8.9, -7]], 0.75); line(g, [[s * 12.2, -8.8], [s * 8.9, -7]], 0.36, '#efe4c6'); }
    part(g, limbOf(spine, (q) => 0.65 + Math.sin(q * Math.PI) * 0.95), metal, { round: true, edge: 0.45, shine: 0.8 });
    for (const q of [3, 6, 12, 15]) { const [x, y] = spine[q]; const a = Math.atan2(spine[q + 1][1] - spine[q - 1][1], spine[q + 1][0] - spine[q - 1][0]); g.save(); g.translate(x, y); g.rotate(a); part(g, [[-0.75, -1.75], [0.75, -1.75], [0.75, 1.75], [-0.75, 1.75]], ['#d8c498', '#5f687c', '#6d7588'][level - 1], { w: 0.34, edge: 0.25 }); g.restore(); }
    // its stock, and the bolt that looks out of it
    part(g, [[-2.1, -4.8], [2.1, -4.8], [2.5, 2.6], [1.6, 3.6], [-1.6, 3.6], [-2.5, 2.6]], level > 1 ? DARKWOOD : '#7c4e2c', { round: true });
    for (const v of [-3.4, 2.1]) { part(g, [[-2.5, v - 0.7], [2.5, v - 0.7], [2.6, v + 0.7], [-2.6, v + 0.7]], ['#9a7a52', IRON, BRASS][level - 1], { round: true, w: 0.34, edge: 0.25 }); for (const s of [-1.7, 1.7]) rivet(g, s, v, 0.34); }
    part(g, [[-0.7, -3.6], [0.7, -3.6], [0.8, 2.4], [-0.8, 2.4]], '#e2cfa0', { round: true, w: 0.34, edge: 0.2 });
    part(g, [[-2.2, 1.2], [0, 0.2], [2.2, 1.2], [0, 6.6]], ['#a9b0bd', '#c3ccd8', '#dfe6ef'][level - 1], { w: 0.46, edge: 0.4 }); g.fillStyle = 'rgba(40,44,62,.42)'; g.fill(shape([0, 0.4], [2.1, 1.25], [0, 6.2]));
    g.restore();
  },

  cannon(g, level) { // the tower is the gun: one fat barrel leaning out of a bed of stone, with a jaw
    const bed = { foot: 9.4, top: 8.8, h: 4 };
    const gun = { foot: 7, top: 5.3, h: 12.5, y: 0 };
    const [hoop, body] = [['#7b7f8a', '#767f90', '#b98a3c'][level - 1], ['#9c5f34', '#6f7688', '#545b6d'][level - 1]];
    CREW.gunner(g, -8.4, -2.6, level);
    if (level === 1) planks(g, bed, 0, 1, '#7d5232', 12, 3); else stones(g, bed, 0, 1, ['', '#918b86', '#857f88'][level - 1], 3, level + 4);
    deck(g, bed, ['#96683c', '#a9a39c', '#9a949c'][level - 1], '#54392c', 0.12);
    soft(g, 1, 0, 8, 3.4, 0.7);
    g.save(); g.translate(-0.8, 0.8); g.rotate(0.36);
    if (level === 1) planks(g, gun, 0, 1, body, 9, 6); else plating(g, gun, 0, 1, body, level > 2 ? 7 : 6, level);
    band(g, gun, 0.02, 0.17, hoop, 6); band(g, gun, 0.42, 0.55, hoop, 6);
    const mouth = { foot: 5.9, top: 6.3, h: 2.6, y: -10.7 };
    wall(g, mouth, 0, 1, hoop, { shine: 0.8 });
    for (const k of [-1.1, -0.65, -0.2, 0.25, 0.7, 1.15]) { const u = Math.sin(k); if (level < 3) rivet(g, ...on(mouth, u, 0.5), 0.6, darker(hoop, 0.3)); }
    const y = -13.3;
    if (level > 1) for (const s of [-1, -0.45, 0.45, 1]) { const x = s * 4.9; const v = y - Math.sqrt(1 - (s * 0.78) ** 2) * 2.4; part(g, [[x - 0.95, v + 0.5], [x + s * 0.3, v - 2.2], [x + 0.95, v + 0.5]], '#d8d2c2', { w: 0.34, edge: 0.3 }); } // teeth, the far ones
    part(g, oval(0, y, 6.3, 2.9, 30), lighter(hoop, 0.2), { shine: 0.85, light: 0.45 });
    const bore = ellipse(0, y + 0.15, 4.7, 2.05); ink(g, bore, '#241a20', 0.42);
    g.save(); g.clip(bore); g.fillStyle = '#4a3a40'; g.fill(ellipse(-0.6, y - 1.6, 4.7, 2)); g.fillStyle = '#171014'; g.fill(ellipse(0.3, y + 0.8, 4.2, 1.8)); g.restore();
    if (level > 1) for (const s of [-0.95, -0.35, 0.35, 0.95]) { const x = s * 5; const v = y + Math.sqrt(1 - (s * 0.8) ** 2) * 2.4; part(g, [[x - 1, v - 0.1], [x + s * 0.2, v - 2.5], [x + 1, v - 0.1]], '#f1ecdc', { w: 0.36, edge: 0.3 }); } // and the near ones
    if (level > 2) for (const s of [-1, 1]) { const [x, v] = on(gun, s * 0.42, 0.72); ink(g, shape([x - 1.3 * s, v + 0.5], [x + 1.4 * s, v - 0.9], [x + 1.3 * s, v + 0.6], [x, v + 1.1]), '#1c1318', 0.32); glow(g, x + 0.3 * s, v + 0.2, 1.8, '255,140,40', 0.9); g.fillStyle = '#ffc04a'; g.fill(ellipse(x + 0.35 * s, v + 0.2, 0.62, 0.34)); } // eyes, lit by the powder
    g.restore();
    for (const [x, w] of [[-6, 2.4], [5.6, 2.6]]) { part(g, [[x - w, 7.2], [x - w * 0.8, 3.3], [x + w * 0.75, 2.9], [x + w, 6.8]], '#8d8790', { edge: 0.4 }); part(g, [[x - w * 0.8, 3.3], [x - w * 0.5, 2.2], [x + w * 0.9, 1.9], [x + w * 0.75, 2.9]], '#b4aeb4', { w: 0.4 }); line(g, [[x - 0.4, 3.6], [x + 0.2, 4.8], [x - 0.3, 5.8]], 0.22, '#54505a'); if (level > 1) for (const s of [-1, 1]) rivet(g, x + s * w * 0.6, 5.9, 0.45); }
    CREW.loader(g, 9.6, 6.6, level);
    for (const [x, v] of [[-10.8, 7], [-8.2, 8], [-9.6, 5.2]]) { part(g, oval(x, v, 1.6), '#434857', { w: 0.42, edge: 0.4 }); g.fillStyle = '#c8d0dc'; g.fill(ellipse(x - 0.55, v - 0.65, 0.42, 0.3)); }
  },

  hook(g, level) { // the tower is a reel: chain wound around it, a crane on top, the hook over the road
    const base = { foot: 9.8, top: 9.6, h: 2.4 };
    const reel = { foot: 7.7, top: 7.7, h: 5.4, y: 0.4 };
    const top = { foot: 9, top: 9, h: 2.1, y: FOOT - 7 };
    const [timber, metal] = [['#9a6a40', '#7f5232', '#626b7e'][level - 1], ['#8a92a2', '#a5aebc', '#b9c2ce'][level - 1]];
    if (level > 1) stones(g, base, 0, 1, ['', '#8f8b80', '#86928f'][level - 1], 2, 12); else planks(g, base, 0, 1, '#85583a', 12, 2);
    deck(g, base, ['#a87848', '#a8a497', '#a3afab'][level - 1], '#3e2c28', 0.1);
    wall(g, reel, 0, 1, '#4a3630');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { // the chain, link by link
      const k = -1.45 + ((i + (r % 2) * 0.5) / 12.5) * 2.9; const u = Math.sin(k);
      const [x, y] = on(wider(reel, 0.5), u, 0.1 + r * 0.25);
      const c = dim(metal, u); const wide = 0.35 + Math.cos(k) * 0.85;
      if (i % 2) { ink(g, rect(x - wide, y - 0.42, wide * 2, 0.84, 0.4), c, 0.32); line(g, [[x - wide * 0.6, y - 0.18], [x + wide * 0.5, y - 0.18]], 0.2, lighter(c, 0.7)); }
      else { const q = new Path2D(); q.ellipse(x, y, wide, 0.8, 0, 0, 7); for (const [w, col] of [[1.1, INK], [0.55, c]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(q); } line(g, [[x - wide * 0.7, y - 0.55], [x + wide * 0.2, y - 0.8]], 0.2, lighter(c, 0.7)); }
    }
    for (const s of [-1, 1]) { const [x] = on(base, s * 0.9, 0); part(g, [[x - 1.1, 4.6], [x - 0.9, -4.4], [x + 0.9, -4.4], [x + 1.1, 4.6]], timber, { round: true }); line(g, [[x - 0.2, 3], [x - 0.3, -1.4]], 0.2, darker(timber, 0.4)); } // the posts between base and deck
    if (level < 3) planks(g, top, 0, 1, timber, 13, 5); else plating(g, top, 0, 1, timber, 8, 3);
    if (level > 1) band(g, top, 0.62, 1, ['', '#767f90', BRASS][level - 1], 9);
    deck(g, top, ['#b98a55', '#a9b0bd', '#a3afab'][level - 1], '#6b4630');
    // the crane
    const neck = [...curve([3.6, -4.6], [3, -11.4], [5, -14.2], 6), ...curve([5, -14.2], [7, -16.4], [12.6, -15.4], 6).slice(1)];
    part(g, [[1, -3.6], [1.6, -6.6], [6, -6.6], [6.6, -3.6]], darker(timber, 0.15));
    line(g, [[-1.2, -5.4], [4.2, -13.4], [11.6, -15.8]], 0.85); line(g, [[-1.2, -5.4], [4.2, -13.4], [11.6, -15.8]], 0.4, '#dcc899');
    part(g, limbOf(neck, (q) => 1.75 - q * 0.6), timber, { edge: 0.45 });
    for (const q of [2, 5, 9]) { const [x, y] = neck[q]; const a = Math.atan2(neck[q + 1][1] - neck[q - 1][1], neck[q + 1][0] - neck[q - 1][0]); g.save(); g.translate(x, y); g.rotate(a); part(g, [[-0.7, -2], [0.7, -2], [0.7, 2], [-0.7, 2]], ['#7b7f8a', '#8f98a8', BRASS][level - 1], { w: 0.34, edge: 0.25 }); g.restore(); }
    part(g, oval(12, -14.4, 1.5), metal, { w: 0.42 }); rivet(g, 12, -14.4, 0.45);
    for (let i = 0; i < 3; i++) { const q = i % 2 ? rect(11.65, -13.4 + i * 1.5, 0.7, 2, 0.35) : ellipse(12, -12.2 + i * 1.5, 0.75, 1.05); for (const [w, c] of [[1.15, INK], [0.55, metal]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(q); } }
    const bend = [[12, -8.6], [12.1, -6.8], ...curve([12.1, -6.8], [15.2, -4], [11.8, -2.2], 7).slice(1), ...curve([11.8, -2.2], [7.6, -1.4], [8.2, -6.2], 8).slice(1)];
    part(g, limbOf(bend, (q) => (q > 0.7 ? 1.25 - ((q - 0.7) / 0.3) * 1.1 : 1.25)), ['#8a92a2', '#b9c2ce', '#d9a441'][level - 1], { edge: 0.45, shine: 0.85 });
    part(g, oval(12, -8.8, 1.2), metal, { w: 0.4 }); g.fillStyle = INK; g.fill(ellipse(12, -8.8, 0.4));
    CREW.winch(g, -6.1, -4.2, level, true); CREW.winch(g, -1.6, -3, level, false);
    line(g, [[-6.6, -7], [2.6, -6.2]], 1.35); line(g, [[-6.6, -7], [2.6, -6.2]], 0.75, '#c08a50'); line(g, [[-6.4, -7.15], [2.4, -6.4]], 0.22, '#e6c48e'); // the bar they push
    for (const [x, y] of [[-5, -7], [-3.8, -6.9], [-0.7, -6.6], [0.5, -6.5]]) ink(g, ellipse(x, y, 0.6), SKIN, 0.26);
  },

  frost(g, level) { // a spring that froze while it burst out of its tub
    const t = { foot: 8.4, top: 9.2, h: 8.4 };
    const metal = ['#7f8794', '#8d99ac', BRASS][level - 1];
    if (level === 1) planks(g, t, 0, 1, '#8a6a52', 12, 15); else if (level === 2) stones(g, t, 0, 1, '#93a1b0', 4, 17); else plating(g, t, 0, 1, '#5d7596', 8, 9);
    band(g, t, 0.03, 0.18, metal, level > 1 ? 9 : 6); band(g, t, 0.74, 0.9, metal, level > 1 ? 9 : 6);
    deck(g, t, ['#a9927c', '#c3ced8', '#e6c878'][level - 1], '#8fcdea', 0.13);
    const top = FOOT - t.h;
    glow(g, 1.4, top - 6, 13, '150,220,255', 0.5);
    for (const [x, y, r] of [[-4.6, top - 1.4, 2.6], [5.6, top - 0.6, 2.2], [0.6, top + 1.4, 3]]) part(g, oval(x, y, r, r * 0.42, 9), '#c9eefb', { w: 0.26, edge: 0.2, dark: 0.2 }); // slabs on the surface
    // the burst: far shards first, the tallest in the middle
    const burst = [[-3.4, -1.6, 2, 7.6, -5.2, 0], [5.6, -1.6, 2, 7.8, 5.4, 0], [1, -2, 2.6, 11.4, -2.4, 0], [4.4, -0.6, 2.3, 10.6, 3.6, 0], [2.4, 0.4, 3, 13.6, 0.9, 0], [6.6, 0.8, 1.7, 6.2, 4.6, 1], [0.2, 1.4, 1.8, 7.4, -1.6, 1], [4.2, 2, 1.7, 5.2, 1.6, 2]];
    for (const [x, y, w, long, lean, from] of burst) if (level > from) shard(g, x, top + y, w, long * (0.9 + level * 0.07), lean);
    CREW.icemage(g, -4.7, top + 2.8, level);
    // what ran over the rim froze there: a tongue down to the ground, and icicles
    const spill = [[[3.6, 1.2], [3.2, 5.6, 4, 8.4], [4.7, 9.4, 5.2, 7.6]], [[7.6, -0.6], [8.4, 3, 8, 6], [7.4, 7.6, 6.9, 5.4]], [[5.3, 0.6], [4.7, 6, 5.6, 9.6], [6.4, 10.6, 7, 8.8], [7.4, 4, 6.9, -0.2]]];
    part(g, [[1.6, 8.6], [2.6, 7, 5, 7.2], [7.6, 5.8, 9.6, 6.6], [11, 7.8, 9, 9], [6.6, 10.6, 3.6, 10], [1.8, 9.8, 1.6, 8.6]], '#a9dff4', { w: 0.4, edge: 0.4, dark: 0.25 }); // the puddle
    for (const [n, [[x, y], ...rest]] of spill.entries()) part(g, [[x, y], ...rest, [x + (n < 2 ? 1.5 : 1.4), y - 0.6]], ['#8fd2f0', '#7cc4ea', '#b4e6f8'][n], { w: 0.42, edge: 0.4, shine: 0.9, dark: 0.36 });
    line(g, [[5.9, 1.6], [5.5, 5.4], [6.1, 8.4]], 0.28, '#f4fdff');
    part(g, [[2.8, 1.8], [3, -0.4, 5.4, -0.9], [8.2, -1.8, 9, -0.6], [8.6, 1, 7, 1.2], [4.8, 2.4, 2.8, 1.8]], '#d3f3fd', { w: 0.4, edge: 0.3, dark: 0.22 }); // the lip it ran over
    for (const [u, long] of [[-0.9, 2.2], [-0.72, 4.8], [-0.56, 2.4], [-0.3, 5.4], [-0.16, 2.8], [0.08, 4], [0.96, 2.6]]) { const [x, y] = on(t, u, 1); const w = 0.45 + long * 0.1; part(g, [[x - w, y - 0.5], [x + w, y - 0.5], [x + w * 0.45, y + long * 0.45], [x, y + long], [x - w * 0.5, y + long * 0.4]], '#b4e6f8', { w: 0.34, edge: 0.24, shine: 0.9, dark: 0.35 }); }
    for (const [x, y, r] of [[-9.6, 6, 1.5], [10.6, 5.4, 1.2]]) shard(g, x, y + 0.6, r * 0.8, r * 2.2, x * 0.09); // loose ones on the ground
  },

  barracks(g, level) { // a guardhouse that wears a giant's helmet: lit windows for eyes, the door under its nose guard
    const steel = ['#9a6a42', '#8f9bb0', '#7c8aa6'][level - 1];
    const rim = ['#6a4426', '#667084', BRASS][level - 1];
    const t = house(g, level === 1 ? null : ['', '#a39d8f', '#a9a49c'][level - 1], rim, level);
    // the helmet
    const [cy, r] = [FOOT - t.h - 0.4, 10.2];
    if (level > 2) { // its crest, in the color of the kingdom
      const crest = [...curve([-10.2, -7.4], [-12.4, -20.6], [0.6, -22.4], 10), ...curve([0.6, -22.4], [4.6, -22.6], [5.4, -18.4], 6).slice(1)];
      part(g, [...crest, [3, -17.4], [-3.4, -17], [-7.6, -12.6], [-8.4, -7]], banner(), { w: 0.5, edge: 0.45 });
      for (const [a, b] of [[[-9.6, -12.6], [-7.8, -11.4]], [[-8, -16.4], [-6, -14.2]], [[-4.6, -19.8], [-3.4, -17]], [[-0.4, -21.6], [-0.2, -17.6]]]) line(g, [a, b], 0.3, darker(banner(), 0.4));
    }
    for (const [x, a, y] of [[-10.9, -12.4, -6], [-9.4, -9.6, -7.4], [-10, -11, -4.6]]) { line(g, [[x, 4], [a, y]], 1.05); line(g, [[x, 4], [a, y]], 0.52, '#b98a58'); part(g, [[a - 1, y + 0.3], [a, y - 3], [a + 1, y + 0.3]], ['#a2aab8', '#bcc6d3', '#dbe3ec'][level - 1], { w: 0.34, edge: 0.2, shine: 0.85 }); }
    const brim = TURN.map((k) => [k * r, cy + Math.sqrt(Math.max(0, 1 - k * k)) * r * FLAT]);
    part(g, [...curve([-r, cy], [-r - 0.2, -16.4], [0, -18.6], 10), ...curve([0, -18.6], [r + 0.2, -16.4], [r, cy], 10).slice(1), ...[...brim].reverse()], steel, { round: true, edge: 0.6, shine: 0.75, light: 0.36 });
    const seam = (u, w, c) => { const p = curve([u * r * 0.98, cy + Math.sqrt(1 - u * u) * r * FLAT - 0.6], [u * r * 1.06, -14.6], [0, -18.4], 12); line(g, p, w + 0.5); line(g, p, w, c); };
    if (level === 1) { for (const u of [-0.62, 0.62]) { seam(u, 0.18, darker(steel, 0.35)); const p = curve([u * r * 0.9, cy + 3.2], [u * r, -14], [0, -18], 9); for (let i = 1; i < 8; i++) line(g, [[p[i][0] - 0.5, p[i][1]], [p[i][0] + 0.5, p[i][1] + 0.1]], 0.24, '#e2c79a'); } } // a leather cap, sewn
    else for (const u of [-0.62, 0.62]) { seam(u, 1.1, rim); const p = curve([u * r * 0.98, cy + 3.2], [u * r * 1.06, -14.6], [0, -18.4], 9); for (let i = 1; i < 8; i += 2) rivet(g, p[i][0], p[i][1], 0.36, darker(rim, 0.25)); }
    line(g, curve([-7.6, -9.4], [-7, -14.4], [-2.8, -16.8], 9), 0.7, lighter(steel, 0.72)); line(g, curve([-6.2, -8.4], [-5.8, -11.4], [-4.4, -13], 6), 0.3, lighter(steel, 0.6));
    { // the brow band and the nose guard over the door
      const b = { foot: r + 0.5, top: r + 0.2, h: 2.2, y: cy + 0.6 };
      wall(g, b, 0, 1, rim, { shine: 0.8 });
      for (let i = 0; i < 9; i++) if (i !== 4) rivet(g, ...on(b, Math.sin(-1.25 + (i / 8) * 2.5), 0.5), 0.5, darker(rim, 0.28));
      part(g, [[-1.7, -7.4], [0, -9.6], [1.7, -7.4], [1.3, -1.6], [0, 0.6], [-1.3, -1.6]], rim, { round: true, edge: 0.35, shine: 0.85 });
      line(g, [[0, -7.8], [0, -1]], 0.26, darker(rim, 0.45));
      if (level === 2) part(g, [[-0.9, -18], [-0.5, -20.6], [0, -22], [0.5, -20.6], [0.9, -18]], rim, { w: 0.42, edge: 0.25 });
    }
    { // a barrel of spears
      part(g, [[-12, 2.6], [-8, 2.6], [-8.4, 7.6], [-11.6, 7.6]], '#93613a', { round: true, w: 0.44 }); for (const v of [3.8, 6.4]) line(g, [[-11.9, v], [-10, v + 0.4], [-8.1, v]], 0.6, IRON);
    }
    CREW.guard(g, 9.2, 8.4, level);
  },

  beam(g, level) { // a hand of stone that rose out of the ground and closes over the crystal
    const t = { foot: 9, top: 7.8, h: 9.6 };
    const [rock, nail] = [['#6b6474', '#5f5872', '#554c74'][level - 1], ['#8d8498', '#a596c0', BRASS][level - 1]];
    for (const s of [-1, 1]) finger(g, curve([s * 5.4, -6.6], [s * 9, -14.4], [s * 3.6, -18.6], 12), 1.8, darker(rock, 0.22), nail);
    if (level === 1) stones(g, t, 0, 1, rock, 4, 21); else { wall(g, t, 0, 1, rock); for (const [u, v, w] of [[-0.62, 0.3, 0.3], [0.62, 0.36, 0.3], [-0.3, 0.8, 0.24], [0.4, 0.78, 0.22]]) { const c = dim(rock, u); line(g, [on(t, u - w * 0.5, v + 0.12), on(t, u, v + 0.03), on(t, u + w * 0.5, v + 0.1)], 0.3, darker(c, 0.5)); line(g, [on(t, u - w * 0.5, v + 0.08), on(t, u, v - 0.01), on(t, u + w * 0.5, v + 0.06)], 0.2, lighter(c, 0.35)); } }
    band(g, t, 0, 0.17, ['#4d4756', '#4a4266', '#443a66'][level - 1]); band(g, t, 0.8, 1, ['#7d7488', '#7a6a9c', BRASS][level - 1], level > 2 ? 9 : 0);
    deck(g, t, ['#8d8498', '#9c8cc0', '#ecc873'][level - 1], '#3a2c48');
    // an eye of light in the palm
    const [cx, cy] = on(t, 0, 0.42);
    glow(g, cx, cy, 5.6, '255,90,205', 0.55);
    part(g, [[cx - 4.4, cy], [cx - 1.6, cy - 2.6, cx, cy - 3.1], [cx + 1.6, cy - 2.6, cx + 4.4, cy], [cx + 1.6, cy + 2.6, cx, cy + 3.1], [cx - 1.6, cy + 2.6, cx - 4.4, cy]], nail, { w: 0.42 });
    ink(g, shape([cx - 3.3, cy], [cx - 1.2, cy - 1.8, cx, cy - 2.1], [cx + 1.2, cy - 1.8, cx + 3.3, cy], [cx + 1.2, cy + 1.8, cx, cy + 2.1], [cx - 1.2, cy + 1.8, cx - 3.3, cy]), '#f45cc6', 0.32);
    g.fillStyle = '#ffb4e8'; g.fill(ellipse(cx, cy, 1.5, 1.6)); g.fillStyle = '#5a1450'; g.fill(ellipse(cx, cy, 0.5, 1.5)); g.fillStyle = '#ffffff'; g.fill(ellipse(cx - 0.75, cy - 0.7, 0.35, 0.3));
    g.save(); g.translate(0, -1.6);
    // the crystal in its socket
    part(g, oval(2.6, -4.7, 3.7, 1.7, 24), darker(rock, 0.1)); ink(g, ellipse(2.6, -4.9, 2.8, 1.2), '#ff7ad6', 0.3); g.fillStyle = '#ffe2f8'; g.fill(ellipse(2.6, -4.9, 1.9, 0.75));
    glow(g, 2.6, -10, 8.4, '255,95,208', 0.65);
    {
      const [x, w, base, high] = [2.6, 2.5 + level * 0.2, -4.6, -15.6 - level * 0.3];
      const [sh, lo] = [high + 3.4, base - 3.2];
      ink(g, shape([x - w, sh + 0.6], [x - 0.4, high], [x + w, sh], [x + w * 0.86, lo], [x, base], [x - w * 0.86, lo + 0.4]), '#f060c4', 0.55, '#4a1444');
      const f = (color, ...q) => { g.fillStyle = color; g.fill(shape(...q)); };
      const [l, m] = [x - w * 0.3, x + w * 0.5];
      f('#ffb8ea', [x - w, sh + 0.6], [l, sh + 1.6], [l, lo + 1], [x - w * 0.86, lo + 0.4]); f('#ee5cc0', [l, sh + 1.6], [m, sh + 1.2], [m, lo + 0.8], [l, lo + 1]); f('#a03a8c', [m, sh + 1.2], [x + w, sh], [x + w * 0.86, lo], [m, lo + 0.8]);
      f('#ffe6f8', [x - 0.4, high], [x - w, sh + 0.6], [l, sh + 1.6]); f('#ff98dc', [x - 0.4, high], [l, sh + 1.6], [m, sh + 1.2]); f('#c450aa', [x - 0.4, high], [m, sh + 1.2], [x + w, sh]);
      f('#dc78c0', [x - w * 0.86, lo + 0.4], [l, lo + 1], [x, base]); f('#b03a96', [l, lo + 1], [m, lo + 0.8], [x, base]); f('#74246a', [m, lo + 0.8], [x + w * 0.86, lo], [x, base]);
      line(g, [[x - w + 0.5, sh + 1.4], [x - w * 0.8 + 0.3, lo - 0.3]], 0.36, '#ffffff'); line(g, [[l + 0.4, sh + 2.4], [l + 0.4, lo - 1]], 0.26, '#ffc8f0'); line(g, [[m - 0.5, lo - 1.6], [l + 0.9, lo]], 0.2, '#ff9ee0');
    }
    CREW.mage(g, -3.9, -3.3, level);
    g.restore();
    for (const s of [-1, 1]) { finger(g, curve([s * 8.4, 5.2], [s * 14.6, -6], [s * 6.6, -14.6], 16), 2.5, s < 0 ? lighter(rock, 0.08) : darker(rock, 0.12), nail); part(g, [[s * 8.8 - 2.9, 7], [s * 8.8 - 2.2, 4.2], [s * 8.8, 3.4], [s * 8.8 + 2.3, 4.4], [s * 8.8 + 2.8, 7], [s * 8.8, 7.9]], darker(rock, 0.1), { edge: 0.4 }); }
  },
};

/** Where its shots, rays and chains begin, from the middle of its foot, while it faces right. */
const MOUTH = {
  bolt: [5, -12], storm: [0, -15], impaler: [12, -15], cannon: [5, -14], quake: [0, -13], hellfire: [5, -14], frost: [2, -15], blizzard: [6, -18], shatter: [2, -14],
  barracks: [0, -8], hook: [9, -14], chains: [0, -13], crusher: [8, -15], slinger: [-8.6, -20], beam: [1.8, -14], prism: [1.8, -16], eater: [2.8, -12],
};
/** The same, for a tower that faces left or right: [x, y]. */
export function mouth(kind, form, left = false) {
  const [x, y] = MOUTH[form] ?? MOUTH[kind];
  return [left ? -x : x, y];
}
/** The whole tower on 0,0, facing right; `form` from level 4 on. `bare` leaves out the ground it stands on, `moved` from -1 to 1 is how far its crew and its fires have swayed. */
export function newTower(g, kind, level, bare = false, form = null, moved = 0) {
  beat.v = moved;
  if (!bare) earth(g, kind.length * 7 + kind.charCodeAt(1));
  if (form) FORMS[form](g, level); else FORT[kind](g, level);
  beat.v = 0;
}
