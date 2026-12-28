import {
  MAP, FIELD, LINES, RING, TIDAL, highTide, sunk, opening, gatesAt, SECTIONS, SLOTS, HOUSES, PORTALS, GUIDE_SPOTS, KINDS, FORM_LEVEL, gear, nextDoor, WALL, POWERS, ENEMIES, MEN, HEROES, CORES, LAST_WAVE, waveGroups,
} from './data.js';
import { MAPS } from './maps.js';
import {
  STEP, createGame, step, startWave, earlyBonus, enemiesLeft, build, upgrade, upgradeWall, wallPrice, sell, sellValue, repair, repairAll, repairPlan, repairCost,
  enemyHp, starsOf, price, income, maxHp, previewRoute, cast, rally, armsOf, coreMax, wallMax, manaMax, harvest, caravanAt, fenceTo, invite, manaCost, aimed,
} from './sim.js';
import { KIT, SOULS, canUse, isKnown, powerOf } from './tech.js';
import { campaign } from './campaign.js';
import { freeze, thaw } from './snapshot.js';
import { GUIDE_KEY, PROFILES, backup, earned, erase, glance, left, loadProgress, nowKey, peek, playAs, prizes, profile, record, restore, runKey, saveProgress, savedAt, store, techOf } from './progress.js';
import { createAccount } from './account.js';
import { CLOUD } from './cloud.js';
import { sound, isMuted, toggleMute } from './sound.js';
import { music, hush, hasMusic, toggleMusic } from './music.js';
import { KINDS_OF_PEOPLE, citizen } from './crowd.js';
import { AREA, FLAT, INK, ellipse, hash, ink, shape } from './paint.js';
import { paintCreatures, halfGold, goldTo, silhouette, FRAMES, COLORS, PLAIN, STANCE } from './creatures.js';
import { towerBase, towerPicture, deckHeight, saw, vine, TURNS, WEAPONS, WALL_TOP, wallSection, archers, archer, banner, bannerAt, cornerRoof, spot, BUILDINGS, TRAPS, core, thorns } from './works.js';
import { aim, bush, claw, clawed, cracked, cursed, dripping, frosted, gilded, hurled, lance, leaf, pit, risen, star, swirl } from './magic.js';
import { BOOM_FRAMES, CRUMBS, DOOR_LIFE, DOOR_SLAM, LOW, MARKS, PRINT_LIFE, SHATTER, bolt, boom, burn, charred, coinFall, crater, craterFront, craterGlow, doorPicture, embers, flame, fork, forkGlow, frostPatch, goldPrint, iceField, icePicture, meteor, paintPicture, patchPicture, pictureAt, printPicture, rimSliver, rime, rolled, smolder, snowflake, stormFloor, swept, trapdoor, warPaint, waveSpike, windStreak } from './vfx.js';
import { RELICS, rider, caravan, griffin, flier } from './relics.js';
import { causeway } from './tide.js';
import { skull } from './skull.js';
import { pool, doomed } from './lava.js';
import { head, powerColor, powerIcon, sign } from './icons.js';
import { batch } from './batch.js';
import { KINGDOMS, dress, kingdom, worn } from './kingdom.js';
import { dressMen } from './men.js';
import { hold, placeAt, steer, sway } from './camera.js';
import './skin.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
const paper = view.getContext('2d', { alpha: false });
let ctx = paper; // while a crowd is drawn, what collects its pictures
const crowded = batch(paper);
const CROWD = 150; // from this many on the field it pays
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 900px)'); // shows only the speed that is on, and a tap goes to the next one
const keyboard = matchMedia('(hover: hover) and (pointer: fine)'); // a computer, as far as a page can tell
const upright = matchMedia('(orientation: portrait) and (max-width: 700px)');

let game = createGame();
let selected = null; // slot index, 'core', 'wave' (enemy info) or null
let heart = CORES[0]; // the core that was tapped, where there are two
let armed = null; // what the next tap on the map does: { power, x, y } calls down a power (one with a line is dragged from there `to` its end), { slot, x, y } sends a squad there
const SPEEDS = { normal: 1, double: 2, triple: 3 }; // by their buttons
const SPEED_KEY = 'hellhorde-speed'; // for the whole device, like the sound
let speed = 1;
try { speed = Object.values(SPEEDS).find((n) => n === Number(localStorage.getItem(SPEED_KEY))) ?? 1; } catch { /* storage blocked: starts at normal speed */ }
const AUTO_KEY = 'hellhorde-auto'; // for the whole device too
const BREAK = 5; // seconds to repair and build before the horn sounds by itself
let auto = false;
try { auto = localStorage.getItem(AUTO_KEY) === '1'; } catch { /* storage blocked: stays off */ }
let hornIn = Infinity; // real seconds until then, at any speed; only after a wave, so a battle never begins with an empty town
let covered = true; // the big map, the menu, pause or the end screen is up
let clock = 0;
let owed = 0; // time not simulated yet
let shake = 0; // what is left of the last blow, and how hard it was
let blow = 1;
let shaken = 0; // seconds, for the swing

// ---------- saving ----------

// Saved between waves only, so a run resumes at the start of the wave it was in.
const SAVE_KEY = runKey(MAP.id);
let kept = 1; // the wave it would start again with
const NOW_KEY = nowKey(MAP.id); // left in the middle of a wave: always newer than the other, or gone
function save() {
  if (game.phase === 'fight') return;
  try {
    if (game.phase === 'build') { kept = game.wave; store(SAVE_KEY, JSON.stringify(game)); }
    else localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(NOW_KEY);
  } catch { /* storage blocked or full: the run just isn't kept */ }
}
let undos = []; // the town before each thing done since the last wave, as text like a save
/** Does something to the town that can be taken back until the horn sounds. False when `does` did nothing. */
function change(does) {
  const before = game.phase === 'build' && JSON.stringify(game);
  if (!does()) return false;
  if (before) undos.push(before);
  save();
  return true;
}
function undo() {
  if (!undos.length) return;
  game = JSON.parse(undos.pop());
  armed = null;
  sound('build');
  save();
  updateHud();
}
const OLD_TOWN = ['mine', 'treasury', 'forge', 'market', 'mason', 'infirmary'];
function loadSave() {
  try {
    const run = { ...createGame(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; // fills in what older versions did not save
    run.kit ??= Object.values(progress.kit).flat(); // from before there was a choice
    if (!run.kit.some((id) => KIT.buildings.all.includes(id))) run.kit.push(...OLD_TOWN); // from before buildings were chosen
    run.low = Math.min(run.low, run.coreHp); // from before there were stars
    while (run.built.length < SLOTS.length) run.built.push(null); // from before there were camps
    if (run.phase !== 'build' || run.built.length !== SLOTS.length || run.walls.length !== SECTIONS.length) return null;
    for (const b of run.built) if (b?.form && b.level < FORM_LEVEL) b.level = FORM_LEVEL; // forms came at level 3 for a day
    return run;
  } catch {
    return null;
  }
}

const progress = loadProgress(); // stars, souls and the tech tree

// ---------- layout ----------

let css = 1; // CSS pixels per game unit
let k = 1; // canvas pixels per game unit
let grain = 1; // the same for the painted creatures, which stay as they are when the picture gets coarser
let ox = 0; // where the map's origin is on the screen, in game units
let oy = 0;
let bare = false; // the screen is wider or taller than the painted map
let quality = 1; // lowered when frames take too long
let crisp = 1; // how many times finer than the whole map needs the sprites are painted
let eye = { z: 1, x: 0, y: 0 }; // what the player zoomed to, see js/camera.js
let horde;
const sprites = new Map();

const load = async (src) => {
  const img = Object.assign(new Image(), { src });
  try { await img.decode(); return img; } catch { return null; } // the game stays playable on bare ground
};
const [mapArt, glowArt] = await Promise.all([`assets/map-${MAP.id}.webp`, `assets/glow-${MAP.id}.webp`].map(load));

const [AREA_W, AREA_H] = [AREA.x1 - AREA.x0, AREA.y1 - AREA.y0];
const FINE = 2; // pixels per game unit
const stains = Object.assign(document.createElement('canvas'), { width: AREA_W * FINE, height: AREA_H * FINE }); // the dead, blood and scorch marks

/** Fits the whole map on the screen, below the bar at the top. Painting everything anew takes a phone half a second. */
function resize(repaint = true) {
  const [w, h] = [innerWidth, innerHeight];
  const { x0, x1, y0, y1 } = MAP.view;
  const top = $('purse').getBoundingClientRect().bottom + 4;
  css = Math.min(w / (x1 - x0), (h - top) / (y1 - y0));
  bare = w / css > AREA_W || h / css > AREA_H;
  const spare = (h - top) / css - (y1 - y0);
  const low = Math.min(spare, 80 / css); // what is left over goes to the buttons at the bottom first
  const hold = (at, size, from, to) => (size > to - from ? (from + to - size) / 2 : Math.max(from, Math.min(to - size, at))); // stays on the painted map
  ox = -hold((x0 + x1 - w / css) / 2, w / css, AREA.x0, AREA.x1);
  oy = -hold(y0 - top / css - (spare - low) / 2, h / css, AREA.y0, AREA.y1);
  k = Math.min(css * Math.min(devicePixelRatio || 1, 3), 4) * quality;
  view.width = Math.ceil((w / css) * k);
  view.height = Math.ceil((h / css) * k);
  look(eye);
  if (repaint) paintAnew();
  $('menu').style.maxHeight = `${h - 58}px`;
}

const frameOf = () => ({ w: view.width / k / 2, h: view.height / k / 2, ox, oy }); // half the screen, in game units
const look = (to) => { eye = hold(to, frameOf()); };
/** The eye right now: the player's, or on its way to a big moment. */
function camera() {
  const share = zoom() === 1 ? 0 : (zoom() - 1) / (ZOOM[moment.kind] - 1);
  if (!share) return eye;
  const { x, y } = moment.at;
  return hold({ z: eye.z + share * Math.max(0, ZOOM[moment.kind] - eye.z), x: eye.x + (x - eye.x) * share, y: eye.y + (y - eye.y) * share }, frameOf());
}
const base = (g, dx = 0, dy = 0) => {
  const { z, x: cx, y: cy } = camera();
  const { w, h } = frameOf();
  g.setTransform(k * z, 0, 0, k * z, (w - cx * z + dx) * k, (h - cy * z + dy) * k);
};

const fineness = () => Math.max(1, Math.min(eye.z, (4 * quality) / k));
let goldens = {}; // the horde in gold, each picture painted when the first of them needs it
const golden = (type, n, row) => (goldens[`${type}${n},${row}`] ??= halfGold(horde[type], type, grain, n, row));
function paintAnew() {
  crisp = fineness();
  sprites.clear();
  crowded.forget();
  horde = paintCreatures(grain = k * crisp);
  goldens = {};
}
let settled;
/** Moves the eye. Once it rests, what has become too coarse is painted finer; it stays so, as painting takes a moment. */
function turnTo(to) {
  look(to);
  clearTimeout(settled);
  settled = setTimeout(() => { if (fineness() > crisp * 1.15) paintAnew(); }, 250);
}

// Painted once per size, then reused. `r` is half its side in game units.
function sprite(key, r, paint) {
  let c = sprites.get(key);
  if (!c) {
    const fine = k * crisp;
    c = Object.assign(document.createElement('canvas'), { width: Math.ceil(r * 2 * fine), height: Math.ceil(r * 2 * fine), r });
    const g = c.getContext('2d');
    g.setTransform(fine, 0, 0, fine, c.width / 2, c.height / 2);
    paint(g);
    sprites.set(key, c);
  }
  return c;
}
function put(c, x, y, angle = 0, size = 1, flip = false) { // `flip` shows it mirrored
  const r = c.r * size;
  if (!angle && !flip) { ctx.drawImage(c, x - r, y - r, r * 2, r * 2); return; }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(c, -r, -r, r * 2, r * 2);
  ctx.restore();
}

// ---------- big moments ----------

// A boss walks in, the last devil falls, the light heals the land. A tap ends any of them.
let moment = null; // { kind, at, t, life, then }
let met = new Set(); // bosses that had their entrance, by wave and type
let lastFall = CORES[0]; // where a devil died last
let dawn = 0; // how far the light has come, 0 to 1
let healedArt = null;
let people = []; // out of their houses
const ZOOM = { boss: 1.9, blow: 2.2, dawn: 2.1 };
const PACE = { boss: 0.25, blow: 0.12, dawn: 1 }; // how fast time runs meanwhile
const SPREAD = 3.2; // seconds the light takes; then the view moves in on the town

function zoom() {
  if (!moment || moment.still || calm.matches) return 1;
  const t = Math.max(0, Math.min(1, moment.kind === 'dawn' ? (moment.t - SPREAD) / 0.9 : moment.t / 0.4, (moment.life - moment.t) / 0.4));
  return 1 + (ZOOM[moment.kind] - 1) * t * t * (3 - 2 * t);
}
const elsewhere = () => moment && !moment.still; // the view is, so a place on the screen is not where it was
const pace = () => (zoom() === 1 ? 1 : PACE[moment.kind]);

function endMoment() {
  const { then } = moment ?? {};
  moment = null;
  $('herald').hidden = true;
  then?.();
}
function greetBosses() {
  if (moment || game.phase !== 'fight') return;
  const e = game.enemies.find((o) => o.def.king && !met.has(`${game.wave} ${o.type}`));
  if (!e) return;
  met.add(`${game.wave} ${e.type}`);
  moment = { kind: 'boss', at: e, t: 0, life: 2.3, still: Boolean(armed) }; // not while the player aims
  $('herald').replaceChildren(el('b', { textContent: ENEMIES[e.type].name }), el('small', { textContent: ENEMIES[e.type].brief }));
  $('herald').hidden = false;
  hush(2);
  sound('roar');
  rumble(3);
}
/** The last blow, then the light, then `then`. */
function celebrate(then) {
  select(null);
  const light = () => {
    sound('dawn'); sound('cheer');
    people = HOUSES.flatMap(([x, y]) => [[x - 4, y + 7], [x + 4, y + 8.5]]).filter(([x, y]) => SLOTS.every((s) => Math.hypot(s.x - x, s.y - y) > 13))
      .map(([x, y], i) => ({ x: x + between(-2, 2), y, i, kind: (i * 5) % KINDS_OF_PEOPLE })).sort((a, b) => a.y - b.y);
    moment = { kind: 'dawn', at: CORES[0], t: 0, life: calm.matches ? 2.6 : SPREAD + 4, then() { dawn = 1; then(); } };
  };
  hush(3);
  const { x, y } = lastFall;
  for (const r of [60, 38, 20]) rings.push({ x, y, r, t: 0, life: 0.17, color: '255,246,207' });
  puff('flash', x, y - 3, 22, 0.12, { drift: 0, alpha: 1 }); // short lives: time hardly moves
  for (let i = 0; i < 9; i++) strikeLine(x, y - 3, x + Math.cos(i * 0.7) * between(24, 42), y - 3 + Math.sin(i * 0.7) * between(18, 32), '255,236,150', 1.4, 0.11);
  crumbs(['#ffd84a', '#fff6cf', '#ff7a2a'], x, y - 3, 34, 300, 2);
  if (calm.matches) light(); else moment = { kind: 'blow', at: { x, y }, t: 0, life: 1.4, then: light };
}
function firework(x, y) {
  sound('firework');
  const colors = [['#ffd84a', '#fff6cf'], ['#ff6a4a', '#ffd8a0'], ['#6fd0ff', '#e8fbff'], ['#9be36a', '#f2ffd0']][Math.floor(Math.random() * 4)];
  puff('flash', x, y, 9, 0.16, { drift: 0, alpha: 1 });
  for (let i = 0; i < 60; i++) {
    const [ring, a] = [i % 3, ((i + (i % 3) * 0.5) / 60) * Math.PI * 2];
    const v = [185, 130, 70][ring] * between(0.94, 1.06);
    if (bits.length < MAX_BITS) bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, t: 0, life: between(1, 1.5), color: colors[Number(ring === 1)], size: ring ? 1.8 : 2.4 });
  }
}
function runMoment(dt) {
  if (game.wave === LAST_WAVE && healedArt === null) { healedArt = false; load(`assets/healed-${MAP.id}.webp`).then((img) => { healedArt = img ?? false; }); }
  greetBosses();
  if (!moment) return;
  moment.t += dt;
  if (moment.kind === 'dawn') {
    look({ ...eye, z: calm.matches ? 1 : 1 + (eye.z - 1) * Math.max(0, 1 - dt * 5) }); // the whole land heals, so all of it shows
    dawn = Math.min(1, moment.t / (calm.matches ? 1.4 : SPREAD));
    if (!calm.matches && moment.t > 0.8 && Math.random() < dt * 3.6) { const at = zoom() > 1 ? CORES[0] : CORES[Math.floor(Math.random() * CORES.length)]; firework(at.x + between(-80, 80), at.y - between(-10, 75)); }
    if (moment.t > SPREAD && moment.t - dt <= SPREAD) sound('cheer');
  }
  if (moment.t >= moment.life) endMoment();
}

const reach = () => Math.hypot(AREA_W, AREA_H) * dawn ** 1.6;
const lit = ({ x, y }) => healedArt && dawn > 0 && CORES.some((c) => Math.hypot(c.x - x, c.y - y) < reach());
function drawDawn() {
  if (!dawn || !healedArt) return;
  ctx.save();
  if (calm.matches) ctx.globalAlpha = dawn;
  const edge = new Path2D();
  if (!calm.matches && dawn < 1) {
    for (const c of CORES) {
      for (let i = 0; i <= 72; i++) { // an edge that flickers, like a grass fire the other way round
        const [a, r] = [(i / 72) * Math.PI * 2, reach() * (0.985 + 0.015 * Math.sin(i * 7.5 * 0.7 + clock * 9))];
        edge[i ? 'lineTo' : 'moveTo'](c.x + Math.cos(i === 72 ? 0 : a) * r, c.y + Math.sin(i === 72 ? 0 : a) * r);
      }
    }
    ctx.save();
    ctx.clip(edge);
  }
  ctx.drawImage(healedArt, AREA.x0, AREA.y0, AREA_W, AREA_H);
  if (!calm.matches && dawn < 1) {
    ctx.restore();
    for (const [width, color] of [[16, 'rgba(255,226,122,.3)'], [7, 'rgba(255,240,170,.65)'], [2.4, '#fffbe6']]) { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(edge); }
  }
  ctx.restore();
}
// The towers at the ends of the town wall are in the painted map; their roofs and flags wear the color of the kingdom.
const TWINS = CORES.length > 1; // the second of the Twin Towns keeps its red tiles
const ROOFTOPS = RING ? [] : LINES.flatMap((l) => [l[0], l.at(-1)]);
function drawRoofs() {
  for (const { x, y } of ROOFTOPS) {
    const tiles = TWINS && Math.hypot(x - CORES[1].x, y - CORES[1].y) < Math.hypot(x - CORES[0].x, y - CORES[0].y);
    put(sprite(`roof${tiles}`, 34, (g) => cornerRoof(g, 0, 20, tiles ? '#c9573a' : undefined)), x, y - 20);
  }
}
function drawPeople() {
  if (!dawn) return;
  const t = moment?.t ?? 99;
  if (zoom() > 1) { ctx.fillStyle = `rgba(38,20,62,${(zoom() - 1) * 0.4})`; ctx.fillRect(AREA.x0, AREA.y0, AREA_W, AREA_H); } // evening falls, for the fireworks
  for (const p of people) {
    const out = calm.matches ? 1 : Math.min(1, (t - p.i * 0.025) / 0.35);
    if (out <= 0) continue;
    const beat = calm.matches ? 0 : clock * 5 + p.i * 1.7;
    const up = Math.sin(beat) > -0.2;
    put(sprite(`citizen${p.kind}${up}`, 16, (g) => citizen(g, p.kind, up)), p.x, p.y - 5 * (1 - out) - Math.max(0, Math.sin(beat)) * 2.4, 0, out);
  }
}

// ---------- effects ----------

let puffs = []; // soft blobs of fire, smoke and dust
let bits = []; // flying crumbs
let rings = [];
let riders = []; // dragons of the stable on their way over the road
let arrows = [];
let flashes = []; // lightning
let ice = [];
let pouring = 0; // seconds the gate of the sluice stays up
let shut = []; // towers a Furnace has silenced
let words = []; // shouted over the biggest hits, like in a comic
const TONES = { ghost: ['#7df5c2', '#dffff0', '#2f8f74'], plague: ['#a8d83a', '#e2ff8a', '#4f6b1c'], fire: ['#ff8a1e', '#ffd84a', '#9a3410'], flash: ['#ffe25a', '#fffbe0', '#c8641a'], smoke: ['#6b6066', '#8d8288', '#372c33'], dust: ['#cdb491', '#e8d6b6', '#7d6248'], frost: ['#a5e4fa', '#f0fcff', '#4a94bd'], soul: ['#b26cf2', '#ecd2ff', '#5a2a94'], wind: ['#d9efe8', '#ffffff', '#7fa8a2'] }; // main color, light, outline
const MAX_BITS = 400;

const between = (a, b) => a + Math.random() * (b - a);
const rumble = (n) => { if (!calm.matches && n > shake) shake = blow = n; };

function puff(tone, x, y, r, life, { grow = 1, drift = 6, vx = between(-drift, drift), vy = between(-drift, drift), alpha = 0.8 } = {}) {
  if (puffs.length < MAX_BITS) puffs.push({ tone, x, y, r, life, t: 0, grow, vx, vy, alpha });
}
function crumbs(colors, x, y, n, force, size = 0.8, look = 'chip') {
  for (let i = 0; i < n && bits.length < MAX_BITS; i++) {
    const [a, v] = [Math.random() * Math.PI * 2, force * between(0.3, 1)];
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: look === 'chip' ? between(0.2, 0.5) : between(0.5, 0.9), color: colors[i % colors.length], size: size * between(0.9, 1.9), z: 0, up: force * between(0.5, 1.3), turn: a, look });
  }
}
const SHARDS = ['#8fd2ee', '#d4f3ff', '#6cbbdf'];
const GOLD = ['#ffc93c', '#ffe27a', '#e8a01e'];
const coins = (x, y, n, force = 60) => crumbs(GOLD, x, y, n, force, 1.7, 'coin');
const planks = (x, y, n, force = 70) => crumbs(['#a5713e', '#7d5230', '#c89a5c'], x, y, n, force, 2.4, 'plank');
let sprouts = []; // leaves of a Blessing that fold around whom it heals
let ghosts = []; // knights who kept a Last oath
let lances = []; // and what they leave
// Whom a Blessing reaches: where the leaves come out of the ground, and how large they are.
function blessed({ x, y, r }) {
  const near = (o) => Math.hypot(o.x - x, o.y - y) <= r;
  const walls = SECTIONS.flatMap((s, i) => (game.walls[i].hp > 0 ? Array.from({ length: 6 }, (_, n) => ({ x: s.a.x + ((s.b.x - s.a.x) * (n + 0.5)) / 6, y: s.a.y + ((s.b.y - s.a.y) * (n + 0.5)) / 6 + 2, size: 1.1, wide: 4 })) : []));
  const homes = SLOTS.flatMap((s, i) => (game.built[i]?.hp > 0 ? [{ x: s.x, y: s.y + 8, size: 1.7, wide: 13 }] : []));
  const men = game.troops.filter((t) => t.hp > 0).map((t) => ({ x: t.x, y: t.y + 1, size: 0.75, wide: 3.4 }));
  return [...walls, ...homes, ...men].filter(near).slice(0, 60);
}
// A strip from js/vfx.js: `r` is how far it reaches on the ground, `turn` where it points, `wait` when it starts.
function play(tone, x, y, r, life, { turn = 0, wait = 0 } = {}) {
  if (booms.length < 140) booms.push({ tone, x, y, r, life, turn, t: -wait, flip: !turn && Math.random() < 0.5 });
}
// Something light that drifts up from a building at work.
function mote(look, color, x, y, size = 1.6, { vx = between(-4, 4), vy = between(-16, -9), life = between(0.7, 1.2) } = {}) {
  if (bits.length < MAX_BITS * 0.6) bits.push({ x, y, vx: vx * 3, vy: vy * 3, t: 0, life, color, size, look, calm: true });
}
function shout(text, x, y, color = '#ffd23a') {
  if (words.length < 3 && !words.some((w) => Math.hypot(w.x - x, w.y - y) < 50)) words.push({ text, x, y, color, t: 0, life: 0.8, turn: between(-0.16, 0.16) });
}
// Leaves a mark on the ground that stays until the horde has trampled it.
function stamp(paint) {
  const g = stains.getContext('2d');
  g.setTransform(FINE, 0, 0, FINE, -AREA.x0 * FINE, -AREA.y0 * FINE);
  paint(g);
  g.globalAlpha = 1;
}
let marks = []; // burnt ground, which cools and fades
let booms = []; // blasts and lightning
const MARK_LIFE = 16;
function scorch(x, y, r, kind = 'burn') { // or 'hole' for a Meteor's crater, 'fork' for lightning
  const old = marks.find((m) => m.kind === kind && Math.hypot(m.x - x, m.y - y) < r * 0.5 && m.r > r * 0.7);
  if (old) { old.t = 0; return; } // a Cannon that hits one place over and over doesn't paint it black
  if (marks.length > 70) marks.shift();
  marks.push({ x, y, r, kind, t: 0, life: kind === 'hole' ? 30 : MARK_LIFE, look: Math.floor(Math.random() * MARKS) });
}
function explode(x, y, r, tone = 'fire', marked = true) {
  booms.push({ x, y, r, tone, t: 0, life: 0.42 + r * 0.008, flip: Math.random() < 0.5 });
  crumbs(['#8d7874', '#5a4a48', '#ffb43a'], x, y, 4 + r / 4, r * 3.4, 1.5);
  rings.push({ x, y, r: r * 1.15, t: 0, life: 0.25, color: tone === 'fire' ? '255,190,110' : '225,205,255' });
  if (marked) scorch(x, y, r * 0.9, tone === 'volt' ? 'fork' : 'burn');
}
// A Conductor's lightning: always to the nearest devil it has not been to, and past those that stand close by, or it would hide the horde.
function conduct(e) {
  let [from, left] = [e, e.arcs ?? []];
  for (let n = 0; n < 26 && left.length; n++) {
    const far = (o) => Math.hypot(o.x - from.x, o.y - from.y);
    const to = left.reduce((a, b) => (far(b) < far(a) ? b : a));
    strikeLine(from.x, from.y - 4, to.x, to.y - 4, '150,225,255', 0.55, 0.24 + n * 0.008);
    if (n % 3 === 0) play('zap', to.x, to.y - 4, 10, 0.3, { wait: n * 0.008 });
    from = to;
    left = left.filter((o) => far(o) > 17);
  }
}
function strikeLine(x0, y0, x1, y1, color, width, life) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9);
  const points = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (i && i < n ? between(-3, 3) : 0), y0 + ((y1 - y0) * i) / n + (i && i < n ? between(-3, 3) : 0)]);
  flashes.push({ points, color, width, life, t: 0 });
}

function layDown({ enemy, x, y, aim, by }) { // the dead stay where they fell
  if (!by) return; // swallowed by a spike pit
  const { sheet, cell } = horde[enemy];
  const thrown = by === 'cannon' || by === 'meteor';
  const [dx, dy] = thrown ? [between(-6, 6), between(-6, 6)] : [0, 0];
  const { size } = ENEMIES[enemy] ?? MEN[enemy];
  stamp((g) => {
    g.translate(x + dx, y + dy);
    g.fillStyle = COLORS[enemy][0];
    g.globalAlpha = 0.4;
    for (let i = 0; i < 3; i++) g.fill(ellipse(between(-1, 1) * size, between(-0.6, 0.6) * size, size * between(0.4, 0.9), size * between(0.2, 0.4)));
    g.globalAlpha = 0.85;
    g.drawImage(sheet, FRAMES.dead * cell, Math.cos(aim) < 0 ? cell : 0, cell, cell, -cell / grain / 2, size * 1.2 - cell / grain, cell / grain, cell / grain);
  });
}

