// PROTOTYPE - NOT FOR PRODUCTION
// Draws the battle of sim.js on the map of map/, with the creatures and towers of the game, and takes the taps.
import '../../js/skin.js';
import { KINDS, POWERS } from '../../js/data.js';
import { INK, ellipse, hash, ink, line, shape } from '../../js/paint.js';
import { TURNS } from '../../js/joinery.js';
import { FOOTMEN, FRAMES, paintCreatures } from '../../js/creatures.js';
import { mouth } from '../../js/forts.js';
import { TALL, firm, tower } from './map/look.js';
import { BOOM_FRAMES, LOW, bolt, boom, flame, iceField, icePicture, meteor, pictureAt } from '../../js/vfx.js';
import { flier } from '../../js/relics.js';
import { head, powerIcon, sign } from '../../js/icons.js';
import { noTapZoom } from '../../js/taps.js';
import { placeAt, steer } from '../../js/camera.js';
import { isMuted, sound, toggleMute } from '../../js/sound.js';
import { C } from './config.js';
import { MAP1 as M } from './map/layout.js';
import { GATE_TOWER, RIVERS, gateTower } from './map/painter.js';
import { billow, hellfire, homeside, nearest, puffs, smoke, target } from './map/scene.js';
import * as F from './map/forms.js';
import { AREAS, MUSTERS, NODES, POWER_LIST, SITES, SPOTS, STEP, TO, TOWERS, build, canPay, cast, create, holds, income, open, priceOf, rally, ready, sell, send, shut, step, upgrade } from './sim.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const view = $('view');
const ctx = view.getContext('2d', { alpha: false });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = async (path) => { const img = new Image(); img.src = new URL(path, import.meta.url); await img.decode(); return img; };
const [hellArt, greenArt] = await Promise.all([load('map/hell.webp'), load('map/green.webp')]);
await document.fonts.load('20px Bangers').catch(() => {});

let powers = ['smite', 'meteor'];
let game = create(Date.now() % 1e6, powers);
let [clock, owed, speed, covered, selected, armed] = [0, 0, 1, true, null, null];
const isGate = (s) => s >= AREAS.length;

// ---------- the screen ----------
const P = M.painted;
let [css, k, ox, oy] = [1, 1, 0, 0]; // as the player sees it now: screen and canvas pixels per map unit, and the map at the top left corner
let whole = { css: 1, k: 1, ox: 0, oy: 0, w: 1, h: 1 }; // the same while the whole map shows; w, h: half the screen, in map units
let eye = { z: 1, x: 0, y: 0 }; // where the player looks, see js/camera.js
let grain = 1; // pixels per map unit in the sprites
let [moved, settled, zoomed] = [false, 0, false];
const inside = (at, size, from, to) => (size > to - from ? (from + to - size) / 2 : Math.max(from, Math.min(to - size, at)));
const lens = () => ({ w: whole.w, h: whole.h, ox: -whole.ox, oy: -whole.oy });
function look({ z, x, y }) { // never past the painted land, nor past what the whole map shows
  const [w, h] = [whole.w / z, whole.h / z];
  ox = inside(x - w, w * 2, Math.max(P.x0, whole.ox), Math.min(P.x1, whole.ox + whole.w * 2));
  oy = inside(y - h, h * 2, Math.max(P.y0, whole.oy), Math.min(P.y1, whole.oy + whole.h * 2));
  eye = { z, x: ox + w, y: oy + h }; css = whole.css * z; k = whole.k * z; moved = true;
}
const fineness = () => Math.max(whole.k, Math.min(k, 4));
function paintSprites() { grain = fineness(); sprites.clear(); horde = firm(paintCreatures(grain), grain, FOOTMEN); }
/** Moves the eye. Once it rests, what has become too coarse is painted finer. */
function turnTo(to) { look(to); clearTimeout(settled); settled = setTimeout(() => { if (fineness() > grain * 1.15) paintSprites(); }, 250); }
function wholeMap() { look({ z: 1, x: whole.ox + whole.w, y: whole.oy + whole.h }); }
let horde;
const sprites = new Map();
const canvas = (w = 1, h = 1) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const [landC, maskC, smokeC] = [canvas(), canvas(), canvas()];
function resize() {
  const { x0, x1, y0, y1 } = M.view;
  const top = $('hud').getBoundingClientRect().bottom + 2;
  const [w, h] = [innerWidth, innerHeight];
  const css = Math.min(w / (x1 - x0), (h - top) / (y1 - y0));
  const ox = inside((x0 + x1 - w / css) / 2, w / css, P.x0, P.x1);
  const oy = inside(y0 - top / css - ((h - top) / css - (y1 - y0)) / 2, h / css, P.y0, P.y1);
  const k = Math.min(css * Math.min(devicePixelRatio || 1, 2), 4);
  for (const c of [view, landC, smokeC]) { c.width = Math.ceil(w / css * k); c.height = Math.ceil(h / css * k); }
  whole = { css, k, ox, oy, w: w / css / 2, h: h / css / 2 };
  if (eye.z === 1) wholeMap(); else look(eye);
  maskC.width = Math.ceil(view.width / 2); maskC.height = Math.ceil(view.height / 2);
  paintSprites(); paintLand(); paintSmoke(0, true);
}
/** A picture painted once at the sharpness of the screen, `r` around its middle. */
function sprite(key, r, paint) {
  let c = sprites.get(key);
  if (!c) {
    c = Object.assign(canvas(Math.ceil(r * 2 * grain), Math.ceil(r * 2 * grain)), { r });
    const g = c.getContext('2d'); g.setTransform(grain, 0, 0, grain, c.width / 2, c.height / 2); paint(g); sprites.set(key, c);
  }
  return c;
}
function put(c, x, y, size = 1, flip = false, turn = 0, g = ctx) {
  const r = c.r * size;
  if (!flip && !turn) { g.drawImage(c, x - r, y - r, r * 2, r * 2); return; }
  g.save(); g.translate(x, y); g.rotate(turn); if (flip) g.scale(-1, 1); g.drawImage(c, -r, -r, r * 2, r * 2); g.restore();
}

