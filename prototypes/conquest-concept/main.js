// PROTOTYPE - NOT FOR PRODUCTION
// Draws the battle of sim.js on the map of map/, all of it from straight above, and takes the taps.
import '../../js/skin.js';
import { KINDS, POWERS } from '../../js/data.js';
import { INK, ellipse, hash, ink, line, shape } from '../../js/paint.js';
import { LOOKS, POSES, UNITS, paintUnit } from './map/units.js';
import { TURNS_TOO, tower, towerBase, towerTop } from './map/towers.js';
import { burstOfIce, groundfire, strike } from './map/effects.js';
import { BOOM_FRAMES, LOW, boom, iceField, icePicture, meteor, pictureAt } from '../../js/vfx.js';
import { flier } from '../../js/relics.js';
import { head, powerIcon, sign } from '../../js/icons.js';
import { freeWhenZoomed, noTapZoom } from '../../js/taps.js';
import { placeAt, steer } from '../../js/camera.js';
import { isMuted, sound, toggleMute } from '../../js/sound.js';
import { C } from './config.js';
import { BIG, MAP1 as M } from './map/layout.js';
import { MOVED, SPANS, WATER } from './map/painter.js';
import { puffs, target } from './map/scene.js';
import * as F from './map/forms.js';
import { AREAS, POWER_LIST, SITES, SPOTS, STEP, TOWERS, aimAt, build, canPay, cast, create, full, holds, income, middleOf, open, order, priceOf, sell, shut, step, strength, upgrade } from './sim.js';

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
let chosen = null; // the company that waits for a place to go to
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
const fineness = () => Math.max(whole.k, Math.min(k, 6));
function paintSprites() { grain = fineness(); sprites.clear(); pages.length = 0; drawn.clear(); }
/** Moves the eye. Once it rests, what has become too coarse is painted finer. */
function turnTo(to) { look(to); clearTimeout(settled); settled = setTimeout(() => { if (fineness() > grain * 1.15) paintSprites(); }, 250); }
function wholeMap() { look({ z: 1, x: whole.ox + whole.w, y: whole.oy + whole.h }); }
let glide = null; // where the eye is going by itself, and how long it has been on its way
/** How near a battle starts: near enough to see the soldiers well, so the rest of the land lies out of sight. */
const NEAR = () => Math.max(1.6, Math.min(2.8, (whole.h * 2) / 330));
function glideTo(x, y, z = Math.max(eye.z, NEAR())) { if (calm) { turnTo({ x, y, z }); return; } glide = { from: { ...eye }, to: { x, y, z }, t: 0 }; }
function glideOn(dt) { glide.t = Math.min(1, glide.t + dt / 0.9); const u = glide.t * glide.t * (3 - 2 * glide.t); const { from, to } = glide; const z = from.z * (to.z / from.z) ** u; look({ z, x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u }); if (glide.t >= 1) { glide = null; turnTo(eye); } }
const sprites = new Map();
const canvas = (w = 1, h = 1) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// The units: every kind, look, pose and direction is painted the first time it is needed, as a battle needs only some of them.
// They share pages, but small ones: a browser copies a whole page when something new is painted on it.
const PAGE = 256;
const WAYS = 24; // directions a unit can look
const pages = []; // { c, x, y, high }: where the next picture goes
const drawn = new Map();
function picture(type, v, pose, way, level) {
  const key = `${type}${level}${v}${pose}.${way}`;
  let p = drawn.get(key);
  if (!p) {
    const size = Math.ceil((UNITS[type][1] * 2 * grain) / BIG) + 2;
    let page = pages.at(-1);
    if (page && page.x + size > PAGE) { page.y += page.high; page.x = page.high = 0; }
    if (!page || page.y + size > PAGE) { const side = Math.max(PAGE, size); if ((pages.length + 1) * side * side > 2e7) { pages.length = 0; drawn.clear(); } page = { c: canvas(side, side), x: 0, y: 0, high: 0 }; pages.push(page); }
    const g = page.c.getContext('2d');
    g.save(); g.beginPath(); g.rect(page.x, page.y, size, size); g.clip(); g.setTransform(grain / BIG, 0, 0, grain / BIG, page.x + size / 2, page.y + size / 2);
    paintUnit(g, type, v, pose, (way / WAYS) * Math.PI * 2, level); g.restore();
    p = { c: page.c, x: page.x, y: page.y, size }; drawn.set(key, p);
    page.x += size; page.high = Math.max(page.high, size);
  }
  return p;
}
/** A picture of something that stands on the land, painted in the measure of map/, which is BIG times that of the battle. */
function thing(key, r, paint) { return sprite(key, r / BIG, (g) => { g.scale(1 / BIG, 1 / BIG); paint(g); }); }
const wayOf = (a) => ((Math.round((a / (Math.PI * 2)) * WAYS) % WAYS) + WAYS) % WAYS;
const [landC, maskC] = [canvas(), canvas()];
function resize() {
  const { x0, x1, y0, y1 } = M.view;
  const top = $('hud').getBoundingClientRect().bottom + 2;
  const [w, h] = [innerWidth, innerHeight];
  const css = Math.min(w / (x1 - x0), (h - top) / (y1 - y0));
  const ox = inside((x0 + x1 - w / css) / 2, w / css, P.x0, P.x1);
  const oy = inside(y0 - top / css - ((h - top) / css - (y1 - y0)) / 2, h / css, P.y0, P.y1);
  const k = Math.min(css * Math.min(devicePixelRatio || 1, 2), 4);
  for (const c of [view, landC]) { c.width = Math.ceil(w / css * k); c.height = Math.ceil(h / css * k); }
  whole = { css, k, ox, oy, w: w / css / 2, h: h / css / 2 };
  if (eye.z === 1) wholeMap(); else look(eye);
  maskC.width = Math.ceil(view.width / 2); maskC.height = Math.ceil(view.height / 2);
  paintSprites(); paintLand();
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
const BANK = [...WATER[0], ...Array.from({ length: 30 }, (_, i) => { const [x, y] = WATER[0].at(-1); return [x + Math.sin(i * 0.9) * 7 + Math.sin(i * 2.3) * 4, y + i * 6]; })];
const HOMELAND = new Path2D(); BANK.forEach(([x, y]) => HOMELAND.lineTo(x, y)); HOMELAND.lineTo(-300, 700); HOMELAND.lineTo(-300, -200); HOMELAND.closePath();
const SHORE = new Path2D(); BANK.forEach(([x, y]) => SHORE.lineTo(x, y));
const PUFFS = AREAS.map((a, i) => puffs([i]).map(([x, y, r]) => [x, y, r, Math.hypot(x - a.outpost[0], y - a.outpost[1])]));
const FULL = 620;
function paintLand() {
  const [g, m] = [landC.getContext('2d'), maskC.getContext('2d')];
  const A = [P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0];
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, maskC.width, maskC.height); m.setTransform(k / 2, 0, 0, k / 2, (-ox * k) / 2, (-oy * k) / 2);
  m.lineJoin = 'round'; m.fill(HOMELAND);
  m.globalCompositeOperation = reach[0] > 200 ? 'source-over' : 'destination-out'; m.lineWidth = reach[0] > 200 ? 130 : 39 / BIG; m.stroke(SHORE); m.globalCompositeOperation = 'source-over';
  if (reach.every((r) => r >= FULL)) m.fillRect(-900, -900, 3000, 3000);
  else reach.forEach((r, a) => { if (r > 0) for (const [x, y, w, d] of PUFFS[a]) { const s = Math.min(1, (r - d) / 60 + 1); if (s > 0) { m.beginPath(); m.ellipse(x, y, (w + 12) * s, (w + 10) * s, 0, 0, 7); m.fill(); } } });
  m.globalCompositeOperation = 'destination-out';
  AREAS.forEach(({ gate }, a) => { if (gate !== null && scar[a] > 0) { const [x, y] = M.gates[gate]; for (let i = 0; i < 22; i++) { const [q, d] = [i * 2.4, Math.sqrt(i / 22) * scar[a]]; m.beginPath(); m.ellipse(x + Math.cos(q) * 30 * d, y + MOVED.gate / BIG + Math.sin(q) * 29 * d, (10 + hash(i, a) * 6) * scar[a], (10 + hash(a, i) * 6) * scar[a], 0, 0, 7); m.fill(); } } });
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

// ---------- effects ----------
let [booms, dead, streaks, words, marches, ices, riders, shake] = [[], [], [], [], [], [], [], 0];
const play = (tone, x, y, r, life = 0.45, wait = 0, turn = 0) => { if (booms.length < 90) booms.push({ tone, x, y, r, life, turn, t: -wait }); };
const shout = (text, x, y, color = '#fff') => words.push({ text, x, y, color, t: 0, life: 1.1 });
let toastTimer;
function toast(text, more = '', color = '') {
  $('toast').replaceChildren(text, el('small', { textContent: more })); $('toast').style.color = color; $('toast').hidden = true; void $('toast').offsetWidth; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3400);
}
const muzzle = (i) => { const s = SPOTS[i]; const b = game.built[i]; const far = (TURNS_TOO[b?.kind] ?? 0) / BIG; return [s.x + Math.cos(b?.aim ?? 0) * far, s.y + Math.sin(b?.aim ?? 0) * far]; };
const GOOD = { gold: ['Gold', '#ffd23a'], iron: ['Iron', '#e08a5a'], crystal: ['Crystal', '#c98bff'] };
const NEWS = [
  ['The Fork is yours!', 'Build towers here, close to the fight. Two roads lead on from here'],
  ['North Field is yours!', 'There is iron here, and cannons need it. Now shut its hell gate'],
  ['South Shore is yours!', 'There is crystal here, for Frost and Soul beams. Now shut its hell gate'],
  ['The Heights are yours!', 'The biggest gate of hell stands here. Shut it'],
];
const SHOW = {
  death(e) { if (dead.length > 40) dead.shift(); dead.push({ ...e, level: 1, t: 1.2 }); sound('death'); },
  man(e) { dead.push({ ...e, of: 'footman', t: 0.2 }); },
  leave(e) { play('dawn', e.x, e.y, 10, 0.8); },
  shot(e) {
    const [x, y] = muzzle(e.i);
    if (e.by === 'bolt') { streaks.push({ x, y, to: [e.x, e.y], t: 0, life: 0.16 }); sound('bolt'); }
    if (e.by === 'cannon') { play('muzzle', x, y, 7, 0.25, 0, game.built[e.i].aim); play('fire', e.x, e.y, Math.max(10, e.r), 0.5, 0.06); sound('cannon'); }
    if (e.by === 'frost') { play('frost', e.x, e.y, Math.max(12, e.r), 0.6); sound('frost'); }
  },
  load(e) { const s = SPOTS[e.i]; shout(`+${e.much}`, s.x, s.y - 15, GOOD[e.good][1]); },
  blast(e) { play('fire', e.x, e.y, e.r, 0.5); sound('blast'); },
  spit(e) { play('dark', e.x, e.y, e.r * 0.8, 0.7); shake = Math.max(shake, 2); sound('blast'); },
  broken(e) { toast(`Company ${e.no} has fallen`, 'New men gather at home', '#ff7a3a'); sound('alarm'); },
  heart(e) { play('dark', e.x, e.y, 10, 0.5); shake = Math.max(shake, 1.5); sound('alarm'); },
  taken(e) { const [x, y] = [SITES[e.a].x, SITES[e.a].y]; play('slam', x, y, 28, 0.9); play('dawn', x, y, 34, 1.2, 0.2); shake = 5; sound('cleared'); toast(...NEWS[e.a]); setTimeout(() => sound('roar'), 1800); },
  raided(e) { toast(`${AREAS[e.i].name} is under attack!`, 'Send a company back', '#ff7a3a'); sound('alarm'); },
  retaken(e) { toast(`Hell took ${AREAS[e.a].name} back`, e.fell ? `${e.fell} of your buildings fell with it` : 'Take it again', '#ff7a3a'); shake = 6; sound('smash'); },
  fell(e) { play('slam', e.x, e.y, 17, 0.9); },
  shut(e) { for (let i = 0; i < 7; i++) play(i % 2 ? 'fire' : 'dark', e.x + Math.cos(i) * 10, e.y + Math.sin(i * 2) * 9, 22, 0.8, i * 0.09); shake = 8; sound('won'); const n = M.gates.length - shut(game); if (n) toast('A hell gate is shut!', `${n} left. Hell gets angrier`); },
  cast(e) { if (e.line) { riders.push({ at: e.line, t: 0, life: 0.25 + e.line.length * 0.07 + 0.5 }); sound('blast'); } if (e.power === 'meteor') { meteors.push({ x: e.x, y: e.y, t: 0, life: POWERS.meteor.delay }); sound('hurl'); } },
  power(e) {
    if (e.power === 'smite') { booms.push({ x: e.x, y: e.y, tone: 'bolt', t: 0, life: 0.34 }); play('volt', e.x, e.y, e.r, 0.5); shout('ZZAK!', e.x, e.y - 14, '#ffef8a'); shake = 2; sound('smite'); }
    if (e.power === 'meteor') { play('fire', e.x, e.y, 38, 0.6); for (let i = 0; i < 4; i++) play('fire', e.x + Math.cos(i * 1.57) * 24, e.y + Math.sin(i * 1.57) * 24, 16, 0.5, 0.1 + i * 0.05); shout('WHAMM!', e.x, e.y - 20, '#ff8a3a'); shake = 6; sound('blast'); }
    if (e.power === 'freeze') { ices.push({ x: e.x, y: e.y, r: e.r, t: 0, life: POWERS.freeze.hold + 0.5 }); sound('freeze'); }
    if (e.power === 'blessing') { play('heal', e.x, e.y, 38, 1.5); sound('heal'); }
    if (e.power === 'knights') { shout('CHARGE!', e.x, e.y - 22, '#bfe0ff'); play('dawn', e.x, e.y, 24, 0.8); sound('charge'); }
  },
  victory() { setTimeout(() => finish(true), 3400); toast('The land is free!'); sound('cheer'); },
  lost() { sound('lost'); setTimeout(() => finish(false), 900); },
};
let meteors = [];