const onEvent = {
  volley(e) {
    sound('arrow');
    const { a, b } = SECTIONS.find((o) => o.x === e.x && o.y === e.y) ?? { a: { x: e.x - 7, y: e.y - 7 }, b: { x: e.x + 7, y: e.y + 7 } }; // a Gold keep has no wall section
    for (const to of e.at) {
      const t = between(0.15, 0.85);
      arrows.push({ form: e.form, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: to.x, ty: to.y, t: -between(0, 0.12) });
    }
  },
  ray() { sound('beam'); },
  loose(e) { sound('arrow'); arrows.push({ x: e.x, y: e.y + 4, tx: e.at.x, ty: e.at.y, t: 0 }); }, // arrows are drawn as if from a wall: 9 above and down to the feet
  arc(e) {
    sound('smite');
    let [x, y] = [e.x, e.y - 25];
    for (const to of e.at) { strikeLine(x, y, to.x, to.y - 4, '150,205,255', 1.6, 0.26); [x, y] = [to.x, to.y - 4]; }
    for (const to of e.at) play('zap', to.x, to.y - 4, 9, 0.32);
    if (Math.random() < 0.25) shout('KRAKK!', e.at[0].x, e.at[0].y - 14, '#bfe4ff');
  },
  breath(e) {
    sound('gale'); sound('shell');
    const [dx, dy] = [Math.cos(e.aim), Math.sin(e.aim)];
    const mouth = { x: e.x + (dx < 0 ? -19 : 19), y: e.y - 23 };
    for (let i = 0; i < 26; i++) { // from the mouth down to the line it burns
      const d = between(0, e.r);
      const p = Math.min(1, d / 34);
      puff(i % 3 ? 'fire' : 'flash', mouth.x + (e.x + dx * d - mouth.x) * p, mouth.y + (e.y + dy * d - mouth.y) * p, between(4, 6 + d * 0.06), between(0.35, 0.7), { vx: dx * 50, vy: dy * 50 });
    }
    rumble(1.5);
  },
  fall(e) {
    sound('fall');
    falls.push({ ...e, t: 0 });
    if (MAP.coast) { crumbs(['#ffffff', '#c4eef0', '#5bbdd2'], e.x, e.y, 6, 45, 0.9); rings.push({ x: e.x, y: e.y, r: 9, t: 0, life: 0.6, color: '225,248,250' }); }
  },
  dig(e) {
    sound('dig');
    for (let i = 0; i < 4; i++) puff('dust', e.x + between(-4, 4), e.y + between(-2, 3), between(2.5, 4.5), 0.5, { vy: -8 });
    crumbs(['#7d5a3a', '#a87c50', '#5a3f28'], e.x, e.y, e.up ? 8 : 5, 40, 0.9);
  },
  glare(e) {
    sound('light');
    lights.push({ ...e, t: 0, life: 0.7 });
  },
  raise(e) {
    sound('raise');
    rings.push({ x: e.x, y: e.y, r: ENEMIES.caller.reach, t: 0, life: 0.5, color: '125,245,194' });
    for (const at of e.at) {
      strikeLine(e.x, e.y - 9, at.x, at.y - 2, '125,245,194', 0.9, 0.3);
      for (let i = 0; i < 3; i++) puff('ghost', at.x + between(-2, 2), at.y - between(0, 4), between(2, 3.4), 0.6, { vx: 0, vy: -14, alpha: 0.75 });
    }
  },
  toll(e) {
    sound('toll');
    for (const [r, life] of [[0.55, 0.7], [1, 1]]) rings.push({ x: e.x, y: e.y, r: e.r * r, t: 0, life, color: '255,214,110' });
    if (Math.random() < 0.4) shout('DONNG!', e.x, e.y - 48, '#ffe27a');
  },
  charge(e) {
    sound('charge');
    for (let i = 0; i < 8; i++) puff('frost', e.x + between(-10, 10), e.y + between(-4, 6), between(3, 6), 0.6, { alpha: 0.6 });
  },
  raised(e) {
    sound('build');
    for (const d of [-13, 0, 13]) play('build', e.x, e.y + d, 11, 0.7, { wait: (d + 13) * 0.006 });
    crumbs(['#9a8a80', '#c8b8ac'], e.x, e.y, 10, 70, 1.4);
    toast('The masons rebuilt a wall!');
  },
  fire(e) {
    sound(e.kind);
    if (e.kind === 'gale' && e.form !== 'whirl') { // wind racing out of the horn
      play('gust', e.x + Math.cos(e.aim) * 6, e.y + Math.sin(e.aim) * 5, e.r * 0.54, 0.6, { turn: e.aim });
      for (let i = 0; i < 6; i++) {
        const [a, d] = [e.aim + between(-0.5, 0.5), between(0.1, 0.55) * e.r];
        const speed = between(70, 150);
        puff('dust', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, between(4, 8), between(0.3, 0.55), { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, alpha: 0.4 });
      }
    }
    if (e.kind === 'ship') for (let i = 0; i < 4; i++) play('muzzle', e.x - 11 + i * 7, e.y + 1, 7, 0.45, { turn: Math.sin(e.aim) < 0 ? -1.571 : 1.571, wait: i * 0.05 });
    if (e.kind === 'cannon') { const [dx, dy] = [Math.cos(e.aim), Math.sin(e.aim) * 0.62]; play('muzzle', e.x + dx * 12, e.y - deckHeight('cannon', 4) + dy * 12, e.form ? 11 : 9, 0.42, { turn: Math.atan2(dy, dx) }); }
  },
  blade(e) {
    sound('blade');
    const from = { x: e.x, y: e.y - deckHeight('blade', 3) };
    saws.push({ at: [from, ...e.at.map((o) => ({ x: o.x, y: o.y - 4 }))], big: e.form === 'grinder', t: 0, life: Math.min(0.7, 0.12 + e.at.length * 0.06) });
    const { life } = saws.at(-1);
    e.at.forEach((o, i) => play('steel', o.x, o.y - 4, 5.5, 0.24, { wait: ((i + 1) / e.at.length) * life, turn: i * 2.1 }));
  },
  hex(e) {
    sound('hex');
    for (const at of e.at) {
      strikeLine(e.x, e.y - 26, at.x, at.y - 4, '214,130,255', 1, 0.22);
      play('hex', at.x, at.y - 4, 8, 0.6);
    }
    if (Math.random() < 0.35) shout('OINK!', e.at[0].x, e.at[0].y - 14, '#ffb3cc');
  },
  hook(e) {
    sound('hook');
    for (const at of e.at) play('steel', at.x, at.y - 4, e.form === 'crusher' ? 12 : 8, 0.3, { turn: Math.atan2(at.y - e.y, at.x - e.x) });
    if (e.form === 'crusher') shout('CRUNCH!', e.at[0].x, e.at[0].y - 14, '#ff8a6a');
  },
  sling(e) { sound('mangonel'); strikeLine(e.x, e.y - 22, e.at.x, e.at.y - 4, '255,170,80', 1.2, 0.2); },
  slam(e) {
    sound('shell');
    play('slam', e.x, e.y, e.r * 0.85, 0.7);
    shout('SPLAT!', e.x, e.y - 14, '#ff9a3a');
    rumble(1.2);
  },
  sprout(e) {
    sound('sprout');
    rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.5, color: '140,207,58' });
    crumbs(['#8ccf3a', '#5f9a3a', '#b4e05a'], e.x, e.y, 12, 60, 2, 'leaf');
    crumbs(['#7d5a3a', '#5a3f28'], e.x, e.y, 6, 50, 1.2);
  },
  bell(e) {
    sound('toll'); sound('alarm');
    for (const r of [40, 90, 150]) rings.push({ x: e.x, y: e.y, r, t: 0, life: 0.5 + r / 200, color: '255,120,90' });
    shout('CLANG!', e.x, e.y - 30, '#ff8a6a');
    toast('The Alarm bell rings', `All towers shoot twice as fast for ${Math.round(e.seconds)} seconds`);
  },
  runes() {
    sound('light');
    game.built.forEach((b, i) => { if (SLOTS[i].place === 'tower' && b) rings.push({ x: SLOTS[i].x, y: SLOTS[i].y + 2, r: 15, t: 0, life: 0.6, color: '120,215,255' }); if (SLOTS[i].place === 'tower' && b) for (let n = 0; n < 4; n++) mote('spark', '#8fe0ff', SLOTS[i].x + between(-9, 9), SLOTS[i].y - between(0, 18), 2.4); });
  },
  powder(e) { sound('shell'); explode(e.x, e.y, e.r * 0.6); scorch(e.x, e.y, e.r * 0.5); if (Math.random() < 0.3) shout('BOOM!', e.x, e.y - 14); },
  load(e) { play('muzzle', e.x, e.y - 27, 8, 0.45, { turn: -1.571 }); }, // a big load from the Siege yard
  struck(e) { if (e.kind !== 'tomb') play(e.kind === 'bone' ? 'steel' : 'hit', e.x, e.y - e.size, e.form === 'impaler' ? 11 : 6, 0.26, { turn: e.aim }); },
  ride(e) {
    sound('griffin'); sound('gale');
    riders.push({ at: e.at, t: -0.5 - (e.after ?? 0), life: e.seconds });
  },
  swing(e) {
    sound('smash');
    play('slam', e.x, e.y, 14, 0.55);
    if (Math.random() < 0.3) shout('HICK!', e.x, e.y - 30, '#ffe27a');
  },
  tune(e) {
    sound('tune');
    rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 1, color: '95,208,192' });
    shout('FOLLOW ME!', e.x, e.y - 48, '#8ff0e0');
  },
  rage(e) { sound('rage'); shout('GRRR!', e.x, e.y - 12, '#ff8a6a'); },
  hit(e) {
    if (e.kind === 'alchemist') {
      sound('splash');
      play(e.form === 'gilder' ? 'gilt' : 'acid', e.x, e.y, e.r * 0.85, 0.75);
      return;
    }
    if (e.kind === 'griffin') {
      const home = SLOTS.find((s) => s.place === 'griffin');
      [away, prey] = [BACK, { x: e.x, y: e.y, home }];
      sound('smash');
      play('slam', e.x, e.y, e.r * 0.9, 0.7);
      crumbs(['#b4503a', '#fbf3df', '#e0a040'], e.x, e.y, 12, 80, 2, 'leaf'); // feathers
      rumble(1);
      return;
    }
    if (e.kind === 'cannon' || e.kind === 'ship' || e.kind === 'mangonel') {
      sound('shell');
      explode(e.x, e.y, e.r * (e.form === 'hellfire' ? 0.7 : 1));
      if (e.volt) for (let i = 0; i < 3; i++) play('zap', e.x + Math.cos(i * 2.1) * e.r * 0.7, e.y + Math.sin(i * 2.1) * e.r * 0.5, 12, 0.4, { wait: 0.08 + i * 0.06 });
      if (e.form === 'quake') shout('KRUNCH!', e.x, e.y - 12);
      else if (Math.random() < 0.3) shout('BLAM!', e.x, e.y - 12);
      if (e.form === 'quake') { // the ground jumps
        play('slam', e.x, e.y, e.r, 0.8, { wait: 0.06 });
        rumble(1);
      }
      return;
    }
    play(e.form === 'shatter' ? 'glass' : 'frost', e.x, e.y, e.r * 0.72, 0.8);
    rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.35, color: '170,235,255' });
  },
  sink(e) { // the lava takes a spot
    rumble(2);
    for (let i = 0; i < 8; i++) puff(i % 2 ? 'fire' : 'smoke', e.x + between(-13, 13), e.y + between(-9, 9), between(4, 8), between(0.5, 1), { vy: -14 });
    if (e.gold) shout(`+${e.gold}`, e.x, e.y - 16, '#ffd23a');
    if (sunk(selected, game.wave)) select(null);
    if (sunk(armed?.slot, game.wave)) armed = null;
  },
  roar(e) { // the Archfiend
    sound('roar');
    shout('ROOOAR!', e.x, e.y - 62, '#ff9a2e');
    for (const r of [60, 100, 140]) rings.push({ x: e.x, y: e.y - 30, r, t: 0, life: 0.8, color: '255,160,70' });
    for (const at of e.at) for (let i = 0; i < 6; i++) puff('fire', at.x + between(-12, 12), at.y + between(-9, 9), between(5, 9), between(0.4, 0.8), { vy: -30 });
    rumble(6);
  },
  pour(e) {
    sound('pour');
    pouring = e.seconds;
    for (let i = 0; i < 10; i++) puff('smoke', e.x + between(-10, 10), e.y + between(-4, 12), between(4, 7), between(0.6, 1.1), { vy: -16, alpha: 0.7 });
    shout('FWOOSH!', e.x, e.y - 30, '#ff8a3a');
  },
  gust(e) {
    if (e.hold) { sound('freeze'); frosts.push({ x: e.x, y: e.y, r: e.r, t: 0, hold: e.hold, life: e.hold + SHATTER }); }
    for (let i = 0; i < (e.hold ? 5 : 2) && winds.length < 40; i++) { // snow driven around the tower
      winds.push({ x: e.x, y: e.y, a: Math.random() * 6.283, d: e.r * Math.sqrt(between(0.09, 0.62)), kind: Math.floor(Math.random() * 3), t: -i * 0.22, life: between(0.9, 1.3) });
    }
  },
  wound(e) { sound('smash'); crumbs(['#eef2f8', '#c4281e', '#747c90'], e.x, e.y, 16, 80, 1.1); rumble(1.5); },
  burst(e) { crumbs(['#e8fbff', '#8fd8f2'], e.x, e.y, 5, 70, 1); },
  power(e) {
    if (e.power === 'smite') {
      sound('smite');
      booms.push({ x: e.x, y: e.y, tone: 'bolt', t: 0, life: 0.3 });
      conduct(e);
      explode(e.x, e.y, e.r * 0.8, 'volt');
      shout('ZZAK!', e.x, e.y - 14, '#ffef8a');
      rumble(1.5);
    } else if (e.power === 'meteor') {
      sound('blast');
      scorch(e.x, e.y, e.r * 0.72, 'hole');
      explode(e.x, e.y, e.r * 1.05, 'fire', false);
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; booms.push({ x: e.x + Math.cos(a) * e.r * 0.8, y: e.y + Math.sin(a) * e.r * 0.56, r: e.r * between(0.3, 0.42), tone: 'fire', t: -0.1 - i * 0.05, life: 0.5 }); }
      for (let i = 0; i < 16; i++) { const a = i * 0.3927; puff('dust', e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.5, between(4, 7), between(0.5, 0.8), { vx: Math.cos(a) * 60, vy: Math.sin(a) * 42 }); }
      crumbs(['#7d6a68', '#5a4a48', '#ff8a2e'], e.x, e.y, 22, 120, 2.6);
      shout('WHAMM!', e.x, e.y - 20, '#ff8a3a');
      rumble(5);
      if (!calm.matches && !e.weak) strikeStill(e); // the Echo of one doesn't hold up the game again
    } else if (e.power === 'firestorm') {
      sound('blast');
      scorch(e.x, e.y, e.r * 0.9);
      shout('FWOOSH!', e.x, e.y - 16, '#ff8a3a');
      rumble(2);
    } else if (e.power === 'blessing') {
      sound('heal');
      play('heal', e.x, e.y, e.r, 1.5);
      for (const at of blessed(e)) sprouts.push({ ...at, t: -0.1 - (Math.hypot(at.x - e.x, at.y - e.y) / e.r) * 0.35, life: 1.15 });
    } else if (e.power === 'fury') {
      sound('fury');
      for (const i of hurried({ ...e, r: e.r })) fresh[i] = clock; // they jump
      shout('RAAAH!', e.x, e.y - 20, '#ff7a4a');
      rumble(1.5);
    } else if (e.power === 'curse') {
      sound('curse');
      prints.push({ x: e.x, y: e.y, r: e.r, t: 0, life: PRINT_LIFE });
      for (let i = 0; i < 14; i++) { const a = i * 0.449; coins(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, 2, 60); crumbs(['#7d6a68', '#a89a90', '#5a4a48'], e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, 3, 70, 1.3); }
      rumble(2.5);
    } else if (e.power === 'hedge') {
      sound('hedge');
      crumbs(['#5f9c3c', '#7a4a34'], e.x, e.y, 24, 60, 1.1);
      rumble(1);
    } else if (e.power === 'knights') {
      sound('charge');
      shout('CHARGE!', e.x, e.y - 22, '#bfe0ff');
    } else if (e.power === 'hole') {
      sound('hole');
      rumble(2);
    } else if (e.power === 'banish') {
      sound('banish');
      doors.push({ x: e.x, y: e.y, r: e.r * Math.sqrt(e.weak ?? 1), t: 0, life: DOOR_LIFE });
      const gates = new Set();
      for (const { x, y, type, aim, to } of e.at) {
        if (!to) continue; // a boss is only dragged off
        if (falls.length < 60) falls.push({ x, y, aim, enemy: type, t: 0, into: e });
        const gate = PORTALS.reduce((a, b) => (Math.hypot(b.x - to.x, b.y - to.y) < Math.hypot(a.x - to.x, a.y - to.y) ? b : a));
        if (!gates.has(gate)) { gates.add(gate); play('arrive', gate.x, gate.y, 15, 0.8, { wait: 0.1 }); } // where they come out
      }
      if (e.at.length) shout('BEGONE!', e.x, e.y - 22, '#a8dcff');
    } else if (e.power === 'freeze') {
      sound('freeze');
      const hold = powerOf(game, 'freeze').hold * (e.weak ?? 1);
      ice.push({ x: e.x, y: e.y, r: e.r, t: 0, hold, life: hold + SHATTER });
    }
  },
  leave(e) { // knights whose time is up
    if (!e.r) { for (let i = 0; i < 4; i++) puff('dust', e.x + between(-5, 5), e.y - between(0, 9), between(3, 6), 0.5); return; }
    sound('heal');
    if (!booms.some((b) => b.tone === 'dawn' && Math.hypot(b.x - e.x, b.y - e.y) < 70)) play('dawn', e.x, e.y, e.r, 1.1); // one light for all of them
    ghosts.push({ x: e.x, y: e.y, flip: Math.cos(e.aim) < 0, t: 0, life: 1.1 });
    lances.push({ x: e.x, y: e.y, flip: Math.cos(e.aim) < 0, t: 0, life: 4 });
  },
  collapse(e) {
    sound('collapse');
    explode(e.x, e.y, e.r * 0.7, 'dark');
    crumbs(['#7d7288', '#5a2a94', '#8a7f94'], e.x, e.y, 26, e.r * 3, 2.6); // the slabs around it fly
    scorch(e.x, e.y, e.r * 0.6);
    shout('FWOOOM!', e.x, e.y - 20, '#d9a8ff');
    rumble(5);
  },
  hop(e) { flashes.push({ points: [[e.x, e.y - 4], [(e.x + e.to.x) / 2, (e.y + e.to.y) / 2 - 12], [e.to.x, e.to.y - 4]], color: '255,205,70', width: 0.7, life: 0.25, t: 0 }); },
  hedgefall(e) {
    sound('smash');
    for (let i = 0; i <= 5; i++) crumbs(['#5f9c3c', '#7a4a34', '#f7d9ff'], e.a.x + ((e.b.x - e.a.x) * i) / 5, e.a.y + ((e.b.y - e.a.y) * i) / 5 - 4, 7, 50, 1.2);
  },
  slash(e) {
    sound('slash');
    const [dx, dy, { size }] = [Math.cos(e.aim), Math.sin(e.aim), MEN[e.man]];
    crumbs(['#fff3c4'], e.x + dx * size * 2, e.y + dy * size - size * 1.4, size > 5 ? 8 : 1, 40, 0.8);
    if (size > 5) puff('dust', e.x + dx * 12, e.y + dy * 9, 7, 0.4);
  },
  rise(e) {
    sound('rise');
    for (let i = 0; i < (e.big ? 12 : 2); i++) puff('ghost', e.x + between(-1, 1) * (e.big ? 9 : 2), e.y - between(0, e.big ? 16 : 4), e.big ? 6 : 3, 0.5, { vy: -14, alpha: 0.7 });
    if (!e.big) return;
    shout('ARISE!', e.x, e.y - 30, '#7df5c2');
    rumble(2);
  },
  fallen(e) {
    if (e.man === 'ghost') { for (let i = 0; i < 4; i++) puff('ghost', e.x + between(-3, 3), e.y - between(0, 8), between(3, 5), 0.6, { vy: -16, alpha: 0.7 }); return; }
    const plagued = e.man === 'plagued';
    sound(plagued ? 'pop' : 'death');
    if (!plagued) return void layDown({ enemy: e.man, x: e.x, y: e.y, aim: e.aim, by: 'sword' });
    for (let i = 0; i < 4; i++) puff('plague', e.x + between(-7, 7), e.y + between(-6, 4), between(4, 7), 0.5, { alpha: 0.7 });
    rings.push({ x: e.x, y: e.y, r: 13, t: 0, life: 0.3, color: '185,255,77' });
  },
  drum(e) { rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.6, color: e.dread ? '166,240,60' : '255,201,60' }); },
  stand(e) {
    sound('blast');
    explode(e.x, e.y, 26, 'dark');
    for (const r of [1, 0.7, 0.4]) rings.push({ x: e.x, y: e.y, r: e.r * r, t: 0, life: 0.9, color: '217,162,255' });
    shout('NOT YET!', e.x, e.y - 34, '#e9c4ff');
    rumble(6);
    toast('The last stand', 'The core lives, but not a second time');
  },
  zap(e) { sound('zap'); strikeLine(e.from.x, e.from.y - 20, e.x, e.y - 3, '217,162,255', 1.2, 0.14); },
  hurl(e) { sound('hurl'); rocks.push({ x: e.x + (e.to.x < e.x ? -3 : 3), y: e.y - 20, to: e.to, t: 0, life: e.lasts }); },
  rock(e) {
    sound('rock');
    for (let i = 0; i < 4; i++) puff(i ? 'dust' : 'flash', e.x + between(-6, 6), e.y + between(-5, 5), between(4, 7), 0.5);
    crumbs(['#ffb545', '#9a8a80', '#5a4a48'], e.x, e.y - 4, 9, 70, 1);
    rumble(0.8);
  },
  fare(e) {
    sound('fare');
    shout(`+${e.gold}`, e.x, e.y - 26);
    coins(e.x, e.y - 8, 10);
  },
  chip(e) { sound('chip'); if (Math.random() < 0.3) crumbs(['#9a8a80', '#6a4526'], e.x, e.y, 2, 30, 0.6); },
  smash(e) {
    sound(e.core ? 'alarm' : 'smash');
    crumbs(e.core ? ['#d9a2ff', '#8f3fd8'] : ['#9a8a80', '#ffb43a'], e.x, e.y, 4, 60);
    rumble(e.core ? 1.5 : 0.6);
  },
  ruin(e) {
    if (e.camp) toast('Your gold camp fell', 'Guard the next one with towers');
    sound('blast');
    scorch(e.x, e.y, 15);
    for (const d of [-1, 1]) play('fire', e.x + d * 9, e.y + 2 - d * 3, 7, 0.45, { wait: 0.06 + d * 0.06 }); // it blows out at the sides, so that one sees it go
    wrecks.push({ x: e.x, y: e.y, was: e.was, left: Math.random() < 0.5, t: 0, life: 0.8 });
    play('slam', e.x, e.y + 5, 16, 0.9, { wait: 0.42 });
    planks(e.x, e.y - 6, 14, 90);
    if (e.camp || KINDS[e.was.kind].steps[0].pay) coins(e.x, e.y - 4, 8);
    rumble(3);
  },
  breach(e) {
    sound('blast');
    for (const d of [-12, 2, 13]) play('slam', e.x + between(-3, 3), e.y + d, 13, 0.9, { wait: (d + 12) * 0.006 });
    crumbs(['#9a8a80', '#c8b8ac'], e.x, e.y, 14, 95, 2);
    planks(e.x, e.y, 10, 90);
    shout('CRASH!', e.x, e.y - 14, '#ff8a3a');
    rumble(4);
    toast('They broke through the wall!');
  },
  heal(e) {
    sound('heal');
    rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.5, color: '124,230,90' });
    for (let i = 0; i < 4; i++) puff('plague', e.x + between(-e.r, e.r) * 0.6, e.y + between(-e.r, e.r) * 0.4, between(2, 3.5), 0.6, { vx: 0, vy: -14, alpha: 0.7 });
  },
  blast(e) {
    sound('shell');
    explode(e.x, e.y, e.r);
    if (Math.random() < 0.4) shout('KABOOM!', e.x, e.y - 12, '#ff8a3a');
    rumble(1.2);
  },
  scorch(e) {
    sound('hiss');
    rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.7, color: '255,150,40' });
    for (const at of e.at) shut.push({ ...at, t: 0, life: e.seconds });
    shout('HISSS!', e.x, e.y - 50, '#ff9a24');
    rumble(1.5);
  },
  death(e) {
    lastFall = e;
    const { king, brood } = ENEMIES[e.enemy];
    sound(king ? 'blast' : brood ? 'pop' : 'death');
    layDown(e);
    if (e.tithe) coins(e.x, e.y, 2, 40);
    crumbs(COLORS[e.enemy], e.x, e.y, king ? 40 : brood ? 12 : 3, king ? 110 : 45, king ? 1.8 : 0.8);
    if (king) { explode(e.x, e.y, 26); rumble(6); }
  },
};

let wrecks = []; // buildings on their way down
const fresh = {}; // when something went up on a slot, by `clock`
/** What the player did to a slot shows: `was` stood there before. */
function showWork(slot, was) {
  const [{ x, y, place }, b] = [SLOTS[slot], game.built[slot]];
  if (!b) { play('build', x, y, 13, 0.6); coins(x, y, 8); return; } // sold
  if (was?.level === b.level) { play('build', x, y, 9, 0.5); return; } // repaired
  fresh[slot] = clock;
  if (b.form && !was?.form) { play('form', x, y + 3, 24, 1); rings.push({ x, y: y + 2, r: 26, t: 0, life: 0.5, color: '255,214,110' }); rumble(1.5); }
  play('build', x, y + 3, place === 'tower' ? 15 : 17, 0.7);
  if (was) for (let i = 0; i < 6; i++) mote('spark', '#ffe27a', x + between(-10, 10), y - between(0, 20), 2.4); else planks(x, y, 9);
}
// It lands a little squashed and springs back.
function sprung(slot, draw) {
  const t = (clock - (fresh[slot] ?? -9)) / 0.42;
  if (t >= 1 || t < 0 || calm.matches) return draw();
  const { x, y } = SLOTS[slot];
  const high = 1 - Math.cos(t * 9) * 0.34 * (1 - t) ** 2;
  ctx.save();
  ctx.translate(x, y + 7);
  ctx.scale(2 - high, high);
  ctx.translate(-x, -y - 7);
  draw();
  ctx.restore();
}
function drawWreck(o) { // tips over and sinks into its own dust
  const p = (o.t / o.life) ** 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x - 40, o.y - 60, 80, 69);
  ctx.clip();
  put(sprite(`${o.was.kind}${o.was.level}${o.was.form}`, TALL, (g) => BUILDINGS[o.was.form ?? o.was.kind](g, o.was.level)), o.x, o.y + p * 34, (o.left ? -0.4 : 0.4) * p);
  ctx.restore();
}

