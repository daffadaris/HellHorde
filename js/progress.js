// What stays between battles: the stars won on every map, the souls earned and what they were spent on.
import { KINGDOMS } from './kingdom.js';
import { MAPS } from './maps.js';
import { KIT, NODES, SOULS, kitPart } from './tech.js';

const KEY = 'hellhorde-progress';
const WON = 'hellhorde-won'; // the furthest map won, from before there were stars
const GUIDED = 'hellhorde-guided';
const WHEN = 'hellhorde-when'; // the time of the last save, shown when the cloud has another one
const runOf = (id) => `hellhorde-run-4-${id}`;
const nowOf = (id) => `${runOf(id)}-now`;

/** The profiles of a device. The first keeps the names from before there were any, so older saves are simply profile 1. */
export const PROFILES = [1, 2, 3];
const PROFILE_KEY = 'hellhorde-profile';
/** The one being played. It is read once: another one needs a fresh start of the page. */
export let profile = 1;
try { profile = PROFILES.find((n) => n === Number(localStorage.getItem(PROFILE_KEY))) ?? 1; } catch { /* storage blocked: there is only one */ }
const keyIn = (n, key) => (n === 1 ? key : `${key}@${n}`);
export const runKey = (id) => keyIn(profile, runOf(id)); // where a battle under way is saved
export const nowKey = (id) => keyIn(profile, nowOf(id)); // the same battle in the middle of a wave, see js/snapshot.js
export const GUIDE_KEY = keyIn(profile, GUIDED); // whether the guide of the first wave is over
const whole = (n) => Math.max(0, Math.floor(Number(n)) || 0);

/** Reads what was saved; anything odd in it counts as nothing. `won` is the furthest map won, from before there were stars. */
export function readProgress(text, won = 0) {
  const p = { stars: {}, trials: {}, souls: 0, tech: {}, kit: Object.fromEntries(Object.keys(KIT).map((part) => [part, []])), kingdom: null };
  let old = {};
  try { old = JSON.parse(text) ?? {}; } catch { /* unreadable: start afresh */ }
  for (const { id } of MAPS) {
    p.stars[id] = Math.min(3, whole(old.stars?.[id]) || (id <= won ? 1 : 0));
    p.trials[id] = p.stars[id] === 3 && old.trials?.[id] === true;
  }
  if (Object.hasOwn(KINGDOMS, old.kingdom)) p.kingdom = old.kingdom; // else it is still to choose: a new profile, or one from before there were colors
  p.souls = old.souls === undefined ? earned(p) * GIFT : Math.min(1e9, whole(old.souls));
  for (const [id, { costs }] of Object.entries(NODES)) { const n = Math.min(costs.length, whole(old.tech?.[id])); if (n) p.tech[id] = n; }
  for (let odd; (odd = Object.keys(p.tech).find((id) => !isReady(p, id)));) delete p.tech[odd]; // what hung on something the game no longer has: its souls come back
  if (left(p) < 0) p.tech = {};
  for (const part of Object.keys(KIT)) if (Array.isArray(old.kit?.[part])) p.kit[part] = [...new Set(old.kit[part])].filter((id) => KIT[part].all.includes(id) && rankIn(p, id)).slice(0, kitMax(p, part));
  if (!p.kit.towers.length) fillKit(p);
  else fillKit(p, Object.keys(KIT).filter((part) => { const { all } = KIT[part]; return all.length <= kitMax(p, part) || !Array.isArray(old.kit[part]) || old.kit[part]?.some?.((id) => !all.includes(id)); })); // where there is nothing to choose, a part from after the save, or something the game no longer has
  return p;
}
// Takes along what is known, as far as there is room.
function fillKit(p, parts = Object.keys(KIT)) {
  for (const [part, { all }] of parts.map((name) => [name, KIT[name]])) p.kit[part] = [...new Set([...p.kit[part], ...all])].filter((id) => rankIn(p, id)).slice(0, kitMax(p, part));
}
const GIFT = 400; // souls for every star won before there was a tech tree: about what those battles would have paid

export const earned = (p) => MAPS.reduce((sum, { id }) => sum + p.stars[id] + (p.trials[id] ? 1 : 0), 0);
/** The first map is open, every other once the one before it in MAPS is won. A map won before others were put in front of it stays open. */
export const isOpen = (p, id) => { const i = MAPS.findIndex((m) => m.id === id); return i === 0 || p.stars[id] > 0 || p.stars[MAPS[i - 1].id] > 0; };

/** Keeps the best result of a map. Returns how many stars are new. */
export function record(p, id, stars, hard) {
  const before = earned(p);
  const first = !p.stars[id];
  if (hard) p.trials[id] = p.stars[id] === 3;
  else p.stars[id] = Math.max(p.stars[id], stars);
  const fresh = earned(p) - before;
  p.souls += fresh * SOULS.star;
  if (first && p.stars[id]) for (const { id: gift } of prizes(id).gifts) comeAlong(p, gift);
  return fresh;
}