// ---------- drawing ----------
/** Signs, bars and words: how large they are. They shrink on the map as the player comes nearer, so that they stay about as large on the screen. */
const mark = () => Math.max(1, eye.z) ** -0.8;
const bar = (x, y, w, part, color = '#4fd12c') => { const t = mark(); ctx.fillStyle = INK; ctx.fillRect(x - w / 2 - 0.9 * t, y - 0.9 * t, w + 1.8 * t, 4.6 * t); ctx.fillStyle = '#5a1a18'; ctx.fillRect(x - w / 2, y, w, 2.8 * t); ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, part), 2.8 * t); };
const ARCHES = SPANS.map((way) => F.bend(way));
/** Where something at x, y is drawn: who crosses a bridge stays between its railings, along its bend. */
function footing(x, y) {
  for (const [i, [bx, by]] of M.bridges.entries()) {
    const [dx, dy] = [(x - bx) * BIG, (y - by) * BIG]; if (Math.abs(dx) > 60 || Math.abs(dy) > 50) continue;
    const [u, v] = ARCHES[i].find(dx, dy); const on = Math.max(0, Math.min(1, (F.SPAN.L + 12 - Math.abs(u)) / 12)); if (!on || Math.abs(v) > 34) continue;
    const room = F.broad(u) - 8; const w = v + (Math.max(-room, Math.min(room, v * 0.6)) - v) * on;
    const [p, q] = ARCHES[i].at([u, w]); return [bx + p / BIG, by + q / BIG];
  }
  return [x, y];
}
/** Moves figures that stand on each other apart, in the picture only: the rules of the battle don't know of it. */
function elbow(units) {
  const cells = new Map(); const at = (x, y) => Math.floor(x / 16) * 4096 + Math.floor(y / 16);
  for (const o of units) { o.sx = (o.sx ?? 0) * (1 - turning * 0.12); o.sy = (o.sy ?? 0) * (1 - turning * 0.12); const key = at(o.x, o.y); if (cells.has(key)) cells.get(key).push(o); else cells.set(key, [o]); }
  for (const o of units) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const q of cells.get(at(o.x + u * 16, o.y + v * 16)) ?? []) {
    if (q.id <= o.id) continue;
    let [dx, dy] = [q.x + q.sx - o.x - o.sx, q.y + q.sy - o.y - o.sy]; const want = (o.def.size + q.def.size) * 1.1; let d = Math.hypot(dx, dy); if (d >= want) continue;
    if (d < 0.01) { const a = hash(o.id, q.id) * 6.28; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
    const push = ((want - d) / d) * 0.4 * turning; const mine = q.def.size / (o.def.size + q.def.size); // the heavier one moves less
    o.sx -= dx * push * mine; o.sy -= dy * push * mine; q.sx += dx * push * (1 - mine); q.sy += dy * push * (1 - mine);
  }
  for (const o of units) { const d = Math.hypot(o.sx, o.sy); if (d > 8) { o.sx *= 8 / d; o.sy *= 8 / d; } }
}
const inSight = (x, y, r) => x + r > ox && y + r > oy && x - r < ox + view.width / k && y - r < oy + view.height / k;
function drawUnit(o, part) {
  const [fx, fy] = [o.px + (o.x - o.px) * part + o.sx, o.py + (o.y - o.py) * part + o.sy];
  const [x, y] = o.def.flies ? [fx, fy] : footing(fx, fy);
  // turns to where it goes, but not at once
  const gap = Math.atan2(Math.sin(o.aim - (o.looks ?? o.aim)), Math.cos(o.aim - (o.looks ?? o.aim))); o.looks = (o.looks ?? o.aim) + gap * turning;
  if (!inSight(x, y, 20)) return;
  const still = o.held > 0 || (o.x === o.px && o.y === o.py);
  const pace = o.def.speed ? o.def.speed * C.pace : C.march * 1.5;
  const pose = o.busy ? (o.cool > 0.72 ? POSES.blow : o.cool < 0.35 ? POSES.windup : POSES.walk) : o.hurt > 0 && o.def.size < 4 ? POSES.hurt : POSES.walk + (still ? 0 : Math.floor((clock * pace * 0.62) / o.def.size + o.id) % 4);
  const p = picture(o.type, o.id % LOOKS, pose, wayOf(o.looks), Math.max(1, Math.min(3, o.level ?? 1)));
  const w = p.size / grain;
  ctx.drawImage(p.c, p.x, p.y, p.size, p.size, x - w / 2, y - w / 2, w, w);
  if (o.slowLeft > 0 || o.held > 0) { ctx.fillStyle = 'rgba(160,225,255,.45)'; ctx.fill(ellipse(x, y, o.def.size * 1.15)); }
  if (o.def.size > 4 && o.hp < o.max) bar(x, y - o.def.size * 1.9, o.def.size * 2, o.hp / o.max, '#ff5a3a');
}
const DIG = { gold: F.mill, iron: F.furnace, crystal: F.crane };
const pop = (from) => { const t = Math.min(1, Math.max(0, (game.time - from) / 0.4)); return calm ? 1 : 0.6 + 0.4 * (1 - (1 - t) ** 2) + Math.sin(t * Math.PI) * 0.12; };
const beatOf = (n, every) => (calm ? 0 : Math.floor(clock * every) % n);
/** What lies on the ground, and everybody walks over it: empty places, and the pits of hell. */
function lying() {
  SPOTS.forEach((s, i) => { if (!game.built[i] && s.place !== 'mine') { const ours = holds(game, s.area); put(thing(`plot${ours}`, 24, (g) => F.plot(g, 0, 0, !ours)), s.x, s.y); } });
  SITES.forEach((s, i) => { if (s.kind === 'gate' && game.sites[i].hp <= 0) put(thing('sealed', 34, (g) => F.sealed(g, 0, 0)), s.x, s.y + MOVED.gate / BIG); else if (s.kind === 'gate') { const beat = beatOf(3, 7); put(thing(`portal${beat}`, 46, (g) => F.portal(g, 0, 0, beat)), s.x, s.y + MOVED.gate / BIG); } });
}
/** What stands, and hides who is under it. */
function standing() {
  SPOTS.forEach((s, i) => {
    const b = game.built[i];
    if (s.place === 'mine') {
      if (!b) { const ours = holds(game, s.area); put(thing(`${s.good}raw${ours}`, 34, (g) => F.deposit(g, 0, 0, s.good, !ours)), s.x, s.y); return; }
      const beat = s.good === 'gold' ? beatOf(3, 5) * 0.67 : s.good === 'iron' ? beatOf(3, 8) : calm ? 0 : Math.round(Math.sin(clock * 1.1) * 3);
      put(thing(`${s.good}${beat}`, 46, (g) => DIG[s.good](g, 0, 0, beat)), s.x, s.y, pop(b.born ??= game.time)); return;
    }
    if (!b) return;
    const size = pop(b.born ??= game.time);
    put(thing(`${b.kind}${b.level}`, 42, (g) => towerBase(g, b.kind, b.level)), s.x, s.y, size);
    if (!TURNS_TOO[b.kind]) return;
    b.looks = (b.looks ?? b.aim) + Math.atan2(Math.sin(b.aim - (b.looks ?? b.aim)), Math.cos(b.aim - (b.looks ?? b.aim))) * turning;
    const way = wayOf(b.looks); const kick = b.kind === 'cannon' && b.cool > 0.8 / (KINDS.cannon.steps[b.level - 1].rate || 1) ? 1.4 : 0; // the barrel jumps back when it fires
    put(thing(`${b.kind}${b.level}top${way}`, 34, (g) => towerTop(g, b.kind, b.level, (way / WAYS) * Math.PI * 2)), s.x - Math.cos(b.looks) * kick, s.y - Math.sin(b.looks) * kick, size);
  });
  SITES.forEach((s, i) => { const o = game.sites[i]; if (s.kind === 'outpost') put(thing(`outpost${o.ours}`, 54, (g) => F.outpost(g, 0, 0, !o.ours)), s.x, s.y + MOVED.outpost / BIG, o.ours ? pop(o.taken) : 1); });
}
const plus = (g) => { ink(g, ellipse(0, 0, 7.4), '#5cb52a', 0.9); line(g, [[-3.6, 0], [3.6, 0]], 3.2, INK); line(g, [[0, -3.6], [0, 3.6]], 3.2, INK); line(g, [[-3.2, 0], [3.2, 0]], 1.8, '#fff'); line(g, [[0, -3.2], [0, 3.2]], 1.8, '#fff'); };
const warn = (g) => { ink(g, shape([0, -8], [8, 6.5], [-8, 6.5]), '#ffb62e', 1); line(g, [[0, -3.2], [0, 1.8]], 2, INK); line(g, [[0, 4.2], [0, 4.4]], 2, INK); };
function outline(x, y, rx, ry, color) { for (const [w, c] of [[2.8, INK], [1.4, color]]) { ctx.lineWidth = w * mark(); ctx.strokeStyle = c; ctx.stroke(ellipse(x, y, rx, ry)); } }
const watched = (s) => game.troops.some((t) => Math.hypot(t.x - SITES[s].x, t.y - SITES[s].y) < 76);
/** Where the sign of a place to attack hangs, and how large it is. */
function signAt(s) { const { x, y } = SITES[s]; const t = mark(); if (isGate(s)) return [x - 19 - 11 * t, y - 12, 0.66 * t]; return [x + 18 + 13 * t, y - 16, (watched(s) ? 0.66 : 0.9) * t]; }