// What comes out of a building or off a tower while it stands there, by form or else by kind: how many a second, and what. `y` is the deck of a tower and the middle of a building.
const smoke = (x, y) => puff('smoke', x, y, between(1.4, 2.2), 1.5, { grow: 1.6, vx: 4, vy: -9, alpha: 0.6 });
const spark = (color, dx, dy, w = 8, h = 8) => (x, y) => mote('spark', color, x + dx + between(-w, w), y + dy + between(-h, h), between(1.4, 2.4));
const chimneys = (...at) => (x, y) => { const [dx, dy] = at[Math.floor(Math.random() * at.length)]; if (Math.random() < 0.6) smoke(x + dx, y + dy); else mote('chip', '#ffb43a', x + dx, y + dy, 1, { vy: -22 }); };
const AT_WORK = {
  forge: [1.8, chimneys([-7, -16], [-2, -16])], guild: [2, chimneys([-7, -17], [0, -17], [7, -17])], war: [2.4, (x, y) => mote('chip', '#ffb43a', x + between(-6, 6), y - 4, 1.2, { vy: -24 })], runes: [1.4, spark('#8fe0ff', 0, -10)],
  mine: [0.5, spark('#ffe27a', 0, -4)], vein: [0.9, spark('#ffe27a', 0, 0, 9, 5)], treasury: [0.5, spark('#ffe27a', 0, -14, 6, 6)], vault: [0.8, spark('#ffe27a', 0, -2, 5, 2)], bounty: [0.5, spark('#ffe27a', 5, 5, 4, 2)], bets: [0.7, spark('#ffe27a', 0, 3)],
  market: [0.5, spark('#ffe27a', 0, 4, 9, 3)], bazaar: [0.7, spark('#ffe27a', 0, 0, 9, 8)], trader: [1.2, spark('#dca6ff', 0, -4, 9, 6)],
  mason: [0.8, (x, y) => { puff('dust', x + between(-6, 4), y + 2, between(1.2, 2), 0.7, { vy: -5, alpha: 0.6 }); mote('chip', '#c8b8ac', x + between(-6, 4), y, 1.2); }],
  infirmary: [0.8, spark('#b4f07a', 0, -4)], sanctum: [1.4, spark('#ffb3e0', 0, -8)], school: [1.1, spark('#a8c8ff', 0, -16, 8, 8)], frugal: [1, spark('#ffe27a', 0, -16, 6, 5)], echo: [1.6, spark('#dca6ff', 0, -18, 8, 6)],
  powder: [3, (x, y) => mote('chip', '#ffd23a', x + 6.5, y - 22, 1, { vx: between(-12, 12), vy: between(-14, 4), life: 0.4 })], battery: [1.2, chimneys([0, -19])], thunderer: [0.9, (x, y) => play('zap', x + (Math.random() < 0.5 ? -9 : 9), y - 13, 4, 0.3)],
  temple: [1.2, (x, y) => puff('ghost', x + between(-2, 2), y - 20, between(1.2, 2), 1, { vx: 0, vy: -14, alpha: 0.7 })], altar: [2, (x, y) => puff('ghost', x + between(-8, 8), y - 20, between(1.2, 2.2), 1, { vx: 0, vy: -14, alpha: 0.7 })], spring: [1.6, (x, y) => mote('chip', '#8fd0ff', x + between(-3, 3), y + 2, 1.3, { vx: between(-8, 8), vy: -8, life: 0.4 })],
  stable: [0.8, (x, y) => smoke(x + 7, y - 6)], wing: [1.1, chimneys([-8, -5], [8, -5])], cinder: [1.8, (x, y) => mote('chip', '#ff8a2e', x + between(-7, 7), y - 3, 1.2, { vy: -18 })],
  tavern: [1.1, (x, y) => smoke(x + 3.4, y - 22)], feast: [1, (x, y) => mote('chip', '#fffaf0', x + between(-4, 4), y - 22, 1.4, { vy: -8 })], heroes: [0.9, spark('#fff3c4', 0, -10, 4, 8)], fallen: [1.2, (x, y) => puff('ghost', x + between(-2, 2), y + 1, between(1.2, 2), 1, { vx: 0, vy: -12, alpha: 0.7 })],
  camp: [0.4, spark('#ffe27a', 0, 0)], keep: [0.6, spark('#ffe27a', 0, -10, 4, 3)], reaper: [0.8, spark('#ff8a6a', 0, 0)],
  frost: [0.8, spark('#d8f5ff', 0, -4, 5, 4)], shatter: [1, spark('#dca6ff', 0, -4, 5, 4)], hellfire: [1.6, (x, y) => mote('chip', '#ff8a2e', x + between(-4, 4), y - 2, 1.2, { vy: -20 })], beam: [0.8, spark('#ff9ae0', 0, -4, 5, 4)], mirror: [0.8, spark('#fff3a0', 0, -10, 6, 6)],
  bone: [0.8, (x, y) => puff('ghost', x + between(-4, 4), y - 4, between(1, 1.8), 0.9, { vx: 0, vy: -10, alpha: 0.6 })], alchemist: [1.3, (x, y) => mote('coin', '#b4f07a', x + between(-3, 3), y - 10, 1.2)], gilder: [1.2, spark('#ffe27a', 0, -10, 4, 4)],
  witch: [1.2, (x, y) => puff('soul', x + between(-3, 3), y - 8, between(1.2, 2), 1.2, { vx: 3, vy: -9, alpha: 0.6 })], bramble: [0.8, (x, y) => mote('leaf', '#8ccf3a', x + between(-8, 8), y - between(0, 8), 1.8, { vx: between(-8, 8), vy: 5, life: 1.2 })], drum: [0, () => {}],
};

const FALL = 0.5; // seconds until they are out of sight
let falls = []; // over an edge, or `into` the doors of a Banish
let prints = []; // of the coin of a Golden curse
let doors = []; // of a Banish
const HIT_STOP = 0.08; // seconds the whole game stands still when a Meteor hits
let held = 0; // what is left of that
let frosts = []; // the big freeze of a Blizzard tower
let winds = []; // what blows around it all the time
// Where the frost of one lies: `far` is 0 to 1 from the tower to the edge of its reach.
const frostSpots = (r, n = Math.round((r * r) / 560)) => Array.from({ length: n }, (_, i) => ({ a: i * 2.4 + hash(i, 31) * 0.25, far: 0.24 + 0.66 * Math.sqrt((i + 0.5) / n), size: 0.75 + hash(31, i) * 0.4, kind: i % 4, h: hash(i, 32) }));
function drawFrosts() {
  for (const { x, y, r, t, hold } of frosts) {
    const front = calm.matches ? 2 : swept(t);
    const grown = (far) => { const u = Math.min(1, Math.max(0, (front - far) * 9)); return u + Math.sin(u * 3.14) * 0.2; };
    for (const { a, far, size, kind, h } of frostSpots(r)) {
      const [up, n] = [grown(far), patchPicture(hold - t + (h - 0.5) * 0.2)]; // they don't all break in the same moment
      if (up) put(sprite(`frost${kind}${n}`, 29, (g) => frostPatch(g, kind, n)), x + Math.cos(a) * r * far, y + Math.sin(a) * r * far, 0, up * size, h > 0.5);
    }
    const n = Math.round((r * 6.283) / 15);
    const left = Math.min(1, Math.max(0, (hold + 0.2 - t) * 5));
    for (let i = 0; i < n; i++) {
      const a = ((i + hash(i, 33) * 0.4) / n) * 6.283;
      const up = grown(0.88) * left * (0.8 + hash(33, i) * 0.4);
      if (up > 0.05) put(sprite(`sliver${i % 3}`, 9, (g) => rimSliver(g, i % 3)), x + Math.cos(a) * r * 0.985, y + Math.sin(a) * r * 0.985, a + 1.571, up);
    }
  }
}
// The wave itself: ice that breaks out of the ground in ring after ring and sinks again.
function wave({ x, y, r, t }) {
  const front = swept(t);
  if (calm.matches || front > 1.5) return [];
  return [0.2, 0.36, 0.52, 0.68, 0.84, 0.96].flatMap((far, ring) => {
    const n = Math.round((far * r * 6.283) / 11);
    return Array.from({ length: n }, (_, i) => {
      const h = hash(i, ring + 34);
      const at = far + (hash(ring + 34, i) - 0.5) * 0.08;
      const up = Math.sin(Math.min(1, Math.max(0, (front - at) / (0.26 + h * 0.1))) * 3.1416) * (0.5 + far * 0.25 + h * 0.3);
      const a = ((i + h * 0.6) / n) * 6.283 + ring;
      const [px, py] = [x + Math.cos(a) * r * at, y + Math.sin(a) * r * at];
      return up > 0.06 ? { y: py, draw: () => put(sprite(`wave${i % 3}`, 20, (g) => waveSpike(g, i % 3)), px, py + 1, Math.cos(a) * 0.34, up, i % 2 > 0) } : null;
    }).filter(Boolean);
  });
}
function drawWinds() {
  for (const w of winds) {
    if (w.t < 0) continue;
    const u = w.t / w.life;
    const a = w.a + (calm.matches ? 0 : (w.t * 75) / w.d);
    ctx.globalAlpha = Math.max(0, Math.min(1, u * 7, (1 - u) * 4));
    put(sprite(`wind${w.kind}`, 32, (g) => windStreak(g, w.kind)), w.x + Math.cos(a) * w.d, w.y + Math.sin(a) * w.d, a + 1.571, w.d / 60);
    for (const [back, side, size] of [[16, -7, 0.9], [27, 6, 0.65], [4, 11, 0.75]]) { // flakes that fly along
      const [b, d] = [a - back / w.d, w.d + side + Math.sin(w.t * 5 + back) * 2];
      put(sprite('flake', 4.4, snowflake), w.x + Math.cos(b) * d, w.y + Math.sin(b) * d, calm.matches ? 0 : w.t * 3 + back, size);
    }
  }
  ctx.globalAlpha = 1;
}
let thrown = []; // devils a Meteor has hit, dark against its flash
const FLASH = 0.05; // how far the blast has come by then
const THROWN = 0.14; // seconds they are still seen once time runs again
function strikeStill(e) {
  held = HIT_STOP;
  for (const o of e.at ?? []) {
    let [dx, dy] = [o.x - e.x, o.y - e.y];
    const far = Math.hypot(dx, dy) || 1;
    [dx, dy] = [dx / far, dy / far];
    if (!o.fell && far > e.r * 0.55) continue;
    const out = o.fell ? e.r * (0.22 + (far / e.r) * 0.26) : far; // before the bright part of the flash, but whoever withstands it stays put
    const spot = { type: o.type, left: Math.cos(o.aim) < 0, fell: o.fell, x: e.x + dx * out, y: e.y + dy * out * (o.fell ? 0.72 : 1), dx, dy, t: 0, life: THROWN };
    if (thrown.length < 9 && !thrown.some((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < 13)) thrown.push(spot); // from a crowd only some, or they would hide the flash
  }
}
function drawThrown() {
  for (const o of thrown) {
    const { cell, foot } = horde[o.type];
    const [wide, p] = [(cell / grain) * (o.fell ? Math.max(1.3, 2.4 - (ENEMIES[o.type]?.size ?? 2.4) * 0.17) : 1), o.t / o.life]; // the small ones larger than life
    const middle = o.fell ? 0 : (foot - cell / 2) / grain - (ENEMIES[o.type]?.size ?? 2.4) * 0.4;
    const far = o.fell ? p * 22 : 0;
    ctx.save();
    ctx.translate(o.x + o.dx * far, o.y + o.dy * far - middle);
    if (o.fell) ctx.rotate((o.dx < 0 ? -1 : 1) * (0.28 + p * 0.9)); // head over heels, away from the blow
    ctx.globalAlpha = Math.min(1, (1 - p) * 2);
    ctx.drawImage((goldens[`dark${o.type}${o.left}`] ??= silhouette(horde[o.type], FRAMES.hurt, o.left ? 1 : 0)), -wide / 2, -wide / 2, wide, wide);
    ctx.restore();
  }
}
let rocks = []; // thrown by Scorpions
let lights = []; // sweeps of the lighthouse
let saws = []; // blades on their way from devil to devil
function updateEffects(dt) {
  for (const p of puffs) { p.x += p.vx * dt; p.y += p.vy * dt; }
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * 4; b.vy *= 1 - dt * 4; if (b.up !== undefined) { b.z = Math.max(0, b.z + b.up * dt); b.up -= 260 * dt; } }
  const alive = (list, life) => { for (const o of list) o.t += dt; return list.filter((o) => o.t < (life ?? o.life)); };
  [marks, booms, rocks, puffs, bits, rings, flashes, ice, arrows, falls, words, shut, lights, saws, wrecks, prints, doors, thrown, frosts, winds, sprouts, ghosts, lances] = [alive(marks), alive(booms), alive(rocks), alive(puffs), alive(bits), alive(rings), alive(flashes), alive(ice), alive(arrows, 0.22), alive(falls, FALL), alive(words), alive(shut), alive(lights), alive(saws), alive(wrecks), alive(prints), alive(doors), alive(thrown), alive(frosts), alive(winds), alive(sprouts), alive(ghosts), alive(lances)];
  for (const i of ice) if (!i.broke && i.t >= i.hold) { i.broke = true; crumbs(SHARDS, i.x, i.y, 26, i.r * 2.4, 1.7, 'shard'); }
  for (const d of doors) if (!d.shut && d.t >= DOOR_SLAM) {
    d.shut = true;
    rumble(2);
    for (let i = 0; i < 12; i++) { const a = i * 0.524; crumbs(['#7d6a68', '#8fdcff', '#5a4a48'], d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, 3, 55, 1.1); }
  }
  for (const e of game.enemies) { // the gold flakes off once the curse is over
    if (e.gild > 0 && e.marked > 0) { e.gilt ??= clock; if (!calm.matches && Math.random() < dt * 0.5) mote('spark', '#fff0a8', e.x + between(-1, 1) * e.def.size, e.y - e.def.size * between(0.3, 1.6), 1.6, { vx: 0, vy: 0, life: 0.4 }); }
    else if (e.gilt !== undefined) { delete e.gilt; crumbs(GOLD, e.x, e.y - e.def.size, 3, 34, 0.6 + e.def.size * 0.1); }
  }
  for (const e of game.enemies) { // the ice bursts off whoever thaws
    if (e.iced && e.frozen <= 0) crumbs(SHARDS, e.x, e.y - e.def.size, 3, 38, 0.6 + e.def.size * 0.12, 'shard');
    e.iced = e.frozen > 0;
  }
  for (const s of shut) if (Math.random() < dt * 14) puff('smoke', s.x + between(-6, 6), s.y - between(6, 20), between(3, 5), 0.9, { vx: 3, vy: -14, alpha: 0.75 });
  shake = Math.max(0, shake - dt * 14);
  shaken += dt;
  pouring = Math.max(0, pouring - dt);
  away = Math.max(0, away - dt);
  if (calm.matches) return;
  if (Math.random() < dt * 3) { // hearths in the town
    const [x, y] = HOUSES[Math.floor(Math.random() * HOUSES.length)];
    puff('smoke', x + 2, y - 8, 1.5, 2.2, { grow: 1.2, vx: 4, vy: -5, alpha: 0.6 });
  }
  if (game.phase !== 'won') game.built.forEach((b, i) => {
    const work = b && (AT_WORK[b.form] ?? AT_WORK[b.kind]);
    if (work && Math.random() < dt * work[0]) work[1](SLOTS[i].x, SLOTS[i].y - (WEAPONS[b.kind] ? deckHeight(b.kind, b.level) : 0));
  });
  for (const s of game.strikes) if (s.power === 'meteor') { const p = s.in / POWERS.meteor.delay; puff('smoke', s.x + 90 * p + 22 + between(-5, 5), s.y - 150 * p - 36, between(5, 8), 0.45, { alpha: 0.7 }); }
  for (const w of game.whirls) if (w.kind === 'hole') for (let i = 0; i < 2 && bits.length < MAX_BITS; i++) { // the dark drinks dust
    const a = Math.random() * 6.283;
    bits.push({ x: w.x + Math.cos(a) * w.r, y: w.y + Math.sin(a) * w.r * 0.8, vx: -Math.cos(a + 0.6) * w.r * 3.4, vy: -Math.sin(a + 0.6) * w.r * 2.7, t: 0, life: 0.5, color: w.gathers ? '#ffb45a' : '#c79aff', size: 1.1 });
  }
  for (const f of game.furies) for (const i of hurried(f)) if (Math.random() < dt * 2) mote('spark', '#ffb62e', SLOTS[i].x + between(-7, 7), SLOTS[i].y - (WEAPONS[game.built[i].kind] ? deckHeight(game.built[i].kind, game.built[i].level) : 6), 1.8, { vy: -18 });
  for (const t of game.troops) if (t.rides && Math.random() < dt * 16) puff('dust', t.x - Math.cos(t.aim) * 6, t.y - Math.sin(t.aim) * 6, between(2.5, 4), 0.45);
  for (const f of game.fires) {
    if (f.wait > 0) continue; // the dragon is still on its way
    const [a, d] = [Math.random() * 6.283, f.r * Math.sqrt(Math.random())];
    const [x, y] = [f.x + Math.cos(a) * d, f.y + Math.sin(a) * d];
    if (f.kind) { if (f.kind === 'alchemist' && Math.random() < dt * 5) puff('plague', x, y, between(1.5, 3), 0.45, { vx: 0, vy: -10 }); continue; }
    const wide = Math.max(0.12, (f.r / 40) ** 2);
    if (Math.random() < dt * 14 * wide) mote('spark', '#ffb62e', x, y - 6, 1.5, { vy: -14 }); // sparks while it burns, wisps of smoke as it goes out
    if (f.left < 1 && Math.random() < dt * 16 * wide) play('wisp', x, y, between(9, 14), 0.9);
  }
  game.built.forEach((b, i) => { // flames on burning pitch, souls over a well
    if ((b?.form !== 'pitch' && b?.form !== 'well') || Math.random() > dt * 9) return;
    const [a, d] = [Math.random() * 6.283, (b.form === 'pitch' ? 11 : 4) * Math.sqrt(Math.random())];
    puff(b.form === 'pitch' ? 'fire' : 'soul', SLOTS[i].x + Math.cos(a) * d, SLOTS[i].y + Math.sin(a) * d, between(2.5, 4.5), 0.6, { vx: 0, vy: -9, alpha: 0.6 });
  });
  game.built.forEach((b, i) => {
    if (!b?.hp || b.hp > maxHp(b) / 2 || Math.random() > dt * 14) return;
    puff('fire', SLOTS[i].x + between(-8, 8), SLOTS[i].y + between(-12, 6), 3.5, 0.45, { vy: -8 });
    puff('smoke', SLOTS[i].x + between(-6, 6), SLOTS[i].y - 10, 4, 1, { vy: -12, alpha: 0.5 });
  });
}

// ---------- drawing ----------

function bar(x, y, w, share) { // green on red
  ctx.fillStyle = INK;
  ctx.fillRect(x - w / 2 - 0.5, y - 0.5, w + 1, 2.6);
  ctx.fillStyle = '#b8231c';
  ctx.fillRect(x - w / 2, y, w, 1.6);
  ctx.fillStyle = '#4fd12c';
  ctx.fillRect(x - w / 2, y, w * Math.max(0.03, share), 1.6);
}

const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };

function drawWall(i, standing) {
  const [s, w] = [SECTIONS[i], game.walls[i]];
  if (standing !== w.hp > 0) return;
  put(sprite(`wall${i},${w.level},${standing}`, 38, (g) => { g.translate(-s.x, -s.y); wallSection(g, s, w.level, !standing); }), s.x, s.y);
}

let wet = Number(highTide(game.wave)); // how far the tide is in
function drawTide(dt) {
  if (!TIDAL.length) return;
  const to = Number(highTide(game.wave));
  wet = calm.matches ? to : wet + Math.max(-dt, Math.min(dt, to - wet));
  for (const b of TIDAL) {
    ctx.save();
    ctx.translate(b.x, b.y);
    causeway(ctx, b, wet, calm.matches ? 0 : clock);
    ctx.restore();
  }
}

// Spots by the road that the lava swallows, some each time it rises.
const low = SLOTS.filter((s) => s.sinks < Infinity);
const rises = new Set(low.map((s) => s.sinks));
const flooded = new Map(low.map((s) => [s, Number(s.sinks <= game.wave)])); // how full each pool is
function drawLava(dt) {
  const time = calm.matches ? 0 : clock;
  low.forEach((s, i) => {
    if (lit(s)) return;
    const to = Number(s.sinks <= game.wave);
    const full = calm.matches || !to ? to : Math.min(1, flooded.get(s) + dt * 0.7);
    flooded.set(s, full);
    ctx.save();
    ctx.translate(s.x, s.y);
    if (full) pool(ctx, full, i, time);
    else doomed(ctx, s.sinks - game.wave === 1 ? 1 : Math.max(0, 0.6 - (s.sinks - game.wave) * 0.06), i, time);
    ctx.restore();
  });
}

// The giant's skull: asleep, its eyes burning in the two waves before, then open.
const LATE_GATE = PORTALS[Object.keys(MAP.late ?? {})[0]];
const skullAt = (wave) => (wave >= opening ? 1 : wave >= opening - 2 ? 0.2 : 0);
let agape = skullAt(game.wave);
function drawSkull(dt) {
  if (!LATE_GATE) return;
  const to = skullAt(game.wave);
  if (to === 1 && agape === 0.2) { sound('gate'); rumble(5); for (let i = 0; i < 14; i++) puff('dust', LATE_GATE.x + between(-12, 40), LATE_GATE.y + between(-4, 10), between(4, 8), 1, { vy: -6 }); }
  agape = calm.matches || to < agape ? to : Math.min(to, agape + dt * 0.9);
  ctx.save();
  ctx.translate(LATE_GATE.x, LATE_GATE.y);
  ctx.scale(0.9, 0.9);
  skull(ctx, lit(LATE_GATE) ? 0 : agape, calm.matches ? 0 : clock);
  ctx.restore();
}

function drawLights() {
  for (const l of lights) {
    const { glare } = KINDS.light.steps[0];
    const [dx, dy] = [Math.cos(l.aim), Math.sin(l.aim)];
    const [x, y] = [l.x + dx * l.r, l.y + dy * l.r];
    ctx.fillStyle = `rgba(255,236,140,${0.55 * (1 - l.t / l.life)})`;
    ctx.fill(shape([l.x, l.y - 29], [x + dy * glare, y - dx * glare], [x + dx * 8, y + dy * 8, x - dy * glare, y + dx * glare]));
  }
}

