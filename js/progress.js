// What stays between battles: the stars won on every map, the souls earned and what they were spent on.
import { MAPS } from './maps.js';
import { KIT, NODES, SOULS, kitPart } from './tech.js';

const KEY = 'hellhorde-progress';
export const runKey = (id) => `hellhorde-run-4-${id}`; // where a battle under way is saved
const whole = (n) => Math.max(0, Math.floor(Number(n)) || 0);

/** Reads what was saved; anything odd in it counts as nothing. `won` is the furthest map won, from before there were stars. */
export function readProgress(text, won = 0) {
  const p = { stars: {}, trials: {}, souls: 0, tech: {}, kit: { powers: [], towers: [], buildings: [] } };
  let old = {};
  try { old = JSON.parse(text) ?? {}; } catch { /* unreadable: start afresh */ }
  for (const { id } of MAPS) {
    p.stars[id] = Math.min(3, whole(old.stars?.[id]) || (id <= won ? 1 : 0));
    p.trials[id] = p.stars[id] === 3 && old.trials?.[id] === true;
  }
  p.souls = old.souls === undefined ? earned(p) * GIFT : Math.min(1e9, whole(old.souls));
  for (const [id, { costs }] of Object.entries(NODES)) { const n = Math.min(costs.length, whole(old.tech?.[id])); if (n) p.tech[id] = n; }
  if (left(p) < 0 || Object.keys(p.tech).some((id) => !isReady(p, id))) p.tech = {};
  for (const part of Object.keys(KIT)) if (Array.isArray(old.kit?.[part])) p.kit[part] = [...new Set(old.kit[part])].filter((id) => KIT[part].all.includes(id) && rankIn(p, id)).slice(0, KIT[part].max);
  if (!p.kit.towers.length) fillKit(p);
  else if (!Array.isArray(old.kit.buildings)) fillKit(p, ['buildings']); // from before they were chosen
  return p;
}
// Takes along what is known, as far as there is room.
function fillKit(p, parts = Object.keys(KIT)) {
  for (const [part, { all, max }] of parts.map((name) => [name, KIT[name]])) p.kit[part] = [...new Set([...p.kit[part], ...all])].filter((id) => rankIn(p, id)).slice(0, max);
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
  return true;
}
function comeAlong(p, id) { // a new one does while there is room
  const part = kitPart(id);
  if (part && p.kit[part].length < KIT[part].max && !p.kit[part].includes(id)) p.kit[part].push(id);
}
export const forget = (p) => { p.tech = {}; fillKit(p); };

/** Takes a spell, tower or building along, or leaves it at home. False when there is no room, or when no tower would be left. */
export function pack(p, id) {
  const part = kitPart(id);
  const along = p.kit[part];
  if (along.includes(id)) {
    if (part === 'towers' && along.length === 1) return false;
    p.kit[part] = along.filter((o) => o !== id);
    return true;
  }
  if (!rankIn(p, id) || along.length >= KIT[part].max) return false;
  along.push(id);
  return true;
}

export function loadProgress() {
  try { return readProgress(localStorage.getItem(KEY), Number(localStorage.getItem('hellhorde-won')) || 0); } catch { return readProgress(null); } // storage blocked: nothing is kept
}
export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* lasts until the page closes */ }
}
