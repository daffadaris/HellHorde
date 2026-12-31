// PROTOTYPE - NOT FOR PRODUCTION
// Draws the battle of sim.js with the art of the game, and takes the taps.
import '../../js/skin.js';
import { CORE, ENEMIES, KINDS, MAP } from '../../js/data.js';
import { AREA, INK, ellipse, hash, ink, line, shape } from '../../js/paint.js';
import { FOOTMEN, FRAMES, paintCreatures } from '../../js/creatures.js';
import { newTower, mouth } from '../../js/forts.js';
import { BUILDINGS, core } from '../../js/works.js';
import { BOOM_FRAMES, LOW, boom, pictureAt } from '../../js/vfx.js';
import { head, sign } from '../../js/icons.js';
import { worn } from '../../js/kingdom.js';
import { noTapZoom } from '../../js/taps.js';
import { isMuted, sound, toggleMute } from '../../js/sound.js';
import { C } from './config.js';
import { GATES, NODES, SPOTS, STEP, TOWERS, anger, build, create, greenOf, income, isGreen, point, priceOf, sell, share, shut, step, upgrade } from './sim.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const view = $('view');
const ctx = view.getContext('2d', { alpha: false });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = async (path) => { const img = new Image(); img.src = new URL(path, import.meta.url); await img.decode(); return img; };
const [hellArt, greenArt] = await Promise.all([load('hell-1.webp'), load('../../assets/healed-1.webp')]);
await document.fonts.load('20px Bangers').catch(() => {});

let game = create(Date.now() % 1e6);
let [clock, owed, speed, paused, covered, selected] = [0, 0, 1, false, true, null];

// ---------- the screen ----------
const [W, H] = [AREA.x1 - AREA.x0, AREA.y1 - AREA.y0];
let [css, k, ox, oy, crisp] = [1, 1, 0, 0, 1];
let horde;
const sprites = new Map();
function resize() {
  const { x0, x1, y0, y1 } = MAP.view;
  const top = $('hud').getBoundingClientRect().bottom + 2;
  const [w, h] = [innerWidth, innerHeight];
  css = Math.min(w / (x1 - x0), (h - top) / (y1 - y0));
  const hold = (at, size, from, to) => (size > to - from ? (from + to - size) / 2 : Math.max(from, Math.min(to - size, at)));
  ox = hold((x0 + x1 - w / css) / 2, w / css, AREA.x0, AREA.x1);
  oy = hold(y0 - top / css - ((h - top) / css - (y1 - y0)) / 2, h / css, AREA.y0, AREA.y1);
  k = Math.min(css * Math.min(devicePixelRatio || 1, 2), 4);
  $('toast').style.top = `${top + 12}px`;
  view.width = Math.ceil(w / css * k); view.height = Math.ceil(h / css * k);
  crisp = k; sprites.clear(); horde = paintCreatures(k);
}
function sprite(key, r, paint) {
  let c = sprites.get(key);
  if (!c) {
    c = Object.assign(document.createElement('canvas'), { width: Math.ceil(r * 2 * crisp), height: Math.ceil(r * 2 * crisp), r });
    const g = c.getContext('2d'); g.setTransform(crisp, 0, 0, crisp, c.width / 2, c.height / 2); paint(g); sprites.set(key, c);
  }
  return c;
}
function put(c, x, y, size = 1, flip = false) {
  const r = c.r * size;
  if (!flip) { ctx.drawImage(c, x - r, y - r, r * 2, r * 2); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(c, -r, -r, r * 2, r * 2); ctx.restore();
}

// ---------- the land: green shows through where it is yours ----------
const GRAIN = 5; // coarse: the browser blurs it into round edges when it is drawn large
const [MW, MH] = [Math.ceil(W / GRAIN), Math.ceil(H / GRAIN)];
const FINE = 1.5;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const [maskC, rimC, landC] = [canvas(MW, MH), canvas(MW, MH), canvas(W * FINE, H * FINE)];
const [maskG, rimG, landG] = [maskC, rimC, landC].map((c) => c.getContext('2d'));
const [mask, rim] = [maskG.createImageData(MW, MH), rimG.createImageData(MW, MH)];
const [who, much, rough] = [new Uint16Array(MW * MH * 3), new Float32Array(MW * MH * 3), new Float32Array(MW * MH)];
{
  const smooth = (x, y) => { const [i, j] = [Math.floor(x), Math.floor(y)]; const [u, v] = [x - i, y - j]; const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]; return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const [x, y, c] = [AREA.x0 + (i + 0.5) * GRAIN, AREA.y0 + (j + 0.5) * GRAIN, j * MW + i];
    const best = [[1e9, 0], [1e9, 0], [1e9, 0]];
    for (const n of NODES) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < best[2][0]) { best[2] = [d, n.i]; best.sort((a, b) => a[0] - b[0]); } }
    let sum = 0;
    best.forEach(([d, n], q) => { who[c * 3 + q] = n; sum += much[c * 3 + q] = 1 / (Math.sqrt(d) + 8) ** 2; });
    for (let q = 0; q < 3; q++) much[c * 3 + q] /= sum;
    rough[c] = (smooth(x / 17, y / 17) * 0.65 + smooth(x / 6, y / 6) * 0.35 - 0.5) * 0.9;
  }
}
const shown = Float32Array.from(game.own);
let painted = 0;
function paintLand(all) {
  let moved = all;
  for (let i = 0; i < shown.length; i++) { const d = game.own[i] - shown[i]; if (Math.abs(d) > 0.004) { shown[i] += all ? d : d * 0.55; moved = true; } }
  if (!moved) return;
  for (let c = 0; c < MW * MH; c++) {
    let v = 0;
    for (let q = c * 3; q < c * 3 + 3; q++) v += shown[who[q]] * much[q];
    v += rough[c] * 4 * v * (1 - v);
    mask.data[c * 4 + 3] = Math.max(0, Math.min(255, (v - 0.34) * 1100));
    const edge = Math.max(0, 1 - Math.abs(v - 0.45) * 7);
    rim.data[c * 4] = 255; rim.data[c * 4 + 1] = 120 + 90 * edge; rim.data[c * 4 + 2] = 40; rim.data[c * 4 + 3] = v > 0.02 && v < 0.98 ? 215 * edge * edge : 0;
  }
  maskG.putImageData(mask, 0, 0); rimG.putImageData(rim, 0, 0);
  landG.imageSmoothingQuality = 'medium'; landG.globalCompositeOperation = 'copy'; landG.drawImage(maskC, 0, 0, MW * GRAIN * FINE, MH * GRAIN * FINE);
  landG.globalCompositeOperation = 'source-in'; landG.drawImage(greenArt, 0, 0, landC.width, landC.height);
}