// What towers leave lying on the road, `r` wide.
const PATCHES = {
  alchemist(g, r) { // a puddle with bubbles
    const edge = (size) => shape(...Array.from({ length: 12 }, (_, i) => { const d = r * size * (0.84 + 0.14 * Math.sin(i * 2.6)); return [[(i - 0.5) / 12, d * 1.08], [i / 12, d]].flatMap(([a, w]) => [Math.cos(a * 6.283) * w, Math.sin(a * 6.283) * w * 0.7]); }));
    ink(g, edge(1), '#5d8a1c', 0.5);
    ink(g, edge(0.86), '#a8e83a', 0);
    for (let i = 0; i < 9; i++) { const [a, d] = [i * 2.4, r * 0.7 * Math.sqrt(i / 9)]; ink(g, ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.7, 1 + (i % 3) * 0.5), '#dcff8a', 0.3, '#5d8a1c'); }
  },
  bramble(g, r) { // roots that crawl out from the middle, thorns up
    const n = Math.round(r / 2.2);
    for (let i = 0; i < n; i++) {
      const [a, d, bend] = [i * 2.4, r * (0.62 + 0.3 * ((i * 7) % 5) / 5), i % 2 ? 0.7 : -0.7];
      const at = (t, turn) => [Math.cos(a + turn) * d * t, Math.sin(a + turn) * d * t * 0.72];
      vine(g, [at(0.12, 0), at(0.5, bend * 0.5), at(0.8, 0), at(1, bend * 0.4)], 1.5, i % 3 ? '#5f9a3a' : '#8ccf3a');
    }
  },
};
function drawSpells() { // what lies on the ground
  const flat = (x, y, turn, alpha, picture, scale = 1, squash = 0.8) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    put(picture, 0, 0, calm.matches ? 0 : turn, scale);
    ctx.restore();
  };
  for (const f of game.furies) { const n = paintPicture(f.lasts - f.left, f.left); put(sprite(`paint${f.r}${n}`, f.r * 1.22, (g) => warPaint(g, f.r, n)), f.x, f.y); }
  for (const w of game.whirls) if (w.kind === 'hole') {
    put(sprite(`pit${w.r}${w.gathers}`, w.r + 3, (g) => pit(g, w.r, w.gathers)), w.x, w.y, 0, gaping(w));
    flat(w.x, w.y, -clock * 3.4, 1, sprite(`swirl${w.r}${w.gathers}`, w.r * 0.6, (g) => swirl(g, w.r, w.gathers)), gaping(w));
  }
}
const gaping = (w) => Math.min(1, (w.lasts - w.left) * 4, w.left * 5); // how far a Black hole is open
// Its arms, around the heap in its middle: those behind reach over the devils' heads, those in front hold them.
function clawsOf(w) {
  const [open, k] = [gaping(w), w.r / 44];
  return [[-0.4, -0.16, 0.9], [0.42, -0.2, 0.85], [-0.44, 0.3, 1], [0.42, 0.34, 0.95]].map(([dx, dy, size], i) => {
    const beat = calm.matches ? 2 : [0, 1, 2, 2, 1][Math.floor(clock * 7 + i * 1.7) % 5];
    return { y: w.y + dy * w.r, draw: () => put(sprite(`claw${beat}${w.gathers}`, 26, (g) => claw(g, beat, w.gathers)), w.x + dx * w.r * open, w.y + dy * w.r * open + 3, 0, size * k * open, dx > 0) };
  });
}
// The leaves of a Blessing shoot up on both sides, fold over whom they heal and shrink away.
function sproutLeaves(o) {
  if (o.t < 0) return [];
  const p = o.t / o.life;
  const [up, shut] = [Math.min(1, p * 5) * Math.min(1, (1 - p) * 3.4), Math.min(1, Math.max(0, p * 2.6 - 0.3))];
  return [-1, 1].map((s) => ({ y: o.y + 2, draw: () => { const c = sprite('leaf', 12, leaf); put(c, o.x + s * o.wide, o.y, s * (1.15 - shut * 1.65), o.size * up); if (o.wide > 6) put(c, o.x + s * o.wide * 0.55, o.y + 2, s * (0.9 - shut * 1.2), o.size * up * 0.75); } }));
}
function ghostOf(o) {
  const p = o.t / o.life;
  const size = Math.min(1, 0.4 + p * 5) * Math.min(1, (1 - p) * 3);
  return { y: o.y + 3, draw: () => put(sprite('risen', 34, risen), o.x, o.y - 14 * p * p, 0, size * 0.95, o.flip) };
}
function lanceOf(o) { // it drops, stands trembling and sinks away
  const p = o.t / o.life;
  const shake = calm.matches ? 0 : Math.sin(o.t * 50) * 0.12 * Math.max(0, 1 - o.t * 3);
  return { y: o.y + 1, draw: () => put(sprite('lance', 33, lance), o.x, o.y - Math.max(0, 0.12 - o.t) * 160, (o.flip ? -0.16 : 0.16) + shake, 0.8 * Math.min(1, (1 - p) * 6), o.flip) };
}
const BUSH = 7.5; // from one bush of a hedge to the next
function hedgeRow(h) { // upright, so each bush stands before or behind the devils around it
  h.seen ??= clock;
  const n = Math.max(1, Math.round(Math.hypot(h.b.x - h.a.x, h.b.y - h.a.y) / BUSH));
  const grown = Math.min(1, calm.matches ? 1 : (clock - h.seen) * 4) * (0.62 + 0.38 * Math.min(1, h.hp / h.life)) * Math.min(1, h.left * 3 + 0.2);
  return Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = [h.a.x + ((h.b.x - h.a.x) * i) / n, h.a.y + ((h.b.y - h.a.y) * i) / n];
    const jitter = h.hurt > 0 && !calm.matches ? Math.sin(clock * 50 + i * 2) * 0.05 : 0;
    return { y: y + 1, draw: () => put(sprite(`bush${i % 3}`, 19, (g) => bush(g, i % 3)), x, y + 2, jitter, grown) };
  });
}
const PRINTS = { burn: [burn, 28, embers, 18, 1.8], fork: [fork, 32, forkGlow, 32, 1.4], hole: [crater, 44, craterGlow, 16, 7] }; // the mark, what glows in it, and for how long
function drawMarks() {
  for (const m of marks) {
    const [print, wide, glowing, small, cool] = PRINTS[m.kind];
    const [size, gone, glows] = [m.r / 20, Math.min(1, (m.life - m.t) / 5), Math.min(1, 1.4 - m.t / cool)];
    ctx.globalAlpha = gone;
    put(sprite(`${m.kind}${m.look}`, wide, (g) => print(g, m.look)), m.x, m.y, 0, size);
    if (glows > 0) { ctx.globalAlpha = glows; put(sprite(`${m.kind}glow${m.look}`, small, (g) => glowing(g, m.look)), m.x, m.y, 0, size); }
    ctx.globalAlpha = gone;
    if (m.kind === 'hole') put(sprite('craterfront', 26, craterFront), m.x, m.y, 0, size);
  }
  ctx.globalAlpha = 1;
}
// The crystals on the edge of a Freeze. They shoot up one after the other and shake before they burst.
function rimeRing({ x, y, r, t, hold }) {
  const n = Math.round(r / 1.7);
  return Array.from({ length: n }, (_, i) => {
    const [a, h] = [(i / n) * 6.283 + hash(i, 5) * 0.16, hash(i, 6)];
    const up = calm.matches ? 1 : Math.min(1, Math.max(0, (t - h * 0.12) * 9));
    const shaking = !calm.matches && t > hold - 0.5 ? Math.sin(clock * 60 + i) * 0.07 : 0;
    const [px, py] = [x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97];
    return { y: py, draw: () => { if (up) put(sprite(`rime${i % 3}`, 15, (g) => rime(g, i % 3)), px, py + 1, shaking, (0.55 + h * 0.6) * (up + Math.sin(up * 3.14) * 0.25), i % 2 > 0); } };
  });
}
// Every Firestorm, with the seconds since it landed; below 0 it still rolls out from the middle.
const storms = () => [
  ...game.strikes.filter((s) => s.power === 'firestorm').map((s) => ({ x: s.x, y: s.y, r: powerOf(game, 'firestorm').radius, t: owed - s.in, left: 9 })),
  ...game.fires.filter((f) => f.storm).map((f) => ({ x: f.x, y: f.y, r: f.r, t: f.lasts - f.left + owed, left: f.left })),
];
// Its flames: tall ones ride the wave outwards and stay on the edge, low ones come up behind them, so that the devils inside stay in sight.
function flames({ x, y, r, t, left }) {
  const out = rolled(t);
  if (!out) return [];
  const flare = 1 + Math.sin(out * 3.14) * 0.5;
  const [n, m] = [Math.round(r / 1.25), Math.round((r * r) / 95)];
  return Array.from({ length: n + m }, (_, i) => {
    const [edge, h] = [i < n, hash(i, 8)];
    const [a, far] = edge ? [(i / n) * 6.283 + h * 0.12, 0.92 + hash(8, i) * 0.07] : [i * 2.4 + h * 0.6, 0.8 * Math.sqrt((i - n + 0.5) / m)];
    const up = edge ? flare * (0.42 + h * h * 0.75) : (0.32 + h * 0.2) * Math.min(1, Math.max(0, (out - far) * 7));
    const size = up * Math.min(1, Math.max(0, (left - h * 0.7) * 2.6)); // they go out one by one
    const d = r * (edge ? far * out : far);
    const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    const [kind, beat] = [i % 3, calm.matches ? 0 : Math.floor(clock * 9 + h * 9) % 3];
    return { y: py, draw: () => { if (size > 0.05) put(sprite(`flame${kind}${beat}`, 23, (g) => flame(g, kind, beat)), px, py + 1, 0, size, i % 2 > 0); } };
  });
}
// Flames of every other fire: a dragon's, a burning crater, what a tower sets alight. They flare up as they catch.
function smallFlames(f) {
  f.seen ??= clock;
  const [n, salt, age] = [Math.max(3, Math.min(14, Math.round((f.r * f.r) / 60))), Math.round(f.x * 3 + f.y), clock - f.seen];
  const bowl = f.crater ? 6 : 0; // tall ones stand in the hole of a Meteor
  return Array.from({ length: n + bowl }, (_, i) => {
    const h = hash(i, salt);
    const [a, d] = i < n ? [i * 2.4 + h, f.r * 0.86 * Math.sqrt((i + 0.4) / n)] : [i * 1.05 + h * 0.5, f.r * (0.12 + h * 0.16)];
    const [px, py] = [f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.86];
    const up = (i < n ? 0.36 + h * h * 0.5 : 0.8 + h * 0.4) * (1 + Math.max(0, 0.5 - age) * 1.4);
    const size = up * Math.min(1, Math.max(0, age - h * 0.1) * 9) * Math.min(1, Math.max(0, (f.left - h * 0.6) * 2.6));
    const [kind, beat] = [(i + salt) % 3, calm.matches ? 0 : Math.floor(clock * 9 + h * 9) % 3];
    return { y: py, draw: () => { if (size > 0.05) put(sprite(`flame${kind}${beat}`, 23, (g) => flame(g, kind, beat)), px, py + 1, 0, size, i % 2 > 0); } };
  });
}
const smallFires = () => game.fires.filter((f) => !f.kind && !f.storm && !(f.wait > 0));
const door = (x, y, r, t) => { const n = doorPicture(t); put(sprite(`door${r}${n}`, r + 3, (g) => trapdoor(g, r, n)), x, y); };
/** What shoots faster in a Fury: the numbers of its places. */
const hurried = (f) => SLOTS.flatMap((s, i) => { const arms = game.built[i] && armsOf(game, game.built[i]); return arms?.range && !arms.men && !arms.haste && Math.hypot(s.x - f.x, s.y - f.y) <= f.r ? [i] : []; });
// Small flames on whatever a Fury drives on, each `[x, y, size]` from its foot.
function heat(i, spots) {
  const s = SLOTS[i];
  const f = game.furies.filter((o) => Math.hypot(s.x - o.x, s.y - o.y) <= o.r).sort((a, b) => b.left - a.left)[0];
  if (!f) return;
  spots.forEach(([x, y, size], j) => {
    const h = hash(j, i + 9);
    const up = Math.min(1, Math.max(0, (f.lasts - f.left - 0.1 - h * 0.15) * 6), Math.max(0, (f.left - h * 0.3) * 3));
    const [kind, beat] = [(i + j) % 3, calm.matches ? 0 : Math.floor(clock * 9 + h * 9) % 3];
    if (up > 0.05) put(sprite(`flame${kind}${beat}`, 23, (g) => flame(g, kind, beat)), s.x + x, s.y + y, 0, size * up * (0.8 + h * 0.4), j % 2 > 0);
  });
}
function drawGround() { // what the horde walks over or around
  drawMarks();
  drawIce(); // over old burns
  drawFrosts();
  for (const p of prints) { const n = printPicture(p.t); put(sprite(`print${p.r}${n}`, p.r * 1.25, (g) => goldPrint(g, p.r, n)), p.x, p.y); }
  const burning = smallFires();
  for (const f of burning) if (!f.crater) { ctx.globalAlpha = Math.min(1, f.left * 2); put(sprite(`charred${f.r}`, f.r * 1.1, (g) => charred(g, f.r)), f.x, f.y); }
  for (const f of burning) { // on top of all the black, so that a row of them runs together
    const beat = calm.matches ? 0 : Math.floor(clock * 5 + f.x) % 3;
    ctx.globalAlpha = Math.min(1, f.left);
    put(sprite(`smolder${f.r}${beat}`, f.r * 1.1, (g) => smolder(g, f.r, beat)), f.x, f.y);
  }
  ctx.globalAlpha = 1;
  for (const f of game.fires) {
    if (!f.kind) continue;
    ctx.globalAlpha = Math.min(1, f.left);
    if (f.kind === 'blade') { // spins where it landed, flat over the ground
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(1, 0.62);
      put(sprite(`saw${f.r}`, f.r + 1, (g) => saw(g, 0, 0, f.r * 0.9, 12, '#dfe5ee', '#c8352c')), 0, 0, calm.matches ? 0 : clock * 22);
      ctx.restore();
    } else put(sprite(`${f.kind}patch${f.r}`, f.r + 4, (g) => PATCHES[f.kind](g, f.r)), f.x, f.y);
    ctx.globalAlpha = 1;
  }
  for (const { x, y, r, t, left } of storms()) {
    ctx.globalAlpha = Math.min(1, left * 3);
    const cool = Math.max(0, Math.min(3, Math.ceil((1 - left) / 0.3))); // the embers go out before the black fades
    const beat = calm.matches || cool ? 0 : Math.floor(clock * 5) % 3;
    put(sprite(`storm${r}${beat}${cool}`, r + 3, (g) => stormFloor(g, r, beat, cool)), x, y, 0, rolled(t));
    ctx.globalAlpha = 1;
  }
  const { radius } = powerOf(game, 'banish');
  for (const s of game.strikes) if (s.power === 'banish' && s.in < POWERS.banish.delay) door(s.x, s.y, radius * Math.sqrt(s.weak ?? 1), -s.in);
  for (const d of doors) door(d.x, d.y, d.r, d.t);
  for (const f of falls) { // tumbling down, smaller and smaller
    const { sheet, cell, foot } = horde[f.enemy];
    const p = f.into ? Math.max(0, f.t / FALL - 0.15) / 0.85 : f.t / FALL; // over an open door they hang for a moment
    const size = (cell / grain) * (1 - (f.into ? p * p : p)) * (f.into ? 1 : 0.9);
    ctx.save();
    const down = f.into ? p * 0.4 : 0;
    ctx.translate(f.x + ((f.into?.x ?? 0) - f.x) * down, f.y + ((f.into?.y ?? 0) - f.y) * down - (f.into ? (foot - cell / 2) / grain - ENEMIES[f.enemy].size * 0.4 : 0));
    ctx.rotate(f.into ? Math.sin(p * 5 + f.x) * p * 1.4 : f.aim + f.t * 9);
    ctx.globalAlpha = f.into ? 1 : 1 - (f.t / FALL) * 0.6;
    ctx.drawImage(sheet, (f.into ? FRAMES.windup : FRAMES.dead) * cell, f.into && Math.cos(f.aim) < 0 ? cell : 0, cell, cell, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  drawSpells();
  SECTIONS.forEach((_, i) => drawWall(i, false));
  game.built.forEach((b, i) => {
    const { x, y } = SLOTS[i];
    if (!TRAPS[b?.kind]) return;
    put(sprite(`${b.kind}${b.level}${b.form}`, KINDS[b.kind].radius + 5, (g) => TRAPS[b.form ?? b.kind](g, b.level)), x, y);
    if (b.full) { ctx.fillStyle = `rgba(150,24,34,${(0.8 * b.full) / armsOf(game, b).room})`; ctx.fill(ellipse(x, y + 1, KINDS.spikes.radius - 2.4, (KINDS.spikes.radius - 2.4) * 0.8)); }
  });
}

const TALL = 33; // half the side of the picture of a tower or a building
const aims = {}; // turrets swing instead of jumping
function drawTower(b, i, dt) {
  const { x, y } = SLOTS[i];
  const what = b.form ?? b.kind;
  put(sprite(`base${b.kind}${b.level}${b.form}`, TALL, (g) => towerBase(g, b.kind, b.level, b.form)), x, y);
  const top = y - deckHeight(b.kind, b.level) - 2;
  const hot = game.furies.length && !armsOf(game, b).men && !armsOf(game, b).haste;
  const deck = top - y + 1;
  if (hot) heat(i, [[-7.4, deck, 0.4], [-3, deck - 3.4, 0.5], [3, deck - 3.4, 0.46], [7.6, deck, 0.42]]); // behind the weapon
  const weapon = sprite(`${b.kind}${b.level}${b.form}`, 24, (g) => WEAPONS[what](g, b.level));
  const front = () => { if (hot) heat(i, [[-6.6, deck + 3, 0.3], [6.8, deck + 3, 0.32]]); };
  if (!TURNS.has(what)) { put(weapon, x + (what === 'whirl' && !calm.matches ? Math.sin(clock * 7) * 0.8 : 0), top + (what === 'eater' && !calm.matches ? Math.sin(clock * 2) * 0.7 : 0)); front(); return; }
  let turn = b.aim - (aims[i] ?? Math.PI);
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  aims[i] = (aims[i] ?? Math.PI) + turn * Math.min(1, dt * 14);
  const kick = b.kind === 'beam' ? 0 : Math.max(0, b.cooldown * gear(b).rate - 0.8) * 9;
  const under = sprite(`under${b.kind}${b.level}${b.form}`, 20, (g) => { // its outline, a little lower, makes it look thick
    WEAPONS[what](g, b.level);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = INK;
    g.fillRect(-20, -20, 40, 40);
  });
  for (const [part, lower] of [[under, 1.5], [weapon, 0]]) { // drawn from above, so laid flat it is squeezed
    ctx.save();
    ctx.translate(x - Math.cos(aims[i]) * kick, top + lower - Math.sin(aims[i]) * kick * 0.62);
    ctx.scale(1, 0.62);
    ctx.rotate(aims[i]);
    ctx.drawImage(part, -20, -20, 40, 40);
    ctx.restore();
  }
  front();
}

// Ruins and huts stand there from the start; paid for, they look alive. The dragon looks where it last breathed.
function drawRelic({ place, x, y }, b) {
  const turned = (place === 'nest' || place === 'mangonel' || place === 'griffin') && b && Math.cos(b.aim) < 0;
  const thrown = Boolean(b) && (place === 'mangonel' ? b.cooldown * gear(b).rate > 0.7 : place === 'sluice' ? pouring > 0 : place === 'griffin' && (away > 0 || game.shots.some((o) => o.kind === 'griffin')));
  put(sprite(`${place}${Boolean(b)}${turned}${thrown}`, 34, (g) => { g.scale(turned ? -1.3 : 1.3, 1.3); RELICS[place](g, Boolean(b), thrown); }), x, y);
}

// Everything that stands on the ground except the horde, with the height on the map at which it does.
function standing(dt) {
  const list = [];
  const corner = (s) => s.place === 'tower' && SECTIONS.some((o) => (o.a.x === s.x && o.a.y === s.y) || (o.b.x === s.x && o.b.y === s.y));
  SLOTS.forEach((s, i) => {
    const b = game.built[i];
    if (s.place === 'wall' || TRAPS[b?.kind]) return;
    if (RELICS[s.place]) { list.push({ y: s.y + 6, draw: () => drawRelic(s, b) }); return; }
    if (WEAPONS[b?.kind]) list.push({ y: s.y + 4, draw: () => sprung(i, () => drawTower(b, i, dt)) });
    else if (b) list.push({ y: s.y + 7, draw: () => sprung(i, () => put(sprite(`${b.kind}${b.level}${b.form}`, TALL, (g) => BUILDINGS[b.form ?? b.kind](g, b.level)), s.x, s.y)) });
    else if (corner(s)) list.push({ y: s.y + 3, draw: () => put(sprite('freetower', 16, (g) => spot(g, 'tower', false, true)), s.x, s.y) }); // over the wall; the other free places are part of the map
  });
  for (const b of game.built) {
    if (b?.kind !== 'caravan') continue;
    const at = caravanAt(b);
    const [beat, back] = [calm.matches ? 0 : Math.floor((Math.abs(at.x - at.y) / 20 % 1) * 8) / 8, at.to.x < at.x];
    list.push({ y: at.y, draw: () => put(sprite(`cart${beat}${back}`, 26, (g) => { g.scale(back ? -1.05 : 1.05, 1.05); caravan(g, beat); }), at.x, at.y) });
  }
  for (const o of wrecks) list.push({ y: o.y + 7, draw: () => drawWreck(o) });
  for (const h of game.hedges) list.push(...hedgeRow(h));
  for (const i of ice) if (i.t < i.hold) list.push(...rimeRing(i));
  for (const f of frosts) list.push(...wave(f));
  for (const s of storms()) list.push(...flames(s));
  for (const f of smallFires()) list.push(...smallFlames(f));
  for (const w of game.whirls) if (w.kind === 'hole') list.push(...clawsOf(w));
  for (const o of sprouts) list.push(...sproutLeaves(o));
  list.push(...ghosts.map(ghostOf), ...lances.map(lanceOf));
  for (const f of game.furies) for (const i of hurried(f)) { // archers on a wall, and what shoots without being a tower
    const s = SLOTS[i];
    if (WEAPONS[game.built[i].kind]) continue;
    const wall = s.place === 'wall' && SECTIONS[s.section];
    const [n, high] = wall ? [Math.max(1, Math.round(Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y) / 16)), WALL_TOP[game.walls[s.section].level - 1]] : [2, 0];
    for (let j = 0; j < n; j++) {
      const t = 0.24 + (0.52 * (j + 0.5)) / n; // clear of the towers on its corners
      const at = wall ? [wall.a.x + (wall.b.x - wall.a.x) * t - s.x, wall.a.y + (wall.b.y - wall.a.y) * t - s.y] : [j ? 11 : -11, 7];
      list.push({ y: s.y + at[1] + 4, draw: () => heat(i, [[at[0], at[1] - high + 1, wall ? 0.34 : 0.45]]) });
    }
  }
  for (const at of CORES) list.push({ y: at.y + 6, draw: () => {
    put(sprite('core', 30, core), at.x, at.y);
    ctx.globalAlpha = 0.3 + (calm.matches ? 0 : Math.sin(clock * 2.4) * 0.2);
    ctx.globalCompositeOperation = 'lighter';
    put(sprite('coreglow', 18, (g) => {
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 18);
      f.addColorStop(0, 'rgba(200,120,255,1)');
      f.addColorStop(1, 'rgba(200,120,255,0)');
      g.fillStyle = f;
      g.fillRect(-18, -18, 36, 36);
    }), at.x, at.y - 12);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  } });
  SECTIONS.forEach((s, i) => { // a banner over every wall with archers on it
    const [w, b] = [game.walls[i], game.built[SLOTS.findIndex((o) => o.section === i)]];
    if (!w.hp || !b) return;
    const at = bannerAt({ ...s, level: w.level });
    list.push({ y: at.y + 1, draw: () => put(sprite(`banner${b.level}${b.form}`, 21, (g) => banner(g, 0, 9, b.level, b.form)), at.x, at.y - WALL_TOP[w.level - 1] - 9) });
  });
  for (const s of SECTIONS.filter(sideways)) list.push({ y: Math.min(s.a.y, s.b.y) + 2, draw: () => drawWalls([s]) }); // before both its corners
  return list.sort((a, b) => a.y - b.y);
}

// A section that runs sideways hides who stands behind it; the others lie flat under everyone.
const sideways = ({ a, b }) => Math.abs(b.x - a.x) > Math.abs(b.y - a.y) * 1.4;
function drawWalls(list) {
  for (const s of list) drawWall(SECTIONS.indexOf(s), true);
  for (const s of list) {
    const i = SECTIONS.indexOf(s);
    const [w, b] = [game.walls[i], game.built[SLOTS.findIndex((o) => o.section === i)]];
    if (!w.hp) continue;
    if (game.built.some((o) => o?.form === 'thorn')) put(sprite(`thorns${i}`, 38, (g) => { g.translate(-s.x, -s.y); thorns(g, s); }), s.x, s.y);
    if (b) put(sprite(`archers${i},${w.level},${b.level}${b.form}`, 38, (g) => { g.translate(-s.x, -s.y); archers(g, { ...s, level: w.level }, b.level, b.form); }), s.x, s.y);
  }
}

function drawPuff(tone, x, y, r) { // a cartoon cloud
  put(sprite(`puff${tone}`, 10, (g) => {
    const [main, light, rim] = TONES[tone];
    const lumps = (grow, dx = 0) => { const p = new Path2D(ellipse(dx, dx, 5.4 + grow)); for (let i = 0; i < 7; i++) p.addPath(ellipse(Math.cos(i * 0.898) * 4.8 + dx, Math.sin(i * 0.898) * 4.8 + dx, 2.9 + grow + (i % 2) * 0.7)); return p; };
    g.fillStyle = rim;
    g.fill(lumps(0.9));
    g.fillStyle = main;
    g.fill(lumps(0));
    g.fillStyle = light;
    g.fill(lumps(-1.7, -1.1));
  }), x, y, 0, r / 8);
}

// How far an enemy is into its stride; `cooldown` is random until it first strikes, so nobody marches in step.
const stride = (e) => (clock * e.def.speed * (e.slowLeft > 0 ? 1 - e.slow : 1) * 0.5) / e.def.size + e.cooldown * 4;
function pose(e) {
  if (e.hurt > 0 && e.def.size < 4) return FRAMES.hurt; // the big ones are hit all the time and have a health bar
  if (e.frozen > 0) return FRAMES.walk;
  if (e.striking) return e.cooldown > 0.72 ? FRAMES.blow : e.cooldown < 0.35 ? FRAMES.windup : FRAMES.walk; // the cooldown restarts at 1 when a blow lands
  return FRAMES.walk + (Math.floor(stride(e)) % 4);
}

function drawField(dt) { // the horde and everything that stands, from the back to the front
  const part = Math.min(1, owed / STEP);
  const things = standing(dt);
  let next = 0;
  for (const e of game.enemies) { e.sx = e.px + (e.x - e.px) * part; e.sy = e.py + (e.y - e.py) * part + e.def.size * 0.4; } // where it shows: only for drawing
  const men = game.troops.filter((t) => t.hp > 0);
  if (game.enemies.length + men.length > CROWD && crowded.begin()) ctx = crowded;
  for (const t of men) { t.sx = t.px + (t.x - t.px) * part; t.sy = t.py + (t.y - t.py) * part + MEN[t.type].size * 0.4; }
  for (const e of [...game.enemies, ...men].sort((a, b) => a.sy - b.sy)) {
    while (next < things.length && things[next].y < e.sy) things[next++].draw();
    if (!e.def) drawMan(e); else if (!e.def.flies && !e.aloft) drawEnemy(e);
  }
  while (next < things.length) things[next++].draw();
  for (const e of game.enemies) if (e.def.flies || e.aloft) drawEnemy(e); // above roofs and towers
  if (ctx === crowded) { crowded.end(); ctx = paper; }
}

/** Something that shows on a body. Drawn anew for the big ones: a small picture made larger is a blur. */
function mark(key, r, paint, x, y, size) {
  const n = Math.max(1, Math.ceil(size));
  put(sprite(key + n, r * n, (g) => { g.scale(n, n); paint(g); }), x, y, 0, size / n);
}

function drawEnemy(e) {
  const piglet = e.pig > 0;
  const { sheet, cell, foot } = horde[piglet ? 'piglet' : e.type];
  const { size, flies, heals } = e.def;
  if (e.aloft) { // tumbling through the air
    put(sprite('shade', 10, (g) => { g.fillStyle = 'rgba(30,14,20,.3)'; g.fill(ellipse(0, 0, 9, 9 * FLAT)); }), e.sx, e.sy, 0, (size * 1.2) / 9);
    const wide = cell / grain;
    ctx.save();
    ctx.translate(e.sx, e.sy - size * 1.5 - Math.sin(Math.PI * e.aloft.t) * 46);
    if (!calm.matches) ctx.rotate(e.aloft.t * 11);
    ctx.drawImage(sheet, FRAMES.hurt * cell, 0, cell, cell, -wide / 2, size * 1.5 - foot / grain, wide, wide);
    ctx.restore();
    return;
  }
  const [x, y, middle] = [e.sx, e.sy, e.sy - flies - size * 1.5];
  if (e.under) { // only the earth it pushes up shows
    put(sprite('mound', 7, (g) => { ink(g, shape([-6, 2.6], [-4.4, -1.6, -1.4, -2.6], [0.4, -4.2], [2, -2.4], [4.8, -1.2, 6, 2.6], [0, 4.4, -6, 2.6]), '#a87c50', 0.6); g.fillStyle = '#c99c6a'; g.fill(shape([-4.8, 1.4], [-3.4, -1.4, -1, -2], [0.4, -3.4], [0, -0.6, -4.8, 1.4])); for (const [cx, cy] of [[-5, 3], [3.4, 1.2], [5.6, 3.4]]) ink(g, ellipse(cx, cy, 1, 0.8), '#7d5a3a', 0.3); }), x, y - 1 + (calm.matches ? 0 : Math.sin(clock * 14 + e.rhythm * 9) * 0.5));
    return;
  }
  const ahead = Math.cos(e.aim);
  if (Math.abs(ahead) > 0.2) e.facesLeft = ahead < 0; // keeps facing one way while it walks straight up or down
  if (piglet) { // the bigger the devil, the fatter the pig
    const wide = (cell / grain) * Math.max(1, size / 3.4);
    ctx.drawImage(sheet, (e.hurt > 0 ? FRAMES.hurt : Math.floor(stride(e)) % 4) * cell, e.facesLeft ? cell : 0, cell, cell, x - wide / 2, y - flies - (foot / cell) * wide, wide, wide);
    if (size > 4 && e.hp < e.maxHp) bar(x, y - size * 3 - 2, size * 2, e.hp / e.maxHp);
    return;
  }
  if (heals) put(sprite(`heals${size}`, size * 2.2 + 1, (g) => { g.fillStyle = 'rgba(140,240,90,.28)'; g.strokeStyle = '#a5f06a'; g.lineWidth = 0.7; const ring = ellipse(0, 0, size * 2.2, size); g.fill(ring); g.stroke(ring); }), x, y); // easy to find in the crowd
  if (e.wet) { // a Salamander swims: only what is above its belly shows
    const cut = Math.round(foot - size * grain);
    put(sprite(`wet${size}`, size * 1.9 + 1, (g) => ink(g, ellipse(0, 0, size * 1.9, size * 0.6), '#ffc93c', 0.5, '#c5361a')), x, y - 1);
    ctx.drawImage(sheet, pose(e) * cell, e.facesLeft ? cell : 0, cell, cut, x - cell / grain / 2, y - 1 - cut / grain, cell / grain, cut / grain);
  } else ctx.drawImage(sheet, pose(e) * cell, e.facesLeft ? cell : 0, cell, cell, x - cell / grain / 2, y - foot / grain, cell / grain, cell / grain);
  // Wide bodies get wide marks. The middle of a wide body is not over its feet.
  const [mid, wide] = STANCE[e.type] ?? PLAIN;
  const [cx, over, top] = [x + mid * size * (e.facesLeft ? -1 : 1), (size * Math.sqrt(wide)) / 5, y - size * (e.def.rouses ? 8 : 3.6)];
  if (e.gild > 0 && e.marked > 0) { // a Golden curse: it turns to gold from the feet up
    const up = calm.matches ? 1 : Math.min(1, Math.max(0.1, (clock - (e.gilt ?? clock)) * 4));
    const from = Math.round(foot - size * grain * (goldTo(e.type) + 0.4) * up);
    const to = e.wet ? Math.round(foot - size * grain) : cell;
    if (to > from) ctx.drawImage(golden(e.type, pose(e), e.facesLeft ? 1 : 0), 0, from, cell, to - from, x - cell / grain / 2, y - (e.wet ? 1 + (to - from) / grain : (foot - from) / grain), cell / grain, (to - from) / grain);
  }
  if (e.frozen > 0) put(sprite('iceblock', 6, (g) => { ink(g, shape([-3.8, 5], [-4.6, 0], [-2.8, -4.4], [0.6, -5.4], [3.8, -3.6], [4.6, 1], [3.6, 5]), 'rgba(150,215,245,.4)', 0.6, '#2b6f9e'); g.fillStyle = 'rgba(240,252,255,.85)'; g.fill(shape([-3.5, 0], [-2.3, -3.6], [-0.9, -4.3], [-2.2, 0.4])); }), x, middle, 0, size * 0.42);
  else if (e.slowLeft > 0) for (const side of wide > 1.5 ? [-1, 1] : [0]) mark('frosted', 7, frosted, cx + side * (wide - 0.9) * size, y - flies, size * 0.21);
  if (e.gild > 0 && !(e.marked > 0)) mark('gilded', 7, gilded, cx, middle, over);
  if (e.acid > 0) mark('dripping', 7, dripping, cx, middle, over);
  if (e.tune > 0) put(sprite('note', 4, (g) => { ink(g, shape([0.4, -3.4], [2.8, -2.2], [2.6, -0.8], [1.2, -1.5], [1.2, 2], [0.4, 2]), '#8ff0e0', 0.5); ink(g, ellipse(-0.3, 2, 1.5, 1.1), '#8ff0e0', 0.5); }), x, y - size * 3.6 - 3 - (calm.matches ? 0 : Math.abs(Math.sin(clock * 6 + e.rhythm * 9)) * 2.5));
  if (e.burnLeft > 0) put(sprite('burning', 6, (g) => { ink(g, shape([-2.4, 4], [-3.8, 0.4, -1.4, -1.6], [-0.8, -0.2], [0.4, -5], [1.4, -1], [4, 0.6, 2.4, 4]), '#ff7a1e', 0.5, '#8a2410'); g.fillStyle = '#ffe27a'; g.fill(shape([-1.2, 4], [-1.6, 1.6, 0.2, -1], [2, 1.6, 1.2, 4])); }), x + size * 0.3, middle - size * 0.3, 0, size * (0.3 + (calm.matches ? 0 : Math.sin(clock * 14 + e.sx) * 0.04)));
  if (e.brittleLeft > 0) mark('cracked', 7, cracked, cx, middle, over);
  if (e.marked > 0 && e.gild > 0) put(sprite('cursed', 5, cursed), x, top - 3 + (calm.matches ? 0 : Math.sin(clock * 5 + e.rhythm * 9) * 0.8), 0, Math.max(0.8, size * 0.28));
  else if (e.marked > 0) mark('clawed', 7, clawed, cx, middle, over);
  if (e.stun > 0) for (let i = 0; i < 3; i++) { // stars around the head
    const a = (calm.matches ? 0.5 : clock * 5) + i * 2.09;
    mark('star', 4, star, x + Math.cos(a) * size * 1.3, top - flies + Math.sin(a) * size * 0.45, Math.min(1.4, size * 0.2));
  }
  if ((size > 4 || heals) && e.hp < e.maxHp) bar(x, y - size * (e.def.rouses ? 9.2 : 4.4) - 2, size * 2, // over the antlers
    e.hp / e.maxHp);
}