/** The flag of a company: its number, and how full it is with men. */
const CLOTH = ['#3f86e0', '#f2ead8', '#1fa79a', '#8a55d8', '#3f9a3a', '#22468f'];
let flags = [];
function banner(g, no, part, picked) {
  const c = CLOTH[no - 1]; const cloth = (top) => shape([-9.5, top], [9.5, top], [9.5, 6.5], [0, 10.5], [-9.5, 6.5]);
  if (picked) ink(g, shape([-13, -12.5], [13, -12.5], [13, 8.6], [0, 14.4], [-13, 8.6]), '#ffd23a', 1.6);
  ink(g, cloth(-9), '#3a2b2a', 1.8);
  g.save(); g.clip(cloth(-9)); g.fillStyle = c; const top = -9 + 19.5 * (1 - part); g.fillRect(-10, top, 20, 30); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-10, top, 20, 1.6); g.restore();
  g.font = '15px Bangers'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = INK; g.strokeText(`${no}`, 0, 5); g.fillStyle = '#fff'; g.fillText(`${no}`, 0, 5);
}
const fights = (c) => game.time - c.fought < 1.2;
function drawFlag({ c, x, y }) {
  const part = Math.round((c.men.length / strength(game, c)) * 12) / 12; const t = mark(); const picked = chosen === c.id;
  line(ctx, [[x, y + 8 * t], [x, y + 17 * t]], 3 * t, INK); line(ctx, [[x, y + 8 * t], [x, y + 16.5 * t]], 1.4 * t, '#c9a26a');
  put(sprite(`flag${c.no}${part}${picked}`, 18, (g) => banner(g, c.no, part, picked)), x, y, t * (picked && !calm ? 1.12 + Math.sin(clock * 7) * 0.06 : 1.05));
  if (fights(c) && !calm && part < 0.4 && Math.floor(clock * 5) % 2) put(sprite('warn', 10, warn), x + 13 * t, y - 8 * t, t * 0.8);
}