/** Souls not spent yet. */
export const left = (p) => p.souls - Object.entries(p.tech).reduce((sum, [id, n]) => sum + NODES[id].costs.slice(0, n).reduce((a, b) => a + b, 0), 0);
export const rankIn = (p, id) => (NODES[id].open || p.stars[NODES[id].gift] > 0 ? 1 : p.tech[id] ?? 0);
/** How many of a part of the kit go along: the tech tree can raise it. */
export const kitMax = (p, part) => KIT[part].max + (KIT[part].more ? rankIn(p, KIT[part].more) : 0);
/** What still keeps a node shut: the ids of nodes, and the number of a battle. */
export function missing(p, id) {
  const { needs, also, wins, gift } = NODES[id];
  if (gift) return p.stars[gift] ? [] : [gift]; // a win is all it takes: its `needs` only says where it hangs
  return [...[needs, also].filter((o) => o && !rankIn(p, o)), ...(wins && !p.stars[wins] ? [wins] : [])];
}
export const isReady = (p, id) => !missing(p, id).length;
/** The ranks a battle begins with: what was bought, and what won battles gave. */
export const techOf = (p) => ({ ...p.tech, ...Object.fromEntries(Object.values(NODES).filter((n) => p.stars[n.gift] > 0).map((n) => [n.id, 1])) });
/** What the first win of a battle brings: given at once, and free to be bought. */
export const prizes = (battle) => ({ gifts: Object.values(NODES).filter((n) => n.gift === battle), opened: Object.values(NODES).filter((n) => n.wins === battle) });
/** The price of the next rank, or null when there is none. */
export const nextCost = (p, id) => NODES[id].costs[p.tech[id] ?? 0] ?? null;
export const canLearn = (p, id) => isReady(p, id) && nextCost(p, id) !== null && nextCost(p, id) <= left(p);
export function learn(p, id) {
  if (!canLearn(p, id)) return false;
  p.tech[id] = (p.tech[id] ?? 0) + 1;
  comeAlong(p, id);
  fillKit(p, Object.keys(KIT).filter((part) => KIT[part].more === id && KIT[part].all.length <= kitMax(p, part))); // room for all: nothing left to choose
  return true;
}
function comeAlong(p, id) { // a new one does while there is room
  const part = kitPart(id);
  if (part && p.kit[part].length < kitMax(p, part) && !p.kit[part].includes(id)) p.kit[part].push(id);
}
export const forget = (p) => { p.tech = {}; fillKit(p); };

const NEEDED = ['towers', 'walls']; // one of these has to come along
/** Takes a spell, tower, wall unit or building along, or leaves it at home. False when there is no room, or when no tower or nobody for the walls would be left. */
export function pack(p, id) {
  const part = kitPart(id);
  const along = p.kit[part];
  if (along.includes(id)) {
    if (NEEDED.includes(part) && along.length === 1) return false;
    p.kit[part] = along.filter((o) => o !== id);
    return true;
  }
  if (!rankIn(p, id) || along.length >= kitMax(p, part)) return false;
  along.push(id);
  return true;
}

/** Gives the kingdom its color, once and for good. False when it has one already. */
export function crown(p, color) {
  if (p.kingdom || !Object.hasOwn(KINGDOMS, color)) return false;
  p.kingdom = color;
  return true;
}

const progressIn = (n) => readProgress(localStorage.getItem(keyIn(n, KEY)), Number(localStorage.getItem(keyIn(n, WON))) || 0);
export function loadProgress() {
  try { return progressIn(profile); } catch { return readProgress(null); } // storage blocked: nothing is kept
}
/** Keeps `text`. The moments of battles take up to a megabyte each, so when there is no room left they go first. */
export function store(key, text) {
  try { localStorage.setItem(key, text); } catch {
    PROFILES.forEach(dropMoments);
    localStorage.setItem(key, text);
  }
  try { localStorage.setItem(keyIn(profile, WHEN), String(Date.now())); } catch { /* only the date is missing */ }
}
const undated = (n) => localStorage.removeItem(keyIn(n, WHEN));
const dropMoments = (n) => { for (const { id } of MAPS) localStorage.removeItem(keyIn(n, nowOf(id))); };
export function saveProgress(p) {
  try { store(keyIn(profile, KEY), JSON.stringify(p)); } catch { /* lasts until the page closes */ }
}

// ---------- profiles ----------

const keys = () => [KEY, WON, GUIDED, ...MAPS.map((m) => runOf(m.id))]; // all that belongs to a profile, but for the moments of battles: too large for a file
const saved = (n) => Object.fromEntries(keys().map((key) => [key, localStorage.getItem(keyIn(n, key))]).filter(([, text]) => text !== null));
function replace(n, saves) {
  for (const key of keys()) localStorage.removeItem(keyIn(n, key));
  for (const [key, text] of Object.entries(saves)) localStorage.setItem(keyIn(n, key), text);
}
/** The progress in profile `n`, or null when it is empty. */
export function peek(n) {
  try { return Object.keys(saved(n)).length ? progressIn(n) : null; } catch { return null; }
}
/** Makes `n` the profile of the next start of the page. False when nothing can be kept. */
export function playAs(n) {
  try { localStorage.setItem(PROFILE_KEY, n); return true; } catch { return false; }
}
export const erase = (n) => { replace(n, {}); dropMoments(n); undated(n); };
/** When profile `n` was last saved, in ms, or null when that is not known. */
export function savedAt(n) {
  try { return Number(localStorage.getItem(keyIn(n, WHEN))) || null; } catch { return null; }
}
/** The progress in the text of a backup. */
export function glance(text) {
  let saves = {};
  try { saves = JSON.parse(text).saves ?? {}; } catch { /* unreadable: shows as nothing */ }
  return readProgress(saves[KEY] ?? null, Number(saves[WON]) || 0);
}
/** Profile `n` as the text of a file. */
export const backup = (n) => JSON.stringify({ hellhorde: 1, saves: saved(n) });
/** Puts a backup in place of profile `n`. False, with nothing changed, when it is not one or does not fit. */
export function restore(n, text) {
  try {
    const { hellhorde, saves } = JSON.parse(text);
    const known = Object.entries(saves).filter(([key]) => keys().includes(key));
    if (hellhorde !== 1 || !known.length) return false;
    for (const [, value] of known) JSON.parse(value);
    const before = saved(n);
    try { replace(n, Object.fromEntries(known)); } catch (full) { replace(n, before); throw full; }
    dropMoments(n);
    undated(n);
    return true;
  } catch { return false; }
}