function drawMan(t) {
  const { sheet, cell, foot } = horde[t.type];
  const { size, speed } = MEN[t.type];
  if (t.type === 'ghost') ctx.globalAlpha = Math.min(0.78, t.left / 3);
  const moving = t.x !== t.px || t.y !== t.py;
  if (t.striking || t.aiming) t.facesLeft = Math.cos(t.aim) < 0;
  else if (Math.abs(t.x - t.px) > 0.1) t.facesLeft = t.x < t.px;
  const frame = t.aiming ? (t.cooldown < 0.6 && !moving ? FRAMES.windup : FRAMES.walk) : t.striking ? (t.cooldown > 0.72 ? FRAMES.blow : t.cooldown < 0.35 ? FRAMES.windup : FRAMES.walk)
    : FRAMES.walk + (moving ? Math.floor((clock * speed * 0.5) / size + t.hx) % 4 : 0);
  ctx.drawImage(sheet, frame * cell, t.facesLeft ?? true ? cell : 0, cell, cell, t.sx - cell / grain / 2, t.sy - foot / grain, cell / grain, cell / grain);
  ctx.globalAlpha = 1;
  if (t.hp < t.life && (size > 4 || !t.fleeting)) bar(t.sx, t.sy - size * 4.4 - 1, size > 4 ? 16 : 7, t.hp / t.life); // small skeletons don't last anyway
}