/** Places out of sight that can be attacked, or that hell attacks: where their sign stands at the edge of the screen, and which way they lie. */
let edges = [];
function beyond(free) {
  if (eye.z < 1.05) return [];
  const list = []; const r = 15 / css; const right = 60 / css; const [w, h] = [innerWidth / css, innerHeight / css]; const small = innerHeight < 500;
  const box = [ox + 34 / css, oy + (small ? 78 : 96) / css, ox + w - 24 / css - right, oy + h - 34 / css];
  SITES.forEach((s, i) => {
    const o = game.sites[i]; const alarm = o.ours && o.hp < o.max * 0.9;
    if (o.hp <= 0 || (o.ours ? !alarm : !free || !open(game, i))) return;
    if (inSight(s.x, s.y, -6)) return;
    const [x, y] = [Math.max(box[0], Math.min(box[2], s.x)), Math.max(box[1], Math.min(box[3], s.y))]; const at = { site: i, alarm, r, x, y, a: Math.atan2(s.y - y, s.x - x) };
    for (const q of list) if (Math.hypot(q.x - at.x, q.y - at.y) < r * 2.6) { if (at.x <= box[0] || at.x >= box[2]) at.y = q.y + r * 2.6 * (at.y < q.y ? -1 : 1); else at.x = q.x + r * 2.6 * (at.x < q.x ? -1 : 1); }
    if (at.x < ox + 96 / css && at.y > oy + h - 190 / css) at.x = ox + 104 / css; // not under the two powers
    list.push(at);
  });
  return list;
}
let turning = 1; // how much of its turn everybody makes in this frame
function draw(part) {
  const j = calm ? 0 : shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const [sx, sy] = [(Math.random() - 0.5) * j * k * 0.7, (Math.random() - 0.5) * j * k * 0.7];
  if (j) { ctx.fillStyle = '#231a20'; ctx.fillRect(0, 0, view.width, view.height); }
  ctx.drawImage(landC, sx, sy);
  ctx.setTransform(k, 0, 0, k, -ox * k + sx, -oy * k + sy);
  M.bridges.forEach(([x, y], i) => { const foul = ![[0], [1, 3], [2, 3]][i].some((a) => holds(game, a)); put(thing(`bridge${i}${foul}`, 64, (g) => F.bridge(g, 0, 0, SPANS[i], foul)), x, y); });
  lying();
  for (const d of dead) {
    const [x, y] = footing(d.x, d.y); if (!inSight(x, y, 20)) continue;
    const n = Math.round(d.x * 7 + d.y * 3); const p = picture(d.of, Math.abs(n) % LOOKS, POSES.dead, wayOf(hash(n, 3) * 6.28), Math.max(1, Math.min(3, d.level ?? 1))); const w = p.size / grain;
    ctx.globalAlpha = Math.min(0.5, (2.4 - d.t) * 0.7);
    ctx.drawImage(p.c, p.x, p.y, p.size, p.size, x - w / 2, y - w / 2, w, w);
  }
  ctx.globalAlpha = 1;
  for (const o of ices) put(sprite(`ice${icePicture(o.t, o.life - 0.5)}`, o.r * 1.25, (g) => iceField(g, o.r, icePicture(o.t, o.life - 0.5))), o.x, o.y);
  drawBooms(true);
  if (selected !== null) {
    const s = SPOTS[selected]; const b = game.built[selected];
    const r = s.place === 'mine' ? 22 : 15.5; outline(s.x, s.y, r, s.place === 'mine' ? 16 : r, '#fff3e0');
    const range = b && KINDS[b.kind]?.steps[b.level - 1].rate ? KINDS[b.kind].steps[b.level - 1].range : 0;
    if (range) { ctx.fillStyle = 'rgba(255,240,215,.1)'; ctx.fill(ellipse(s.x, s.y, range)); outline(s.x, s.y, range, range, '#fff3e0'); }
  }
  for (const m of marches) { // steps along the road, from the company to where it was sent
    ctx.globalAlpha = Math.min(1, (m.life - m.t) * 2);
    m.at.forEach((q, i) => { if (i > (m.t / m.life) * m.at.length * 1.8) return; ctx.fillStyle = INK; ctx.fill(ellipse(q.x, q.y, 3.4 * mark())); ctx.fillStyle = '#ffd23a'; ctx.fill(ellipse(q.x, q.y, 2.4 * mark())); });
  }
  ctx.globalAlpha = 1;

  const [walkers, fliers] = [[...game.devils.filter((e) => !e.def.flies), ...game.troops], game.devils.filter((e) => e.def.flies)]; elbow(fliers);
  for (const o of walkers.sort((p, q) => Boolean(p.level) - Boolean(q.level) || p.def.size - q.def.size || p.id - q.id)) { o.sx = o.sy = 0; drawUnit(o, part); } // the devils under your men, the small ones under the large ones
  standing();
  for (const f of game.fires) if (f.wait <= 0) { const beat = Math.floor(clock * 14 + f.x) % 3; put(sprite(`fire${beat}`, 24, (g) => groundfire(g, beat)), f.x, f.y, Math.min(0.85, f.left)); }
  for (const e of fliers) { ctx.fillStyle = 'rgba(30,14,20,.26)'; ctx.fill(ellipse(e.x + e.sx + 6, e.y + e.sy + 5, 3.6)); }
  for (const e of fliers) drawUnit(e, part);
  game.built.forEach((b, i) => {
    if (b?.kind !== 'beam' || !b.on || b.on.until < game.time) return;
    const [x, y] = muzzle(i); const to = b.on.e ?? b.on; const wide = 0.6 + (b.heat ?? 1) * 0.25;
    ctx.lineCap = 'round';
    for (const [w, c] of [[wide * 2.6, 'rgba(255,95,208,.35)'], [wide * 1.3, '#ff7ad8'], [wide * 0.5, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to.x, to.y); ctx.stroke(); }
  });
  for (const o of streaks) { ctx.globalAlpha = 1 - o.t / o.life; ctx.lineCap = 'round'; const p = 0.35 + (o.t / o.life) * 0.65; const x = o.x + (o.to[0] - o.x) * p; const y = o.y + (o.to[1] - o.y) * p; const q = Math.max(0, p - 0.4); for (const [w, c] of [[1.9, INK], [0.95, '#ffe9a8']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(o.x + (o.to[0] - o.x) * q, o.y + (o.to[1] - o.y) * q); ctx.lineTo(x, y); ctx.stroke(); } }
  ctx.globalAlpha = 1;
  drawBooms(false);

  // Over the land: what you can do, and how the fights go.
  if (game.phase === 'play') SPOTS.forEach((s, i) => { if (!game.built[i] && holds(game, s.area) && reach[Math.max(0, s.area)] > 300 * (s.area >= 0) && canPay(game, s.place === 'mine' ? priceOf(s.good) : priceOf('bolt'))) put(sprite('plus', 9, plus), s.x + (s.place === 'mine' ? 16 : 0), s.y - (s.place === 'mine' ? 12 : 0), mark() * (calm ? 1 : 1 + Math.sin(clock * 4 + i) * 0.08) * (s.place === 'mine' ? 1.1 : 0.9)); });
  const free = game.companies.some((c) => c.men.length);
  SITES.forEach((s, i) => {
    const o = game.sites[i];
    if (o.ours) { if (o.hp < o.max - 1) { bar(s.x, s.y - 26, 34, o.hp / o.max, o.hp < 45 ? '#ff5a3a' : '#ffb62e'); if (o.hp < o.max * 0.9 && (calm || Math.floor(clock * 3) % 2)) put(sprite('warn', 10, warn), s.x - 17 - 11 * mark(), s.y - 25, mark()); } return; }
    if (o.hp <= 0 || !open(game, i) || game.phase !== 'play') return;
    if (o.hp < o.max && (isGate(i) || watched(i))) bar(s.x, Math.max(M.view.y0 + 3, s.y - 29), 34, o.hp / o.max, '#ff7a3a');
    const [x, y, size] = signAt(i);
    ctx.globalAlpha = free ? 1 : 0.62;
    put(sprite('target', 40, (g) => target(g, 0, 0)), x, y + (calm || chosen === null ? 0 : Math.sin(clock * 4 + i) * 1.4 * mark()), size);
    ctx.globalAlpha = 1;
  });
  flags = game.companies.filter((c) => c.men.length).map((c) => { const q = middleOf(c); return { c, x: q.x, y: q.y - 17 * mark() }; });
  for (let n = 0; n < 6; n++) for (const f of flags) for (const o of flags) { // flags of companies that stand close stay readable
    const near = 21 * mark() - Math.hypot(o.x - f.x, o.y - f.y); if (o.c.no <= f.c.no || near <= 0) continue;
    const side = o.x < f.x ? -1 : 1; f.x -= (side * near) / 2; o.x += (side * near) / 2;
  }
  for (const f of flags) drawFlag(f);
  for (const m of meteors) { const p = 1 - m.t / m.life; ctx.fillStyle = `rgba(30,14,20,${0.42 - p * 0.3})`; ctx.fill(ellipse(m.x, m.y, 34 - p * 20)); const beat = Math.floor(clock * 14) % 3; put(sprite(`meteor${beat}`, 74, (g) => { g.translate(-17, 30); meteor(g, beat); }), m.x + 90 * p + 17, m.y - 150 * p - 30); }
  for (const o of riders) {
    const u = Math.min(o.at.length - 1.001, Math.max(0, (o.t / o.life) * (o.at.length - 1))); const i = Math.floor(u); const [a, b] = [o.at[i], o.at[i + 1] ?? o.at[i]];
    const beat = Math.floor(clock * 9) % 4; put(sprite(`flier${beat}`, 44, (g) => flier(g, beat)), a.x + (b.x - a.x) * (u - i), a.y + (b.y - a.y) * (u - i) - 12, 1, false, Math.atan2(b.y - a.y, b.x - a.x));
  }
  for (const b of booms) if (b.tone === 'bolt') { ctx.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.5); put(sprite('strike', 70, strike), b.x, b.y, 0.7 + Math.min(0.3, (b.t / b.life) * 2), false, Math.floor(b.t * 18) * 1.3); ctx.globalAlpha = 1; }
  for (const w of words) { ctx.globalAlpha = Math.min(1, (w.life - w.t) * 3); word(w.text, w.x, w.y - w.t * 8, 13, w.color); }
  ctx.globalAlpha = 1;
  const guide = hint();
  if (guide?.at) { const [x, y] = guide.at; const t = mark(); ctx.save(); ctx.translate(x, y + (calm ? 0 : Math.sin(clock * 6) * 1.8 * t)); ctx.scale(t, t); ink(ctx, shape([-3.4, -24], [3.4, -24], [3.4, -14], [8.6, -14], [0, -2], [-8.6, -14], [-3.4, -14]), '#ffd23a', 1.2); ctx.restore(); }
  edges = game.phase === 'play' && !covered ? beyond(free) : [];
  for (const o of edges) { // what calls for the player where the screen doesn't show it
    const t = o.r / 19; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ink(ctx, shape([o.r * 0.9, -7 * t], [o.r + 12 * t, 0], [o.r * 0.9, 7 * t]), o.alarm ? '#ffb62e' : '#e8452e', 1.6 * t); ctx.restore();
    if (o.alarm) { ink(ctx, ellipse(o.x, o.y, o.r), '#4a2320', 1.8 * t); put(sprite('warn', 10, warn), o.x, o.y - 1 * t, t * 1.3 * (calm ? 1 : 1 + Math.sin(clock * 8) * 0.1)); } else put(sprite('target', 40, (g) => target(g, 0, 0)), o.x, o.y, t * 0.86);
  }
}
function word(text, x, y, size, color) { const t = mark(); ctx.font = `${size * t}px Bangers`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3 * t; ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }
function drawBooms(low) {
  for (const b of booms) {
    if (b.t < 0 || b.tone === 'bolt' || LOW.has(b.tone) !== low) continue;
    const [f, r] = [pictureAt(b.tone, b.t / b.life), [10, 16, 24, 38].find((o) => o >= b.r) ?? 38];
    put(sprite(`boom${b.tone}${f}${r}`, r * 1.9, (g) => { g.scale(r / 20, r / 20); if (b.tone === 'frost') burstOfIce(g, f / BOOM_FRAMES); else boom(g, f / BOOM_FRAMES, b.tone); }), b.x, b.y, b.r / r, false, b.turn ?? 0);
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
const kindIcon = (kind, level = 1) => (DIG[kind] ? icon(40, 31, (g) => DIG[kind](g, kind === 'gold' ? -3 : 0, 0)) : icon(40, 21, (g) => tower(g, kind, level)));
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
  if (chosen !== null && sent) { $('hint').hidden = false; text('hint', `Tap where company ${game.companies.find((c) => c.id === chosen)?.no} should go`); }
  if (armed) { $('hint').hidden = false; text('hint', armed === 'dragon' ? 'Tap the road the dragon should burn' : `Tap where to use ${POWERS[armed].name}`); }
  for (const b of $('powers').children) { const p = POWERS[b.dataset.power]; const part = Math.min(1, game.mana / p.mana); b.ariaDisabled = `${part < 1}`; b.ariaPressed = `${armed === b.dataset.power}`; b.querySelector('i').style.height = `${100 - part * 100}%`; }
  $('powers').hidden = covered; drawCompanies();
  drawMenu();
}
function drawPowers() { // two large buttons; the shade on them sinks as the mana fills
  $('powers').replaceChildren(...powers.map((p) => { const b = el('button', { ariaLabel: `${POWERS[p].name}, ${POWERS[p].mana} mana`, title: `${POWERS[p].name}: ${POWERS[p].blurb}`, onclick: () => arm(p) }, icon(40, 10.4, (g) => powerIcon(g, p)), el('i'), el('small', { textContent: POWERS[p].short ?? POWERS[p].name })); b.dataset.power = p; return b; }));
}
/** One button for each company, at the right edge: one tap chooses it, a second one goes to where it stands. */
const chips = new Map(); // a button stays as long as its company, so that a tap or the keyboard never loses it
function drawCompanies() {
  const box = $('companies'); box.hidden = covered || game.phase !== 'play';
  for (const [id, b] of chips) if (!game.companies.some((c) => c.id === id)) { b.remove(); chips.delete(id); }
  for (const c of [...game.companies].sort((a, b) => a.no - b.no)) {
    let b = chips.get(c.id);
    if (!b) {
      b = el('button', {});
      const press = () => { if (chosen === c.id) { const q = middleOf(c); glideTo(q.x, q.y, Math.max(eye.z, NEAR() * 1.5)); } else choose(c); updateHud(); };
      b.onpointerdown = (e) => { e.preventDefault(); press(); }; b.onclick = (e) => { if (!e.detail) press(); };
      chips.set(c.id, b); box.insertBefore(b, [...box.children].find((o) => o.no > c.no) ?? null); b.no = c.no;
    }
    const most = strength(game, c); const now = `${c.men.length} ${most} ${chosen === c.id} ${fights(c)}`;
    if (b.dataset.now === now) continue;
    b.dataset.now = now; b.ariaLabel = `Company ${c.no}, ${c.men.length} of ${most} men${fights(c) ? ', fighting' : ''}`; b.ariaPressed = `${chosen === c.id}`; b.className = fights(c) ? 'fights' : '';
    b.replaceChildren(icon(34, 14.6, (g) => banner(g, c.no, c.men.length / most, false)));
  }
}
function choose(c) { chosen = c ? c.id : null; selected = null; armed = null; if (c) sound('chip'); }
function arm(p) { if (covered || game.phase !== 'play') return; if (game.mana < POWERS[p].mana) { toast('Not enough mana', 'It fills by itself'); return; } armed = armed === p ? null : p; selected = null; chosen = null; sound('spell'); updateHud(); }
const ABOUT = {
  barracks: (l) => `A company of ${C.company[l - 1].men}, a new man every ${C.company[l - 1].every} s`, bolt: (l) => `${KINDS.bolt.steps[l - 1].dmg} to ${KINDS.bolt.steps[l - 1].pierce} in a line, flyers too`, cannon: (l) => `${KINDS.cannon.steps[l - 1].dmg} to a crowd`,
  frost: (l) => `Slows them by ${Math.round(KINDS.frost.steps[l - 1].slow * 100)}%`, beam: (l) => `${KINDS.beam.steps[l - 1].dmg * 4} a second to one`,
  gold: () => `+${C.mines.gold.load} every ${C.every} s`, iron: () => `+${C.mines.iron.load} every ${C.every} s, for Cannons`, crystal: () => `+${C.mines.crystal.load} every ${C.every} s, for Frost and Soul beams`,
};
const GOOD_AT = { barracks: 'A company', bolt: 'Hits a line', cannon: 'Hits many', frost: 'Slows all', beam: 'Melts one' };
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
    ...(b.company?.men.length ? [{ name: `Send company ${b.company.no}`, info: 'Then tap a place', cost: {}, back: true, calls: true, pic: () => icon(34, 14.6, (g) => banner(g, b.company.no, 1, false)), act: () => { choose(b.company); return true; } }] : []),
    ...(better ? [{ name: 'Upgrade', info: ABOUT[b.kind](b.level + 1), cost: better, pic: () => kindIcon(b.kind, b.level + 1), act: () => upgrade(game, i) }] : []),
    { name: 'Sell', info: 'Frees this place', cost: { gold: Math.floor(b.spent * C.sell) }, back: true, pic: () => icon(34, 10.4, GOODS.gold), act: () => sell(game, i) },
  ] : (s.place === 'mine' ? [s.good] : TOWERS).map((kind) => ({ name: nameOf(kind), info: s.place === 'mine' ? ABOUT[kind](1) : kind === 'barracks' && full(game) ? 'You have 6 already' : GOOD_AT[kind], title: ABOUT[kind](1), cost: priceOf(kind), pic: () => kindIcon(kind), act: () => build(game, i, kind) }));
  const can = (o) => o.back || (canPay(game, o.cost) && !(o.name === KINDS.barracks.name && full(game)));
  const now = JSON.stringify([i, b?.kind, b?.level, Boolean(b?.company?.men.length), full(game), options.map((o) => o.back || Object.entries(o.cost).map(([r, v]) => game[r] >= v))]);
  if (now === menuShown) return;
  menuShown = now;
  const [at, wide] = [(s.x - ox) * css, innerWidth];
  menu.hidden = false; menu.className = at < wide / 2 ? 'right' : 'left'; menu.style.maxWidth = wide > innerHeight ? `${Math.max(320, (at < wide / 2 ? wide - at : at) - 28)}px` : ''; // stays clear of the spot
  const many = options.length > 3; menu.classList.toggle('many', many);
  menu.replaceChildren(el('header', {}, b ? nameOf(b.kind) : s.place === 'mine' ? `${GOOD[s.good][0]} in the ground` : 'Build a tower', ...(b && !MINES[b.kind] ? [pips(b.level, topLevel(b.kind))] : []), el('button', { ariaLabel: 'Close menu', onclick: () => { selected = null; updateHud(); } }, signIcon('cross', 20))),
    ...(b ? [el('p', { textContent: ABOUT[b.kind](b.level) })] : []),
    ...options.map((o) => el('button', { className: `option${Object.keys(o.cost).length > 1 ? ' dear' : ''}`, title: o.title ?? '', ariaDisabled: `${!can(o)}`, onclick: () => { if (!can(o) || !o.act()) return; if (!o.calls) { sound(o.back ? 'sell' : 'build'); play('build', s.x, s.y, 12, 0.7); } selected = null; updateHud(); } }, o.pic(), ...(many ? [el('span', { textContent: o.name }), el('small', { textContent: o.info })] : [el('span', {}, o.name, el('small', { textContent: o.info }))]), priceTag(o.cost, o.back))));
  const hidden = s.y - oy - (menu.getBoundingClientRect().top - 34) / css; // upright the menu lies at the bottom, where it can cover the spot
  if (wide < innerHeight && hidden > 0) turnTo({ ...eye, y: eye.y + hidden });
}

