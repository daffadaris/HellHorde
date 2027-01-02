// PROTOTYPE - NOT FOR PRODUCTION
// The towers from straight above, their middle on 0,0. What stands still and what turns to the enemy are two pictures, so a Bolt and a Cannon can aim.
import { BRASS, curve, limbOf, oval, rivet } from '../../../js/craft.js';
import { INK, darker, ellipse, glow, ink, lighter, line, shape } from '../../../js/paint.js';
import { banner, town } from '../../../js/folk.js';
import { STONE, blaze, boards, brush, cast, castRound, flags, gem, merlons, round } from './look.js';
import { man } from './units.js';

/** Half the width of a tower. */
export const WIDE = 17;
/** What turns with the aim, and how far before the middle its shots begin. */
export const TURNS_TOO = { bolt: 17, cannon: 17 };
const STEEL = ['#8f98a8', '#a3adbd', '#cdd6e1'];
const nails = (g, r, n, color, size = 0.6, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * 6.2832; rivet(g, Math.cos(a) * r, Math.sin(a) * r, size, color); } };
const hoop = (g, r, w, color) => { g.lineWidth = w + 1.1; g.strokeStyle = INK; g.stroke(ellipse(0, 0, r)); g.lineWidth = w; g.strokeStyle = color; g.stroke(ellipse(0, 0, r)); g.lineWidth = w * 0.3; g.strokeStyle = lighter(color, 0.5); g.beginPath(); g.arc(0, 0, r + w * 0.22, 2.6, 5.2); g.stroke(); };