// ---------- the land: burnt, and green where it is yours ----------
const reach = AREAS.map(() => 0); // how far the green has spread from each outpost
const scar = AREAS.map(() => 1); // the burnt ground around an open hell gate
const BANK = [...RIVERS[0], ...Array.from({ length: 30 }, (_, i) => { const [x, y] = RIVERS[0].at(-1); return [x + Math.sin(i * 0.9) * 7 + Math.sin(i * 2.3) * 4, y + i * 6]; })];
const HOMELAND = new Path2D(); BANK.forEach(([x, y]) => HOMELAND.lineTo(x, y)); HOMELAND.lineTo(-300, 700); HOMELAND.lineTo(-300, -200); HOMELAND.closePath();
const SHORE = new Path2D(); BANK.forEach(([x, y]) => SHORE.lineTo(x, y));
const PUFFS = AREAS.map((a, i) => puffs([i]).map(([x, y, r]) => [x, y, r, Math.hypot(x - a.outpost[0], y - a.outpost[1])]));
const FULL = 620;
function paintLand() {
  const [g, m] = [landC.getContext('2d'), maskC.getContext('2d')];
  const A = [P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0];
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, maskC.width, maskC.height); m.setTransform(k / 2, 0, 0, k / 2, (-ox * k) / 2, (-oy * k) / 2);
  m.lineJoin = 'round'; m.fill(HOMELAND);
  m.globalCompositeOperation = reach[0] > 200 ? 'source-over' : 'destination-out'; m.lineWidth = reach[0] > 200 ? 130 : 39; m.stroke(SHORE); m.globalCompositeOperation = 'source-over';
  if (reach.every((r) => r >= FULL)) m.fillRect(-900, -900, 3000, 3000);
  else reach.forEach((r, a) => { if (r > 0) for (const [x, y, w, d] of PUFFS[a]) { const s = Math.min(1, (r - d) / 60 + 1); if (s > 0) { m.beginPath(); m.ellipse(x, y, (w + 12) * s, (w + 10) * s, 0, 0, 7); m.fill(); } } });
  m.globalCompositeOperation = 'destination-out';
  AREAS.forEach(({ gate }, a) => { if (gate !== null && scar[a] > 0) { const [x, y] = M.gates[gate]; for (let i = 0; i < 22; i++) { const [q, d] = [i * 2.4, Math.sqrt(i / 22) * scar[a]]; m.beginPath(); m.ellipse(x + Math.cos(q) * 46 * d, y - 6 + Math.sin(q) * 34 * d, (15 + hash(i, a) * 9) * scar[a], (12 + hash(a, i) * 7) * scar[a], 0, 0, 7); m.fill(); } } });
  m.globalCompositeOperation = 'source-in'; m.drawImage(greenArt, ...A); m.globalCompositeOperation = 'source-over';
  g.fillStyle = '#231a20'; g.fillRect(0, 0, landC.width, landC.height);
  g.setTransform(k, 0, 0, k, -ox * k, -oy * k); g.drawImage(hellArt, ...A);
  if (reach.every((r) => r >= FULL) && scar.every((s) => s <= 0)) { g.drawImage(greenArt, ...A); return; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; // the mask is half as sharp, the picture in it is not
  const full = sharp; full.width = landC.width; full.height = landC.height; const f = full.getContext('2d');
  f.drawImage(maskC, 0, 0, full.width, full.height); f.globalCompositeOperation = 'source-in'; f.setTransform(k, 0, 0, k, -ox * k, -oy * k); f.drawImage(greenArt, ...A);
  g.drawImage(full, 0, 0); g.restore();
}
const sharp = canvas();
/** Lets the green spread or shrink, and the burnt ground of a shut gate heal. True while it moves. */
function spread(dt) {
  let moved = false;
  AREAS.forEach((a, i) => {
    const goal = holds(game, i) ? FULL : 0;
    if (reach[i] !== goal) { reach[i] = goal ? Math.min(FULL, reach[i] + dt * 260) : Math.max(0, reach[i] - dt * 300); moved = true; }
    const s = a.gate !== null && game.sites[AREAS.length + a.gate].hp > 0 ? 1 : 0;
    if (scar[i] !== s) { scar[i] = s > scar[i] ? 1 : Math.max(0, scar[i] - dt * 0.7); moved = true; }
  });
  return moved;
}

// ---------- the smoke: heaps that roll away from your soldiers, and off the land you take ----------
let heaps = new Map();
let ground = { embers: [], fires: [] };
let hiddenNow = '';
function dress(hidden, at) { // which heaps there are, after an area changed hands
  const s = hidden.length ? smoke(hidden) : { embers: [], fires: [], heaps: [] };
  const old = heaps; heaps = new Map();
  for (const [x, y, size, id] of s.heaps) { const was = old.get(id); heaps.set(id, { x, y, k: size, id, s: was ? was.s * (was.k / size) : 0, goal: 1, wait: was || !at ? 0 : Math.hypot(x - at[0], y - at[1]) / 300 }); }
  for (const [id, h] of old) if (!heaps.has(id)) { h.goal = 0; h.wait = at ? Math.hypot(h.x - at[0], h.y - at[1]) / 300 : 0; heaps.set(id, h); }
  heaps = new Map([...heaps].sort(([, p], [, q]) => p.y - q.y));
  ground = { embers: s.embers, fires: s.fires };
}
function paintSmoke(dt, now) {
  const hidden = AREAS.flatMap((_, a) => (holds(game, a) ? [] : [a]));
  const key = hidden.join();
  if (key !== hiddenNow) { const turned = AREAS.findIndex((_, a) => hiddenNow.includes(a) !== key.includes(a)); dress(hidden, now ? null : AREAS[turned]?.outpost); hiddenNow = key; }
  const eyes = game.troops.filter((t) => !homeside(t.x, t.y) && !holds(game, nearest(t.x, t.y)));
  const fights = AREAS.flatMap((a, i) => (!holds(game, i) && watched(i) ? [a.outpost] : [])); // the whole outpost shows while they fight for it
  const clear = (x, y, r) => fights.some(([u, v]) => ((u - x) / (r + 34)) ** 2 + ((v - 34 - y) / (r + 26)) ** 2 < 1) || eyes.some((t) => (t.x - x) ** 2 + ((t.y - y) * 1.2) ** 2 < r * r);
  const g = smokeC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, smokeC.width, smokeC.height); g.setTransform(k, 0, 0, k, -ox * k, -oy * k);
  g.save(); g.beginPath(); g.rect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0); g.clip(); // no further than the painted land
  hellfire(g, ground, (o) => { o[4] = now ? 0 : clear(o[0], o[1], 62) ? 1.1 : (o[4] ?? 1.1) - dt; const s = clear(o[0], o[1], 62) || o[4] > 0 ? 0 : 1; o[3] = now ? s : (o[3] ?? 0) + Math.max(-dt * 4, Math.min(dt * 1.2, s - (o[3] ?? 0))); return o[3]; });
  for (const [id, h] of heaps) {
    const goal = h.goal && clear(h.x, h.y - 4, 30 + 30 * h.k) ? 0 : h.goal;
    if (now) h.s = goal; else if ((h.wait -= dt) <= 0) h.s += Math.max(-dt * 2.6, Math.min(dt * 1.1, goal - h.s));
    if (h.s <= 0.02) { if (!h.goal) heaps.delete(id); continue; }
    const drift = calm ? 0 : Math.sin(clock * 0.7 + id) * 1.6;
    const swell = calm ? 1 : 1 + Math.sin(clock * 0.9 + id * 1.7) * 0.02;
    put(sprite(`heap${id % 9}`, 74, (c) => billow(c, 0, 0, 1.4, id % 9)), h.x + drift, h.y, (h.k / 1.4) * h.s * swell, false, 0, g);
  }
  g.restore();
}