const BEAM = { undefined: '255,95,208', prism: '255,150,235', eater: '255,50,95' };
function drawBeams() {
  ctx.lineCap = 'round';
  game.built.forEach((b, i) => {
    if (!b?.on?.length) return;
    const { warm } = armsOf(game, b);
    const top = SLOTS[i].y - deckHeight(b.kind, b.level) - 2;
    const [x, y] = b.form === 'eater' ? [SLOTS[i].x, top - 6] : [SLOTS[i].x + Math.cos(b.aim) * 9, top + Math.sin(b.aim) * 5.6];
    for (const { e, heat } of b.on) {
      if (e.hp <= 0) continue;
      const hot = heat / warm; // thicker and whiter the longer it burns
      const flicker = calm.matches ? 1 : 0.85 + Math.random() * 0.3;
      for (const [width, color] of [[2 + hot * 5, `rgba(${BEAM[b.form]},.28)`], [0.8 + hot * 1.8, `rgba(${BEAM[b.form]},.95)`], [0.3 + hot * 0.9, '#fff']]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width * flicker;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(e.x, e.y - e.def.flies - e.def.size);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${BEAM[b.form]},.6)`;
      circle(e.x, e.y - e.def.flies - e.def.size, (1.5 + hot * 3) * flicker);
      ctx.fill();
    }
  });
  ctx.lineCap = 'butt';
}

// The rays of Sun mirrors, seen only while they burn someone, and the standing light of Burning fences.
function drawSunlight() {
  game.built.forEach((b, i) => {
    if (b?.kind !== 'mirror') return;
    const [arms, s] = [armsOf(game, b), SLOTS[i]];
    const top = s.y - deckHeight(b.kind, b.level) - 10;
    if (arms.fence) {
      const flicker = calm.matches ? 1 : 0.85 + Math.random() * 0.3;
      ctx.lineCap = 'round';
      for (const to of fenceTo(game, i).map((o) => SLOTS[o])) for (const up of [2, 8, 14]) for (const [width, color] of [[5, 'rgba(255,138,42,.28)'], [2, 'rgba(255,180,60,.9)'], [0.7, '#fffbe0']]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width * flicker;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - up);
        ctx.lineTo(to.x, to.y - up);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
    const since = game.time - (b.shone ?? -9);
    if (since > 0.3) return;
    const rays = arms.rays ?? 1;
    const [core, glow] = b.form === 'scorcher' ? ['255,190,90', '255,110,30'] : ['255,252,220', '255,222,90'];
    for (let n = 0; n < rays; n++) {
      const aim = b.aim + arms.sweeps * (Math.min(0.1, since) + owed) + (n * 2 * Math.PI) / rays;
      const end = (turn) => [s.x + Math.cos(aim + turn) * arms.range, s.y + Math.sin(aim + turn) * arms.range];
      for (const [back, color] of [[0.3, `rgba(${glow},.3)`], [0.16, `rgba(${glow},.4)`], [0.045, `rgba(${core},.9)`]]) { ctx.fillStyle = color; ctx.fill(shape([s.x, top], end(-back), end(0.02))); }
    }
  });
}

function drawWhirls() { // tornadoes: rings that sway, wider towards the top
  for (const w of game.whirls) {
    if (w.kind === 'hole') continue; // lies on the ground
    ctx.globalAlpha = Math.min(1, w.left * 2) * 0.85;
    for (let i = 0; i < 8; i++) {
      const r = w.r * (0.16 + i * 0.075);
      const x = w.x + (calm.matches ? 0 : Math.sin(clock * 8 + i * 0.9) * w.r * 0.07);
      ink(ctx, ellipse(x, w.y + 4 - i * w.r * 0.15, r, r * 0.3 + 0.6), i % 2 ? '#a7cfc8' : '#f2fffb', 0.45, '#34585a');
    }
    ctx.globalAlpha = 1;
  }
}

const BOLT = [[14, 1, 'rgba(255,255,255,.4)'], [9.4, 1.9, INK], [9, 0.9, '#e2b27a'], [3.4, 2.4, INK], [3, 1.4, '#f4f1ea']]; // [length, width, color]
const IMPALER = [[34, 2, 'rgba(255,255,255,.45)'], [19.6, 3, INK], [19, 1.8, '#c98a4a'], [6.6, 4, INK], [6, 2.8, '#ffffff']];
function drawShots() {
  const part = Math.min(1, owed / STEP);
  for (const s of game.shots) {
    const [x, ground] = [s.px + (s.x - s.px) * part, s.py + (s.y - s.py) * part];
    if (s.kind === 'bolt') {
      const y = ground - 3 - 11 * (s.go / (s.arms.range * 1.1)); // sinks from the deck to the ground
      for (const [len, width, color] of s.form === 'impaler' ? IMPALER : BOLT) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - s.dx * len, y - s.dy * len);
        ctx.stroke();
      }
      continue;
    }
    if (s.kind === 'tomb') {
      const fade = Math.min(1, s.go / 30);
      const stride = calm.matches ? 0 : Math.floor(((clock * 2.4 + s.y * 0.07) % 1) * 4) / 4;
      ctx.globalAlpha = 0.9 * fade;
      put(sprite(`rider${stride}${s.dx < 0}`, 24, (g) => { g.scale(s.dx < 0 ? -1.15 : 1.15, 1.15); rider(g, stride); }), x, ground);
      ctx.globalAlpha = 1;
      continue;
    }
    if (s.kind === 'bone') { // a tumbling bone in a trail of soul light
      const y = ground - 3 - 13 * (s.go / (s.arms.range * 1.1));
      const glow = s.form === 'plague' ? '185,255,77' : '125,245,194';
      for (const [back, r] of [[9, 1.2], [5, 1.8], [0, 3.2]]) { ctx.fillStyle = `rgba(${glow},.35)`; circle(x - s.dx * back, y - s.dy * back, r); ctx.fill(); }
      put(sprite('bone', 5, (g) => { for (const [color, fat] of [[INK, 0.55], ['#fdf6e3', 0]]) { g.fillStyle = color; g.fillRect(-2.6 - fat, -0.7 - fat, 5.2 + fat * 2, 1.4 + fat * 2); for (const sx of [-2.8, 2.8]) for (const sy of [-0.9, 0.9]) g.fill(ellipse(sx, sy, 1.15 + fat)); } }), x, y, calm.matches ? 0 : clock * 14);
      continue;
    }
    if (s.kind === 'alchemist') { // a flask, end over end
      const p = Math.min(1, s.go / s.whole);
      const brew = { mire: '#a8e83a', gilder: '#ffd34a' }[s.form] ?? '#5fd08a';
      ctx.fillStyle = 'rgba(30,14,20,.3)';
      ctx.fill(ellipse(x, ground, 2.6, 2.6 * FLAT));
      put(sprite(`flask${s.form}`, 6, (g) => { ink(g, shape([-0.9, -4.4], [0.9, -4.4], [0.9, -1.6], [2.9, 0.4, 2.4, 2.4], [0, 4.4, -2.4, 2.4], [-2.9, 0.4, -0.9, -1.6]), '#dff6f2', 0.6); g.fillStyle = brew; g.fill(ellipse(0, 1.5, 2.1, 1.7)); ink(g, ellipse(0, -4.4, 1.4, 0.7), '#a86f3c', 0.4); }), x, ground - p * deckHeight(s.kind, 3) - Math.sin(Math.PI * p) * Math.min(34, s.whole * 0.32), calm.matches ? 0 : clock * 12);
      continue;
    }
    if (s.kind === 'griffin') { drawGriffin(x, ground - 16 - Math.sin(Math.PI * Math.min(1, s.go / s.whole)) * 14, Math.atan2(s.dy, s.dx), ground); continue; }
    const [left, ball, big] = [Math.min(1, s.go / s.whole), s.kind !== 'frost', s.kind === 'mangonel'];
    const y = ground - left * (s.kind === 'ship' ? 4 : big ? 24 : deckHeight(s.kind, 3)) - Math.sin(Math.PI * left) * Math.min(big ? 60 : 34, s.whole * 0.32); // it flies in an arc from the deck to the ground
    ctx.fillStyle = 'rgba(30,14,20,.3)';
    ctx.fill(ellipse(x, ground, 2.6, 2.6 * FLAT));
    if (s.form === 'hellfire') drawPuff('fire', x, y, 5.4);
    const r = (big ? 4.6 : s.form === 'quake' ? 3.8 : 2.6) * (s.arms.heaviest ? 1.6 : 1);
    ink(ctx, ball ? ellipse(x, y, r) : shape([x, y - r * 1.5], [x + r, y], [x, y + r * 1.5], [x - r, y]), big ? '#8f8a88' : ball ? '#4a4654' : s.form === 'shatter' ? '#b77af0' : '#7fd6f8', 0.5);
    ctx.fillStyle = ball ? '#a9a4b6' : '#ffffff';
    circle(x - r * 0.35, y - r * 0.35, r * 0.28);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (const e of game.enemies) { // on the hook
    if (!(e.haul > 0) || !e.by || e.sx === undefined) continue;
    const [x, y] = [e.sx, e.sy - e.def.size];
    for (const [width, color, dash] of [[2.2, INK, []], [1.2, '#c4ccd8', [1.6, 1.2]]]) {
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(e.by.x, e.by.y - deckHeight('hook', 3));
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ink(ctx, ellipse(x, y, 1.6), '#c4ccd8', 0.5);
  }
  ctx.lineCap = 'butt';
  for (const o of saws) {
    const far = (o.t / o.life) * (o.at.length - 1);
    const i = Math.min(o.at.length - 2, Math.floor(far));
    const [a, b, f] = [o.at[i], o.at[i + 1], far - i];
    const [x, y] = [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f];
    ctx.strokeStyle = 'rgba(232,240,250,.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const p of o.at.slice(Math.max(0, i - 1), i + 1)) ctx.lineTo(p.x, p.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    put(sprite(`flying${o.big}`, 8, (g) => saw(g, 0, 0, o.big ? 6.6 : 4.4, 9, '#eef4fb', o.big ? '#c8352c' : '#5a3a30')), x, y, calm.matches ? 0 : o.t * 40);
  }
  if (away > 0) { // on its way home
    const p = 1 - away / BACK;
    drawGriffin(prey.x + (prey.home.x - prey.x) * p, prey.y + (prey.home.y - prey.y) * p - 16 - Math.sin(Math.PI * p) * 24, Math.atan2(prey.home.y - prey.y, prey.home.x - prey.x), prey.y + (prey.home.y - prey.y) * p);
  }
  for (const r of rocks) { // glowing, over the wall in a high arc
    const p = r.t / r.life;
    const [x, y] = [r.x + (r.to.x - r.x) * p, r.y + (r.to.y - 5 - r.y) * p - Math.sin(Math.PI * p) * 34];
    ctx.fillStyle = 'rgba(30,14,20,.3)';
    ctx.fill(ellipse(x, r.y + 20 + (r.to.y - r.y - 20) * p, 3, 3 * FLAT));
    ctx.fillStyle = 'rgba(255,150,40,.35)';
    for (const back of [0.05, 0.1]) { const q = Math.max(0, p - back); circle(r.x + (r.to.x - r.x) * q, r.y + (r.to.y - 5 - r.y) * q - Math.sin(Math.PI * q) * 34, 3.4 - back * 14); ctx.fill(); }
    put(sprite('rock', 6, hurled), x, y, calm.matches ? 0 : r.t * 9);
  }
  for (const [form, color, width, long] of [[undefined, '#ffeccb', 0.6, 4], ['torch', '#ffa02e', 0.9, 5], ['marksmen', '#bfe9ff', 0.9, 11]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const a of arrows) {
      if (a.t < 0 || a.form !== form) continue;
      const [p, dx, dy] = [a.t / 0.22, a.tx - a.x, a.ty - a.y + 7]; // from the top of the wall to the ground
      const len = Math.hypot(dx, dy) || 1;
      ctx.moveTo(a.x + dx * p, a.y - 9 + dy * p);
      ctx.lineTo(a.x + dx * p - (dx / len) * long, a.y - 9 + dy * p - (dy / len) * long);
    }
    ctx.stroke();
  }
}

const BACK = 1.4; // seconds the griffin takes to fly back
let away = 0; // what is left of that
let prey = null;
// Something that flies, seen from straight above, over its own shadow at `sx`, `sy`.
function aloft(name, r, paint, beat, x, y, turn, sx, sy) {
  ctx.globalAlpha = 0.3;
  put(sprite(`${name}shade${beat}`, r, (g) => { paint(g, beat); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1e0e14'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }), sx, sy, turn);
  ctx.globalAlpha = 1;
  put(sprite(`${name}${beat}`, r, (g) => paint(g, beat)), x, y, turn);
}
const beatNow = () => (calm.matches ? 1 : Math.floor(clock * 9) % 4);
const drawGriffin = (x, y, turn, ground) => aloft('griffin', 27, (g, beat) => { g.scale(0.92, 0.92); griffin(g, beat); }, beatNow(), x, y, turn, x + 7, ground);

function drawRiders(dt) { // a dragon along the road it burns, wings beating
  for (const o of riders) {
    o.t += dt;
    const n = o.at.length - 1;
    if (o.t < -0.8) continue; // still beyond the edge, on its way back
    const u = (o.t / o.life) * n;
    const i = Math.max(0, Math.min(n - 1, Math.floor(u)));
    const [a, b, f] = [o.at[i], o.at[i + 1], u - i]; // before and after its road it flies straight on
    const [x, y] = [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f];
    const [behind, ahead] = [o.at[Math.max(0, i - 4)], o.at[Math.min(n, i + 6)]];
    const turn = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
    aloft('flier', 44, flier, beatNow(), x, y - 8, turn, x + 9, y + 14);
    const [ux, uy] = [Math.cos(turn), Math.sin(turn)];
    if (o.t > 0 && o.t < o.life - 0.12) for (const [side, far, size] of [[-0.24, 25, 0.95], [0.24, 25, 0.95], [0, 24, 1.5]]) { // its breath
      const [at, beat] = [turn + side, calm.matches ? 0 : Math.floor(clock * 16 + side * 9 + 3) % 3];
      put(sprite(`flame0${beat}`, 23, (g) => flame(g, 0, beat)), x + Math.cos(at) * far, y - 8 + Math.sin(at) * far, at + 1.571, size);
    }
  }
  riders = riders.filter((o) => o.t < o.life + 0.6);
}

function drawBooms(low) {
  for (const b of booms) {
    if (b.t < 0 || LOW.has(b.tone) !== low) continue;
    const u = b.t / b.life;
    if (b.tone === 'bolt') {
      const kind = u > 0.3 && u < 0.6 ? 1 : 0;
      ctx.globalAlpha = Math.min(1, (1 - u) * 2.5);
      put(sprite(`bolt${kind}`, 74, (g) => { g.translate(-17, 65); bolt(g, kind); }), b.x + 17, b.y - 65);
      ctx.globalAlpha = 1;
      continue;
    }
    const [frame, r] = [pictureAt(b.tone, u), [10, 16, 24, 38].find((o) => o >= b.r) ?? 38]; // painted in four sizes
    put(sprite(`boom${b.tone}${frame}${r}`, r * 1.9, (g) => { g.scale(r / 20, r / 20); boom(g, frame / BOOM_FRAMES, b.tone); }), b.x, b.y, b.turn, b.r / r, b.flip);
  }
}

function drawEffects() {
  for (const b of bits) {
    ctx.globalAlpha = 1 - b.t / b.life;
    const look = b.look ?? 'chip';
    put(sprite(`${look}${b.color}`, 1.4, (g) => CRUMBS[look](g, b.color)), b.x, b.y - (b.z ?? 0), look === 'spark' ? 0 : (b.turn ?? 0) + b.t * (b.calm ? 2 : 9), b.size * (look === 'spark' ? Math.sin((b.t / b.life) * 3.1) : 1));
  }
  for (const p of puffs) {
    const age = p.t / p.life;
    ctx.globalAlpha = Math.min(1, p.alpha * 1.3) * Math.min(1, (1 - age) * 3); // clouds pop up, then shrink away
    drawPuff(p.tone, p.x, p.y, p.r * (0.6 + age * p.grow * 0.6) * Math.min(1, (1 - age) * 2.2));
  }
  ctx.globalAlpha = 1;
  drawBooms(false);
  for (const r of rings) {
    const age = r.t / r.life;
    const wide = r.r * (0.3 + 0.7 * Math.sqrt(age));
    const piece = (wide * 5.5) / Math.max(5, Math.round(wide / 7)); // it breaks into pieces that get shorter as it runs out
    ctx.setLineDash([piece * (1 - age * 0.85), piece * age * 0.85]);
    for (const [width, color] of [[1.4, `rgba(43,26,20,${0.55 * (1 - age)})`], [0, `rgba(${r.color},${1 - age * 0.6})`]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.8 * (1 - age) + width;
      ctx.stroke(ellipse(r.x, r.y, wide, wide * 0.75));
    }
  }
  ctx.setLineDash([]);
  drawThrown();
  ctx.lineJoin = 'round';
  for (const f of flashes) {
    const left = 1 - f.t / f.life;
    for (const [width, color] of [[f.width * 2.2 + 1.4, `rgba(52,34,92,${left * 0.8})`], [f.width * 2.2, `rgba(${f.color},${left})`], [f.width * 0.8, `rgba(255,255,255,${left})`]]) { // a dark line, the color, a white core
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const [x, y] of f.points) ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  for (const s of game.strikes) { // the coin of a Golden curse comes down
    if (s.power !== 'curse' || s.in > POWERS.curse.delay || calm.matches) continue;
    const [p, { radius: r }] = [s.in / POWERS.curse.delay, powerOf(game, 'curse')];
    ctx.fillStyle = `rgba(30,14,20,${0.4 - p * 0.3})`;
    ctx.fill(ellipse(s.x, s.y, r * (1 - p * 0.5)));
    const n = Math.min(2, Math.floor((1 - p) * 3));
    put(sprite(`coinfall${r}${n}`, r * 1.25, (g) => coinFall(g, r, n)), s.x + 14 * p, s.y - 150 * p * p - 6 * p, 0, 1 + p * 0.25);
  }
  for (const s of game.strikes) {
    if (s.power !== 'meteor') continue;
    const p = s.in / POWERS.meteor.delay;
    ctx.fillStyle = `rgba(30,14,20,${0.42 - p * 0.3})`; // its shadow gathers under it
    ctx.fill(ellipse(s.x, s.y, 34 - p * 20, (34 - p * 20) * 0.62));
    const beat = calm.matches ? 0 : Math.floor(clock * 14) % 3;
    put(sprite(`meteor${beat}`, 74, (g) => { g.translate(-17, 30); meteor(g, beat); }), s.x + 90 * p + 17, s.y - 150 * p - 30);
  }
  ctx.textAlign = 'center';
  for (const w of words) {
    const age = w.t / w.life;
    const size = calm.matches ? 1 : Math.min(1, 0.5 + age * 5);
    ctx.save();
    ctx.translate(w.x, w.y - age * 6);
    ctx.rotate(w.turn);
    ctx.scale(size, size);
    ctx.globalAlpha = Math.min(1, (1 - age) * 4);
    ctx.font = '11px Bangers';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
  }
}

function drawIce() {
  const field = (x, y, r, t, hold) => { const n = icePicture(t, hold); put(sprite(`icefield${r}${n}`, r * 1.35, (g) => iceField(g, r, n)), x, y); };
  for (const s of game.strikes) if (s.power === 'freeze' && s.in <= POWERS.freeze.delay) field(s.x, s.y, powerOf(game, 'freeze').radius, -s.in, 9);
  for (const i of ice) field(i.x, i.y, i.r, i.t, i.hold);
}

// The way each kind of enemy plans to take, from every gate. Worked out again only when the town changes.
let routes = [];
let routesFor = '';
function drawRoutes() {
  const now = `${game.wave}|${game.built.map((b) => (b ? b.kind + b.level + b.form : '')).join()}|${game.walls.map((w) => `${w.level}${w.hp > 0}`).join()}`;
  if (now !== routesFor) {
    routesFor = now;
    routes = waveGroups(game.wave).flatMap(({ type }, i, all) => gatesAt(game.wave, type).map((gate) => {
      const raw = previewRoute(game, type, gate);
      // Averaged over a few cells, so the line curves instead of stepping along the grid.
      const path = raw.map((_, j) => {
        const near = raw.slice(Math.max(0, j - 4), j + 5);
        return { x: near.reduce((sum, p) => sum + p.x, 0) / near.length, y: near.reduce((sum, p) => sum + p.y, 0) / near.length };
      });
      return { path, color: COLORS[type][1], shift: i / all.length };
    }));
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  for (const { path, color, shift } of routes) {
    ctx.fillStyle = color;
    const gap = 5;
    for (let d = ((calm.matches ? 0 : (clock * 6) % gap) + shift * gap) % gap; d < path.length - 2; d += gap) {
      const j = Math.floor(d);
      const [p, q] = [path[j], path[j + 1]];
      const [x, y, a] = [p.x + (q.x - p.x) * (d - j), p.y + (q.y - p.y) * (d - j), Math.atan2(q.y - p.y, q.x - p.x)];
      const [c, s] = [Math.cos(a) * 1.9, Math.sin(a) * 1.9];
      ctx.beginPath();
      ctx.moveTo(x + c, y + s);
      ctx.lineTo(x - c - s, y - s + c);
      ctx.lineTo(x - c * 0.35, y - s * 0.35);
      ctx.lineTo(x - c + s, y - s - c);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }
  }
}

const SIZE = { tower: 12.5, wall: 10, trap: 12, plot: 15.5, claim: 14.5 };
function drawSelection() {
  if (selected === null || selected === 'wave') return;
  const s = selected === 'core' ? heart : SLOTS[selected];
  const b = game.built[selected];
  const seen = about && shownOptions.find((o) => o.name === about)?.works; // what the tooltip is about
  const reachOf = (w) => armsOf(game, w)?.range ?? gear(w)?.reach ?? KINDS[w.kind].radius;
  const range = b ? reachOf(b) : seen ? reachOf(seen) : s.place === 'tower' ? KINDS.bolt.steps[0].range : RELICS[s.place] ? KINDS[s.place].steps[0].range : 0;
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = '#fff3e0';
  if (s.place === 'plot') { // the neighbors a Market would lift
    ctx.setLineDash([2, 2]);
    SLOTS.forEach((o, i) => { if (nextDoor(selected, i)) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(o.x, o.y); ctx.stroke(); } });
    ctx.setLineDash([]);
  }
  if (range) {
    ctx.fillStyle = 'rgba(255,240,215,.1)';
    circle(s.x, s.y, range);
    ctx.fill();
    ctx.stroke();
  }
  const further = b && armsOf(game, seen ?? { ...b, level: b.level + 1 })?.range;
  if (further > range) { // what an upgrade would reach
    ctx.setLineDash([3, 3]);
    circle(s.x, s.y, further);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ringAround(s, 2, '#fff3e0');
  if (b?.post) drawFlag(b.post);
}
function drawFlag({ x, y }) { // where a squad stands
  ink(ctx, shape([x - 0.6, y], [x - 0.6, y - 15], [x + 0.6, y - 15], [x + 0.6, y]), '#e2b27a', 0.5);
  ink(ctx, shape([x + 0.6, y - 15], [x + 10, y - 12], [x + 0.6, y - 8]), worn('#3f8fe0'), 0.6);
}
// Free places are round, a work standing on one hides its far side.
function ringAround(s, gap, color) {
  const r = (SIZE[s.place] ?? (RELICS[s.place] ? 21 : 18)) + gap;
  const stands = !s.place || s.place === 'wall' || RELICS[s.place] || (game.built[SLOTS.indexOf(s)] && s.place !== 'trap');
  outline(stands ? ellipse(s.x, s.y + 2, r, r * 0.72) : ellipse(s.x, s.y, r), color);
}
function outline(path, color) { // a bright line that shows on any ground
  for (const [width, c] of [[2.6, INK], [1.3, color]]) { ctx.lineWidth = width; ctx.strokeStyle = c; ctx.stroke(path); }
}

function drawTarget() {
  if (!armed) return;
  if (armed.slot !== undefined) {
    const { x, y } = SLOTS[armed.slot];
    ctx.fillStyle = 'rgba(120,190,255,.16)';
    ctx.strokeStyle = '#bfe0ff';
    ctx.lineWidth = 1.2;
    circle(x, y, armsOf(game, game.built[armed.slot]).range);
    ctx.fill();
    ctx.stroke();
    return drawFlag(armed);
  }
  const beat = calm.matches ? 0 : Math.sin(clock * 8) * 0.8;
  const { x, y } = armed;
  const { radius, thorns, long, men } = powerOf(game, armed.power);
  const at = aimed(game, armed.power, x, y, armed.to);
  if (at?.a) { // a line: how a hedge will stand, or where the dragon will fly
    const [dx, dy] = [at.b.x - at.a.x, at.b.y - at.a.y];
    const d = Math.hypot(dx, dy) || 1;
    const w = (thorns ? 5 : radius) + beat * 0.5;
    const turn = Math.atan2(dy, dx);
    const lane = new Path2D();
    lane.arc(at.a.x, at.a.y, w, turn + Math.PI / 2, turn - Math.PI / 2);
    lane.arc(at.b.x, at.b.y, w, turn - Math.PI / 2, turn + Math.PI / 2);
    lane.closePath();
    ctx.fillStyle = thorns ? 'rgba(110,190,70,.3)' : 'rgba(255,110,40,.28)';
    ctx.fill(lane);
    outline(lane, thorns ? '#a8e06a' : '#ff9a3a');
    if (long) for (let far = 14 + (calm.matches ? 0 : (clock * 40) % 22); far < d; far += 22) { // the way it flies
      const [px, py, ux, uy] = [at.a.x + (dx / d) * far, at.a.y + (dy / d) * far, (dx / d) * 5, (dy / d) * 5];
      ink(ctx, shape([px + ux, py + uy], [px - ux - uy, py - uy + ux], [px - ux * 0.3, py - uy * 0.3], [px - ux + uy, py - uy - ux]), '#ffe08a', 0.6);
    }
    return;
  }
  if ((thorns || men) && !at) { outline(new Path2D(`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`), '#ff5a46'); return; } // not there
  if (men) drawFlag(at);
  put(sprite(`aim${armed.power}${radius}`, radius + 4, (g) => aim(g, radius, powerColor(armed.power))), x, y, 0, 1 + beat / radius);
}

// On screens of an unusual shape the map sinks into the dark at its edges.
const DUSK = '#1f1613';
function fadeEdges() {
  const deep = 50;
  for (const [x, y, dx, dy] of [[AREA.x0, AREA.y0, 1, 0], [AREA.x1, AREA.y0, -1, 0], [AREA.x0, AREA.y0, 0, 1], [AREA.x0, AREA.y1, 0, -1]]) {
    if (dx ? innerWidth / css <= AREA_W : innerHeight / css <= AREA_H) continue;
    const fade = ctx.createLinearGradient(x, y, x + dx * deep, y + dy * deep);
    fade.addColorStop(0, DUSK);
    fade.addColorStop(1, `${DUSK}00`);
    ctx.fillStyle = fade;
    ctx.fillRect(dx < 0 ? x - deep : x, dy < 0 ? y - deep : y, dx ? deep : AREA_W, dy ? deep : AREA_H);
  }
}

function draw(dt) {
  const jolt = sway(shake, blow, shaken);
  base(ctx, jolt.x, jolt.y);
  if (bare) { ctx.fillStyle = DUSK; ctx.fillRect(-ox - 9, -oy - 9, innerWidth / css + 18, innerHeight / css + 18); }
  const lay = (picture) => { if (picture) ctx.drawImage(picture, AREA.x0, AREA.y0, AREA_W, AREA_H); };
  if (!mapArt) { ctx.fillStyle = '#5d555c'; ctx.fillRect(AREA.x0, AREA.y0, AREA_W, AREA_H); }
  lay(mapArt);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.4 + (calm.matches ? 0 : Math.sin(clock * 1.7) * 0.22 + Math.sin(clock * 4.1) * 0.06);
  lay(glowArt);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  lay(stains);
  drawDawn();
  drawRoofs();
  if (bare) fadeEdges();
  drawTide(dt);
  drawSkull(dt);
  drawLava(dt);
  drawGround();
  if (game.phase === 'build' && !covered) drawRoutes();
  drawWalls(SECTIONS.filter((s) => !sideways(s)));
  drawBooms(true);
  drawField(dt);
  drawPeople();
  drawWhirls();
  drawWinds();
  drawSunlight();
  drawBeams();
  drawLights();
  drawShots();
  drawEffects();
  drawRiders(dt); // above its own fire
  game.built.forEach((b, i) => { if (b?.hp && b.hp < maxHp(b)) bar(SLOTS[i].x, SLOTS[i].y - 21, 20, b.hp / maxHp(b)); });
  game.walls.forEach((w, i) => { const full = wallMax(game, w.level); if (w.hp && w.hp < full) bar(SECTIONS[i].x, SECTIONS[i].y - WALL_TOP[w.level - 1] - 9, 14, w.hp / full); });
  for (const h of game.hedges) if (h.hp < h.life) bar(h.x, Math.min(h.a.y, h.b.y) - 20, 20, h.hp / h.life);
  drawSelection();
  drawTarget();
  drawHint();
}

// ---------- guided first wave ----------

let guiding = true;
let smote = false;
try { guiding = localStorage.getItem(GUIDE_KEY) !== '2'; } catch { /* storage blocked: guide shows every time */ }

function endGuide() {
  if (!guiding) return; // asked for every frame
  guiding = false;
  try { localStorage.setItem(GUIDE_KEY, '2'); } catch { /* shows again next time */ }
}

// The hint for right now, worked out from the game itself so players can do things in any order.
// `spot` is a slot to point at, `option` a menu entry, `button` the id of a button.
function hint() {
  if (game.wave > 2 || (game.wave === 2 && game.phase === 'fight')) endGuide();
  if (!guiding || covered) return null;
  if (game.wave === 2) return { text: 'Your town earned gold. Thicken a wall, dig a trap on a road or add a tower, then sound the horn again.', button: 'start' };
  if (game.phase === 'fight') {
    if (!smote && canUse(game, 'smite') && game.enemies.some((e) => e.over)) return armed?.power ? { text: 'Now tap the thick of the horde.' } : { text: 'Tap Smite to call down lightning.', button: 'smite' };
    return { text: 'If they break the wall, they smash your buildings first, then the core.' };
  }
  const count = (place) => game.built.filter((b, i) => b && SLOTS[i].place === place).length;
  const open = selected !== null && !game.built[selected] ? SLOTS[selected]?.place : null;
  const towers = count('tower');
  if (towers < 2 && canUse(game, 'bolt') && price(game, 'bolt') <= game.gold) {
    if (open === 'tower') return { text: 'Pick the Bolt. It goes through a whole line of enemies.', option: 'bolt' };
    return towers
      ? { text: 'They come through every gate. Build a second Bolt here.', spot: game.built[GUIDE_SPOTS.second] ? GUIDE_SPOTS.first : GUIDE_SPOTS.second }
      : { text: 'The arrows show where the horde will come from. Tap the glowing tower.', spot: GUIDE_SPOTS.first };
  }
  if (!count('plot') && price(game, 'mine') <= game.gold) {
    if (open === 'plot') return { text: 'Build a Mine. It pays gold after every wave.', option: 'mine' };
    return { text: 'Now your economy. Tap the glowing plot in town.', spot: GUIDE_SPOTS.mine };
  }
  if (!count('wall') && price(game, 'archers') <= game.gold) {
    if (open === 'wall') return { text: 'Post archers on this wall.', option: 'archers' };
    return { text: 'Walls hold the horde back while your towers fire. Tap the gate.', spot: GUIDE_SPOTS.gate };
  }
  return { text: 'You are ready. Sound the horn!', button: 'start' };
}

function updateGuide() {
  const now = hint();
  $('guide').hidden = !now;
  if (now) setText('hint', now.text);
  for (const id of ['start', 'smite']) $(id).classList.toggle('glow', now?.button === id);
  $('notes').className = $('menu').hidden ? '' : $('menu').className;
}

function drawHint() {
  const spot = hint()?.spot;
  if (spot === undefined) return;
  const { x, y } = SLOTS[spot];
  const beat = calm.matches ? 0 : Math.sin(clock * 6) * 1.6;
  ringAround(SLOTS[spot], 3 + beat, '#ffd23a');
  const top = y - 14 + beat;
  ink(ctx, shape([x - 2.4, top - 13], [x + 2.4, top - 13], [x + 2.4, top - 7], [x + 6, top - 7], [x, top], [x - 6, top - 7], [x - 2.4, top - 7]), '#ffd23a', 0.9);
}

// ---------- HUD and menus ----------

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const setText = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };

// A small picture for the menus, `r` game units from its middle to its edge.
function icon(size, r, paint) {
  const px = Math.round(size * Math.min(devicePixelRatio || 1, 3));
  const c = el('canvas', { width: px, height: px });
  Object.assign(c.style, { width: `${size}px`, height: `${size}px` });
  const g = c.getContext('2d');
  g.setTransform(px / r / 2, 0, 0, px / r / 2, px / 2, px / 2);
  paint(g);
  return c;
}
const signIcon = (name, size) => icon(size, 10.4, (g) => sign(g, name));
const enemyIcon = (type, size) => icon(size, 10.4, (g) => head(g, type));
/** An icon that steps back until nothing solid is cut off at the top. `down` is how far the picture stands below the middle. */
function tallIcon(size, r, down, paint) {
  for (let back = 0; ; back++) {
    const c = icon(size, r + back, (g) => { g.translate(0, down + back); paint(g); });
    if (back === 8 || !c.getContext('2d').getImageData(0, 0, c.width, 1).data.some((v, i) => i % 4 === 3 && v > 235)) return c;
  }
}
function kindIcon(kind, level, form, size = 40) {
  if (WEAPONS[kind]) return tallIcon(size, 19, 2.5, (g) => towerPicture(g, kind, level, form));
  if (TRAPS[kind]) return icon(size, KINDS[kind].radius + 1.5, (g) => TRAPS[form ?? kind](g, level));
  if (RELICS[kind]) return icon(40, 19, (g) => { g.translate(0, 6); RELICS[kind](g, true); });
  if (BUILDINGS[kind]) return tallIcon(size, 15.5, 4, (g) => BUILDINGS[form ?? kind](g, level));
  return icon(size, 9.4, (g) => { for (const [x, y] of [[-3.8, 5], [0.8, 7.8]]) { g.save(); g.translate(x, y); archer(g, level, form); g.restore(); } });
}
function manIcon(type, size) { // a soldier as he stands, cut out of the sheet
  return icon(size, 12, (g) => {
    const { sheet, cell, foot } = horde[type];
    const wide = 24 * Math.min(1.5, 1 / (0.62 + (cell / foot - 1)));
    g.drawImage(sheet, FRAMES.walk * cell, 0, cell, cell, -wide / 2, 11 - (foot / cell) * wide, wide, wide);
  });
}
const wallIcon = (level) => icon(40, 14, (g) => wallSection(g, { a: { x: -20, y: -6 }, b: { x: 20, y: 14 } }, level, false));

// The wave the preview shows: the coming one, or 0 when there is nothing to prepare for.
const nextWave = () => (game.phase === 'build' ? game.wave : earlyBonus(game) !== null ? game.wave + 1 : 0);
const hasNewEnemy = (wave) => {
  const met = new Set();
  for (let w = 1; w < wave; w++) for (const g of waveGroups(w)) met.add(g.type);
  return wave > 1 && waveGroups(wave).some((g) => !met.has(g.type));
};
const crowdName = ({ type, count }) => `${count} ${count > 1 ? ENEMIES[type].many : ENEMIES[type].name}`;

const tideAt = (wave) => (highTide(wave)
  ? { sign: 'high', name: 'High tide', info: 'Causeways under water', more: 'The sea covers the two causeways in the north, so they all come over the bridges in the west and east. Call this wave early, and the sea takes whoever is still on a causeway.' }
  : { sign: 'low', name: 'Low tide', info: 'Causeways lie dry', more: 'The two causeways in the north lie dry, so they come from every side.' });

const skullSign = (wave) => (wave >= opening
  ? { sign: 'open', name: 'Skull gate open', info: 'They come out of the skull', more: 'The skull of the giant is a gate now. It lies on your side of the rift, so whoever comes out of it is at your wall soon. Hell Kings do not fit through it.' }
  : { sign: 'shut', name: 'Skull gate asleep', info: `Opens with wave ${opening}`, more: `With wave ${opening} the skull of the giant opens and becomes a gate. It lies on your side of the rift, so have towers near it by then.` });
/** What is special about this map in a wave, if anything. */
const signAt = (wave) => (TIDAL.length ? tideAt(wave) : opening ? skullSign(wave) : low.length ? lavaSign(wave) : null);
const lavaSign = (wave) => {
  const next = Math.min(...[...rises].filter((w) => w > wave));
  const count = low.filter((s) => s.sinks === next).length;
  return next === Infinity ? { sign: 'high', name: 'The lava is up', info: 'It rises no more', more: 'The lava has all it wanted. Salamanders still swim through it, and when the Archfiend roars, devils climb out of every pool.' }
    : { sign: 'lava', name: `Lava: wave ${next}`, info: `It takes ${count} spots`, more: `When wave ${next} is next, the lava rises over ${count} tower spots by the road. They glow by then. Towers on them are lost, but you get back all the gold you spent on them.` };
};

let nextShown = 0;
let infoSeen = 0; // last wave whose enemy info was opened
let horde0 = 0; // how many the horde counted at its largest in this fight
function meter(id, now, full) {
  const bar = $(id);
  if (bar.getAttribute('aria-valuenow') === `${now}` && bar.getAttribute('aria-valuemax') === `${full}`) return;
  bar.setAttribute('aria-valuenow', now);
  bar.setAttribute('aria-valuemax', full);
  bar.firstChild.style.width = `${(now / full) * 100}%`;
  bar.lastChild.textContent = now;
}
function updateHud() {
  view.style.cursor = armed ? 'none' : ''; // the circle is a frame behind the arrow, and next to it that shows
  document.body.classList.toggle('won', game.phase === 'won');
  const fighting = game.phase === 'fight';
  setText('now', `${game.wave}`);
  setText('of', `/${LAST_WAVE}`);
  setText('gold', `${Math.floor(game.gold)}`);
  setText('income', `+${income(game).total} a wave`);
  meter('core', Math.ceil(game.coreHp), coreMax(game));
  const left = enemiesLeft(game);
  horde0 = fighting ? Math.max(horde0, left) : 0;
  meter('left', left, horde0 || 1);
  const early = earlyBonus(game);
  $('start').hidden = fighting && early === null; // nothing to call yet
  setText('call', early === null ? 'Sound the horn' : `Next wave now: +${early}`);
  setText('due', !fighting && hornIn < Infinity ? `By itself in ${Math.max(0, Math.ceil(hornIn))}` : '');
  for (const [id, n] of Object.entries(SPEEDS)) $(id).setAttribute('aria-pressed', speed === n);
  if (fighting) undos = [];
  $('undo').hidden = !undos.length;

  $('powers').hidden = !fighting;
  setText('mana', `${Math.floor(game.mana)}`);
  $('orb').style.setProperty('--full', `${(game.mana / manaMax(game)) * 100}%`);
  for (const id of Object.keys(POWERS)) {
    $(id).hidden = !canUse(game, id);
    const mana = manaCost(game, id);
    const price = $(id).querySelector('b');
    if (price.textContent !== `${mana}`) price.textContent = mana;
    $(id).disabled = !fighting || game.mana < mana || $(id).hidden;
    $(id).style.setProperty('--charge', `${Math.min(100, (game.mana / mana) * 100)}%`);
    $(id).setAttribute('aria-pressed', armed?.power === id);
  }
  if (armed?.power && $(armed.power).disabled) armed = null;

  const next = nextWave();
  if (next !== nextShown) {
    nextShown = next;
    const groups = next ? waveGroups(next) : [];
    $('next').hidden = !next;
    $('horde').hidden = Boolean(next);
    const note = next ? signAt(next) : null;
    $('next').ariaLabel = `Wave ${next}: ${note ? `${note.name}, ` : ''}${groups.map(crowdName).join(', ')}. Show enemy info`;
    const size = note && groups.length > 3 && innerWidth < 800 ? 20 : 26; // five signs only just fit on the smallest phones
    $('next').replaceChildren(...(note ? [signIcon(note.sign, size - 2)] : []), ...groups.map((g) => el('span', {}, enemyIcon(g.type, size), `${g.count}`)));
    if (selected === 'wave') select(next ? 'wave' : null);
  }
  $('next').classList.toggle('glow', next > infoSeen && hasNewEnemy(next));
  const { parts, cost, left: unpaid } = repairPlan(game);
  $('repair').hidden = !parts.length && !unpaid;
  $('repair').disabled = !parts.length;
  setText('mend', !parts.length ? 'Not enough gold' : unpaid ? `Repair ${parts.length} of ${parts.length + unpaid}: ${cost}` : `Repair all: ${cost}`);
  updateMenu();
  updateGuide();
}

const percent = (share) => `${Math.round(share * 100)}%`;
const nth = (n) => ({ 3: 'third', 5: 'fifth' }[n]);
function stats(kind, level, form, of = game) {
  const t = armsOf(of, { kind, level, form });
  const pack = `${t.men} dog${t.men > 1 ? 's' : ''}, ${t.dmg} damage a bite`;
  return {
    kennel: () => `${pack}. They hunt Scorpions, Shamans, Bonecallers and Raiders first`,
    pack: () => `${pack}, far from home`,
    warhound: () => `One huge hound, ${t.dmg} damage a bite, stops ${t.holds} at once`,
    beasts: () => `${t.men} men with a dog each, ${t.dmg} damage a blow. When one falls, his dog fights on in rage for ${t.rage} seconds: ${t.bite} a bite`,
    alchemist: () => `${t.dmg} damage to a group. For ${t.acid} seconds their armor counts for nothing`,
    mire: () => `${t.dmg} damage, no armor for ${t.acid} seconds, and a pool that eats ${t.pool} a second for ${t.lasts} seconds`,
    gilder: () => `${t.dmg} damage, no armor for ${t.acid} seconds. Whoever dies in that time pays ${percent(t.gilds)} more`,
    hook: () => `Drags the toughest devil in reach far back, ${t.dmg} damage. Hell Kings are too heavy`,
    chains: () => `Drags ${t.hooks} of them far back at once, ${t.dmg} damage each`,
    crusher: () => `Drags the toughest far back and crushes it: ${t.dmg} damage`,
    slinger: () => `Throws the toughest devil into the crowd: ${t.dmg} damage and ${percent(t.slings)} of its health to all it lands on`,
    mirror: () => `Its ray turns like the hand of a clock and burns all it touches, flyers too: ${t.dmg} damage`,
    twin: () => `${t.rays} rays turn around it, each burns for ${t.dmg}`,
    scorcher: () => `Its ray burns for ${t.dmg}, then ${t.burn} a second for 3 seconds`,
    fence: () => `The ray goes on, and walls of light run to ${t.lines} other towers in reach, over the most road. They burn whoever crosses: ${t.sears} a second, then ${t.burn} for 3 seconds`,
    witch: () => `Turns ${t.hexes > 1 ? `${t.hexes} devils` : 'a devil'} into a harmless piglet for ${t.pig} seconds. It loses ${percent(t.saps)} of its health and armor doesn't help it. Slows Hell Kings`,
    coven: () => `Turns ${t.hexes} devils at once into piglets for ${t.pig} seconds, and each loses ${percent(t.saps)} of its health`,
    swine: () => `Turns ${t.hexes} devils into piglets, and each loses ${percent(t.saps)} of its health. Dead piglets pay ${percent(t.fattens)} more`,
    blade: () => `Its blade jumps from devil to devil, up to ${t.bounces}, ${t.dmg} damage each`,
    ricochet: () => `Its blade jumps through ${t.bounces} of them, ${t.dmg} damage each`,
    grinder: () => `${t.dmg} damage to ${t.bounces}. The blade stays and spins on the road: ${t.saw} a second for ${t.lasts} seconds`,
    bramble: () => `Thorns grow over the road: they hold for ${t.hold} seconds, slow ${percent(t.slow)} and cost ${t.dmg} a second`,
    thicket: () => `A wide thicket holds for ${t.hold} seconds, slows ${percent(t.slow)} and costs ${t.dmg} a second`,
    balm: () => `Thorns that cost ${t.dmg} a second. Soldiers in reach heal ${percent(t.balm)} a second`,
    piper: () => `Every ${t.every} seconds up to ${t.lures} devils follow the tune over the nearest edge, or back where they came from. Towers in reach shoot ${percent(t.haste)} faster`,
    bolt: () => `${t.dmg} damage to ${t.pierce} in a line`,
    storm: () => `${t.fan} bolts at once, ${t.dmg} damage to ${t.pierce} each`,
    impaler: () => `${t.dmg}${t.share ? ` + ${percent(t.share)} of full health` : ''} damage to ${t.pierce} in a line, ignores armor`,
    cannon: () => `${t.dmg} damage to a crowd`,
    quake: () => `${t.dmg} damage to a big crowd, stuns ${t.stun} seconds`,
    hellfire: () => `${t.dmg} damage, then burning ground: ${t.fire} a second for ${t.lasts} seconds`,
    frost: () => `${percent(t.slow)} slower, ${t.dmg} damage`,
    blizzard: () => `All in reach ${percent(t.slow)} slower, ${t.dmg * t.rate} damage a second${t.hold ? `, frozen ${t.hold} of every ${t.every / t.rate} seconds` : ''}`,
    shatter: () => `${percent(t.slow)} slower, take ${percent(t.brittle - 1)} more damage from everything${t.burst ? ', burst when they die' : ''}`,
    gale: () => `Blows ${t.catches} back, over edges too`,
    tempest: () => `Blows ${t.catches} far back, Brutes too`,
    whirl: () => `Drags a crowd together, ${t.dmg} damage a second`,
    beam: () => `${t.dmg} a second on the biggest, soon ${t.dmg * t.most}`,
    prism: () => `${t.rays} beams, each soon ${t.dmg * t.most} a second`,
    eater: () => `Soon ${t.dmg * t.most} a second, +${percent(t.feeds)} per kill${t.keeps ? ', stays hot' : ''}`,
    barracks: () => `${t.men} soldiers block the road, ${t.dmg} damage a blow`,
    shields: () => `${t.men} soldiers, each stops ${t.holds} and takes ${percent(t.armor)} less damage`,
    hunters: () => `${t.men} hunters, ${t.dmg} damage a blow, biggest first`,
    crossbow: () => `${t.men} men who hold the road and shoot a bolt a second, ${t.arrow} damage, at flyers too`,
    drum: () => `Towers in reach shoot ${percent(t.haste)} faster. Drums don't add up`,
    march: () => `Towers in reach shoot ${percent(t.haste)} faster`,
    dread: () => `Towers in reach shoot ${percent(t.haste)} faster, and devils walk ${percent(t.slow)} slower`,
    infirmary: () => `Soldiers heal ${percent(t.cures)} a second, the fallen return ${percent(t.swift)} sooner`,
    academy: () => `Soldiers hit ${percent(t.valor)} harder, heal ${percent(t.cures)} a second, return ${percent(t.swift)} sooner`,
    sanctum: () => `The core heals ${t.soothes} after each wave. Soldiers heal ${percent(t.cures)} a second`,
    bone: () => `${t.dmg} damage. Every ${t.per} dead raise a skeleton, up to ${t.most}`,
    colossus: () => `${t.dmg} damage. Every ${t.per} dead raise a giant of bones, up to ${t.most}`,
    plague: () => `${t.dmg} damage, up to ${t.most} skeletons that burst for ${t.pops}`,
    archers: () => `${t.arrows} arrows a volley, ${t.dmg} damage each`,
    marksmen: () => `${t.arrows} arrows, ${t.dmg} damage, ignore armor${t.finish ? `, kill anyone left under ${percent(t.finish)} health` : ''}`,
    torch: () => `${t.arrows} arrows, ${t.dmg} damage, then ${t.burn} a second for 3 seconds${t.catching ? ', fire spreads from the dead' : ''}`,
    tar: () => `Slows ${percent(t.drag)}`,
    pitch: () => `Slows ${percent(t.drag)} and burns for ${t.burn} a second`,
    grasp: () => `Slows ${percent(t.drag)}, holds each for ${t.hold} seconds`,
    spikes: () => `Swallows ${t.room} a wave, Brutes fill it fast`,
    maw: () => `Swallows ${t.room}, and ${t.eats} more every second`,
    grave: () => `Swallows ${t.room} of any size, cuts Hell Kings by ${percent(t.wound)}`,
    mine: () => `+${t.pay} gold each wave`,
    vein: () => `+${t.pay} gold each wave`,
    well: () => `+${t.pay} gold each wave, +${t.mana} mana a second in fights`,
    treasury: () => `${percent(t.interest)} interest, up to ${t.cap}`,
    vault: () => `${percent(t.interest)} interest, up to ${t.cap}`,
    bounty: () => `${percent(t.interest)} interest, up to ${t.cap}. Kills pay ${percent(t.bounty)} more`,
    market: () => `+${t.pay} gold, next plots earn ${percent(t.share)} more`,
    bazaar: () => `+${t.pay} gold, next plots earn ${percent(t.share)} more`,
    trader: () => `+${t.pay} gold, next plots ${percent(t.share)} more, ${t.buys} per unused mana`,
    mason: () => `Mends walls by ${t.mends} a second`,
    raiser: () => `Mends ${t.mends} a second, rebuilds fallen walls`,
    thorn: () => `Mends ${t.mends}, each blow costs them ${t.thorns}`,
    camp: () => `+${t.pay} gold each wave`,
    keep: () => `+${t.pay} gold, ${t.arrows} arrows a volley, ${t.dmg} damage each`,
    reaper: () => `+${t.pay} gold, kills in reach pay ${t.tithe} more`,
    shrine: () => `Lightning jumps through ${t.chain} of them, ${t.dmg} damage each. Hits flyers too`,
    nest: () => `Breathes fire in a long line: ${t.dmg} damage, then ${t.fire} a second for ${t.lasts} seconds. Hits flyers too`,
    cave: () => `One giant stops ${t.holds} at once, ${t.dmg} damage a blow. Comes back ${t.back} seconds after he falls`,
    light: () => `Its beam dazzles a whole line of them. For 3 seconds they take ${percent(t.brittle - 1)} more damage from everything`,
    ship: () => `Fires ${t.guns} guns at once at the horde around the town, ${t.dmg} damage each. Can't hit flyers`,
    chapel: () => `Its bell hits everyone in reach for ${t.dmg}, flyers too, and stops them for a moment. The dead fall apart, and none it kills can be raised`,
    mangonel: () => `Throws a boulder at the toughest devil in a very wide reach: ${t.dmg} damage to it and all around it. Can't hit flyers`,
    caravan: () => `Brings ${t.fare} gold each time it reaches the other town. It stops while devils are near, so keep the road clear`,
    tomb: () => `${t.riders} ghost riders charge through the horde, ${t.dmg} damage to each they ride down. Flyers too`,
    griffin: () => `Dives on the thickest crowd in a wide reach: ${t.dmg} damage to everyone there. Hits flyers too`,
    sluice: () => `When its road is crowded, it lets lava down it: ${t.pours} damage a second for ${t.lasts} seconds. Can't hit flyers`,
    lodge: () => `${t.men} rangers hold the road. Each shoots an arrow a second, ${t.arrow} damage, at flyers too`,
    forge: () => `Towers and archers cost ${percent(t.discount)} less`,
    guild: () => `Towers and archers cost ${percent(t.discount)} less`,
    runes: () => `Towers and archers ${percent(t.discount)} cheaper. After every spell all your towers and soldiers hit ${percent(t.runs)} harder for ${t.holds} seconds`,
    bets: () => `Bets on the wave: ${percent(t.interest)} interest, up to ${t.cap}, times ${t.bets} if no wall fell and nothing in town was hit. Otherwise nothing at all`,
    school: () => `Spells cost ${percent(t.thrift)} less mana and hit ${percent(t.might)} harder`,
    frugal: () => `Spells cost ${percent(t.thrift)} less mana and hit ${percent(t.might)} harder`,
    echo: () => `Every spell strikes a second time at ${percent(t.echoes)} strength. Spells cost ${percent(t.thrift)} less and hit ${percent(t.might)} harder`,
    lookout: () => `Towers and archers reach ${percent(t.sight)} further`,
    eagle: () => `Towers and archers reach ${percent(t.sight)} further`,
    marker: () => `The strongest devil on the field takes ${percent(t.marks)} more damage from everything. Towers reach ${percent(t.sight)} further`,
    alarm: () => `When a wall falls, all towers shoot twice as fast for ${Math.round(t.rings)} seconds. Towers reach ${percent(t.sight)} further`,
    trapper: () => `Tar slows and pits hold ${percent(t.snares)} more`,
    crew: () => `Clears ${t.clears} devils a second out of every pit during a fight. Traps work ${percent(t.snares)} better`,
    powder: () => `Every trap blows up under them: ${t.blows} damage all around, every ${t.every} seconds. Traps work ${percent(t.snares)} better`,
    siege: () => `Every ${nth(t.every)} shot of a tower hits ${t.big} times as hard. Rays and beams have no shots`,
    battery: () => `Every ${nth(t.every)} shot of a tower hits ${t.big} times as hard`,
    thunderer: () => `Every ${nth(t.every)} shot of a tower hits ${t.big} times as hard, and what bolts and shells hit is stunned for ${t.jolts} seconds`,
    temple: () => `The dead leave ${percent(t.reaps)} more souls for the tech tree`,
    altar: () => `The dead leave ${percent(t.reaps)} more souls for the tech tree`,
    spring: () => `Every dead devil gives ${t.sips} mana. The dead leave ${percent(t.reaps)} more souls`,
    stable: () => `Every ${t.every} seconds a dragon burns the fullest stretch of road for ${t.lasts} seconds`,
    wing: () => `Every ${t.every} seconds ${t.riders} dragons burn the fullest stretches of road for ${t.lasts} seconds`,
    cinder: () => `Every ${t.every} seconds a dragon burns the fullest stretch of road, and it goes on burning for ${t.lasts} seconds`,
    tavern: () => `${t.brawlers} brawlers fight at the gates, ${t.dmg} damage a blow. Whoever falls is back for the next wave`,
    feast: () => `${t.brawlers} brawlers fight at the gates, ${t.dmg} damage a blow. Whoever falls is back for the next wave`,
    heroes: () => `A hero fights for you and is back for every wave. You choose which of the three sits at the table`,
    fallen: () => `Up to ${t.recalls} of your people who fell come back as ghosts when the next wave starts. ${t.brawlers} brawlers fight at the gates`,
    war: () => `Towers and archers ${percent(t.discount)} cheaper, ${percent(t.edge)} more damage`,
  }[form ?? kind]();
}
const GOOD_AT = { // a few words each: they have to fit on a card
  kennel: 'Hunts helpers', pack: 'Hunts in a pack', warhound: 'One huge dog', beasts: 'Men with dogs',
  alchemist: 'Eats armor', mire: 'Acid on the road', gilder: 'Gold from the dead', hook: 'Drags one back', chains: 'Drags many back', crusher: 'Crushes the biggest', slinger: 'Throws devils',
  mirror: 'Burns all around', twin: 'More rays', scorcher: 'Sets them on fire', fence: 'Wall of light', witch: 'Makes piglets', coven: 'A herd of piglets', swine: 'Pigs of gold', piper: 'Leads them astray',
  blade: 'Jumps around', ricochet: 'Cuts a whole crowd', grinder: 'Blades that stay', bramble: 'Holds with thorns', thicket: 'A wide thicket', balm: 'Heals soldiers',
  bolt: 'Hits a line', cannon: 'Hits a crowd', frost: 'Slows them', gale: 'Blows back', beam: 'Melts one', barracks: 'Holds a road', bone: 'Raises dead',
  archers: 'Arrows from above', tar: 'Slows them', spikes: 'Swallows', mine: 'Steady gold', treasury: 'Pays interest', market: 'Lifts plots', mason: 'Mends walls', forge: 'Cuts prices', camp: 'Gold every wave',
  storm: 'Against swarms', impaler: 'Against the big ones', quake: 'Stops a rush', hellfire: 'Holds a road',
  blizzard: 'Holds an area', shatter: 'Helps other towers', marksmen: 'Against the toughest', torch: 'Against swarms',
  shields: 'Holds firm', hunters: 'Big game', colossus: 'Against Brutes', plague: 'Against swarms',
  tempest: 'Clears a bridge', whirl: 'Bunches them up', prism: 'Against many Brutes', eater: 'Against Hell Kings',
  crossbow: 'Holds and shoots', drum: 'Faster towers', march: 'Even faster', dread: 'Slows the horde', infirmary: 'Heals soldiers', academy: 'Stronger soldiers', sanctum: 'Heals the core',
  shrine: 'Lightning that jumps', nest: 'Fire in a long line', cave: 'Blocks a whole road', lodge: 'Archers on the road', light: 'Weakens a line', ship: 'Far-off guns', chapel: 'Breaks the dead', tomb: 'Ghosts that charge', mangonel: 'Against giants', griffin: 'Dives on crowds', sluice: 'Lava on a road', caravan: 'Gold from the road',
  keep: 'Holds its ground', reaper: 'For killing grounds', bazaar: 'Rich neighbors', trader: 'For misers', raiser: 'Never stays down', thorn: 'Walls that bite',
  pitch: 'Against swarms', grasp: 'Stops a rush', maw: 'Against swarms', grave: 'Against giants',
  vein: 'Steady gold', well: 'More powers', bets: 'All or nothing', runes: 'Spells rouse towers', school: 'Better spells', frugal: 'Cheap spells', echo: 'Spells hit twice', lookout: 'More range', eagle: 'Longest reach', marker: 'Marks the strongest', alarm: 'When a wall falls',
  trapper: 'Better traps', crew: 'Empties the pits', powder: 'Traps that explode', siege: 'Big fifth shots', battery: 'Big third shots', thunderer: 'Big shots stun', temple: 'More souls', altar: 'Many more souls', spring: 'Mana from the dead',
  stable: 'Road fire', wing: 'Burns two roads', cinder: 'Fire that stays', tavern: 'Brawlers', feast: 'A crowd at gates', heroes: 'One of 3 heroes', fallen: 'Ghosts of the fallen', vault: 'For savers', bounty: 'For big waves', guild: 'Cheaper to build', war: 'More punch',
};
// What the next level brings: one upgrade, or the two forms to choose from.
function upgradesOf(slot, b) {
  const forms = b.level === FORM_LEVEL - 1 ? KINDS[b.kind].forms : null;
  const option = (form, name, info, more = info) => ({
    name, info, more, cost: price(game, b.kind, b.level, form), works: { kind: b.kind, level: b.level + 1, form }, choice: Boolean(forms), picture: () => kindIcon(b.kind, b.level + 1, form), act: () => upgrade(game, slot, form),
  });
  if (forms) return Object.entries(forms).filter(([form]) => isKnown(game, form)).map(([form, f]) => option(form, f.name, GOOD_AT[form], stats(b.kind, FORM_LEVEL, form)));
  if (price(game, b.kind, b.level, b.form) === null) return [];
  return [option(b.form, b.form ? `Master ${KINDS[b.kind].forms[b.form].name}` : 'Upgrade', stats(b.kind, b.level + 1, b.form))];
}
const HERO_TALE = {
  slayer: 'Runs past all the others to duel the toughest devil on the road, Hell Kings too',
  maiden: 'Holds twenty devils at once behind her shield, so your towers have more time',
  drunkard: 'Slow, but every swing of his barrel throws a whole crowd back, over an edge if there is one',
};
const titleOf = (b) => (b.form ? KINDS[b.kind].forms[b.form].name : KINDS[b.kind].name);
// Levels as diamonds; the golden ones are the forms.
const pips = (level, count) => el('span', { className: 'pips', role: 'img', ariaLabel: `Level ${level} of ${count}` }, ...Array.from({ length: count }, (_, i) => el('i', { className: `${i < level ? 'on' : ''}${i >= FORM_LEVEL - 1 ? ' top' : ''}` })));

const closeButton = () => el('button', { ariaLabel: 'Close menu', onclick: () => select(null) }, signIcon('cross', 20));

function drawWaveInfo(menu) {
  const wave = nextWave();
  if (menuShown === `wave ${wave}`) return;
  menuShown = `wave ${wave}`;
  shownOptions = [...(signAt(wave) ? [signAt(wave)] : []), ...waveGroups(wave).map((g) => ({ type: g.type, name: crowdName(g), info: `${enemyHp(g.type, wave, game.hard)} health. ${ENEMIES[g.type].brief}`, more: ENEMIES[g.type].blurb }))];
  menu.className = 'right';
  menu.style.maxWidth = '';
  menu.replaceChildren(
    el('header', {}, `Wave ${wave}`, closeButton()),
    ...shownOptions.map((o) => el('div', { className: 'enemy', tabIndex: 0, ariaLabel: `${o.name}. ${o.info}. ${o.more}`, onfocus: () => point(o.name), onblur: () => point(null), onmouseenter: () => point(o.name), onmouseleave: () => point(null) },
      o.sign ? signIcon(o.sign, 34) : enemyIcon(o.type, 40),
      el('span', {}, o.name, el('small', { textContent: o.info })))),
  );
}

function wallOptions(section) {
  const w = game.walls[section];
  const cost = wallPrice(game, section);
  if (cost === null) return [];
  return [{ name: WALL.names[w.level], info: w.hp ? `${wallMax(game, w.level + 1)} health` : 'Repair this section first', cost, locked: !w.hp, picture: () => wallIcon(w.level + 1), act: () => upgradeWall(game, section) }];
}

// The cards say little; the rest is in a tooltip next to the menu. A mouse only has to point at a card. A finger cannot point,
// so its first tap on a card opens the tooltip and a second one buys, like in Kingdom Rush.
let about = null; // the option the tooltip is about
let picked = null; // the option a finger tapped once
let touched = false;
let tipShown = '';
function showTip(options = []) {
  const o = options.find((x) => x.name === about);
  const tip = $('tip');
  const foot = !o ? '' : o.cost > game.gold ? 'Not enough gold' : picked === o.name && !o.locked ? (touched ? 'Tap again to confirm' : 'Press X again to sell') : '';
  const now = o ? JSON.stringify([selected, o.name, o.more ?? o.info, foot, menuShown]) : '';
  if (now === tipShown) return;
  tipShown = now;
  tip.hidden = !o;
  $('menu').querySelectorAll('.option').forEach((card, i) => card.classList.toggle('picked', Boolean(picked) && options[i]?.name === picked));
  if (!o) return;
  tip.replaceChildren(el('b', { textContent: o.name }), el('p', { textContent: o.more ?? o.info }), ...(foot ? [el('small', { textContent: foot })] : []));
  const menu = $('menu').getBoundingClientRect();
  const card = $('menu').querySelectorAll('.option, .enemy')[options.indexOf(o)].getBoundingClientRect();
  const spot = selected === 'core' ? heart : SLOTS[selected] ?? { y: -999 }; // the wave info belongs to no spot
  const free = menu.left > innerWidth - menu.right ? [8, menu.left - 6] : [menu.right + 6, innerWidth - 8]; // the wider side
  tip.style.maxWidth = `${free[1] - free[0]}px`;
  tip.style.left = `${free[0] === 8 ? free[1] - tip.offsetWidth : free[0]}px`;
  const [high, y] = [tip.offsetHeight, onScreen(spot).y];
  let top = Math.max(menu.top, Math.min(innerHeight - high - 8, (card.top + card.bottom - high) / 2));
  if (Math.abs(top + high / 2 - y) < high / 2 + 26) top = y + 26 + high < innerHeight - 8 ? y + 26 : y - 26 - high; // stays off the spot
  tip.style.top = `${top}px`;
}

let menuShown = '';
function updateMenu() {
  const menu = $('menu');
  if (selected === null) showTip();
  if (selected === null) {
    if (menu.contains(document.activeElement)) view.focus();
    menu.hidden = true;
    menuShown = '';
    return;
  }
  menu.hidden = false;
  if (selected === 'wave') {
    drawWaveInfo(menu);
    showTip(shownOptions);
    return;
  }
  const spot = selected === 'core' ? heart : SLOTS[selected];
  const b = game.built[selected];
  const doom = spot.sinks < Infinity ? `The lava takes this spot when wave ${spot.sinks} is next. You get back all you spent on it` : '';
  const options = [];
  let title = 'The core';
  let levels = null;
  let note = `${Math.ceil(game.coreHp)}/${coreMax(game)} health. ${CORES[1] ? 'Both towns live on this one heart: a blow to either core hurts it' : 'It strikes intruders nearby'}. If it falls, you lose.`;

  if (spot.place === 'wall') {
    const w = game.walls[spot.section];
    title = w.hp ? WALL.names[w.level - 1] : 'Breached wall';
    levels = [w.level, WALL.hp.length];
    note = `${Math.ceil(w.hp)}/${wallMax(game, w.level)} health`;
    options.push(...wallOptions(spot.section));
  } else if (selected !== 'core') {
    title = { tower: 'Build a tower', trap: 'Dig a trap', plot: 'Build economy', claim: 'Claim this gold' }[spot.place] ?? KINDS[spot.place].name;
    note = spot.place === 'claim' ? 'Outside the wall. Hounds and Raiders attack it, so guard it with towers.' : RELICS[spot.place] ? 'Only on this map. You pay once, and it needs no upgrades.' : '';
  }
  if (selected !== 'core' && !b) {
    for (const [kind, def] of Object.entries(KINDS)) {
      if (def.place !== spot.place || !canUse(game, kind)) continue;
      options.push({ kind, name: def.offer ?? def.name, info: GOOD_AT[kind], more: stats(kind, 1), cost: price(game, kind), works: { kind, level: 1 }, picture: () => kindIcon(kind, 1), act: () => build(game, selected, kind) });
    }
  } else if (b) {
    const own = titleOf(b);
    const once = RELICS[b.kind]; // no levels to show
    if (spot.place === 'wall') note += `. ${own} level ${b.level}: ${stats(b.kind, b.level, b.form)}`;
    else [title, levels, note] = [own, once ? null : [b.level, FORM_LEVEL + 1], stats(b.kind, b.level, b.form) + (gear(b).fame ? `. Now here: ${HEROES[b.hero].name}` : '') + (b.hp ? `. ${Math.ceil(b.hp)}/${maxHp(b)} health` : '')];
    const next = upgradesOf(selected, b);
    if (next[0]?.choice) note = next[1] ? 'Choose one, for good:' : 'It takes this form for good:';
    else if (!next.length && b.level === FORM_LEVEL - 1) note += '. Its next forms wait in the tech tree';
    options.push(...next);
    if (gear(b).fame) for (const [who, h] of Object.entries(HEROES)) if (who !== b.hero) options.push({ name: h.name, info: h.short, more: `${HERO_TALE[who]}${game.phase === 'fight' ? '. Comes for the next wave' : ''}`, cost: 0, picture: () => manIcon(who, 40), act: () => invite(game, selected, who) });
    if (b.post) options.push({ name: b.kind === 'cave' ? 'Move the giant' : b.kind === 'lodge' ? 'Move the rangers' : 'Move soldiers', info: 'Tap a place', more: 'Then tap the place to hold', cost: 0, picture: () => signIcon('flag', 34), act: () => aimSquad(selected) });
  }
  if (doom) note = note ? `${note}. ${doom}` : `${doom}.`;
  const what = spot.place === 'wall' ? `wall${spot.section}` : selected;
  const fix = game.phase === 'build' && repairCost(game, what);
  if (fix) options.push({ name: 'Repair', info: 'Back to full health', cost: fix, picture: () => signIcon('hammer', 34), act: () => repair(game, what) });
  if (b) options.push({ name: spot.place === 'wall' ? 'Dismiss archers' : b.kind === 'cave' ? 'Dismiss the giant' : b.kind === 'lodge' ? 'Dismiss the rangers' : b.kind === 'ship' ? 'Dismiss the corsairs' : b.kind === 'tomb' ? 'Dismiss the knights' : b.kind === 'caravan' ? 'Dismiss the caravan' : b.kind === 'griffin' ? 'Free the griffin' : 'Sell', info: 'Frees spot', more: 'Frees this spot', cost: -sellValue(b), sound: 'sell', picture: () => signIcon('coin', 30), act: () => sell(game, selected) });

  shownOptions = options;
  const wanted = hint()?.option;
  const many = options.length > 3;
  const amount = (o) => (o.cost < 0 ? `+${-o.cost}` : `${o.cost}`);
  // Numbers that tick during a fight are changed in place: a rebuilt menu would swallow the tap on it.
  const shown = JSON.stringify([selected, title, levels, Boolean(note), wanted, options.map((o) => [o.name, o.info, usable(o)])]);
  if (shown === menuShown) {
    if (note && menu.querySelector('p').textContent !== note) menu.querySelector('p').textContent = note;
    const priced = options.filter((o) => o.cost);
    menu.querySelectorAll('.price b').forEach((b, i) => { if (b.textContent !== amount(priced[i])) b.textContent = amount(priced[i]); });
    showTip(options);
    return;
  }
  const refocus = menu.contains(document.activeElement);
  menuShown = shown;
  const at = onScreen(spot).x;
  const onLeft = at < innerWidth / 2;
  menu.className = `${onLeft ? 'right' : 'left'}${many ? ' many' : ''}`;
  menu.style.maxWidth = `${Math.max(320, (onLeft ? innerWidth - at : at) - 28)}px`; // stays clear of the spot
  menu.replaceChildren(
    el('header', {}, title, ...(levels ? [pips(...levels)] : []), closeButton()),
    ...(note ? [el('p', { textContent: note })] : []),
    ...options.map((o) => el('button', { className: `option${o.kind && o.kind === wanted ? ' glow' : ''}${o.choice ? ' choice' : ''}${o.cost < 0 ? ' sells' : ''}`, ariaDisabled: `${!usable(o)}`, ariaLabel: `${o.name}. ${o.more ?? o.info}. ${o.cost ? `${amount(o)} gold` : ''}`,
      onclick: () => tapOption(o, usable(o)), onmouseenter: () => { if (!touched) point(o.name); }, onmouseleave: () => { if (!touched) point(null); }, onfocus: () => { if (!touched) point(o.name); }, onblur: () => { if (!touched) point(null); } },
      o.picture(),
      ...(many ? [el('span', { textContent: o.name }), el('small', { textContent: o.info })] : [el('span', {}, o.name, el('small', { textContent: o.info }))]),
      ...(o.cost ? [el('span', { className: 'price' }, signIcon('coin', 17), el('b', { textContent: amount(o) }))] : []))),
  );
  if (refocus) focusMenu();
  showTip(options);
}
let shownOptions = [];
const usable = (o) => !o.locked && o.cost <= game.gold;
function point(name) {
  about = name;
  showTip(shownOptions);
}
function tapOption(option, usable) {
  if (touched && option.cost && picked !== option.name) {
    picked = usable ? option.name : null;
    return point(option.name);
  }
  if (usable) choose(option);
}
$('menu').addEventListener('pointerdown', (event) => { touched = event.pointerType !== 'mouse'; }, { capture: true });
$('menu').addEventListener('pointermove', (event) => { touched = event.pointerType !== 'mouse'; }, { capture: true });
addEventListener('keydown', () => { touched = false; }, { capture: true });

// Never lands on Sell by itself: the next key press would sell.
const focusMenu = () => ($('menu').querySelector('.option[aria-disabled=false]:not(.sells)') ?? $('menu').querySelector('button')).focus();

function choose(option) {
  about = picked = null;
  const [slot, was] = [selected, game.built[selected] && { ...game.built[selected] }];
  if (!change(option.act)) return;
  if (SLOTS[slot]) showWork(slot, was);
  sound(option.sound ?? 'build');
  if (guiding) select(null); // the open menu would cover the next spot
  updateHud();
}

function select(slot) {
  selected = slot;
  about = picked = null;
  if (slot !== null) armed = null;
  updateMenu();
}

let toastTimer;
function toast(text, more) {
  $('toast').replaceChildren(text, el('small', { textContent: more }));
  $('toast').hidden = true;
  void $('toast').offsetWidth; // so that it drops in again
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500);
}

function cover(title, content, buttons) {
  covered = true;
  armed = null;
  select(null);
  $('logo').hidden = true;
  $('land').inert = true; // it may lie under this
  $('cover').hidden = false;
  $('cover').classList.toggle('logo', title === 'HellHorde');
  $('cover').replaceChildren(
    el('h1', { textContent: title }),
    ...content,
    el('div', {}, ...buttons.map(([textContent, onclick], i) => el('button', { textContent, onclick, className: i ? '' : 'primary' }))),
  );
  $('cover').querySelector('button').focus();
}
const line = (textContent) => el('p', { textContent });
const tally = (facts) => el('dl', {}, ...Object.entries(facts).map(([name, n]) => el('div', { className: 'plaque' }, el('dt', { textContent: name }), el('dd', { textContent: n }))));

function uncover() {
  covered = false;
  $('cover').hidden = true;
  view.focus();
}

function newRun(hard = false) {
  game = createGame(Date.now(), { tech: techOf(progress), hard, kit: Object.values(progress.kit).flat() });
  freshField();
  save();
  uncover();
}
function freshField() {
  [puffs, bits, rings, arrows, flashes, ice, words, riders] = [[], [], [], [], [], [], [], []];
  stains.width = stains.width; // wipes it
  marks = []; booms = []; wrecks = []; sprouts = []; ghosts = []; lances = [];
  infoSeen = 0;
  undos = [];
  hornIn = Infinity;
  battling = true;
  look({ ...eye, z: 1 });
  [moment, met, people, dawn, lastFall] = [null, new Set(), [], 0, CORES[0]];
  $('herald').hidden = true;
}
const again = () => newRun(game.hard);

const HOW_TO = [
  [() => enemyIcon('imp', 36), 'The horde crosses the rift where your towers cover it least. The arrows show its plan. Tap the coming wave to see what stops it.'],
  [() => wallIcon(2), 'Walls hold it back. Thicken them, post archers on them and dig traps on the roads. Once inside, the horde goes for your buildings, then the core.'],
  [() => kindIcon('barracks', 2), 'A Barracks sends soldiers to hold the road. Tap it to move them. Every map also has a ruin to restore and a helper to hire: look for the signs.'],
  [() => kindIcon('mine', 3), 'Your town pays after every wave. Gold camps outside the wall pay most, but Hounds and Raiders attack them.'],
  [() => kindIcon('bolt', 4, 'storm'), 'After level 3, what you build takes one of its forms, for good. You open them in the tech tree.'],
  [() => kindIcon('lookout', 2), 'Pinch or turn the mouse wheel to zoom in and out. Drag to look around while you are near.'],
  [() => icon(36, 10.4, (g) => powerIcon(g, 'smite')), 'Spend mana on spells. Slain devils leave souls, won or lost: spend them in the tech tree on new spells, towers and more.'],
];
const howTo = (back) => cover('How to play', [el('ul', {}, ...HOW_TO.map(([picture, text]) => el('li', {}, picture(), text)))], [['Back', back]]);
const confirmNew = (back, wave = game.wave, start = again) => cover('Start over?', [line(`Your town and your progress to wave ${wave} will be gone.`)], [['Keep this run', back], ['Start over', start]]);

function fullscreenButton() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return [];
  return [['Full screen', async () => {
    try {
      await document.documentElement.requestFullscreen();
      await screen.orientation.lock('landscape');
    } catch { /* desktop browsers can't lock rotation */ }
  }]];
}