// ---------- effects ----------
let [booms, dead, streaks, words, shake] = [[], [], [], [], 0];
const play = (tone, x, y, r, life = 0.45, wait = 0) => { if (booms.length < 90) booms.push({ tone, x, y, r, life, t: -wait }); };
const shout = (text, x, y, color = '#fff') => words.push({ text, x, y, color, t: 0 });
let toastTimer;
function toast(text, more = '', color = '') {
  $('toast').replaceChildren(text, el('small', { textContent: more })); $('toast').style.color = color; $('toast').hidden = true; void $('toast').offsetWidth; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3600);
}
const muzzle = (i) => { const s = SPOTS[i]; const b = game.built[i]; const [dx, dy] = b ? mouth(b.kind, null, Math.cos(b.aim) < 0) : [0, -10]; return [s.x + dx, s.y + dy]; };
const SHOW = {
  death(e) { if (dead.length < 160) dead.push({ ...e, t: 0 }); if (ENEMIES[e.of].king) { play('fire', e.x, e.y, 34, 0.8); shake = 5; sound('blast'); } else sound('death'); },
  man(e) { dead.push({ ...e, of: FOOTMEN[Math.min(e.level, 3)], t: 0 }); },
  shot(e) {
    const [x, y] = muzzle(e.i);
    if (e.by === 'bolt') { streaks.push({ x, y, to: [e.x, e.y - 4], t: 0, life: 0.16 }); sound('bolt'); }
    if (e.by === 'cannon') { play('muzzle', x, y, 10, 0.25); play('fire', e.x, e.y, Math.max(12, e.r), 0.5, 0.06); sound('cannon'); }
    if (e.by === 'frost') { play('frost', e.x, e.y, Math.max(12, e.r), 0.6); sound('frost'); }
  },
  blast(e) { play('fire', e.x, e.y, e.r, 0.5); sound('blast'); },
  spit(e) { play('dark', e.x, e.y, e.r * 0.8, 0.7); shake = Math.max(shake, 2); sound('blast'); },
  heart(e) { play('dark', e.x, e.y, 14, 0.5); shake = Math.max(shake, 1.5); sound('alarm'); },
  surge(e) { const n = NODES[GATES[e.k]]; toast('Hell strikes back!', 'You took more land, and it is angrier now', '#ff7a3a'); play('fire', n.x, n.y, 38, 0.9); shake = 4; sound('roar'); },
  fell(e) { play('slam', e.x, e.y, 24, 0.9); shake = 3; sound('smash'); toast(`Your ${e.b.kind === 'mine' ? 'mine' : KINDS[e.b.kind].name} fell`, 'Its land burned too long', '#ff7a3a'); },
  shut(e) { for (let i = 0; i < 7; i++) play(i % 2 ? 'fire' : 'dark', e.x + Math.cos(i) * 14, e.y + Math.sin(i * 2) * 9, 30, 0.8, i * 0.09); shake = 8; sound('won'); },
  champion(e) { const left = game.gates.filter((g) => g.hp > 0).length; toast('A hell gate is shut!', `${left} left. The ${ENEMIES[e.of].name} comes for revenge`); },
  victory() { game.own.fill(1); setTimeout(() => finish(true), 2600); toast('The land is free!'); },
  lost() { sound('lost'); setTimeout(() => finish(false), 900); },
};