// ---------- effects ----------
let [booms, dead, streaks, words, marches, ices, riders, shake] = [[], [], [], [], [], [], [], 0];
const play = (tone, x, y, r, life = 0.45, wait = 0) => { if (booms.length < 90) booms.push({ tone, x, y, r, life, t: -wait }); };
const shout = (text, x, y, color = '#fff') => words.push({ text, x, y, color, t: 0, life: 1.1 });
let toastTimer;
function toast(text, more = '', color = '') {
  $('toast').replaceChildren(text, el('small', { textContent: more })); $('toast').style.color = color; $('toast').hidden = true; void $('toast').offsetWidth; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3400);
}
const muzzle = (i) => { const s = SPOTS[i]; const b = game.built[i]; const [dx, dy] = b ? mouth(b.kind, null, Math.cos(b.aim) < 0) : [0, -10]; return [s.x + dx * TALL, s.y + 3 + dy * TALL]; };
const GOOD = { gold: ['Gold', '#ffd23a'], iron: ['Iron', '#e08a5a'], crystal: ['Crystal', '#c98bff'] };
const NEWS = [
  ['The Fork is yours!', 'Build towers here, close to the fight. Two roads lead on from here'],
  ['North Field is yours!', 'There is iron here, and cannons need it. Now shut its hell gate'],
  ['South Shore is yours!', 'There is crystal here, for Frost and Soul beams. Now shut its hell gate'],
  ['The Heights are yours!', 'The biggest gate of hell stands here. Shut it'],
];
const SHOW = {
  death(e) { if (dead.length < 160) dead.push({ ...e, t: 0 }); sound('death'); },
  man(e) { dead.push({ ...e, of: FOOTMEN[Math.min(e.level, 3)], t: 0 }); },
  leave(e) { play('dawn', e.x, e.y, 14, 0.8); },
  shot(e) {
    const [x, y] = muzzle(e.i);
    if (e.by === 'bolt') { streaks.push({ x, y, to: [e.x, e.y - 4], t: 0, life: 0.16 }); sound('bolt'); }
    if (e.by === 'cannon') { play('muzzle', x, y, 10, 0.25); play('fire', e.x, e.y, Math.max(12, e.r), 0.5, 0.06); sound('cannon'); }
    if (e.by === 'frost') { play('frost', e.x, e.y, Math.max(12, e.r), 0.6); sound('frost'); }
  },
  load(e) { const s = SPOTS[e.i]; shout(`+${e.much}`, s.x, s.y - 34, GOOD[e.good][1]); },
  blast(e) { play('fire', e.x, e.y, e.r, 0.5); sound('blast'); },
  spit(e) { play('dark', e.x, e.y, e.r * 0.8, 0.7); shake = Math.max(shake, 2); sound('blast'); },
  heart(e) { play('dark', e.x, e.y, 14, 0.5); shake = Math.max(shake, 1.5); sound('alarm'); },
  taken(e) { const [x, y] = AREAS[e.a].outpost; play('slam', x, y, 38, 0.9); play('dawn', x, y, 38, 1.2, 0.2); shake = 5; sound('cleared'); toast(...NEWS[e.a]); setTimeout(() => sound('roar'), 1800); },
  raided(e) { toast(`${AREAS[e.i].name} is under attack!`, 'Tap your outpost to send a squad back', '#ff7a3a'); sound('alarm'); },
  retaken(e) { toast(`Hell took ${AREAS[e.a].name} back`, e.fell ? `${e.fell} of your buildings fell with it` : 'Take it again', '#ff7a3a'); shake = 6; sound('smash'); },
  fell(e) { play('slam', e.x, e.y, 24, 0.9); },
  shut(e) { for (let i = 0; i < 7; i++) play(i % 2 ? 'fire' : 'dark', e.x + Math.cos(i) * 14, e.y + Math.sin(i * 2) * 9, 30, 0.8, i * 0.09); shake = 8; sound('won'); const n = M.gates.length - shut(game); if (n) toast('A hell gate is shut!', `${n} left. Hell gets angrier`); },
  cast(e) { if (e.line) { riders.push({ at: e.line, t: 0, life: 0.25 + e.line.length * 0.07 + 0.5 }); sound('blast'); } if (e.power === 'meteor') { meteors.push({ x: e.x, y: e.y, t: 0, life: POWERS.meteor.delay }); sound('hurl'); } },
  power(e) {
    if (e.power === 'smite') { booms.push({ x: e.x, y: e.y, tone: 'bolt', t: 0, life: 0.3 }); play('volt', e.x, e.y, e.r, 0.5); shout('ZZAK!', e.x, e.y - 14, '#ffef8a'); shake = 2; sound('smite'); }
    if (e.power === 'meteor') { play('fire', e.x, e.y, 38, 0.6); for (let i = 0; i < 4; i++) play('fire', e.x + Math.cos(i * 1.57) * 24, e.y + Math.sin(i * 1.57) * 16, 16, 0.5, 0.1 + i * 0.05); shout('WHAMM!', e.x, e.y - 20, '#ff8a3a'); shake = 6; sound('blast'); }
    if (e.power === 'freeze') { ices.push({ x: e.x, y: e.y, r: e.r, t: 0, life: POWERS.freeze.hold + 0.5 }); sound('freeze'); }
    if (e.power === 'blessing') { play('heal', e.x, e.y, 38, 1.5); sound('heal'); }
    if (e.power === 'knights') { shout('CHARGE!', e.x, e.y - 22, '#bfe0ff'); play('dawn', e.x, e.y, 24, 0.8); sound('charge'); }
  },
  victory() { setTimeout(() => finish(true), 3400); toast('The land is free!'); sound('cheer'); },
  lost() { sound('lost'); setTimeout(() => finish(false), 900); },
};
let meteors = [];