function soundButton() {
  const label = () => `Sound: ${isMuted() ? 'off' : 'on'}`;
  return [label(), (event) => {
    toggleMute();
    event.currentTarget.textContent = label();
    sound('build');
  }];
}
/** A flag to press for every color the kingdom can wear. */
function kingdomRow() {
  const row = el('div', { className: 'kingdom', role: 'group', ariaLabel: 'Kingdom color' }, el('h2', { textContent: 'Kingdom color' }), ...Object.entries(KINGDOMS).map(([id, { name }]) => el('button', {
    ariaPressed: `${id === kingdom}`,
    onclick: (event) => {
      dress(id);
      dressMen();
      paintAnew();
      land.repaint();
      for (const b of row.querySelectorAll('button')) b.ariaPressed = `${b === event.currentTarget}`;
      sound('build');
    },
  }, icon(30, 10.4, (g) => { ink(g, shape([-7.6, -9.6], [-5.4, -9.6], [-5.4, 9.8], [-7.6, 9.8]), '#c08a50', 0.8); ink(g, shape([-5, -9], [8.6, -9], [5.4, -3.4], [8.6, 2.2], [-5, 2.2]), worn('#4b8cf2', id), 0.8); }), name)));
  return row;
}
function autoButton() {
  const label = () => `Auto-start: ${auto ? 'on' : 'off'}`;
  return [label(), (event) => {
    auto = !auto;
    hornIn = auto && game.phase === 'build' && game.wave > 1 ? BREAK : Infinity;
    try { localStorage.setItem(AUTO_KEY, auto ? '1' : '0'); } catch { /* until the page closes */ }
    event.currentTarget.textContent = label();
  }];
}
function musicButton() {
  const label = () => `Music: ${hasMusic() ? 'on' : 'off'}`;
  return [label(), (event) => { toggleMusic(); event.currentTarget.textContent = label(); }];
}