// One sentence at a time, worked out from the battle itself.
let [sent, threw] = [0, 0];
const fine = matchMedia('(hover: hover) and (pointer: fine)'); // a computer
function hint() {
  if (game.phase !== 'play' || covered) return null;
  if (innerHeight > innerWidth * 1.2 && game.time < 25) return { text: 'Turn your phone sideways to see more of the land.' };
  const has = (f) => game.built.some((b) => b && f(b.kind));
  const top = (i, up) => [SPOTS[i].x, SPOTS[i].y - up];
  if (!has((x) => x === 'barracks')) { const s = SPOTS.find((q) => q.place === 'tower' && !game.built[q.i] && holds(game, q.area)); return { text: 'Build a Barracks. It raises a company of soldiers.', at: s && top(s.i, 5) }; }
  if (chosen !== null && !sent) { const [x, y] = signAt(0); return { text: 'Now tap the outpost. The company marches there, and stays.', at: [x, y - 20 * mark()] }; }
  if (!sent) { const f = flags[0]; return f ? { text: 'Tap a flag to choose a company.', at: [f.x, f.y - 12 * mark()] } : null; }
  if (!holds(game, 0)) return zoomed ? null : { text: fine.matches ? 'Drag to look around. The mouse wheel zooms.' : 'Drag to look around. Two fingers zoom.' }; // while the first company marches
  const mine = SPOTS.find((s) => s.good === 'gold' && !game.built[s.i] && holds(game, s.area));
  if (!has((x) => TOWERS.includes(x) && x !== 'barracks')) return { text: 'The devils pass here on their way to your town. Build a tower beside this road.' };
  if (mine && !has((x) => x === 'gold')) return { text: 'There is gold in the ground here. Build a mill on it.', at: top(mine.i, 9) };
  if (!threw && game.mana > 60 && game.companies.some(fights)) return { text: `Your mana is full enough: use ${POWERS[powers[0]].name} on a crowd.` };
  const ore = SPOTS.find((s) => s.place === 'mine' && s.good !== 'gold' && !game.built[s.i] && holds(game, s.area));
  if (ore) return { text: ore.good === 'iron' ? 'Build the furnace: Cannons need iron.' : 'Build the crane: Frost and Soul beams need crystal.', at: top(ore.i, 9) };
  if (shut(game) === 0 && SITES.some((_, i) => isGate(i) && open(game, i))) return { text: 'Send companies to the hell gate, and build towers near it: they hurt it most.' };
  return null;
}