// ---------- drawing ----------
const bar = (x, y, w, part, color = '#4fd12c') => { ctx.fillStyle = INK; ctx.fillRect(x - w / 2 - 0.6, y - 0.6, w + 1.2, 3.2); ctx.fillStyle = '#5a1a18'; ctx.fillRect(x - w / 2, y, w, 2); ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, part), 2); };
function drawUnit(o, part) {
  const [x, y] = [o.px + (o.x - o.px) * part, o.py + (o.y - o.py) * part + o.def.size * 0.4];
  const { sheet, cell, foot } = horde[o.type === 'footman' ? FOOTMEN[Math.min(o.level, 3)] : o.type];
  if (Math.abs(Math.cos(o.aim)) > 0.2) o.left = Math.cos(o.aim) < 0;
  const frame = o.busy ? (o.cool > 0.72 ? FRAMES.blow : o.cool < 0.35 ? FRAMES.windup : FRAMES.walk) : o.hurt > 0 && o.def.size < 4 ? FRAMES.hurt : FRAMES.walk + (o.x === o.px && o.y === o.py ? 0 : Math.floor((clock * o.def.speed * 0.5) / o.def.size + o.id) % 4);
  const w = cell / k;
  ctx.drawImage(sheet, frame * cell, o.left ? cell : 0, cell, cell, x - w / 2, y - foot / k, w, w);
  if (o.slowLeft > 0) { ctx.fillStyle = 'rgba(160,225,255,.45)'; ctx.fill(ellipse(x, y - 1, o.def.size * 1.2, o.def.size * 0.6)); }
  if (o.def.size > 4 && o.hp < o.max) bar(x, y - o.def.size * 4.6, o.def.size * 2.4, o.hp / o.max, '#ff5a3a');
}
function standing() {
  const list = [];
  game.built.forEach((b, i) => {
    if (!b) return;
    const s = SPOTS[i];
    const left = Math.cos(b.aim) < 0 && b.kind !== 'barracks';
    const fresh = Math.min(1, (game.time - (b.born ??= game.time)) / 0.35);
    const size = calm ? 1 : 0.6 + 0.4 * (1 - (1 - fresh) ** 2) + Math.sin(fresh * Math.PI) * 0.14;
    list.push({ y: s.y + 5, draw: () => (b.kind === 'mine' ? put(sprite('mine', 33, (g) => BUILDINGS.camp(g, 2)), s.x, s.y, size) : put(sprite(`${b.kind}${b.level}`, 33, (g) => newTower(g, b.kind, b.level)), s.x, s.y, size, left)) });
  });
  list.push({ y: CORE.y + 6, draw: () => put(sprite('core', 30, core), CORE.x, CORE.y) });
  return list;
}
const plus = (g) => { ink(g, ellipse(0, 0, 7.4), '#5cb52a', 0.9); line(g, [[-3.6, 0], [3.6, 0]], 3.2, INK); line(g, [[0, -3.6], [0, 3.6]], 3.2, INK); line(g, [[-3.2, 0], [3.2, 0]], 1.8, '#fff'); line(g, [[0, -3.2], [0, 3.2]], 1.8, '#fff'); };
const banner = (g) => { ink(g, shape([-0.8, 0], [-0.8, -26], [0.8, -26], [0.8, 0]), '#e2b27a', 0.6); ink(g, shape([0.8, -26], [17, -21.5], [0.8, -15]), worn('#3f8fe0'), 0.8); };
function outline(x, y, rx, ry, color) { for (const [w, c] of [[2.8, INK], [1.4, color]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(ellipse(x, y, rx, ry)); } }

function draw(part) {
  const j = calm ? 0 : shake;
  ctx.setTransform(k, 0, 0, k, -ox * k + (Math.random() - 0.5) * j * k * 0.7, -oy * k + (Math.random() - 0.5) * j * k * 0.7);
  ctx.fillStyle = '#231a20'; ctx.fillRect(ox - 20, oy - 20, view.width / k + 40, view.height / k + 40);
  ctx.drawImage(hellArt, AREA.x0, AREA.y0, W, H);
  ctx.drawImage(landC, AREA.x0, AREA.y0, W, H);
  ctx.globalAlpha = calm ? 0.8 : 0.72 + Math.sin(clock * 5) * 0.16;
  ctx.drawImage(rimC, AREA.x0, AREA.y0, MW * GRAIN, MH * GRAIN);
  ctx.globalAlpha = 1;

  for (const d of dead) {
    const { sheet, cell, foot } = horde[d.of];
    ctx.globalAlpha = Math.min(1, (2.4 - d.t) * 1.2);
    ctx.drawImage(sheet, FRAMES.dead * cell, d.left ? cell : 0, cell, cell, d.x - cell / k / 2, d.y + 1 - foot / k, cell / k, cell / k);
  }
  ctx.globalAlpha = 1;
  drawBooms(true);

  // Free places that can be built on.
  SPOTS.forEach((s, i) => {
    if (game.built[i] || !isGreen(game, i) || game.phase !== 'play') return;
    const can = game.gold >= (s.place === 'mine' ? C.mine.cost : 60);
    if (can) put(sprite('plus', 9, plus), s.x, s.y - 3, calm ? 1 : 1 + Math.sin(clock * 4 + i) * 0.08);
  });
  if (selected !== null) {
    const s = SPOTS[selected]; const b = game.built[selected];
    outline(s.x, s.y, 15, 12, '#fff3e0');
    const range = b && b.kind !== 'mine' && b.kind !== 'barracks' ? KINDS[b.kind].steps[b.level - 1].range : 0;
    if (range) { ctx.fillStyle = 'rgba(255,240,215,.1)'; ctx.fill(ellipse(s.x, s.y, range)); outline(s.x, s.y, range, range, '#fff3e0'); }
  }

  const things = standing().sort((a, b) => a.y - b.y);
  let n = 0;
  for (const o of [...game.devils.filter((e) => !e.def.flies), ...game.troops].sort((a, b) => a.y - b.y)) { while (n < things.length && things[n].y < o.y) things[n++].draw(); drawUnit(o, part); }
  while (n < things.length) things[n++].draw();
  for (const e of game.devils) if (e.def.flies) { ctx.fillStyle = 'rgba(30,14,20,.3)'; ctx.fill(ellipse(e.x, e.y + 1, 3.4, 1.5)); drawUnit(e, part); }

  game.gates.forEach((g, i) => {
    const at = NODES[g.i];
    if (g.hp <= 0) return;
    if (game.aim === i) put(sprite('banner', 28, banner), at.x, at.y + 4);
    if (g.hp < g.max || game.aim === i) bar(at.x, at.y - 36, 38, g.hp / g.max, '#ff7a3a');
  });
  game.built.forEach((b, i) => {
    if (!b) return;
    const s = SPOTS[i];
    if (b.kind === 'beam' && b.on && b.on.until > game.time) {
      const [x, y] = muzzle(i); const to = b.on.e ?? b.on; const wide = 0.8 + (b.heat ?? 1) * 0.35;
      ctx.lineCap = 'round';
      for (const [w, c] of [[wide * 2.6, 'rgba(255,95,208,.35)'], [wide * 1.3, '#ff7ad8'], [wide * 0.5, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to.x, to.y - 4); ctx.stroke(); }
    }
    if (b.stands < C.fall) { bar(s.x, s.y - 27, 22, b.stands / C.fall, '#ffb62e'); if (Math.floor(clock * 3) % 2 || calm) put(sprite('warn', 7, (g) => { ink(g, shape([0, -6], [6, 5], [-6, 5]), '#ffb62e', 0.8); line(g, [[0, -2.4], [0, 1.4]], 1.5, INK); line(g, [[0, 3.2], [0, 3.4]], 1.5, INK); }), s.x, s.y - 35); }
  });
  for (const o of streaks) { ctx.globalAlpha = 1 - o.t / o.life; ctx.lineCap = 'round'; const p = 0.35 + (o.t / o.life) * 0.65; const x = o.x + (o.to[0] - o.x) * p; const y = o.y + (o.to[1] - o.y) * p; const q = Math.max(0, p - 0.4); for (const [w, c] of [[2.6, INK], [1.3, '#ffe9a8']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(o.x + (o.to[0] - o.x) * q, o.y + (o.to[1] - o.y) * q); ctx.lineTo(x, y); ctx.stroke(); } }
  ctx.globalAlpha = 1;
  drawBooms(false);
  const guide = hint();
  if (guide?.spot !== undefined) { const s = SPOTS[guide.spot]; const up = calm ? 0 : Math.sin(clock * 6) * 1.8; ink(ctx, shape([s.x - 2.6, s.y - 32 + up], [s.x + 2.6, s.y - 32 + up], [s.x + 2.6, s.y - 25 + up], [s.x + 6.5, s.y - 25 + up], [s.x, s.y - 16 + up], [s.x - 6.5, s.y - 25 + up], [s.x - 2.6, s.y - 25 + up]), '#ffd23a', 0.9); }
}
function drawBooms(low) {
  for (const b of booms) {
    if (b.t < 0 || LOW.has(b.tone) !== low) continue;
    const [f, r] = [pictureAt(b.tone, b.t / b.life), [10, 16, 24, 38].find((o) => o >= b.r) ?? 38];
    put(sprite(`boom${b.tone}${f}${r}`, r * 1.9, (g) => { g.scale(r / 20, r / 20); boom(g, f / BOOM_FRAMES, b.tone); }), b.x, b.y, b.r / r);
  }
}

// ---------- the bars and the menu ----------
function icon(size, r, paint, down = 0) {
  const px = Math.round(size * Math.min(devicePixelRatio || 1, 3));
  const c = el('canvas', { width: px, height: px }); Object.assign(c.style, { width: `${size}px`, height: `${size}px` });
  const g = c.getContext('2d'); g.setTransform(px / r / 2, 0, 0, px / r / 2, px / 2, px / 2 + (down * px) / r / 2); paint(g); return c;
}
const kindIcon = (kind, level = 1) => (kind === 'mine' ? icon(40, 17, (g) => BUILDINGS.camp(g, 2), 3) : icon(40, 21, (g) => newTower(g, kind, level, true), 9));
const text = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
$('coin').append(icon(26, 10.4, (g) => sign(g, 'coin'))); $('landicon').append(icon(22, 10.4, (g) => sign(g, 'flag'))); $('angericon').append(icon(24, 10.4, (g) => head(g, 'imp'))); $('hearticon').append(icon(22, 10.4, (g) => sign(g, 'core')));
const MOOD = [[2.5, 'Annoyed'], [5, 'Angry'], [8, 'Furious'], [11, 'Raging'], [99, 'Unleashed']];
function updateHud() {
  text('gold', `${Math.floor(game.gold)}`); text('income', `+${income(game).toFixed(1)} a second`);
  const [l, a] = [share(game), anger(game)];
  $('landbar').style.width = `${l * 100}%`; text('land', `${Math.round(l * 100)}%`);
  $('angerbar').style.width = `${Math.min(100, a * 7.5)}%`; text('anger', MOOD.find(([m]) => a < m)[1]);
  $('heartbar').style.width = `${(game.heart / C.heart) * 100}%`; text('heart', `${Math.ceil(game.heart)}`);
  const h = hint(); $('hint').hidden = !h || covered || selected !== null; if (h) text('hint', h.text);
  drawMenu();
}
const ABOUT = {
  barracks: (l) => `Sends ${C.squad[l - 1].men} soldiers every ${C.squad[l - 1].every} seconds`, bolt: (l) => `${KINDS.bolt.steps[l - 1].dmg} damage to ${KINDS.bolt.steps[l - 1].pierce} in a line`, cannon: (l) => `${KINDS.cannon.steps[l - 1].dmg} damage to a crowd. Not flyers`,
  frost: (l) => `Slows a crowd by ${KINDS.frost.steps[l - 1].slow * 100}%`, beam: (l) => `Melts the biggest, ${KINDS.beam.steps[l - 1].dmg * 4} a second`, mine: () => `+${C.pay.mine} gold a second`,
};
const nameOf = (kind) => (kind === 'mine' ? 'Gold mine' : KINDS[kind].name);
let menuShown = '';
function drawMenu() {
  const menu = $('menu');
  if (selected === null || covered) { menu.hidden = true; menuShown = ''; return; }
  const [s, b] = [SPOTS[selected], game.built[selected]];
  if (!b && !isGreen(game, selected)) { selected = null; return; }
  const i = selected;
  const options = b ? [
    ...(priceOf(b.kind, b.level + 1) ? [{ name: 'Upgrade', info: ABOUT[b.kind](b.level + 1), cost: priceOf(b.kind, b.level + 1), pic: () => kindIcon(b.kind, b.level + 1), act: () => upgrade(game, i) }] : []),
    { name: 'Sell', info: 'Frees this place', cost: -Math.floor(b.spent * C.sell), pic: () => icon(34, 10.4, (g) => sign(g, 'coin')), act: () => sell(game, i) },
  ] : (s.place === 'mine' ? ['mine'] : TOWERS).map((kind) => ({ name: nameOf(kind), info: ABOUT[kind](1), cost: priceOf(kind), pic: () => kindIcon(kind), act: () => build(game, i, kind) }));
  const now = JSON.stringify([i, b?.kind, b?.level, options.map((o) => o.cost <= game.gold)]);
  if (now === menuShown) return;
  menuShown = now;
  menu.hidden = false; menu.className = (s.x - ox) * css < innerWidth / 2 ? 'right' : 'left';
  menu.replaceChildren(el('header', {}, b ? `${nameOf(b.kind)}${b.kind === 'mine' ? '' : ` ${b.level}`}` : s.place === 'mine' ? 'Gold here' : 'Build', el('button', { ariaLabel: 'Close', onclick: () => { selected = null; drawMenu(); } }, '✕')),
    ...(b ? [el('p', { textContent: ABOUT[b.kind](b.level) })] : []),
    ...options.map((o) => el('button', { className: 'option', ariaDisabled: `${o.cost > game.gold}`, onclick: () => { if (o.cost > game.gold || !o.act()) return; sound(o.cost < 0 ? 'sell' : 'build'); play('build', s.x, s.y + 3, 17, 0.7); selected = null; updateHud(); } }, o.pic(), el('span', {}, o.name, el('small', { textContent: o.info })), el('span', { className: 'price', textContent: o.cost < 0 ? `+${-o.cost}` : o.cost }))));
}

// One sentence at a time, worked out from the battle itself.
let aimed = false;
function hint() {
  if (game.phase !== 'play') return null;
  if (innerHeight > innerWidth * 1.2) return { text: 'Turn your phone sideways for a bigger map.', spot: undefined };
  const has = (f) => game.built.some((b) => b && f(b.kind));
  if (!has((x) => x === 'barracks')) return { text: 'Tap the arrow and build a Barracks. Its soldiers march out and turn the burnt land green.', spot: 5 };
  if (!has((x) => x !== 'barracks' && x !== 'mine')) return { text: 'Soldiers need cover. Build a Cannon or a Bolt on any green +.' };
  if (!has((x) => x === 'mine') && SPOTS.some((s) => s.place === 'mine' && isGreen(game, s.i))) return { text: 'You reached gold. Build a mine there: land and mines pay for your towers.' };
  if (!aimed && share(game) > 0.45) return { text: 'Tap a hell gate to send all your soldiers there. Shut all three to win. Towers hurt a gate most.' };
  return null;
}

// ---------- taps ----------
noTapZoom(document);
view.addEventListener('click', (event) => {
  if (covered || game.phase !== 'play') return;
  const [x, y] = [event.clientX / css + ox, event.clientY / css + oy];
  const reach = Math.max(16, 26 / css);
  const spots = SPOTS.filter((s) => game.built[s.i] || isGreen(game, s.i)).map((s) => ({ i: s.i, d: Math.hypot(s.x - x, s.y - 4 - y) }));
  const gates = game.gates.flatMap((g, q) => (g.hp > 0 ? [{ gate: q, d: Math.hypot(NODES[g.i].x - x, NODES[g.i].y - y) - 8 }] : []));
  const hit = [...spots, ...gates].sort((a, b) => a.d - b.d)[0];
  if (!hit || hit.d > reach) selected = null;
  else if (hit.gate !== undefined) { selected = null; aimed = true; point(game, hit.gate); sound('horn'); toast(game.aim === null ? 'Soldiers go where they like' : 'All soldiers to this gate!'); } else selected = hit.i === selected ? null : hit.i;
  updateHud();
});
const setPause = (on) => { paused = on; $('pause').ariaPressed = `${on}`; };
$('pause').onclick = () => setPause(!paused);
$('fast').onclick = () => { speed = speed === 1 ? 2 : 1; $('fast').ariaPressed = `${speed === 2}`; };
const drawMute = () => { $('mute').textContent = isMuted() ? '♪̸' : '♪'; };
$('mute').onclick = () => { toggleMute(); drawMute(); }; drawMute();
addEventListener('keydown', (e) => { if (covered) return; if (e.key === 'p' || e.key === ' ') { e.preventDefault(); setPause(!paused); } if (e.key === 'f') $('fast').click(); if (e.key === 'Escape') { selected = null; drawMenu(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !covered) setPause(true); });

function cover(title, kids, label, go) { covered = true; $('hud').style.visibility = 'hidden'; $('cover').hidden = false; $('cover').replaceChildren(el('h1', { textContent: title }), ...kids, el('button', { className: 'primary', onclick: go }, label)); updateHud(); }
function begin() { covered = false; $('hud').style.visibility = ''; $('cover').hidden = true; setPause(false); updateHud(); }
function again() { game = create(Date.now() % 1e6); selected = null; aimed = false; dead = []; booms = []; paintLand(true); begin(); }
function finish(won) {
  const m = `${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')}`;
  cover(won ? 'Conquered!' : 'The town fell', [el('p', { textContent: won ? `All three hell gates are shut after ${m}. ${game.kills} devils fell.` : `You held on for ${m}, took ${Math.round(share(game) * 100)}% of the land and shut ${shut(game)} of 3 hell gates.` })], 'Play again', again);
}

// ---------- the clock ----------
resize(); addEventListener('resize', () => { resize(); }); paintLand(true);
const li = (pic, words) => el('li', {}, pic, el('span', { textContent: words }));
cover('Conquest', [el('ul', {},
  li(kindIcon('barracks'), 'Soldiers march out by themselves and turn burnt land green. Barracks send more of them.'),
  li(kindIcon('cannon'), 'Build towers behind them, on green land only. If hell takes the land back, the tower falls.'),
  li(kindIcon('mine'), 'The more land you hold, the more gold you get. Mines add to it.'),
  li(icon(40, 11, (g) => head(g, 'brute')), 'Hell never stops, and every step you take makes it angrier.'),
  li(icon(40, 11, (g) => sign(g, 'flag')), 'Shut all three hell gates to win. Your town must not fall.'))], 'Attack', begin);
let last = performance.now();
let ticked = 0;
function frame(at) {
  const real = Math.min(0.1, (at - last) / 1000); last = at;
  const dt = covered && game.phase === 'play' || paused ? 0 : real;
  clock += real; owed += dt * speed;
  for (let n = 0; owed >= STEP && n < 6; n++) { step(game); owed -= STEP; for (const e of game.events) SHOW[e.type]?.(e); game.events.length = 0; }
  if (owed > STEP) owed = STEP;
  shake = Math.max(0, shake - real * 9);
  booms = booms.filter((b) => (b.t += dt) < b.life); streaks = streaks.filter((b) => (b.t += dt) < b.life); dead = dead.filter((b) => (b.t += dt) < 2.4);
  if (at - painted > 200) { painted = at; paintLand(false); }
  if (at - ticked > 120) { ticked = at; updateHud(); }
  draw(Math.min(1, owed / STEP));
  requestAnimationFrame(frame);
}
if (new URLSearchParams(location.search).has('test')) window.battle = { get game() { return game; }, step: (n) => { for (let i = 0; i < n; i++) { step(game); for (const e of game.events) SHOW[e.type]?.(e); game.events.length = 0; } owed = 0; } };
requestAnimationFrame(frame);