// ---------- drawing ----------
const bar = (x, y, w, part, color = '#4fd12c') => { ctx.fillStyle = INK; ctx.fillRect(x - w / 2 - 0.9, y - 0.9, w + 1.8, 4.6); ctx.fillStyle = '#5a1a18'; ctx.fillRect(x - w / 2, y, w, 2.8); ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, part), 2.8); };
const RAIL = 0.46 * F.SPAN.Z; // how far before the middle of a bridge its railing stands
/** Where something at x, y stands in the picture: who crosses a bridge goes over its arch, between the railings. The third is how far to the front it is drawn. */
function footing(x, y) {
  for (const [i, [bx, by]] of M.bridges.entries()) {
    const [dx, dz] = [x - bx, (y - by) / 0.46]; if (Math.abs(dx) > 50 || Math.abs(dz) > 70) continue;
    const [c, s] = [Math.cos(M.turns.bridges[i]), Math.sin(M.turns.bridges[i])];
    const [u, v] = [dx * c - dz * s, dx * s + dz * c]; const { L, Z, rise } = F.SPAN;
    const on = Math.max(0, Math.min(1, (L + 9 - Math.abs(u)) / 9)); if (!on || Math.abs(v) > 42) continue;
    const w = v + (Math.max(5 - Z, Math.min(Z - 7, v * 0.75)) - v) * on;
    const high = rise * Math.max(0, 1 - (u / L) ** 2);
    const at = by + (w * c - u * s) * 0.46 - high * 0.89;
    return [bx + u * c + w * s, at, Math.abs(u) < L + 4 ? by + RAIL - 1 : at];
  }
  return [x, y, y];
}
function drawUnit(o, part) {
  const [fx, fy] = [o.px + (o.x - o.px) * part, o.py + (o.y - o.py) * part];
  const [x, low] = o.def.flies ? [fx, fy] : footing(fx, fy);
  const y = low + o.def.size * 0.4;
  const { sheet, cell, foot } = horde[o.type === 'footman' ? FOOTMEN[Math.min(o.level, 3)] : o.type];
  if (Math.abs(Math.cos(o.aim)) > 0.2) o.left = Math.cos(o.aim) < 0;
  const still = o.held > 0 || (o.x === o.px && o.y === o.py);
  const pace = o.q ? C.march * 1.5 : o.def.speed * C.pace;
  const frame = o.busy ? (o.cool > 0.72 ? FRAMES.blow : o.cool < 0.35 ? FRAMES.windup : FRAMES.walk) : o.hurt > 0 && o.def.size < 4 ? FRAMES.hurt : FRAMES.walk + (still ? 0 : Math.floor((clock * pace * 0.5) / o.def.size + o.id) % 4);
  const w = cell / grain;
  ctx.drawImage(sheet, frame * cell, o.left ? cell : 0, cell, cell, x - w / 2, y - foot / grain, w, w);
  if (o.slowLeft > 0 || o.held > 0) { ctx.fillStyle = 'rgba(160,225,255,.45)'; ctx.fill(ellipse(x, y - 1, o.def.size * 1.2, o.def.size * 0.6)); }
  if (o.def.size > 4 && o.hp < o.max) bar(x, y - o.def.size * 4.6, o.def.size * 2.4, o.hp / o.max, '#ff5a3a');
}
const DIG = { gold: F.mill, iron: F.furnace, crystal: F.crane };
const pop = (from) => { const t = Math.min(1, Math.max(0, (game.time - from) / 0.4)); return calm ? 1 : 0.6 + 0.4 * (1 - (1 - t) ** 2) + Math.sin(t * Math.PI) * 0.12; };
function standing() {
  const list = [];
  SPOTS.forEach((s, i) => {
    const b = game.built[i]; const ours = holds(game, s.area);
    if (s.place === 'mine') { list.push({ y: s.y, draw: () => (b ? put(sprite(`${s.good}${s.y}`, 70, (g) => DIG[s.good](g, 0, 0, TURNS[M.turns.mines[M.mines.findIndex(([, , y]) => y === s.y)]])), s.x, s.y, pop(b.born ??= game.time)) : put(sprite(`${s.good}raw${ours}`, 44, (g) => F.deposit(g, 0, 0, s.good, !ours)), s.x, s.y)) }); return; }
    if (!b) { list.push({ y: s.y - 9, draw: () => put(sprite(`plot${ours}`, 30, (g) => F.plot(g, 0, 0, !ours)), s.x, s.y) }); return; }
    const left = Math.cos(b.aim) < 0 && b.kind !== 'barracks';
    list.push({ y: s.y + 6, draw: () => put(sprite(`${b.kind}${b.level}${left}`, 50, (g) => { g.translate(0, 3); tower(g, b.kind, b.level, false, left); }), s.x, s.y, pop(b.born ??= game.time)) });
  });
  SITES.forEach((s, i) => {
    const o = game.sites[i];
    if (s.kind === 'gate') { if (o.hp > 0) list.push({ y: s.y, draw: () => put(sprite(`portal${i}`, 62, (g) => F.portal(g, 0, 0, TURNS[M.turns.gates[i - AREAS.length]])), s.x, s.y) }); return; }
    list.push({ y: s.y + 8, draw: () => put(sprite(`outpost${i}${o.ours}`, 84, (g) => F.outpost(g, 0, 0, !o.ours, TURNS[M.turns.outposts[i]])), s.x, s.y, o.ours ? pop(o.taken) : 1) });
  });
  M.bridges.forEach(([x, y], i) => list.push({ y: y + RAIL, draw: () => put(sprite(`rail${i}`, 62, (g) => F.bridge(g, 0, 0, M.turns.bridges[i], false, true)), x, y) }));
  { const [x, y] = GATE_TOWER; list.push({ y, draw: () => put(sprite('gatetower', 62, (g) => { g.translate(-x, 46 - y); gateTower(g); }), x, y - 46) }); }
  return list;
}
const plus = (g) => { ink(g, ellipse(0, 0, 7.4), '#5cb52a', 0.9); line(g, [[-3.6, 0], [3.6, 0]], 3.2, INK); line(g, [[0, -3.6], [0, 3.6]], 3.2, INK); line(g, [[-3.2, 0], [3.2, 0]], 1.8, '#fff'); line(g, [[0, -3.2], [0, 3.2]], 1.8, '#fff'); };
const warn = (g) => { ink(g, shape([0, -8], [8, 6.5], [-8, 6.5]), '#ffb62e', 1); line(g, [[0, -3.2], [0, 1.8]], 2, INK); line(g, [[0, 4.2], [0, 4.4]], 2, INK); };
function outline(x, y, rx, ry, color) { for (const [w, c] of [[2.8, INK], [1.4, color]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(ellipse(x, y, rx, ry)); } }
const watched = (s) => game.troops.some((t) => Math.hypot(t.x - SITES[s].x, t.y - SITES[s].y) < 76);
/** Where the sign of a place to attack hangs, and how large it is. */
function signAt(s) { const { x, y } = SITES[s]; if (isGate(s)) return [x - 36, y - 26, 0.66]; return watched(s) ? [x + 36, y - 36, 0.66] : [x, y, 1]; }

function draw(part) {
  const j = calm ? 0 : shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const [sx, sy] = [(Math.random() - 0.5) * j * k * 0.7, (Math.random() - 0.5) * j * k * 0.7];
  if (j) { ctx.fillStyle = '#231a20'; ctx.fillRect(0, 0, view.width, view.height); }
  ctx.drawImage(landC, sx, sy);
  ctx.setTransform(k, 0, 0, k, -ox * k + sx, -oy * k + sy);
  M.bridges.forEach(([x, y], i) => { const foul = ![[0], [1, 3], [2, 3]][i].some((a) => holds(game, a)); put(sprite(`bridge${i}${foul}`, 62, (g) => F.bridge(g, 0, 0, M.turns.bridges[i], foul)), x, y); });
  for (const d of dead) {
    const { sheet, cell, foot } = horde[d.of]; const [x, y] = footing(d.x, d.y);
    ctx.globalAlpha = Math.min(1, (2.4 - d.t) * 1.2);
    ctx.drawImage(sheet, FRAMES.dead * cell, d.left ? cell : 0, cell, cell, x - cell / grain / 2, y + 1 - foot / grain, cell / grain, cell / grain);
  }
  ctx.globalAlpha = 1;
  for (const o of ices) put(sprite(`ice${icePicture(o.t, o.life - 0.5)}`, o.r * 1.25, (g) => iceField(g, o.r, icePicture(o.t, o.life - 0.5))), o.x, o.y);
  drawBooms(true);
  if (selected !== null) {
    const s = SPOTS[selected]; const b = game.built[selected];
    outline(s.x, s.y, s.place === 'mine' ? 34 : 24, s.place === 'mine' ? 18 : 13, '#fff3e0');
    const range = b && KINDS[b.kind]?.steps[b.level - 1].rate ? KINDS[b.kind].steps[b.level - 1].range : 0;
    if (range) { ctx.fillStyle = 'rgba(255,240,215,.1)'; ctx.fill(ellipse(s.x, s.y, range)); outline(s.x, s.y, range, range, '#fff3e0'); }
  }
  for (const m of marches) { // steps along the road, from the squad to where it was sent
    ctx.globalAlpha = Math.min(1, (m.life - m.t) * 2);
    m.at.forEach((q, i) => { if (i > (m.t / m.life) * m.at.length * 1.8) return; ctx.fillStyle = INK; ctx.fill(ellipse(q.x, q.y, 3.3, 2.3)); ctx.fillStyle = '#ffd23a'; ctx.fill(ellipse(q.x, q.y, 2.3, 1.5)); });
  }
  ctx.globalAlpha = 1;

  const things = standing().sort((a, b) => a.y - b.y);
  let n = 0;
  const front = new Map([...game.devils.filter((e) => !e.def.flies), ...game.troops].map((o) => [o, footing(o.x, o.y)[2]]));
  for (const [o, y] of [...front].sort(([p, a], [q, b]) => a - b || p.y - q.y)) { while (n < things.length && things[n].y < y) things[n++].draw(); drawUnit(o, part); }
  while (n < things.length) things[n++].draw();
  for (const f of game.fires) if (f.wait <= 0) put(sprite(`flame${Math.floor(clock * 14 + f.x) % 3}`, 23, (g) => flame(g, 0, Math.floor(clock * 14 + f.x) % 3)), f.x, f.y + 3, Math.min(0.8, f.left));
  for (const e of game.devils) if (e.def.flies) { ctx.fillStyle = 'rgba(30,14,20,.3)'; ctx.fill(ellipse(e.x, e.y + 1, 3.4, 1.5)); drawUnit(e, part); }
  game.built.forEach((b, i) => {
    if (b?.kind !== 'beam' || !b.on || b.on.until < game.time) return;
    const [x, y] = muzzle(i); const to = b.on.e ?? b.on; const wide = 0.8 + (b.heat ?? 1) * 0.35;
    ctx.lineCap = 'round';
    for (const [w, c] of [[wide * 2.6, 'rgba(255,95,208,.35)'], [wide * 1.3, '#ff7ad8'], [wide * 0.5, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to.x, to.y - 4); ctx.stroke(); }
  });
  for (const o of streaks) { ctx.globalAlpha = 1 - o.t / o.life; ctx.lineCap = 'round'; const p = 0.35 + (o.t / o.life) * 0.65; const x = o.x + (o.to[0] - o.x) * p; const y = o.y + (o.to[1] - o.y) * p; const q = Math.max(0, p - 0.4); for (const [w, c] of [[2.6, INK], [1.3, '#ffe9a8']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(o.x + (o.to[0] - o.x) * q, o.y + (o.to[1] - o.y) * q); ctx.lineTo(x, y); ctx.stroke(); } }
  ctx.globalAlpha = 1;
  drawBooms(false);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(smokeC, sx, sy); ctx.setTransform(k, 0, 0, k, -ox * k + sx, -oy * k + sy);

  // Over the smoke: what you can do, and how the fights go.
  if (game.phase === 'play') SPOTS.forEach((s, i) => { if (!game.built[i] && holds(game, s.area) && reach[Math.max(0, s.area)] > 300 * (s.area >= 0) && canPay(game, s.place === 'mine' ? priceOf(s.good) : priceOf('bolt'))) put(sprite('plus', 9, plus), s.x + (s.place === 'mine' ? 20 : 0), s.y - (s.place === 'mine' ? 20 : 4), (calm ? 1 : 1 + Math.sin(clock * 4 + i) * 0.08) * (s.place === 'mine' ? 1.1 : 0.9)); });
  const free = ready(game).length;
  SITES.forEach((s, i) => {
    const o = game.sites[i];
    if (o.ours) { if (o.hp < o.max - 1) { bar(s.x, s.y - 79, 46, o.hp / o.max, o.hp < 45 ? '#ff5a3a' : '#ffb62e'); if (o.hp < o.max * 0.9 && (calm || Math.floor(clock * 3) % 2)) put(sprite('warn', 10, warn), s.x - 33, s.y - 78); } return; }
    if (o.hp <= 0 || !open(game, i) || game.phase !== 'play') return;
    if (o.hp < o.max && (isGate(i) || watched(i))) bar(s.x, Math.max(M.view.y0 + 3, s.y - (isGate(i) ? 52 : 72)), 46, o.hp / o.max, '#ff7a3a');
    const [x, y, size] = signAt(i);
    if (!isGate(i) && size < 1 && !watched(i)) return;
    ctx.globalAlpha = free ? 1 : 0.62;
    put(sprite('target', 40, (g) => target(g, 0, 0)), x, y + (calm || !free ? 0 : Math.sin(clock * 4 + i) * 1.4), size);
    ctx.globalAlpha = 1;
  });
  if (free && game.phase === 'play') { // how many squads wait at the front
    const r = rally(game); const [x, y] = r === null ? [MUSTERS.x - 12, MUSTERS.y - 40] : [SITES[r].x - 31, SITES[r].y - 50];
    put(sprite('ready', 12, (g) => { ink(g, ellipse(0, 0, 9.4), '#3f86e0', 1.5); }), x, y); word(`${free}`, x, y + 4.4, 13, '#fff');
  }
  for (const m of meteors) { const p = 1 - m.t / m.life; ctx.fillStyle = `rgba(30,14,20,${0.42 - p * 0.3})`; ctx.fill(ellipse(m.x, m.y, 34 - p * 20, (34 - p * 20) * 0.62)); const beat = Math.floor(clock * 14) % 3; put(sprite(`meteor${beat}`, 74, (g) => { g.translate(-17, 30); meteor(g, beat); }), m.x + 90 * p + 17, m.y - 150 * p - 30); }
  for (const o of riders) {
    const u = Math.min(o.at.length - 1.001, Math.max(0, (o.t / o.life) * (o.at.length - 1))); const i = Math.floor(u); const [a, b] = [o.at[i], o.at[i + 1] ?? o.at[i]];
    const beat = Math.floor(clock * 9) % 4; put(sprite(`flier${beat}`, 44, (g) => flier(g, beat)), a.x + (b.x - a.x) * (u - i), a.y + (b.y - a.y) * (u - i) - 12, 1, false, Math.atan2(b.y - a.y, b.x - a.x));
  }
  for (const b of booms) if (b.tone === 'bolt') { ctx.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.5); put(sprite('bolt0', 74, (g) => { g.translate(-17, 65); bolt(g, 0); }), b.x + 17, b.y - 65); ctx.globalAlpha = 1; }
  for (const w of words) { ctx.globalAlpha = Math.min(1, (w.life - w.t) * 3); word(w.text, w.x, w.y - w.t * 10, 13, w.color); }
  ctx.globalAlpha = 1;
  const guide = hint();
  if (guide?.at) { const [x, y] = guide.at; const up = calm ? 0 : Math.sin(clock * 6) * 1.8; ink(ctx, shape([x - 3.4, y - 24 + up], [x + 3.4, y - 24 + up], [x + 3.4, y - 14 + up], [x + 8.6, y - 14 + up], [x, y - 2 + up], [x - 8.6, y - 14 + up], [x - 3.4, y - 14 + up]), '#ffd23a', 1.2); }
}
function word(text, x, y, size, color) { ctx.font = `${size}px Bangers`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }
function drawBooms(low) {
  for (const b of booms) {
    if (b.t < 0 || b.tone === 'bolt' || LOW.has(b.tone) !== low) continue;
    const [f, r] = [pictureAt(b.tone, b.t / b.life), [10, 16, 24, 38].find((o) => o >= b.r) ?? 38];
    put(sprite(`boom${b.tone}${f}${r}`, r * 1.9, (g) => { g.scale(r / 20, r / 20); boom(g, f / BOOM_FRAMES, b.tone); }), b.x, b.y, b.r / r);
  }
}

// ---------- the bars, the menu and the powers ----------
function icon(size, r, paint, down = 0) {
  const px = Math.round(size * Math.min(devicePixelRatio || 1, 3));
  const c = canvas(px, px); Object.assign(c.style, { width: `${size}px`, height: `${size}px` });
  const g = c.getContext('2d'); g.setTransform(px / r / 2, 0, 0, px / r / 2, px / 2, px / 2 + (down * px) / r / 2); paint(g); return c;
}
const GOODS = {
  gold: (g) => sign(g, 'coin'),
  iron: (g) => { ink(g, shape([-8, 5], [-5, -5], [3, -5], [5, 5]), '#a9b0bd', 1.3); ink(g, shape([5, 5], [3, -5], [6, -7], [9, 2]), '#727a88', 1.3); ink(g, shape([-5, -5], [-2, -7], [6, -7], [3, -5]), '#dfe5ee', 1.3); },
  crystal: (g) => { ink(g, shape([0, -9], [5, -4], [3.6, 8], [-3.6, 8], [-5, -4]), '#a04ee8', 1.4); ink(g, shape([0, -9], [1, -2], [0, 8], [-3.6, 8], [-5, -4]), '#d19bff', 0.6); },
};
const kindIcon = (kind, level = 1) => (DIG[kind] ? icon(40, 37, (g) => DIG[kind](g, 0, 0), 13) : icon(40, 31, (g) => tower(g, kind, level, true), 13));
const text = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
const signIcon = (name, size) => icon(size, 10.4, (g) => sign(g, name));
for (const node of document.querySelectorAll('[data-sign]')) node.prepend(signIcon(...node.dataset.sign.split(' ')));
$('ironicon').append(icon(24, 10.4, GOODS.iron)); $('crystalicon').append(icon(24, 10.4, GOODS.crystal));
$('devil').append(icon(28, 10.4, (g) => head(g, 'imp')));
function meter(id, now, full) {
  const bar = $(id);
  if (bar.ariaValueNow === `${now}`) return;
  bar.ariaValueNow = now; bar.ariaValueMax = full; bar.firstChild.style.width = `${(now / full) * 100}%`; bar.lastChild.textContent = now;
}
function updateHud() {
  text('gold', `${Math.floor(game.gold)}`); text('income', `+${income(game).toFixed(1)} a second`);
  for (const r of ['iron', 'crystal']) { text(r, `${game[r]}`); $(`${r}box`).hidden = !game[r] && !game.built.some((b) => b?.kind === r); }
  text('closed', `${shut(game)}`); text('of', `/${M.gates.length}`);
  meter('heart', Math.max(0, Math.ceil(game.heart)), C.heart);
  const gates = game.sites.slice(AREAS.length);
  meter('hell', Math.ceil((gates.reduce((n, s) => n + Math.max(0, s.hp) / s.max, 0) / gates.length) * 100), 100);
  for (const [id, n] of Object.entries(SPEEDS)) $(id).ariaPressed = `${speed === n}`;
  const h = hint(); $('hint').hidden = !h || covered || selected !== null || Boolean(armed); if (h) text('hint', h.text);
  if (armed) { $('hint').hidden = false; text('hint', armed === 'dragon' ? 'Tap the road the dragon should burn' : `Tap where to use ${POWERS[armed].name}`); }
  for (const b of $('powers').children) { const p = POWERS[b.dataset.power]; const part = Math.min(1, game.mana / p.mana); b.ariaDisabled = `${part < 1}`; b.ariaPressed = `${armed === b.dataset.power}`; b.querySelector('i').style.height = `${100 - part * 100}%`; }
  $('powers').hidden = covered;
  drawMenu();
}
function drawPowers() { // two large buttons; the shade on them sinks as the mana fills
  $('powers').replaceChildren(...powers.map((p) => { const b = el('button', { ariaLabel: `${POWERS[p].name}, ${POWERS[p].mana} mana`, title: `${POWERS[p].name}: ${POWERS[p].blurb}`, onclick: () => arm(p) }, icon(40, 10.4, (g) => powerIcon(g, p)), el('i'), el('small', { textContent: POWERS[p].short ?? POWERS[p].name })); b.dataset.power = p; return b; }));
}
function arm(p) { if (covered || game.phase !== 'play') return; if (game.mana < POWERS[p].mana) { toast('Not enough mana', 'It fills by itself'); return; } armed = armed === p ? null : p; selected = null; sound('spell'); updateHud(); }
const ABOUT = {
  barracks: (l) => `${C.squad[l - 1].men} soldiers every ${C.squad[l - 1].every} s`, bolt: (l) => `${KINDS.bolt.steps[l - 1].dmg} to ${KINDS.bolt.steps[l - 1].pierce} in a line, flyers too`, cannon: (l) => `${KINDS.cannon.steps[l - 1].dmg} to a crowd`,
  frost: (l) => `Slows them by ${Math.round(KINDS.frost.steps[l - 1].slow * 100)}%`, beam: (l) => `${KINDS.beam.steps[l - 1].dmg * 4} a second to one`,
  gold: () => `+${C.mines.gold.load} every ${C.every} s`, iron: () => `+${C.mines.iron.load} every ${C.every} s, for Cannons`, crystal: () => `+${C.mines.crystal.load} every ${C.every} s, for Frost and Soul beams`,
};
const GOOD_AT = { barracks: 'Soldiers', bolt: 'Hits a line', cannon: 'Hits many', frost: 'Slows all', beam: 'Melts one' };
const pips = (level, top) => el('span', { className: 'pips', ariaLabel: `Level ${level} of ${top}` }, ...Array.from({ length: top }, (_, i) => el('i', { className: i < level ? 'on' : '' })));
const topLevel = (kind, n = 1) => (priceOf(kind, n + 1) ? topLevel(kind, n + 1) : n);
const MINES = { gold: 'Stamp mill', iron: 'Iron furnace', crystal: 'Crystal crane' };
const nameOf = (kind) => MINES[kind] ?? KINDS[kind].name;
const priceTag = (price, back) => el('span', { className: 'price' }, ...Object.entries(price).map(([r, v]) => el('span', { className: !back && game[r] < v ? 'short' : '' }, `${back ? '+' : ''}${v}`, icon(17, 10.4, GOODS[r]))));
let menuShown = '';
function drawMenu() {
  const menu = $('menu');
  if (selected === null || covered) { menu.hidden = true; menuShown = ''; return; }
  const [s, b, i] = [SPOTS[selected], game.built[selected], selected];
  if (!b && !holds(game, s.area)) { selected = null; return; }
  const better = b && priceOf(b.kind, b.level + 1);
  const options = b ? [
    ...(better ? [{ name: 'Upgrade', info: ABOUT[b.kind](b.level + 1), cost: better, pic: () => kindIcon(b.kind, b.level + 1), act: () => upgrade(game, i) }] : []),
    { name: 'Sell', info: 'Frees this place', cost: { gold: Math.floor(b.spent * C.sell) }, back: true, pic: () => icon(34, 10.4, GOODS.gold), act: () => sell(game, i) },
  ] : (s.place === 'mine' ? [s.good] : TOWERS).map((kind) => ({ name: nameOf(kind), info: s.place === 'mine' ? ABOUT[kind](1) : GOOD_AT[kind], title: ABOUT[kind](1), cost: priceOf(kind), pic: () => kindIcon(kind), act: () => build(game, i, kind) }));
  const can = (o) => o.back || canPay(game, o.cost);
  const now = JSON.stringify([i, b?.kind, b?.level, options.map((o) => o.back || Object.entries(o.cost).map(([r, v]) => game[r] >= v))]);
  if (now === menuShown) return;
  menuShown = now;
  const [at, wide] = [(s.x - ox) * css, innerWidth];
  menu.hidden = false; menu.className = at < wide / 2 ? 'right' : 'left'; menu.style.maxWidth = wide > innerHeight ? `${Math.max(320, (at < wide / 2 ? wide - at : at) - 28)}px` : ''; // stays clear of the spot
  const many = options.length > 3; menu.classList.toggle('many', many);
  menu.replaceChildren(el('header', {}, b ? nameOf(b.kind) : s.place === 'mine' ? `${GOOD[s.good][0]} in the ground` : 'Build a tower', ...(b && !MINES[b.kind] ? [pips(b.level, topLevel(b.kind))] : []), el('button', { ariaLabel: 'Close menu', onclick: () => { selected = null; updateHud(); } }, signIcon('cross', 20))),
    ...(b ? [el('p', { textContent: ABOUT[b.kind](b.level) })] : []),
    ...options.map((o) => el('button', { className: `option${Object.keys(o.cost).length > 1 ? ' dear' : ''}`, title: o.title ?? '', ariaDisabled: `${!can(o)}`, onclick: () => { if (!can(o) || !o.act()) return; sound(o.back ? 'sell' : 'build'); play('build', s.x, s.y + 3, 17, 0.7); selected = null; updateHud(); } }, o.pic(), ...(many ? [el('span', { textContent: o.name }), el('small', { textContent: o.info })] : [el('span', {}, o.name, el('small', { textContent: o.info }))]), priceTag(o.cost, o.back))));
  const hidden = s.y - oy - (menu.getBoundingClientRect().top - 34) / css; // upright the menu lies at the bottom, where it can cover the spot
  if (wide < innerHeight && hidden > 0) turnTo({ ...eye, y: eye.y + hidden });
}

// One sentence at a time, worked out from the battle itself.
let [sent, threw] = [0, 0];
const fine = matchMedia('(hover: hover) and (pointer: fine)'); // a computer
function hint() {
  if (game.phase !== 'play' || covered) return null;
  if (innerHeight > innerWidth * 1.2 && game.time < 25) return { text: 'Turn your phone sideways for a bigger map, or zoom in with two fingers.' };
  const has = (f) => game.built.some((b) => b && f(b.kind));
  const top = (i, up) => [SPOTS[i].x, SPOTS[i].y - up];
  if (!has((x) => x === 'barracks')) { const s = SPOTS.find((q) => q.place === 'tower' && !game.built[q.i] && holds(game, q.area)); return { text: 'Build a Barracks. It sends a new squad every half a minute.', at: s && top(s.i, 12) }; }
  if (!sent) { const [x, y] = signAt(0); return ready(game).length && open(game, 0) && !game.sites[0].ours ? { text: 'Tap the swords in the smoke: one squad marches there. Each tap sends one more.', at: [x, y - 38] } : null; }
  if (!holds(game, 0)) return zoomed ? null : { text: fine.matches ? 'Turn the mouse wheel to zoom in, and drag to look around.' : 'Zoom in with two fingers, and drag to look around.' }; // while the first squad marches
  const mine = SPOTS.find((s) => s.good === 'gold' && !game.built[s.i] && holds(game, s.area));
  if (!has((x) => TOWERS.includes(x) && x !== 'barracks')) return { text: 'The devils pass here on their way to your town. Build a tower beside this road.' };
  if (mine && !has((x) => x === 'gold')) return { text: 'There is gold in the ground here. Build a mill on it.', at: top(mine.i, 24) };
  if (!threw && game.mana > 60 && game.devils.some((e) => e.seen)) return { text: `Your mana is full enough: use ${POWERS[powers[0]].name} on a crowd.` };
  const ore = SPOTS.find((s) => s.place === 'mine' && s.good !== 'gold' && !game.built[s.i] && holds(game, s.area));
  if (ore) return { text: ore.good === 'iron' ? 'Build the furnace: Cannons need iron.' : 'Build the crane: Frost and Soul beams need crystal.', at: top(ore.i, 24) };
  if (shut(game) === 0 && SITES.some((_, i) => isGate(i) && open(game, i))) return { text: 'Send squads to the hell gate, and build towers near it: they hurt it most.' };
  return null;
}

// ---------- taps ----------
noTapZoom(document);
function order(s) {
  const q = send(game, s);
  selected = null;
  if (!q) { toast('No squad is ready', 'The town and your Barracks send new ones', '#ffd23a'); sound('chip'); return; }
  sent++; sound('horn');
  let i = game.troops.find((t) => t.squad === q.id).to; const at = [NODES[i]];
  for (let n = 0; n < 200; n++) { const next = NODES[i].next.reduce((a, b) => (TO[s][b] < TO[s][a] ? b : a), i); if (next === i) break; i = next; at.push(NODES[i]); }
  marches.push({ at: at.filter((_, m) => m % 2 === 0), t: 0, life: 1.6 });
}
// Two fingers or the wheel zoom, one finger or the mouse moves the map while it is nearer, as in the game.
const pointOf = (event) => ({ x: event.clientX / whole.css, y: event.clientY / whole.css });
function zoomBy(times, from, to) { turnTo(steer(eye, lens(), times, from, to)); if (eye.z > 1) zoomed = true; }
const fingers = new Map(); // their last events, by pointer
let moving = false; // these fingers move the map, so they choose nothing
view.addEventListener('pointerdown', (event) => { fingers.set(event.pointerId, event); moving = fingers.size > 1; });
view.addEventListener('pointermove', (event) => {
  const was = fingers.get(event.pointerId);
  if (!was || covered) return;
  if (!moving) {
    if (eye.z === 1 || Math.hypot(event.clientX - was.clientX, event.clientY - was.clientY) < 8) return; // still a tap
    moving = true; view.setPointerCapture(event.pointerId);
  }
  const [from, to] = [pointOf(was), pointOf(event)];
  const other = [...fingers.values()].find((f) => f.pointerId !== event.pointerId);
  fingers.set(event.pointerId, event);
  if (!other) { zoomBy(1, from, to); return; }
  const o = pointOf(other);
  const middle = (p) => ({ x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 });
  const apart = (p) => Math.max(1, Math.hypot(p.x - o.x, p.y - o.y));
  zoomBy(apart(to) / apart(from), middle(from), middle(to));
});
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (event) => fingers.delete(event.pointerId));
view.addEventListener('wheel', (event) => {
  event.preventDefault(); // or a pinch on a touchpad zooms the page
  if (covered) return;
  const turned = event.deltaY * (event.deltaMode ? 30 : 1) * (event.ctrlKey ? 6 : 1); // lines or pixels; a pinch comes in small steps
  zoomBy(1.0018 ** -Math.max(-120, Math.min(120, turned)), pointOf(event));
}, { passive: false });
view.addEventListener('click', (event) => {
  if (covered || moving || game.phase !== 'play') return;
  const { x, y } = placeAt(eye, lens(), pointOf(event));
  if (armed) { if (cast(game, armed, x, y)) threw++; armed = null; updateHud(); return; }
  const far = Math.max(17, 24 / css);
  const spots = SPOTS.filter((s) => holds(game, s.area)).map((s) => ({ i: s.i, d: Math.hypot(s.x - x, s.y - (game.built[s.i] ? 12 : 3) - y) - (s.place === 'mine' ? 8 : 0) }));
  const signs = SITES.flatMap((s, q) => { const o = game.sites[q]; if (o.hp <= 0 || !open(game, q)) return []; const [u, v] = signAt(q); return [{ site: q, d: Math.min(o.ours ? 1e9 : Math.hypot(u - x, v - 14 * signAt(q)[2] - y) - 6, Math.hypot(s.x - x, s.y - 24 - y) - 14) }]; });
  const hit = [...spots, ...signs].sort((a, b) => a.d - b.d)[0];
  if (!hit || hit.d > far) selected = null;
  else if (hit.site !== undefined) order(hit.site); else selected = hit.i === selected ? null : hit.i;
  updateHud();
});
const SPEEDS = { normal: 1, double: 2, triple: 3 };
const narrow = matchMedia('(max-width: 900px)');
for (const [id, n] of Object.entries(SPEEDS)) $(id).onclick = () => { speed = narrow.matches ? (n % 3) + 1 : n; updateHud(); };
function pause() {
  if (covered) return;
  const loud = el('button', { onclick: () => { toggleMute(); tell(); } }); const tell = () => { loud.textContent = isMuted() ? 'Sound is off' : 'Sound is on'; }; tell();
  cover('Paused', [el('div', { className: 'more' }, loud, el('button', { onclick: () => cover('Start over?', [el('p', { textContent: 'This battle is gone then.' }), el('div', { className: 'more' }, el('button', { onclick: uncover }, 'No, go on'))], 'Yes, start over', welcome) }, 'Start over'))], 'Resume', uncover);
}
$('pause').onclick = pause;
addEventListener('keydown', (e) => { if (covered) return; if (e.key === 'p' || e.key === ' ') { e.preventDefault(); pause(); } if (e.key === 'f') { speed = (speed % 3) + 1; updateHud(); } if (e.key === '1' || e.key === '2') arm(powers[e.key - 1]); const times = { '+': 1.25, '=': 1.25, '-': 0.8, 0: 0 }[e.key]; if (times !== undefined && !e.ctrlKey && !e.metaKey) zoomBy(times, { x: whole.w, y: whole.h }); if (e.key === 'Escape') { selected = null; armed = null; updateHud(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

const choice = () => { // two of six powers
  const box = el('div', { id: 'choice' });
  const show = () => box.replaceChildren(...POWER_LIST.map((p) => el('button', { ariaPressed: `${powers.includes(p)}`, title: POWERS[p].blurb, onclick: () => { powers = powers.includes(p) ? powers : [powers[1], p]; sound('spell'); show(); } }, icon(34, 10.4, (g) => powerIcon(g, p)), POWERS[p].name)));
  show(); return box;
};
function cover(title, kids, label, go) { covered = true; $('hud').style.visibility = 'hidden'; $('cover').hidden = false; $('cover').replaceChildren(el('h1', { textContent: title }), ...kids, el('button', { className: 'primary', onclick: go }, label)); updateHud(); }
function uncover() { covered = false; $('hud').style.visibility = ''; $('cover').hidden = true; updateHud(); }
function begin() {
  game = create(Date.now() % 1e6, powers); [selected, armed, sent, threw] = [null, null, 0, 0]; [booms, dead, marches, words, ices, riders, meteors] = [[], [], [], [], [], [], []];
  wholeMap(); reach.fill(0); scar.fill(1); hiddenNow = '?'; heaps = new Map(); paintLand(); paintSmoke(0, true); drawPowers();
  uncover();
}
const pickTwo = () => el('div', {}, el('h2', { textContent: 'Pick two powers' }), choice());
function finish(won) {
  const m = `${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')}`;
  cover(won ? 'Conquered!' : 'The town fell', [el('p', { textContent: won ? `All three hell gates are shut after ${m}. ${game.kills} devils fell.` : `You held on for ${m}, took ${game.best} of 4 areas and shut ${shut(game)} of 3 hell gates.` }), pickTwo()], 'Play again', begin);
}

// ---------- the clock ----------
drawPowers(); resize(); addEventListener('resize', resize);
const li = (pic, words) => el('li', {}, pic, el('span', { textContent: words }));
const welcome = () => cover('Conquest', [el('div', { id: 'intro' }, el('ul', {},
  li(icon(38, 26, (g) => target(g, 0, 14)), 'Tap the swords in the smoke to send a squad. Take the outpost, and the land around it is yours.'),
  li(kindIcon('cannon'), 'Build towers on the land you hold, close to the fight. If hell takes it back, they fall.'),
  li(kindIcon('iron'), 'Mines dig up gold, iron and crystal. Better towers need them.'),
  li(icon(38, 32, (g) => F.portal(g, 0, 0), 18), 'Shut all three hell gates. The heart of your town must not break.')), pickTwo())], 'Attack', begin);
welcome();
let [last, ticked, landed, smoked] = [performance.now(), 0, 0, 0];
const older = (list, dt) => list.filter((o) => (o.t += dt) < o.life);
function run() { step(game); for (const e of game.events) SHOW[e.type]?.(e); game.events.length = 0; }
function frame(at) {
  const real = Math.min(0.1, (at - last) / 1000); last = at;
  const dt = covered && game.phase === 'play' ? 0 : real;
  clock += real; owed += dt * speed;
  for (let n = 0; owed >= STEP && n < 6; n++) { run(); owed -= STEP; }
  if (owed > STEP) owed = STEP;
  shake = Math.max(0, shake - real * 9);
  booms = older(booms, dt); streaks = older(streaks, dt); words = older(words, dt); marches = older(marches, dt); ices = older(ices, dt * speed); riders = older(riders, dt * speed); meteors = older(meteors, dt * speed);
  dead = dead.filter((b) => (b.t += dt) < 2.4);
  if (at - landed > 50) { if (spread(Math.min(0.12, (at - landed) / 1000))) paintLand(); landed = at; }
  if (at - smoked > 80) { paintSmoke(Math.min(0.15, (at - smoked) / 1000)); smoked = at; }
  if (at - ticked > 120) { ticked = at; updateHud(); }
  if (moved) { moved = false; paintLand(); paintSmoke(0); }
  draw(Math.min(1, owed / STEP));
  requestAnimationFrame(frame);
}
if (new URLSearchParams(location.search).has('test')) window.battle = { get game() { return game; }, step: (n) => { for (let i = 0; i < n; i++) run(); owed = 0; }, screen: (x, y) => [(x - ox) * css, (y - oy) * css], signAt, get eye() { return { ...eye, grain }; } };
requestAnimationFrame(frame);