const BASE = {
  barracks(g, level) { // a guardhouse under a giant's helmet
    const [cap, rim] = [['#9a6a42', '#8f9bb0', '#b9c4d4'][level - 1], ['#6a4426', '#667084', BRASS][level - 1]];
    castRound(g, 0, 0, 15.5, 15);
    for (const s of [-1, 1]) { // spears in a rack, and the doorstep where soldiers come out
      for (let i = 0; i < 3; i++) { const x = s * (13.6 + i * 1.5); line(g, [[x, 3], [x + s * 0.8, 14.4]], 1.3); line(g, [[x, 3], [x + s * 0.8, 14.4]], 0.65, '#b98a58'); ink(g, shape([x + s * 0.8 - 1.1, 13.6], [x + s * 0.8 + 1.1, 13.6], [x + s * 0.9, 17]), STEEL[level - 1], 0.4); }
    }
    ink(g, shape([-5, 11], [5, 11], [5.6, 19], [-5.6, 19]), STONE.pale, 0.8); for (const y of [13.6, 16.2]) line(g, [[-5.2, y], [5.2, y]], 0.5, darker(STONE.dark, 0.2));
    round(g, 0, 0, 15.5, level === 1 ? '#8a5f3c' : STONE.wall); if (level > 1) merlons(g, 0, 0, 15.5, 16, STONE.pale, 2.4); else for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; line(g, [[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 15.2, Math.sin(a) * 15.2]], 0.5, '#5a3a24'); }
    if (level > 2) { const b = brush(g, Math.PI / 2); for (const s of [-1, 1]) b.solid([[3, s * 10.5], [-1, s * 17.5], [-9, s * 17.8], [-5, s * 14.4], [-4, s * 10]], '#fff3e0', { w: 0.7, edge: 0.5 }); } // its wings
    round(g, 0, 0, 12.6, rim, { edge: 0.8 }); nails(g, 11.5, level === 1 ? 10 : 16, lighter(rim, 0.3), 0.7);
    round(g, 0, -0.4, 10.4, cap, { edge: 1.1, shine: 0.75 });
    const seams = level === 1 ? 6 : 4; for (let i = 0; i < seams; i++) { const a = Math.PI / 2 + (i / seams) * 6.2832; const p = [[Math.cos(a) * 2, Math.sin(a) * 2 - 0.4], [Math.cos(a) * 10.2, Math.sin(a) * 10.2 - 0.4]]; line(g, p, level === 1 ? 0.6 : 2.3, level === 1 ? '#5e3f28' : INK); if (level > 1) line(g, p, 1.3, rim); else for (let r = 3; r < 10; r += 1.8) { const [u, v] = [Math.cos(a) * r, Math.sin(a) * r - 0.4]; line(g, [[u - Math.sin(a) * 0.9, v + Math.cos(a) * 0.9], [u + Math.sin(a) * 0.9, v - Math.cos(a) * 0.9]], 0.4, '#e2c79a'); } }
    const b = brush(g, Math.PI / 2); // its nose guard points to the door
    b.solid([[5, -1.5], [13.6, -1.2], [15, 0], [13.6, 1.2], [5, 1.5]], rim, { w: 0.6, shine: 0.8 });
    if (level === 2) gem(g, 0, -0.4, 2.3, STEEL[2], 6);
    if (level === 3) { b.solid([[6.4, 0], [5, -2.2, 1, -2], [-6, -3, -13.4, -2.8], [-11.8, 0], [-13.4, 2.8], [-6, 3, 1, 2], [5, 2.2, 6.4, 0]], banner(), { w: 0.7, edge: 0.6 }); for (let x = -11; x < 5; x += 2.3) b.mark([[x, -2], [x + 1.2, 0], [x, 2]], 0.45, darker(banner(), 0.35)); }
    man(g, -8.6, 16.4, 1.4, town(level), ['#8a6242', '#a3adbd', '#cdd6e1'][level - 1], 1);
  },
  bolt(g, level) { // a platform with a giant crossbow on it
    castRound(g, 0, 0, 15.6, 17);
    const wall = ['#a8713f', '#a9a294', '#b7b2a8'][level - 1];
    round(g, 0, 0, 15.6, level === 1 ? darker(wall, 0.2) : wall);
    if (level === 1) { for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; round(g, Math.cos(a) * 13.9, Math.sin(a) * 13.9, 2, i % 2 ? '#b57d48' : '#a06a3c', { w: 0.5, edge: 0.4 }); } } else merlons(g, 0, 0, 15.8, level === 2 ? 12 : 14, level === 2 ? STONE.pale : '#dcd6cb', 3.4);
    boards(g, 0, 0, 11.6, ['#b07a48', '#b98a55', '#c29460'][level - 1]); if (level === 3) hoop(g, 11.6, 1.1, BRASS);
    hoop(g, 6.2, 1.2, ['#6f4528', '#767f90', BRASS][level - 1]); // the ring it turns on
  },
  cannon(g, level) { // a battery of stones, powder and balls around one great barrel
    castRound(g, 0, 0, 15.4, 12);
    const rim = ['#8d8790', '#7f8794', '#8f8a84'][level - 1]; round(g, 0, 0, 15.4, darker(rim, 0.3));
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.2832 + 0.2; const t = (u, v) => [Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v]; ink(g, shape(...[[11.4, -2.9], [15.4, -3.2], [16.2, 0], [15.4, 3.2], [11.4, 2.9]].map(([u, v]) => t(u, v))), i % 3 ? rim : lighter(rim, 0.16), 0.55); line(g, [t(12.2, -2.2), t(15, -2.5)], 0.45, lighter(rim, 0.5)); }
    flags(g, 0, 0, 11.4, ['#a58f74', '#9c968e', '#a8a196'][level - 1], 3.9); if (level === 3) hoop(g, 11.4, 1.1, BRASS);
    for (const [x, y] of [[-12, 9.4], [-9.2, 11.2], [-12.6, 12.4], [-10.9, 10.9]]) round(g, x, y, 1.9, '#434857', { w: 0.55, edge: 0.5 }); // balls
    round(g, 11.6, 10.6, 3, '#a8683a', { w: 0.6 }); round(g, 11.6, 10.6, 2, '#c0834c', { w: 0.3 }); // powder
  },
  frost(g, level) { // a spring that froze while it burst out of its tub
    castRound(g, 0, 0, 14.6, 15);
    for (const [a, l] of [[0.5, 18.4], [2.2, 17.4], [3.9, 18], [5.3, 17]]) { const at = (q, d) => [Math.cos(a + d) * q, Math.sin(a + d) * q]; ink(g, shape(at(12, -0.34), [...at(l, -0.26), ...at(l, 0)], [...at(l, 0.24), ...at(12, 0.3)]), '#b4e6f8', 0.6); ink(g, shape(at(12, -0.18), at(l - 2, -0.06), at(12, 0.06)), '#effcff', 0); } // where it ran over
    const tub = ['#8a6a52', '#93a1b0', '#5d7596'][level - 1]; round(g, 0, 0, 14.6, tub); if (level === 1) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; line(g, [[Math.cos(a) * 11.4, Math.sin(a) * 11.4], [Math.cos(a) * 14.4, Math.sin(a) * 14.4]], 0.6, darker(tub, 0.45)); } else merlons(g, 0, 0, 14.8, 12, level === 2 ? '#c3ced8' : '#7f97ba', 2.8);
    hoop(g, 11.4, 1.3, ['#7f8794', '#8d99ac', BRASS][level - 1]); round(g, 0, 0, 10.6, '#4f9ac6', { w: 0.5 });
    g.fillStyle = '#8fd2f0'; g.fill(ellipse(0.8, 0.8, 9.2)); glow(g, 0, 0, 15, '170,230,255', 0.45);
    const n = 6 + level; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + ring * 0.4 + 0.2; const l = (ring ? 7.4 : 10.6 + (i % 2) * (1.6 + level * 0.8)); const at = (q, d) => [Math.cos(a + d) * q, Math.sin(a + d) * q]; const lit = Math.cos(a) * -0.62 - Math.sin(a) * 0.78; ink(g, shape([0, 0], at(l * 0.62, -0.26), at(l, 0), at(l * 0.62, 0.26)), lit > 0 ? '#d6f4fd' : '#5cb4e2', 0.6, '#1f4a72'); g.fillStyle = lit > 0 ? '#f8feff' : '#8ad2f2'; g.fill(shape([0, 0], at(l * 0.62, -0.26), at(l, 0))); }
    gem(g, 0, 0, 3.8 + level * 0.3, '#bdeafb', 6, 0.1, 1);
  },
  beam(g, level) { // a hand of stone that closes over a crystal
    const [rock, nail] = [['#6b6474', '#5f5872', '#554c74'][level - 1], ['#a89fb4', '#a596c0', BRASS][level - 1]];
    castRound(g, 0, 0, 13.6, 13); round(g, 0, 0, 13.6, darker(rock, 0.1)); flags(g, 0, 0, 12.2, lighter(rock, 0.1), 3.8); if (level > 1) hoop(g, 12.6, 1.1, nail);
    glow(g, 0, 0, 14, '255,95,208', 0.75);
    round(g, 0, 0, 6.8, '#3a2c48', { w: 0.7 }); hoop(g, 6.8, 1, nail);
    const crystal = 5.3 + level * 0.35; gem(g, 0, 0, crystal, '#ee5cc0', 6, 0.5, 1.6);
    for (let i = 0; i < 5; i++) { // the fingers, from the rim up over the crystal
      const a = Math.PI / 2 + (i / 5) * 6.2832 + 0.63; const b = brush(g, a);
      const spine = curve([17, 0], [12, i % 2 ? 2.6 : -2.6], [4.9, 0], 12); cast(g, limbOf(spine, (t) => 2.5 * (1 - t * 0.7)).map(b.t), 3);
      for (let k = 0; k < 3; k++) { const s = spine.slice(k * 4, k * 4 + 5); const w = 3 - k * 0.65; b.solid(limbOf(s, (t) => (k < 2 ? w * (0.88 + Math.sin(t * Math.PI) * 0.16) : w * (1 - t * 0.92))), k < 2 ? rock : nail, { w: 0.6, edge: 0.5, shine: k < 2 ? 0.5 : 0.85 }); }
    }
  },
};
const TOP = {
  bolt(g, level, a) {
    const b = brush(g, a, 1.1); const wood = ['#a8713f', '#8f5f3a', '#7d5234'][level - 1]; const metal = ['#8f98a8', '#a5aebc', BRASS][level - 1];
    { const s = brush(g, a, 1.1, 2, 1.7); s.flat(limbOf(curve([4, -14.4], [12, 0], [4, 14.4], 16), (t) => 0.9 + Math.sin(t * Math.PI) * 1.3), 'rgba(28,12,20,.34)', 0); s.flat([[-9, -2], [10, -2], [10, 2], [-9, 2]], 'rgba(28,12,20,.34)', 0); }
    b.solid([[-9, -1.9], [9.4, -1.6], [9.4, 1.6], [-9, 1.9]], wood, { w: 0.6, edge: 0.4 });
    b.solid(limbOf(curve([4, -14.4], [12, 0], [4, 14.4], 18), (t) => 0.7 + Math.sin(t * Math.PI) * 1.4), ['#c98a4e', '#9aa6b8', '#c8d2de'][level - 1], { w: 0.65, edge: 0.45, shine: 0.75 });
    for (const s of [-1, 1]) b.solid([[2.9, s * 13], [5, s * 13.2], [4.6, s * 15.4], [2.6, s * 15.2]], metal, { w: 0.45, edge: 0.25 });
    b.mark([[4, -14], [-5, 0], [4, 14]], 1.1, INK); b.mark([[4, -14], [-5, 0], [4, 14]], 0.5, '#f3e6c8');
    b.solid([[6.4, -2.6], [8.8, -2.6], [8.8, 2.6], [6.4, 2.6]], metal, { w: 0.45, edge: 0.25 });
    const lanes = level === 1 ? [0] : level === 2 ? [-0.9, 0.9] : [-1.5, 0, 1.5];
    for (const y of lanes) { b.rod([[-5, y], [12.4, y]], 0.65, '#e2c79a'); b.solid([[12, y - 1.25], [16.4, y], [12, y + 1.25]], '#dbe3ec', { w: 0.45, edge: 0.25, shine: 0.9 }); b.flat([[-5.6, y - 0.9], [-3.4, y - 0.3], [-3.4, y + 0.3], [-5.6, y + 0.9]], banner(), 0.3); }
    const hat = ['#8a6242', '#a3adbd', '#cdd6e1'][level - 1]; const at = (u, v) => b.t([u, v]);
    man(g, ...at(-6, -5.4), a + 0.35, town(level), hat, 1.02); man(g, ...at(-6, 5.4), a - 0.35, town(level), hat, 1.02);
  },
  cannon(g, level, a) {
    const b = brush(g, a, 1.1); const body = ['#8a5a36', '#77808f', '#5d626e'][level - 1]; const ring = ['#7f8794', '#4f5663', BRASS][level - 1];
    { const s = brush(g, a, 1.1, 2.6, 2.1); s.flat([[-8, -5], [0, -5.6], [15, -5], [15, 5], [0, 5.6], [-8, 5]], 'rgba(28,12,20,.34)', 0); }
    for (const s of [-1, 1]) { b.solid([[-7, s * 4.4], [5, s * 4.4], [5, s * 7.2], [-7, s * 7.2]], '#8a5f3c', { w: 0.6 }); b.solid(oval(-4.4, s * 7.4, 2.5, 1.2, 14), '#6f4528', { w: 0.5, edge: 0.3 }); b.solid(oval(2.6, s * 7.4, 2.5, 1.2, 14), '#6f4528', { w: 0.5, edge: 0.3 }); }
    b.solid([[-9, 0], [-8.6, -3.6, -6, -5], [0, -5.9, 4, -5.2], [14.6, -4.6], [14.6, 4.6], [4, 5.2], [0, 5.9, -6, 5], [-8.6, 3.6, -9, 0]], body, { w: 0.75, edge: 0.7, shine: 0.6 });
    if (level === 1) for (const y of [-2.8, 0, 2.8]) b.mark([[-7, y], [13.6, y * 0.86]], 0.45, darker(body, 0.42));
    for (const [x, h] of [[-5.4, 5.3], [0.4, 5.9], [6.6, 5.3]]) { b.solid([[x - 1.1, -h], [x + 1.1, -h], [x + 1.1, h], [x - 1.1, h]], ring, { w: 0.5, edge: 0.3, shine: 0.75 }); for (const y of [-0.66, 0, 0.66]) { const [u, v] = b.t([x, y * h]); rivet(g, u, v, 0.55, darker(ring, 0.2)); } }
    b.solid([[12.6, -5.8], [16, -5.4], [16, 5.4], [12.6, 5.8]], ring, { w: 0.7, edge: 0.4, shine: 0.75 }); b.flat([[15.1, -3.7], [16.9, -3.3], [16.9, 3.3], [15.1, 3.7]], '#1d1216', 0.5); // the mouth
    if (level > 1) for (const y of [-4.4, 0, 4.4]) b.solid([[16, y - 1], [18.3, y * 0.9], [16, y + 1]], '#fff3e0', { w: 0.4, edge: 0.2 }); // teeth
    { const [u, v] = b.t([-7, 0]); blaze(g, u, v, 1.9, level); }
    man(g, ...b.t([-11.4, -3.6]), a + 0.2, ['#8a6a4a', '#b5442f', town(3)][level - 1], ['#7a5a40', '#8f98a8', BRASS][level - 1], 0.98); man(g, ...b.t([-3.4, 10.8]), a - 1.3, ['#8a6a4a', '#b5442f', town(3)][level - 1], ['#5f4a3a', '#c94630', BRASS][level - 1], 0.98);
  },
};
/** What of a tower stands still, with its shadow. */
export const towerBase = (g, kind, level) => BASE[kind](g, level);
/** What of it looks along `a`. Only for the kinds in TURNS_TOO. */
export const towerTop = (g, kind, level, a) => TOP[kind]?.(g, level, a);
/** The whole tower, for pictures of it. */
export function tower(g, kind, level, a = -0.5) { towerBase(g, kind, level); towerTop(g, kind, level, a); }