// ---------- taps ----------
noTapZoom(document);
const page = document.documentElement; const seen = window.visualViewport;
freeWhenZoomed(page, seen); page.classList.toggle('zoomed', seen?.scale > 1.01); // it can be zoomed in from the start
document.addEventListener('gesturestart', (event) => { if (!page.classList.contains('zoomed')) event.preventDefault(); }, { passive: false }); // an iPhone zooms the page with two fingers even where touch-action forbids it
/** Sends the chosen company to a place. */
function go(x, y) {
  const c = game.companies.find((o) => o.id === chosen); const to = aimAt(game, x, y); const way = c && order(game, c, x, y);
  if (to.closed) { toast('Not yet', 'Take the land before it first', '#ffd23a'); sound('chip'); return; }
  chosen = null; if (!way) return;
  sent++; sound('horn'); marches.push({ at: way.filter((_, m) => m % 2 === 0), t: 0, life: 1.6 });
}
// Two fingers or the wheel zoom, one finger or the mouse moves the map while it is nearer, as in the game.
const pointOf = (event) => ({ x: event.clientX / whole.css, y: event.clientY / whole.css });
function zoomBy(times, from, to) { glide = null; turnTo(steer(eye, lens(), times, from, to)); zoomed = true; }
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
  const edge = armed ? null : edges.find((o) => Math.hypot(o.x - x, o.y - y) < o.r + 8 / css); if (edge) { selected = null; glideTo(SITES[edge.site].x, SITES[edge.site].y); updateHud(); return; }
  if (armed) { if (cast(game, armed, x, y)) threw++; armed = null; updateHud(); return; }
  const flag = flags.map((f) => ({ ...f, d: Math.hypot(f.x - x, f.y - y) })).sort((a, b) => a.d - b.d)[0];
  if (flag?.d < Math.max(11 * mark(), 22 / css)) { choose(chosen === flag.c.id ? null : flag.c); updateHud(); return; }
  if (chosen !== null) { const s = SITES.findIndex((_, i) => { const [u, v] = signAt(i); return game.sites[i].hp > 0 && !game.sites[i].ours && Math.hypot(u - x, v - y) < Math.max(14 * mark(), 22 / css); }); go(...(s >= 0 ? [SITES[s].x, SITES[s].y] : [x, y])); updateHud(); return; }
  const far = Math.max(12, 24 / css);
  const spots = SPOTS.filter((s) => holds(game, s.area)).map((s) => ({ i: s.i, d: Math.hypot(s.x - x, s.y - y) - (s.place === 'mine' ? 6 : 0) }));
  const signs = SITES.flatMap((s, q) => { const o = game.sites[q]; if (o.hp <= 0 || !open(game, q)) return []; const [u, v] = signAt(q); return [{ site: q, d: Math.min(o.ours ? 1e9 : Math.hypot(u - x, v - y) - 4, Math.hypot(s.x - x, s.y - y) - 10) }]; });
  const hit = [...spots, ...signs].sort((a, b) => a.d - b.d)[0];
  if (!hit || hit.d > far) selected = null;
  else if (hit.site !== undefined) { selected = null; toast('Choose a company first', 'Tap its flag, then the place', '#ffd23a'); } else selected = hit.i === selected ? null : hit.i;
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
addEventListener('keydown', (e) => { if (covered) return; if (e.key === 'p' || e.key === ' ') { e.preventDefault(); pause(); } if (e.key === 'f') { speed = (speed % 3) + 1; updateHud(); } if (e.key === '1' || e.key === '2') arm(powers[e.key - 1]); const times = { '+': 1.25, '=': 1.25, '-': 0.8, 0: 0 }[e.key]; if (times !== undefined && !e.ctrlKey && !e.metaKey) zoomBy(times, { x: whole.w, y: whole.h }); const way = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (way) { const m = { x: whole.w, y: whole.h }; zoomBy(1, m, { x: m.x + way[0] * 70 / whole.css, y: m.y + way[1] * 70 / whole.css }); } if (e.key === 'Tab' || e.key === 'c') { e.preventDefault(); const all = game.companies.filter((c) => c.men.length); choose(all[(all.findIndex((c) => c.id === chosen) + 1) % all.length]); updateHud(); } if (e.key === 'Escape') { selected = null; armed = null; chosen = null; updateHud(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

const choice = () => { // two of six powers
  const box = el('div', { id: 'choice' });
  const show = () => box.replaceChildren(...POWER_LIST.map((p) => el('button', { ariaPressed: `${powers.includes(p)}`, title: POWERS[p].blurb, onclick: () => { powers = powers.includes(p) ? powers : [powers[1], p]; sound('spell'); show(); } }, icon(34, 10.4, (g) => powerIcon(g, p)), POWERS[p].name)));
  show(); return box;
};
function cover(title, kids, label, go) { covered = true; $('hud').style.visibility = 'hidden'; $('cover').hidden = false; $('cover').replaceChildren(el('h1', { textContent: title }), ...kids, el('button', { className: 'primary', onclick: go }, label)); updateHud(); }
function uncover() { covered = false; $('hud').style.visibility = ''; $('cover').hidden = true; updateHud(); }
function begin() {
  game = create(Date.now() % 1e6, powers); [selected, armed, sent, threw] = [null, null, 0, 0]; chosen = null; [booms, dead, marches, words, ices, riders, meteors] = [[], [], [], [], [], [], []];
  wholeMap(); glide = null; reach.fill(0); scar.fill(1); paintLand(); drawPowers();
  uncover(); glideTo(M.town.middle[0] + 130, M.town.middle[1] - 6, NEAR());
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
  li(icon(38, 17, (g) => banner(g, 1, 1, false)), 'Tap the flag of a company, then a place. It goes there and holds the road. Take an outpost, and the land around it is yours.'),
  li(kindIcon('cannon'), 'Build towers on the land you hold, close to the fight. If hell takes it back, they fall.'),
  li(kindIcon('iron'), 'Mines dig up gold, iron and crystal. Better towers need them.'),
  li(icon(38, 36, (g) => F.portal(g, 0, 0), 3), 'Shut all three hell gates. The heart of your town must not break.')), pickTwo())], 'Attack', begin);
welcome();
let [last, ticked, landed] = [performance.now(), 0, 0];
const older = (list, dt) => list.filter((o) => (o.t += dt) < o.life);
function run() { step(game); for (const e of game.events) SHOW[e.type]?.(e); game.events.length = 0; }
function frame(at) {
  const real = Math.min(0.1, (at - last) / 1000); last = at;
  const dt = covered && game.phase === 'play' ? 0 : real;
  clock += real; owed += dt * speed;
  for (let n = 0; owed >= STEP && n < 6; n++) { run(); owed -= STEP; }
  if (owed > STEP) owed = STEP;
  if (glide) glideOn(real);
  shake = Math.max(0, shake - real * 9); turning = calm ? 1 : 1 - Math.exp(-real * 14);
  booms = older(booms, dt); streaks = older(streaks, dt); words = older(words, dt); marches = older(marches, dt); ices = older(ices, dt * speed); riders = older(riders, dt * speed); meteors = older(meteors, dt * speed);
  dead = dead.filter((b) => (b.t += dt) < 2.4);
  if (at - landed > 50) { if (spread(Math.min(0.12, (at - landed) / 1000))) paintLand(); landed = at; }
  if (at - ticked > 120) { ticked = at; updateHud(); }
  if (moved) { moved = false; paintLand(); }
  draw(Math.min(1, owed / STEP));
  requestAnimationFrame(frame);
}
if (new URLSearchParams(location.search).has('test')) window.battle = { get game() { return game; }, step: (n) => { for (let i = 0; i < n; i++) run(); owed = 0; }, get flags() { return flags; }, get chosen() { return chosen; }, screen: (x, y) => [(x - ox) * css, (y - oy) * css], signAt, get eye() { return { ...eye, grain }; }, get edges() { return edges.map((o) => ({ site: o.site, at: [(o.x - ox) * css, (o.y - oy) * css] })); } };
requestAnimationFrame(frame);