// Every battle map is a page of its own, so another one is a fresh start of the page that goes straight into the battle.
const GO_KEY = 'hellhorde-go';
let battling = false; // not on the big map
function enter(id, how) {
  if (id === MAP.id) return begin(how);
  try { sessionStorage.setItem(GO_KEY, how); } catch { /* the big map comes up first */ }
  location.search = `?map=${id}`;
}
function begin(how) { // 'new', 'hard', 'now' to go on where it was left, or 'saved' for the start of that wave
  land.close();
  const now = how === 'now' && loadNow();
  const run = now || ((how === 'now' || how === 'saved') && loadSave());
  if (!run) return newRun(how === 'hard');
  if (!now) forgetNow();
  game = run;
  kept = (now ? loadSave() : run)?.wave ?? 1;
  freshField();
  uncover();
  if (now) pause();
}
// A closed page or a phone that puts the game away keeps the battle as it is. After a refresh it is back at once, on a new visit its flag has it.
function keepNow() {
  if (!battling || game.phase !== 'fight') return;
  try { store(NOW_KEY, freeze(game)); } catch { /* storage blocked or full: the start of the wave has to do */ }
}
function loadNow() {
  try {
    const run = thaw(localStorage.getItem(NOW_KEY));
    return run.built.length === SLOTS.length && run.walls.length === SECTIONS.length ? { ...createGame(), ...run } : null; // fills in what an older version did not have
  } catch { return null; }
}
function forgetNow() {
  try { localStorage.removeItem(NOW_KEY); sessionStorage.removeItem(GO_KEY); } catch { /* storage blocked: there is none */ }
}
addEventListener('pagehide', () => {
  keepNow();
  if (!battling) return; // on the way to another battle
  try {
    if (game.phase === 'build' || game.phase === 'fight') sessionStorage.setItem(GO_KEY, 'now');
    else sessionStorage.removeItem(GO_KEY);
  } catch { /* storage blocked: the big map comes up first */ }
});
// The picture and the words for a node of the tech tree.
function nodePicture(n, size) {
  if (n.kind) return kindIcon(n.kind, n.form ? FORM_LEVEL : 1, n.form, size);
  if (n.also) return icon(size, 10.4, (g) => { for (const [power, x, y] of [[n.also, 3.6, 3.6], [n.power, -2.6, -2.6]]) { g.save(); g.translate(x, y); g.scale(0.7, 0.7); powerIcon(g, power); g.restore(); } }); // the two spells it takes
  return n.sign ? signIcon(n.sign, size) : icon(size, 10.4, (g) => powerIcon(g, n.power));
}
const nodeText = (n) => `${GOOD_AT[n.form ?? n.kind]}. ${stats(n.kind, n.form ? FORM_LEVEL : 1, n.form, { tech: progress.tech })}`;
const land = campaign({
  el, icon, progress, nodePicture, nodeText,
  resume: (id) => enter(id, 'now'),
  fight(id, { hard, run }) {
    const start = () => enter(id, hard ? 'hard' : 'new');
    if (!run) return start();
    land.close();
    confirmNew(() => bigMap(), run.wave, start);
  },
  menu: () => menuScreen(),
});
function bigMap(what) {
  covered = true;
  const back = battling;
  if (battling) forgetNow(); // who quits comes back to the start of the wave, as the pause screen says
  battling = false;
  select(null);
  $('cover').hidden = true;
  $('land').inert = false;
  land.open(what);
  if (back) syncUp();
}
const techTree = () => bigMap('tree');

// Over the big map.
function menuScreen() {
  cover('HellHorde', [line(`Hell is emptying onto your land. Hold every wall for ${LAST_WAVE} waves.`)], [
    ['To the map', () => bigMap()],
    ['Profiles', () => profilesScreen()],
    ...(account ? [['Account', () => accountScreen()]] : []),
    ['How to play', () => howTo(menuScreen)],
    ['Settings', () => settingsScreen(menuScreen)],
  ]);
}
function settingsScreen(back) {
  cover('Settings', [kingdomRow(), line(`Auto-start sounds the horn by itself ${BREAK} seconds after each wave.`)], [['Back', back], autoButton(), soundButton(), musicButton(), ...fullscreenButton(), ...(keyboard.matches ? [['Keys', () => keysScreen(() => settingsScreen(back))]] : [])]);
}
const KEYS = [
  ['← →', 'Choose a spot'], ['Enter', 'Open its menu, press a card'], ['1 to 9', 'Take a card of the open menu'], ['1 2', 'Ready a spell, with no menu open'],
  ['U', 'Upgrade'], ['X X', 'Sell: press it twice'], ['Z', 'Undo, between waves'], ['R', 'Repair all, between waves'],
  ['Space', 'Sound the horn, or cast'], ['F', 'Next speed'], ['P', 'Pause'], ['Esc', 'Close the menu, or pause'], ['+ −', 'Zoom'], ['0', 'The whole map'],
];
const keysScreen = (back) => cover('Keys', [el('ul', { className: 'keys' }, ...KEYS.map(([keys, does]) => el('li', {}, el('span', {}, ...(/ to /.test(keys) ? [keys] : keys.split(' ')).map((k) => el('kbd', { textContent: k }))), does)))], [['Back', back]]);

function profilesScreen(news = 'Each profile has its own stars, souls, tech tree and battles.') {
  const ask = (title, text, does, then) => () => cover(title, [line(text)], [['Keep it', () => profilesScreen()], [does, then]]);
  cover('Profiles', [line(news), ...PROFILES.map((n) => {
    const p = peek(n);
    const gone = 'Its stars, souls, tech tree and battles will be gone for good, unless you save it to a file first.';
    const buttons = [
      [p ? 'Play' : 'Start', n === profile ? () => bigMap() : () => openProfile(n)],
      ['Save file', () => el('a', { href: `data:application/json,${encodeURIComponent(backup(n))}`, download: `hellhorde-profile-${n}.json` }).click(), !p], // not a blob: the Android app could not read that
      ['Load file', p ? ask(`Replace profile ${n}?`, gone, 'Choose a file', () => loadFile(n)) : () => loadFile(n)],
      ['Delete', ask(`Delete profile ${n}?`, gone, 'Delete', () => { erase(n); if (n === profile) openProfile(n); else profilesScreen(); }), !p],
    ];
    return el('section', { className: `plaque profile${n === profile ? ' current' : ''}`, ariaLabel: `Profile ${n}` },
      el('h2', {}, `Profile ${n}`, el('small', { textContent: n === profile ? 'playing now' : '' })),
      el('span', {}, ...(p ? [signIcon('star', 22), `${earned(p)}/${MAPS.length * 4}`, signIcon('soul', 22), `${left(p)}`] : ['Empty'])),
      ...buttons.map(([textContent, onclick, disabled = false]) => el('button', { textContent, onclick, disabled })));
  })], [['Back', menuScreen]]);
}
function openProfile(n) {
  if (playAs(n)) location.href = location.pathname;
  else profilesScreen('This browser keeps no saves, so there is only this one profile.');
}
function loadFile(n) {
  const input = el('input', { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    const [file] = input.files;
    if (file.size < 4e6 && restore(n, await file.text().catch(() => ''))) openProfile(n);
    else profilesScreen('That file could not be loaded as a profile. Nothing was changed.');
  };
  input.click();
}

// ---------- account ----------

// Not in the Android app: it has no internet permission, and Google allows no signing in inside an app's web view.
const account = CLOUD.url && location.hostname !== 'appassets.androidplatform.net' ? createAccount({
  ...CLOUD, fetch: (...request) => fetch(...request),
  kept: { getItem: (key) => localStorage.getItem(key), setItem: (key, text) => localStorage.setItem(key, text) },
  trip: { getItem: (key) => sessionStorage.getItem(key), setItem: (key, text) => sessionStorage.setItem(key, text), removeItem: (key) => sessionStorage.removeItem(key) },
  saves: { list: PROFILES, read: (n) => (peek(n) ? backup(n) : null), write: restore, clear: erase, when: savedAt },
}) : null;
/** Brings this device and the account together. What needs an answer is asked on the big map only, never in a battle. */
let later = false; // the question of a clash was put off, until the page opens again
const onAccount = () => !$('cover').hidden && $('cover').querySelector('h1')?.textContent === 'Account';
async function syncUp() {
  if (!account?.user) return;
  await account.sync((n) => battling && n === profile, (n) => { if (n === profile) openProfile(n); });
  if (account.clashes.length && !battling && !later && $('cover').hidden) clashScreen();
}
const DAY = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
function clashScreen(news = 'It was played on two devices. Keep one; the other is gone for good.') {
  const [clash] = account.clashes;
  if (!clash) return accountScreen();
  const { n } = clash;
  const keepIt = (side) => async () => {
    if (!account.settle(n, side)) return clashScreen('That save could not be kept on this device. Nothing was changed.');
    if (side === 'cloud' && n === profile) return openProfile(n); // the page starts afresh with it, and syncs
    if (account.clashes.length) return clashScreen();
    accountScreen();
    await syncUp();
    if (onAccount()) accountScreen();
  };
  const plate = (name, text, at) => {
    const p = text && glance(text);
    return el('section', { className: 'plaque side', ariaLabel: name },
      el('h2', { textContent: name }),
      el('span', {}, ...(p ? [signIcon('star', 22), `${earned(p)}/${MAPS.length * 4}`, signIcon('soul', 22), `${left(p)}`] : ['Deleted'])),
      el('small', { textContent: at ? new Date(at).toLocaleString('en', DAY) : ' ' }));
  };
  cover(`Which profile ${n}?`, [line(news), el('div', {}, plate('This device', clash.here, clash.hereAt), plate('Your account', clash.cloud, clash.cloudAt))],
    [['Decide later', () => { later = true; bigMap(); }], ['Keep this device', keepIt('here')], ['Keep the account', keepIt('cloud')]]);
}
function accountScreen(news) {
  const title = 'Account';
  if (!account.user) {
    return cover(title, [line(news ?? 'Sign in to go on with your profiles on another device. The profiles on this device go into your account.'), line('Without an account everything stays on this device, as before.')], [['Back', menuScreen], ['Sign in with Google', async () => {
      try { location.href = await account.leave(location.origin + location.pathname); } catch { accountScreen('This browser keeps no saves, so signing in cannot work.'); }
    }]]);
  }
  const state = account.clashes.length ? 'A profile was played on two devices. Choose which one to keep.'
    : { busy: 'Saving...', saved: 'Everything is saved in your account.', failed: 'Your account cannot be reached. Your progress is safe on this device and is sent later.' }[account.status] ?? '';
  cover(title, [line(`Signed in as ${account.user.email}`), line(news ?? state)], [
    ['Back', menuScreen],
    account.clashes.length ? ['Choose', () => clashScreen()] : ['Save now', async () => {
      const done = syncUp();
      accountScreen();
      await done;
      if (onAccount()) accountScreen();
    }],
    ['Sign out', () => { account.signOut(); accountScreen('You are signed out. Your profiles are still on this device.'); }],
    ['Delete account', () => cover('Delete account?', [line('Your account and its saves will be gone for good. The profiles on this device stay.')], [['Keep it', () => accountScreen()], ['Delete', async () => {
      accountScreen(await account.remove() ? 'Your account is deleted. Your profiles are still on this device.' : 'That did not work. Nothing was deleted; try again later.');
    }]])],
  ]);
}
async function signedIn(search) {
  const worked = await account.arrive(search);
  if (worked === null) return syncUp();
  accountScreen(worked ? 'Saving...' : 'Signing in did not work. Nothing was changed.');
  if (!worked) return;
  await syncUp();
  if (!onAccount()) return;
  if (account.clashes.length) clashScreen(); else accountScreen();
}

function pauseScreen() {
  const leaving = !loadSave() ? 'This browser keeps no saves: if you quit, this battle is gone.'
    : game.phase !== 'fight' ? 'Your town is saved. If you quit, you go on from here when you come back.'
      : `${kept > 1 ? `Your town is saved as it was after wave ${kept - 1}. ` : ''}If you quit, wave ${kept} starts again when you come back.`;
  cover('Paused', [line(leaving)], [['Resume', uncover], ['Quit to the map', () => bigMap()], ['Start over', () => confirmNew(pauseScreen)], ['How to play', () => howTo(pauseScreen)], ['Settings', () => settingsScreen(pauseScreen)]]);
}
function pause() {
  if (!covered) pauseScreen();
}

function onPhaseChange() {
  const souls = harvest(game); // before the run is saved, so that a wave is paid once
  progress.souls += souls;
  saveProgress(progress);
  save();
  syncUp();
  armed = null;
  if (moment) endMoment();
  if (game.phase === 'build') {
    const { total, wave, town, interest } = game.payout;
    sound('cleared');
    if (auto) hornIn = BREAK;
    game.built.forEach((b, i) => { if (b?.hp && gear(b).pay) coins(SLOTS[i].x, SLOTS[i].y - 6, 6 + b.level * 2, 55); }); // the town pays
    const turned = highTide(game.wave) !== highTide(game.wave - 1);
    if (turned) sound('tide');
    if (rises.has(game.wave)) sound('lava');
    const lavaNews = rises.has(game.wave) ? 'The lava rises: it took spots by the road' : rises.has(game.wave + 1) ? `The ground cracks: lava rises after wave ${game.wave}` : '';
    const skullNews = opening && { [opening - 2]: `The skull stirs: it opens with wave ${opening}`, [opening]: 'The skull is open: guard your side of the rift' }[game.wave];
    toast(`Wave ${game.wave - 1} cleared: +${total} gold, +${souls} souls`, turned ? `${tideAt(game.wave).name}: ${highTide(game.wave) ? 'the sea covers the causeways' : 'the causeways lie dry again'}` : skullNews || lavaNews || `Wave ${wave}, town ${town}, interest ${interest}`);
  } else if (game.phase === 'won') {
    const first = !progress.stars[MAP.id];
    if (first) land.freed(MAP.id);
    const fresh = record(progress, MAP.id, starsOf(game), game.hard);
    const { gifts, opened } = prizes(MAP.id);
    const names = (nodes) => nodes.map((n) => n.name).join(' and ');
    saveProgress(progress);
    celebrate(() => { sound('won'); cover(game.hard ? 'Trial won' : MAP === MAPS.at(-1) ? 'The Mouth is shut' : 'The town stands', [
      land.starRow(MAP.id, 44),
      tally({ 'waves beaten': LAST_WAVE, 'devils slain': game.kills, 'core at worst': `${Math.ceil((game.low / coreMax(game)) * 100)}%`, 'buildings lost': game.lost, 'souls earned': game.paid + fresh * SOULS.star }),
      line(fresh ? `${fresh} new star${fresh > 1 ? 's' : ''}: ${fresh * SOULS.star} extra souls.` : land.hint(MAP.id)),
      ...(first && gifts.length ? [line(`You won the ${names(gifts)}!`)] : []),
      ...(first && opened.length ? [line(`New in the tech tree: ${names(opened)}.`)] : []),
    ], [['Tech tree', techTree], ['To the map', () => bigMap()], ['Play again', again]]); });
  } else if (game.phase === 'lost') {
    sound('lost');
    cover('The core fell', [tally({ [`of ${LAST_WAVE} waves`]: game.wave, 'devils slain': game.kills, 'souls earned': game.paid }), line('Spend your souls in the tech tree and come back stronger.')], [['Tech tree', techTree], ['Try again', again], ['To the map', () => bigMap()]]);
  }
}

// ---------- input ----------

function start() {
  const early = game.phase === 'fight';
  if (covered || !startWave(game)) return;
  if (early) { for (const e of game.events) onEvent[e.type](e); if (rises.has(game.wave)) sound('lava'); } // whom the sea took, what the lava took
  select(null);
  announce(early);
}
/** What every new wave begins with, also when the horn sounds by itself. `early`: the last one is not beaten yet. */
function announce(early) {
  hush(1.2);
  sound('horn');
  const g = stains.getContext('2d'); // the last battle fades into the dirt
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.fillRect(0, 0, stains.width, stains.height);
  g.globalCompositeOperation = 'source-over';
  toast(`Wave ${game.wave}`, early ? `Called early: +${game.payout.early} bonus, +${game.payout.total - game.payout.early} income` : waveGroups(game.wave).map(crowdName).join(', '));
}

function arm(power) {
  if (covered || $(power).disabled) return;
  let front = game.enemies.reduce((a, e) => (e.left < a.left ? e : a), { x: FIELD.w / 2, y: FIELD.h / 2, left: Infinity });
  if (eye.z > 1 && !inSight(front)) front = eye;
  armed = armed?.power === power ? null : { power, x: front.x, y: front.y }; // starts on the front of the horde, for playing with keys
  selected = null;
  if (armed && POWERS[power].long && !flown) toast(POWERS[power].name, 'Drag a line. A tap burns the road');
  updateHud();
}
let flown = false; // a dragon was sent already, so nobody needs to be told how

function aimSquad(slot) {
  select(null);
  armed = { slot, ...game.built[slot].post };
  view.focus();
}

function strike() {
  if (armed.slot !== undefined) {
    const { slot, x, y } = armed;
    if (change(() => rally(game, slot, x, y))) { sound('build'); armed = null; return; }
    const beyond = Math.hypot(SLOTS[slot].x - x, SLOTS[slot].y - y) > armsOf(game, game.built[slot]).range;
    toast(beyond ? 'Too far away' : 'Nobody can stand there', beyond ? undefined : 'Tap open ground in the circle');
    if (beyond) armed = null; // a tap outside is also how you change your mind
    return;
  }
  if (!cast(game, armed.power, armed.x, armed.y, armed.to)) { toast('Nowhere to stand there', 'Tap open ground'); return; }
  smote = true;
  flown ||= Boolean(armed.to);
  armed = null;
}

const pointOf = (event) => ({ x: event.clientX / css, y: event.clientY / css }); // on the screen, in game units
const spotAt = (event) => placeAt(camera(), frameOf(), pointOf(event));
function onScreen({ x, y }) { // in CSS pixels
  const { w, h } = frameOf();
  const at = camera();
  return { x: ((x - at.x) * at.z + w) * css, y: ((y - at.y) * at.z + h) * css };
}
function inSight(spot) {
  const { x, y } = onScreen(spot);
  return x > 40 && x < innerWidth - 40 && y > 60 && y < innerHeight - 40;
}
const show = (spot) => { if (!inSight(spot)) turnTo({ ...eye, x: spot.x, y: spot.y }); }; // for playing with keys
const zoomBy = (times, at) => turnTo(steer(eye, frameOf(), times, at));

// Two fingers zoom, one finger or the mouse moves the map while it is nearer. Their last events, by pointer.
const fingers = new Map();
let moving = false; // these fingers move the map, so they neither aim nor select
view.addEventListener('pointerdown', (event) => {
  fingers.set(event.pointerId, event);
  moving = fingers.size > 1;
  if (moving && armed) Object.assign(armed, { drags: false, to: undefined });
});
view.addEventListener('pointermove', (event) => {
  const was = fingers.get(event.pointerId);
  if (!was || covered || (armed && !moving)) return;
  if (elsewhere()) { fingers.set(event.pointerId, event); return; }
  if (!moving) {
    if (eye.z === 1 || Math.hypot(event.clientX - was.clientX, event.clientY - was.clientY) < 8) return; // still a tap
    moving = true;
    view.setPointerCapture(event.pointerId);
  }
  const [from, to] = [pointOf(was), pointOf(event)];
  const other = [...fingers.values()].find((f) => f.pointerId !== event.pointerId);
  fingers.set(event.pointerId, event);
  if (!other) { turnTo(steer(eye, frameOf(), 1, from, to)); return; }
  const o = pointOf(other);
  const middle = (p) => ({ x: (p.x + o.x) / 2, y: (p.y + o.y) / 2 });
  const apart = (p) => Math.max(1, Math.hypot(p.x - o.x, p.y - o.y));
  turnTo(steer(eye, frameOf(), apart(to) / apart(from), middle(from), middle(to)));
});
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (event) => fingers.delete(event.pointerId));
view.addEventListener('wheel', (event) => {
  event.preventDefault(); // or a pinch on a touchpad zooms the page
  if (covered || elsewhere()) return;
  const turned = event.deltaY * (event.deltaMode ? 30 : 1) * (event.ctrlKey ? 6 : 1); // lines or pixels; a pinch comes in small steps
  zoomBy(1.0018 ** -Math.max(-120, Math.min(120, turned)), pointOf(event));
}, { passive: false });

let struck = false; // this tap called down a power, so it doesn't select anything
view.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary) return;
  struck = Boolean(armed);
  if (!armed || covered || elsewhere()) return;
  Object.assign(armed, spotAt(event));
  if (POWERS[armed.power]?.long) { armed.drags = true; view.setPointerCapture(event.pointerId); return; } // from here to where it is let go
  if (event.pointerType === 'mouse') strike(); // at once: a finger may still drag to aim, a mouse has aimed already
});
// Only when the tap is over: a menu that opened under the finger would take the end of the tap as a choice.
view.addEventListener('click', (event) => {
  if (covered || struck || moving) return;
  const { x, y } = spotAt(event);
  const near = SLOTS.map((s, i) => ({ i, d: sunk(i, game.wave) ? Infinity : Math.hypot(s.x - x, s.y - y) }))
    .concat(CORES.map((at) => ({ i: 'core', at, d: Math.hypot(at.x - x, at.y - y) - 6 })))
    .sort((a, b) => a.d - b.d)[0];
  const again = near.i === selected && (near.at ?? heart) === heart;
  if (near.at) heart = near.at;
  select(near.d <= Math.max(14, 26 / css / eye.z) && !again ? near.i : null);
});
const follow = (event) => { if (armed.drags) armed.to = spotAt(event); else Object.assign(armed, spotAt(event)); };
view.addEventListener('pointermove', (event) => { if (event.isPrimary && armed && !(moving && fingers.size)) follow(event); });
view.addEventListener('pointerup', (event) => { if (event.isPrimary && armed && !moving && !covered && !elsewhere()) { follow(event); strike(); } });

// While the view is somewhere else a tap ends that, and does nothing on the map.
addEventListener('click', (event) => {
  if (!elsewhere() || covered) return;
  if (event.target === view) event.stopPropagation();
  endMoment();
}, { capture: true });
// The keys for what else takes the mouse. The page Keys in the settings lists them all. False when the key does nothing here.
function shortcut(key) {
  const cards = selected === null || selected === 'wave' ? null : shownOptions;
  const take = (o) => { if (usable(o)) choose(o); else point(o.name); }; // the tooltip says what is missing
  if (cards && /^[1-9]$/.test(key)) {
    const card = cards[key - 1];
    if (card && card.cost >= 0) take(card); // to sell takes two presses of its own key
    return true;
  }
  const does = {
    f: () => setSpeed((speed % 3) + 1),
    p: pause,
    z: undo,
    r: () => { if (!$('repair').hidden) $('repair').click(); },
    u: () => {
      const next = cards?.filter((o) => o.works && !o.kind) ?? [];
      if (next[0]?.choice) toast('Choose its form', 'Press the number of the card'); // that is for good
      else if (next[0]) take(next[0]);
    },
    x: () => {
      const sale = cards?.find((o) => o.cost < 0);
      if (!sale) return;
      if (picked === sale.name) { choose(sale); return; }
      picked = sale.name;
      point(sale.name);
    },
  }[key];
  does?.();
  return Boolean(does);
}
addEventListener('keydown', (event) => {
  if (covered) return;
  if (elsewhere() && [' ', 'Enter', 'Escape'].includes(event.key)) {
    event.preventDefault();
    if (!event.repeat) endMoment();
    return;
  }
  if (event.key === 'Escape') {
    if (armed) armed = null;
    else if (selected === null) pause();
    else select(null);
    if (!covered) view.focus();
  }
  const times = { '+': 1.25, '=': 1.25, '-': 0.8, 0: 0 }[event.key]; // 0 shows the whole map again
  if (times !== undefined && !event.ctrlKey && !event.metaKey && !elsewhere()) zoomBy(times, { x: frameOf().w, y: frameOf().h });
  if (event.ctrlKey || event.metaKey || event.altKey) return; // those belong to the browser
  if (!event.repeat && !elsewhere() && shortcut(event.key.toLowerCase())) return;
  const power = Object.keys(POWERS).filter((id) => canUse(game, id))[Number(event.key) - 1];
  if (power && !event.repeat) { arm(power); view.focus(); }
  if (event.key === ' ') { // the horn, also while a button clicked earlier still has the focus
    event.preventDefault();
    if (event.repeat) return;
    if (armed) strike();
    else start();
    return;
  }
  if (document.activeElement !== view) return;
  const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
  if (armed) {
    if (move) { armed.x = Math.max(0, Math.min(FIELD.w, armed.x + move[0] * 10)); armed.y = Math.max(0, Math.min(FIELD.h, armed.y + move[1] * 10)); show(armed); }
    if (event.key === 'Enter') { event.preventDefault(); strike(); }
    return;
  }
  if (move?.[0]) {
    const order = [...[...SLOTS.keys()].filter((i) => !sunk(i, game.wave)), 'core'];
    const from = selected === null ? (move[0] > 0 ? -1 : 0) : order.indexOf(selected);
    const to = order[(from + move[0] + order.length) % order.length];
    show(to === 'core' ? heart : SLOTS[to]);
    select(to);
  }
  if (event.key === 'Enter' && selected !== null) { event.preventDefault(); focusMenu(); }
});
addEventListener('keyup', (event) => { if (event.key === ' ' && !covered) event.preventDefault(); }); // some browsers press the button only now

for (const [id, p] of Object.entries(POWERS)) {
  $(id).append(icon(32, 10.4, (g) => powerIcon(g, id)), el('span', {}, p.short ?? p.name, el('b', { textContent: p.mana })));
  $(id).onclick = () => { arm(id); view.focus(); };
}
$('start').onclick = start;
function setSpeed(n) {
  speed = n;
  try { localStorage.setItem(SPEED_KEY, n); } catch { /* until the page closes */ }
}
for (const [id, n] of Object.entries(SPEEDS)) $(id).onclick = () => setSpeed(narrow.matches ? (n % 3) + 1 : n);
for (const node of document.querySelectorAll('[data-sign]')) node.prepend(signIcon(...node.dataset.sign.split(' ')));
$('devil').append(enemyIcon('imp', 28));
$('pause').onclick = pause;
$('next').onclick = () => {
  infoSeen = nextWave();
  select(selected === 'wave' ? null : 'wave');
};
$('repair').onclick = () => {
  change(() => { repairAll(game); return true; });
  sound('build');
  updateHud();
};
$('undo').onclick = undo;
$('skip').onclick = () => { endGuide(); view.focus(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); keepNow(); } syncUp(); }); // away: what was built since the last wave; back: what another device did
addEventListener('online', () => syncUp());
document.addEventListener('contextmenu', (event) => event.preventDefault());
addEventListener('resize', resize);

// ---------- loop ----------

const score = () => (game.phase === 'won' ? 'dawn' : game.phase !== 'fight' ? 'calm' : game.enemies.some((e) => e.def.king) ? 'boss' : 'battle');

let last = performance.now();
let slow = 0;
function frame(now) {
  const passed = Math.max(0, (now - last) / 1000); // the first frame can be stamped before `last`
  const dt = Math.min(0.1, passed);
  last = now;
  // A phone that can't keep up gets a coarser picture instead of a slow game.
  slow = Math.max(0, slow + (dt > 1 / 32 ? 1 : -0.5));
  if (slow > 60 && quality > 0.5) { quality *= 0.75; slow = 0; resize(false); }
  if (!upright.matches) {
    if (!covered) runMoment(dt);
    const run = covered ? 1 : pace() < 1 ? pace() : speed;
    const still = Math.min(held, dt); // everything waits but the screen around the battle
    held -= still;
    const go = dt - still;
    clock += go * Math.min(1, run);
    if (!covered) {
      owed += go * run;
      while (owed >= STEP) {
        owed -= STEP;
        const before = game.phase;
        step(game);
        for (const e of game.events) onEvent[e.type](e);
        if (game.phase !== before) onPhaseChange();
      }
      if (game.phase === 'build' && (hornIn -= dt) <= 0 && startWave(game)) announce(false); // an open menu stays open
    }
    updateEffects(held > 0 && !still ? FLASH : go * run); // it stops where the flash is largest, however long a frame takes
    draw(go * Math.min(1, run));
    updateHud();
    music(score());
  }
  requestAnimationFrame(frame);
}

resize();
let how = null;
try { how = sessionStorage.getItem(GO_KEY); sessionStorage.removeItem(GO_KEY); } catch { /* storage blocked */ }
const logo = $('logo'); // it covered the screen while everything loaded
logo.hidden = Boolean(how);
logo.classList.remove('loading');
if (how) begin(how);
else {
  bigMap(peek(profile) ? undefined : MAPS[0].id); // somebody new only has to tap Fight
  for (const end of ['animationend', 'pointerdown', 'keydown']) addEventListener(end, () => { logo.hidden = true; }, { once: true });
}
requestAnimationFrame(frame);
if (account) {
  const { search } = location;
  if (/[?&](code|error)=/.test(search)) history.replaceState(null, '', location.pathname); // used once
  signedIn(search);
}
navigator.serviceWorker?.register('sw.js').catch(() => {}); // for playing offline; the Android app has its files already and no sw.js
