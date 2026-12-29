// Every balance number, and the map being played. The maps themselves are in js/maps.js.
import { MAPS } from './maps.js';

// Chosen once, when the page loads: ?map=2 in the browser, HELL_MAP=2 in Node.
const wanted = Number(new URLSearchParams(globalThis.location?.search).get('map') ?? globalThis.process?.env.HELL_MAP);
export const MAP = MAPS.find((m) => m.id === wanted) ?? MAPS[0];
export const FIELD = MAP.field;
export const START_GOLD = 260;
export const REFUND = 0.6;

const points = (list) => list.map(([x, y, sinks]) => (sinks ? { x, y, sinks } : { x, y })); // `sinks`: the wave in which the lava takes a spot

// ---------- the land ----------

const wide = ([x, y, w]) => ({ x, y, w });
export const { cliffs, rocks: ROCKS, pits: PITS, houses: HOUSES } = MAP;
export const RIFT = MAP.rift.map(wide);
export const BRIDGES = MAP.bridges.map(([x, y, dx = 1, dy = 0]) => ({ x, y, dx, dy, long: 23, wide: 9 })); // half sizes; dx, dy points across, towards the town
const TIDE = MAP.tide ?? { over: [], high: [] };
export const TIDAL = TIDE.over.map((b) => BRIDGES[b]); // causeways that lie dry at low tide only
export const highTide = (wave) => TIDE.high.includes(wave);
/** How far along a bridge a point lies, from `-long` at the hell end to `long` at the town end. */
export const along = (p, b) => (p.x - b.x) * b.dx + (p.y - b.y) * b.dy;
export const onBridge = (p, b) => Math.abs(along(p, b)) <= b.long && Math.abs((p.x - b.x) * b.dy - (p.y - b.y) * b.dx) <= b.wide;
export const PORTALS = points(MAP.portals);
export const opening = MAP.late ? Math.min(...Object.values(MAP.late)) : 0; // the wave in which the last gate opens, 0 where all are open from the start
/** The gates an enemy can come through in a wave. */
export const gatesAt = (wave, type) => PORTALS.filter((_, i) => wave >= (MAP.late?.[i] ?? 0) && (!MAP.great || !ENEMIES[type]?.king || MAP.great.includes(i)) && i === (MAP.ways?.[type]?.[0] ?? i));
export const BONES = MAP.bones ?? [];
export const RAVINES = MAP.ravines.map((line) => line.map(wide));
export const OUTPOSTS = points(MAP.outposts);
export const ROADS = MAP.roads.map(points);

// ---------- the town ----------

const TOWNS = [MAP, MAP.twin].filter(Boolean); // some maps have a second walled town
export const CORES = TOWNS.map(({ core }) => core); // two of them share one life
export const CORE = { ...MAP.core, r: 16, hp: 100, repair: 1.2, dmg: 9, growth: 1.06, zapEvery: 0.4, zaps: 3, range: 70 };
export const STREETS = MAP.streets.map(points);
export const LINES = TOWNS.map(({ corners }) => points(corners)); // the wall of each town
export const CORNERS = LINES.flat();
export const SECTIONS = LINES.flatMap((line, t) => line.slice(1).map((b, i) => ({ a: line[i], b, x: (line[i].x + b.x) / 2, y: (line[i].y + b.y) / 2, gate: TOWNS[t].gates.includes(i) })));

export const RING = CORNERS[0].x === CORNERS.at(-1).x && CORNERS[0].y === CORNERS.at(-1).y; // the wall closes around the town

/** Whether a point lies in the area inside a closed line. */
export const enclosed = (line, x, y) => line.reduce((inside, b, i) => { const a = line.at(i - 1); return (a.y > y) !== (b.y > y) && x < a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y) ? !inside : inside; }, false);
export const gapTo = (p, a, b) => { // distance from p to the line a-b
  const [lx, ly] = [b.x - a.x, b.y - a.y];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * lx + (p.y - a.y) * ly) / (lx * lx + ly * ly)));
  return Math.hypot(p.x - a.x - lx * t, p.y - a.y - ly * t);
};
const BEHIND = points(MAP.behind ?? []);
const CLOSED = RING || MAP.coast || MAP.behind; // the wall alone, or with the points behind the town, goes around it
/** How far a point is outside the wall; negative in the town. */
export function outside(x, y) {
  if (CLOSED) { const far = Math.min(...SECTIONS.map((s) => gapTo({ x, y }, s.a, s.b))); return LINES.some((line, t) => enclosed([...line, ...(RING ? [] : points(TOWNS[t].behind ?? []))], x, y)) ? -far : far; }
  const s = SECTIONS.find((o) => y <= o.b.y) ?? SECTIONS.at(-1); // the wall runs from cliff to cliff, with the town to the east
  return (s.a.x + ((s.b.x - s.a.x) * (y - s.a.y)) / (s.b.y - s.a.y) - x) * 0.9;
}
/** Whether a point is on the town's side of the rift. */
export const overRift = (x, y) => enclosed(CLOSED ? [...RIFT, ...BEHIND] : [...RIFT, { x: 9999, y: RIFT.at(-1).y }, { x: 9999, y: RIFT[0].y }], x, y);

const place = (kind, list) => list.map((p) => ({ place: kind, ...p }));
export const SLOTS = [ // saved runs refer to these by number, so new spots of a map go last
  ...SECTIONS.map(({ x, y }, section) => ({ place: 'wall', section, x, y })),
  ...place('tower', [...LINES.flatMap((line) => line.slice(1, RING ? undefined : -1)), ...points(MAP.towers), ...OUTPOSTS]),
  ...place('trap', points(MAP.traps)),
  ...place('plot', points(MAP.plots)),
  ...place('claim', points(MAP.claims)),
  ...MAP.relics.map(([kind, x, y]) => ({ place: kind, x, y })), // each takes only the work of its own name
  ...MAP.annex.map(([x, y], i) => ({ place: 'plot', x, y, annex: i + 1 })), // open from this rank of Bigger town on
];
/** Whether the lava has taken a spot by some wave. */
export const sunk = (slot, wave) => SLOTS[slot]?.sinks <= wave;
/** The spots every player has. */
export const slotsOf = (kind) => SLOTS.flatMap((s, i) => (s.place === kind && !s.annex ? [i] : []));
export const ANNEX = SLOTS.flatMap((s, i) => (s.annex ? [i] : []));
export const GUIDE_SPOTS = { first: slotsOf('tower')[1], second: slotsOf('tower')[3], mine: slotsOf('plot')[0], gate: slotsOf('wall')[MAP.gates[0]] };

// ---------- what you can build ----------

// Everything has three plain levels in `steps`. After those you choose one of two `forms` for good, and a last level masters it.
// `as` is what the damage counts as against `takes`: anything not listed there ignores armor.
/** Your soldiers and the ghosts: `size` in game units, `speed` in units a second. */
export const MEN = { footman: { size: 2.8, speed: 40 }, shield: { size: 3, speed: 34 }, hunter: { size: 3, speed: 54 }, titan: { size: 7.5, speed: 24 }, ranger: { size: 3, speed: 38 }, crossbow: { size: 3, speed: 36 }, brawler: { size: 3, speed: 42 }, slayer: { size: 4, speed: 62 }, maiden: { size: 3.8, speed: 44 }, drunkard: { size: 6.4, speed: 34 }, ghost: { size: 3, speed: 46 }, knight: { size: 3.3, speed: 44 } };
/** Who can sit at the Heroes' table, one at a time. Their numbers grow with the `fame` of the table; `throws` is how far a blow sends them back. */
export const HEROES = {
  slayer: { name: 'Old demon hunter', short: 'Duels the biggest', life: 1100, dmg: 260, holds: 1, seek: 130, as: 'hunters' },
  maiden: { name: 'Shield maiden', short: 'Holds a crowd', life: 2000, dmg: 34, holds: 20, armor: 0.45, seek: 45, as: 'barracks' },
  drunkard: { name: 'Drunken giant', short: 'Knocks them back', life: 2300, dmg: 90, holds: 14, throws: 26, seek: 60, as: 'barracks' },
};
export const FORM_LEVEL = 4;
export const KINDS = {
  bolt: {
    place: 'tower', name: 'Bolt',
    steps: [{ cost: 60, range: 114, rate: 1.4, dmg: 14, pierce: 3 }, { cost: 100, range: 120, rate: 1.6, dmg: 24, pierce: 5 }, { cost: 150, range: 126, rate: 1.8, dmg: 36, pierce: 6 }],
    forms: {
      storm: { name: 'Stormbow', steps: [{ cost: 220, range: 128, rate: 1.8, dmg: 32, pierce: 6, fan: 3 }, { cost: 260, range: 132, rate: 1.9, dmg: 34, pierce: 6, fan: 5 }] },
      impaler: { name: 'Impaler', steps: [{ cost: 220, range: 165, rate: 0.75, dmg: 110, pierce: 4, as: 'impaler' }, { cost: 260, range: 180, rate: 0.75, dmg: 155, pierce: 6, share: 0.02, as: 'impaler' }] },
    },
  },
  cannon: {
    place: 'tower', name: 'Cannon',
    steps: [{ cost: 90, range: 104, rate: 0.55, dmg: 18, splash: 15 }, { cost: 140, range: 108, rate: 0.6, dmg: 32, splash: 18 }, { cost: 200, range: 112, rate: 0.65, dmg: 50, splash: 21 }],
    forms: {
      quake: { name: 'Earthshaker', steps: [{ cost: 260, range: 114, rate: 0.5, dmg: 90, splash: 30, stun: 0.8 }, { cost: 320, range: 118, rate: 0.5, dmg: 125, splash: 35, stun: 1.4 }] },
      hellfire: { name: 'Hellfire', steps: [{ cost: 260, range: 118, rate: 0.6, dmg: 42, splash: 22, fire: 20, lasts: 4 }, { cost: 320, range: 124, rate: 0.6, dmg: 50, splash: 25, fire: 32, lasts: 6 }] },
    },
  },
  frost: {
    place: 'tower', name: 'Frost',
    steps: [{ cost: 70, range: 94, rate: 0.7, dmg: 3, splash: 22, slow: 0.4 }, { cost: 100, range: 100, rate: 0.75, dmg: 6, splash: 26, slow: 0.45 }, { cost: 140, range: 106, rate: 0.8, dmg: 10, splash: 30, slow: 0.5 }],
    forms: {
      blizzard: { name: 'Blizzard', steps: [{ cost: 190, range: 88, rate: 2, dmg: 7, slow: 0.65 }, { cost: 240, range: 98, rate: 2, dmg: 11, slow: 0.7, hold: 2, every: 16 }] },
      shatter: { name: 'Shatterglass', steps: [{ cost: 190, range: 108, rate: 0.8, dmg: 13, splash: 32, slow: 0.5, brittle: 1.4 }, { cost: 240, range: 114, rate: 0.8, dmg: 17, splash: 35, slow: 0.5, brittle: 1.5, burst: 0.12 }] },
    },
  },
  beam: { // `dmg` a second at first, `most` times that after `warm` seconds on the same enemy
    place: 'tower', name: 'Soul beam',
    steps: [{ cost: 100, range: 96, rate: 5, dmg: 22, most: 4, warm: 4 }, { cost: 150, range: 102, rate: 5, dmg: 42, most: 4, warm: 4 }, { cost: 210, range: 108, rate: 5, dmg: 68, most: 4, warm: 4 }],
    forms: {
      prism: { name: 'Split prism', steps: [{ cost: 260, range: 110, rate: 5, dmg: 60, most: 4, warm: 4, rays: 3 }, { cost: 320, range: 114, rate: 5, dmg: 66, most: 4, warm: 4, rays: 5 }] },
      eater: { name: 'Soul eater', steps: [{ cost: 260, range: 118, rate: 5, dmg: 95, most: 4, warm: 4, feeds: 0.03 }, { cost: 320, range: 126, rate: 5, dmg: 130, most: 4, warm: 4, feeds: 0.05, keeps: true }] },
    },
  },
  barracks: { // `men` soldiers of `life` health, each keeping `holds` devils busy; the fallen are replaced after `back` seconds
    place: 'tower', name: 'Barracks',
    steps: [{ cost: 70, range: 80, men: 3, life: 70, dmg: 8, holds: 4, back: 10 }, { cost: 110, range: 84, men: 4, life: 120, dmg: 15, holds: 4, back: 10 }, { cost: 160, range: 88, men: 5, life: 190, dmg: 25, holds: 5, back: 9 }],
    forms: {
      shields: { name: 'Shieldwall', steps: [{ cost: 230, range: 92, men: 6, life: 420, dmg: 34, holds: 8, back: 9, armor: 0.3 }, { cost: 280, range: 96, men: 7, life: 600, dmg: 48, holds: 10, back: 8, armor: 0.5 }] },
      hunters: { name: 'Demon hunters', steps: [{ cost: 230, range: 100, men: 3, life: 300, dmg: 160, holds: 3, back: 9, as: 'hunters' }, { cost: 280, range: 110, men: 4, life: 420, dmg: 240, holds: 3, back: 8, as: 'hunters' }] },
      crossbow: { name: 'Crossbowmen', steps: [{ cost: 230, range: 96, men: 4, life: 230, dmg: 24, holds: 3, back: 9, shoots: 62, arrow: 60 }, { cost: 280, range: 104, men: 5, life: 320, dmg: 34, holds: 3, back: 8, shoots: 70, arrow: 90 }] },
    },
  },
  hook: { // `pulls` is how far it drags one back along its way; `slings` the share of a devil's health that hits whoever it lands on
    place: 'tower', name: 'Hook tower',
    steps: [{ cost: 90, range: 100, rate: 0.35, dmg: 40, pulls: 48 }, { cost: 130, range: 106, rate: 0.4, dmg: 75, pulls: 56 }, { cost: 190, range: 112, rate: 0.45, dmg: 125, pulls: 64 }],
    forms: {
      chains: { name: 'Many hooks', steps: [{ cost: 240, range: 116, rate: 0.45, dmg: 115, pulls: 68, hooks: 3 }, { cost: 300, range: 122, rate: 0.5, dmg: 150, pulls: 74, hooks: 5 }] },
      crusher: { name: 'Crushing claw', steps: [{ cost: 240, range: 116, rate: 0.45, dmg: 430, pulls: 66 }, { cost: 300, range: 122, rate: 0.5, dmg: 700, pulls: 72 }] },
      slinger: { name: 'Devil slinger', steps: [{ cost: 270, range: 122, rate: 0.35, dmg: 70, splash: 24, slings: 0.3 }, { cost: 340, range: 130, rate: 0.4, dmg: 100, splash: 28, slings: 0.45 }] },
    },
  },
  archers: {
    place: 'wall', name: 'Archers',
    steps: [{ cost: 50, range: 74, rate: 1, dmg: 6, arrows: 6 }, { cost: 75, range: 79, rate: 1.1, dmg: 10, arrows: 8 }, { cost: 100, range: 84, rate: 1.1, dmg: 14, arrows: 10 }],
    forms: {
      marksmen: { name: 'Marksmen', steps: [{ cost: 140, range: 118, rate: 1, dmg: 75, arrows: 3, as: 'marksmen' }, { cost: 170, range: 125, rate: 1, dmg: 95, arrows: 5, finish: 0.3, as: 'marksmen' }] },
      torch: { name: 'Fire archers', steps: [{ cost: 140, range: 86, rate: 1.1, dmg: 15, arrows: 11, burn: 9 }, { cost: 170, range: 90, rate: 1.2, dmg: 17, arrows: 14, burn: 15, catching: true }] },
    },
  },
  spears: { // each flies on through `pierce` devils
    place: 'wall', name: 'Spear throwers',
    steps: [{ cost: 60, range: 72, rate: 0.7, dmg: 18, pierce: 4 }, { cost: 90, range: 77, rate: 0.75, dmg: 30, pierce: 5 }, { cost: 120, range: 82, rate: 0.8, dmg: 44, pierce: 6 }],
    forms: {
      javelins: { name: 'Javelin guard', steps: [{ cost: 160, range: 86, rate: 0.85, dmg: 40, pierce: 5, fan: 3 }, { cost: 200, range: 90, rate: 0.9, dmg: 48, pierce: 6, fan: 4 }] },
      pinners: { name: 'Pinning spears', steps: [{ cost: 160, range: 88, rate: 0.8, dmg: 80, pierce: 7, stun: 0.8 }, { cost: 200, range: 94, rate: 0.8, dmg: 115, pierce: 9, stun: 1.2 }] },
    },
  },
  pots: { // `lobs` pots at a time, each at someone in the crowd
    place: 'wall', name: 'Bombardiers',
    steps: [{ cost: 70, range: 60, rate: 0.4, dmg: 11, splash: 10, lobs: 2 }, { cost: 100, range: 63, rate: 0.42, dmg: 15, splash: 10.5, lobs: 2 }, { cost: 140, range: 66, rate: 0.45, dmg: 21, splash: 11, lobs: 2 }],
    forms: {
      barrage: { name: 'Barrage', steps: [{ cost: 180, range: 70, rate: 0.5, dmg: 22, splash: 11.5, lobs: 4 }, { cost: 220, range: 74, rate: 0.55, dmg: 28, splash: 12.5, lobs: 6 }] },
      naphtha: { name: 'Naphtha', steps: [{ cost: 180, range: 68, rate: 0.45, dmg: 18, splash: 13, lobs: 2, fire: 11, lasts: 3 }, { cost: 220, range: 72, rate: 0.45, dmg: 24, splash: 14.5, lobs: 3, fire: 17, lasts: 4 }] },
    },
  },
  mages: { // `bolts` of light at the toughest, no armor stops them; one that `jumps` goes on from devil to devil, a `hex` lets them take that much more damage from everything for `lasts` seconds
    place: 'wall', name: 'Wall mages',
    steps: [{ cost: 80, range: 72, rate: 0.9, dmg: 38, bolts: 1 }, { cost: 110, range: 77, rate: 0.85, dmg: 40, bolts: 2 }, { cost: 150, range: 82, rate: 0.85, dmg: 56, bolts: 3 }],
    forms: {
      stormers: { name: 'Storm callers', steps: [{ cost: 180, range: 86, rate: 0.85, dmg: 62, bolts: 1, jumps: 6 }, { cost: 220, range: 90, rate: 0.9, dmg: 76, bolts: 1, jumps: 9 }] },
      hexers: { name: 'Hexers', steps: [{ cost: 180, range: 90, rate: 0.85, dmg: 80, bolts: 4, hex: 0.2, lasts: 4 }, { cost: 220, range: 96, rate: 0.9, dmg: 105, bolts: 5, hex: 0.3, lasts: 5 }] },
    },
  },
  tar: {
    place: 'trap', name: 'Tar pit', radius: 15,
    steps: [{ cost: 40, drag: 0.5 }, { cost: 60, drag: 0.65 }, { cost: 90, drag: 0.75 }],
    forms: {
      pitch: { name: 'Burning pitch', steps: [{ cost: 130, drag: 0.75, burn: 8 }, { cost: 160, drag: 0.75, burn: 15 }] },
      grasp: { name: 'Grasping hands', steps: [{ cost: 130, drag: 0.75, hold: 1.5 }, { cost: 160, drag: 0.75, hold: 2.5 }] },
    },
  },
  spikes: {
    place: 'trap', name: 'Spike pit', radius: 11,
    steps: [{ cost: 35, room: 30 }, { cost: 60, room: 70 }, { cost: 100, room: 150 }],
    forms: {
      maw: { name: 'Hungry maw', steps: [{ cost: 150, room: 150, eats: 5 }, { cost: 190, room: 150, eats: 10 }] },
      grave: { name: 'Giant grave', steps: [{ cost: 150, room: 160, wound: 0.1 }, { cost: 190, room: 220, wound: 0.2 }] },
    },
  },
  mine: {
    place: 'plot', name: 'Mine',
    steps: [{ cost: 60, pay: 30, hp: 60 }, { cost: 90, pay: 66, hp: 100 }, { cost: 150, pay: 124, hp: 150 }],
    forms: {
      vein: { name: 'Deep vein', steps: [{ cost: 200, pay: 170, hp: 220 }, { cost: 260, pay: 255, hp: 300 }] },
      well: { name: 'Soul well', steps: [{ cost: 200, pay: 110, mana: 0.9, hp: 220 }, { cost: 260, pay: 130, mana: 2, hp: 300 }] },
    },
  },
  forge: { // `edge` is extra damage, `runs` the same for `holds` seconds after a spell
    place: 'plot', name: 'Forge',
    steps: [{ cost: 80, discount: 0.1, hp: 60 }, { cost: 100, discount: 0.17, hp: 100 }, { cost: 150, discount: 0.25, hp: 150 }],
    forms: {
      guild: { name: 'Guild forge', steps: [{ cost: 200, discount: 0.33, hp: 220 }, { cost: 260, discount: 0.42, hp: 300 }] },
      war: { name: 'War forge', steps: [{ cost: 200, discount: 0.25, edge: 0.1, hp: 220 }, { cost: 260, discount: 0.25, edge: 0.2, hp: 300 }] },
      runes: { name: 'Rune forge', steps: [{ cost: 210, discount: 0.25, runs: 0.5, holds: 5, hp: 220 }, { cost: 270, discount: 0.25, runs: 0.9, holds: 6, hp: 300 }] },
    },
  },
  mason: {
    place: 'plot', name: 'Masons',
    steps: [{ cost: 70, mends: 5, hp: 60 }, { cost: 100, mends: 12, hp: 100 }, { cost: 150, mends: 22, hp: 150 }],
    forms: {
      raiser: { name: 'Wall raisers', steps: [{ cost: 200, mends: 30, raises: 0.3, hp: 220 }, { cost: 260, mends: 42, raises: 0.6, hp: 300 }] },
      thorn: { name: 'Spiked walls', steps: [{ cost: 200, mends: 26, thorns: 15, hp: 220 }, { cost: 260, mends: 34, thorns: 32, hp: 300 }] },
    },
  },
  school: { // spells cost `thrift` less and do `might` more; `echoes` is how strong they are when they strike again
    place: 'plot', name: 'Mage school',
    steps: [{ cost: 90, thrift: 0.1, might: 0.1, hp: 60 }, { cost: 120, thrift: 0.15, might: 0.2, hp: 100 }, { cost: 170, thrift: 0.2, might: 0.3, hp: 150 }],
    forms: {
      frugal: { name: 'Frugal order', steps: [{ cost: 200, thrift: 0.32, might: 0.35, hp: 220 }, { cost: 260, thrift: 0.42, might: 0.45, hp: 300 }] },
      echo: { name: 'Echo hall', steps: [{ cost: 210, thrift: 0.2, might: 0.3, echoes: 0.4, hp: 220 }, { cost: 270, thrift: 0.2, might: 0.35, echoes: 0.65, hp: 300 }] },
    },
  },
  lookout: { // towers and archers reach `sight` further; the strongest devil takes `marks` more damage; `rings` is how many seconds everyone shoots twice as fast after a breach
    place: 'plot', name: 'Watchtower',
    steps: [{ cost: 90, sight: 0.05, hp: 60 }, { cost: 120, sight: 0.08, hp: 100 }, { cost: 170, sight: 0.12, hp: 150 }],
    forms: {
      eagle: { name: 'Eagle nest', steps: [{ cost: 210, sight: 0.17, hp: 220 }, { cost: 270, sight: 0.22, hp: 300 }] },
      marker: { name: 'Spotters', steps: [{ cost: 200, sight: 0.12, marks: 0.3, hp: 220 }, { cost: 260, sight: 0.12, marks: 0.5, hp: 300 }] },
      alarm: { name: 'Alarm bell', steps: [{ cost: 210, sight: 0.12, rings: 8, hp: 220 }, { cost: 260, sight: 0.12, rings: 14, hp: 300 }] },
    },
  },
  tavern: { // `brawlers` fight at the gates and are back every wave; a hero from HEROES, or up to `recalls` of the fallen as ghosts
    place: 'plot', name: 'Tavern',
    steps: [{ cost: 90, brawlers: 2, life: 150, dmg: 18, holds: 4, hp: 60 }, { cost: 120, brawlers: 3, life: 220, dmg: 28, holds: 4, hp: 100 }, { cost: 170, brawlers: 4, life: 300, dmg: 40, holds: 4, hp: 150 }],
    forms: {
      feast: { name: 'Full house', steps: [{ cost: 220, brawlers: 7, life: 340, dmg: 46, holds: 4, hp: 220 }, { cost: 280, brawlers: 10, life: 420, dmg: 60, holds: 4, hp: 300 }] },
      heroes: { name: 'Heroes\' table', steps: [{ cost: 240, fame: 1, hp: 220 }, { cost: 300, fame: 1.7, hp: 300 }] },
      fallen: { name: 'Hall of the fallen', steps: [{ cost: 230, brawlers: 4, life: 300, dmg: 40, holds: 4, recalls: 8, hp: 220 }, { cost: 290, brawlers: 4, life: 340, dmg: 48, holds: 4, recalls: 16, hp: 300 }] },
    },
  },
  camp: { // `tithe` is gold for every kill within `reach`
    place: 'claim', name: 'Gold camp',
    steps: [{ cost: 90, pay: 50, hp: 150 }, { cost: 140, pay: 105, hp: 280 }, { cost: 210, pay: 180, hp: 480 }],
    forms: {
      keep: { name: 'Gold keep', steps: [{ cost: 270, pay: 215, hp: 1100, range: 84, rate: 1, dmg: 14, arrows: 8, as: 'archers' }, { cost: 330, pay: 285, hp: 1800, range: 92, rate: 1.1, dmg: 20, arrows: 12, as: 'archers' }] },
      reaper: { name: 'Reaper camp', steps: [{ cost: 270, pay: 190, hp: 700, reach: 80, tithe: 0.4 }, { cost: 330, pay: 225, hp: 950, reach: 95, tithe: 0.8 }] },
    },
  },
  // Ruins to restore and helpers to hire, on some maps only: paid for once, no levels. `offer` is what the card says, and the horde does not see `unseen` ones coming when it picks its way.
  shrine: { place: 'shrine', name: 'Storm shrine', offer: 'Restore the shrine', steps: [{ cost: 380, range: 122, rate: 0.7, dmg: 85, chain: 12 }] },
  nest: { place: 'nest', name: "Dragon's nest", offer: 'Hatch the egg', steps: [{ cost: 420, range: 118, rate: 0.28, dmg: 90, breath: 13, fire: 34, lasts: 3 }] },
  cave: { place: 'cave', name: "Giant's cave", offer: 'Hire the giant', steps: [{ cost: 350, range: 92, men: 1, life: 2400, dmg: 85, holds: 14, back: 18, unseen: true }] },
  light: { place: 'light', name: 'Lighthouse', offer: 'Light the lamp', steps: [{ cost: 340, range: 150, rate: 0.4, dmg: 20, glare: 15, brittle: 1.5, stun: 0.7 }] },
  ship: { place: 'ship', name: 'Corsair ship', offer: 'Hire the corsairs', steps: [{ cost: 400, range: 270, rate: 0.3, dmg: 70, splash: 17, guns: 4 }] },
  chapel: { place: 'chapel', name: 'Old chapel', offer: 'Restore the chapel', steps: [{ cost: 360, range: 120, rate: 0.25, dmg: 45, tolls: 0.5 }] },
  tomb: { place: 'tomb', name: "Knights' tomb", offer: 'Wake the knights', steps: [{ cost: 400, range: 190, rate: 0.12, dmg: 130, pierce: 14, riders: 5 }] },
  mangonel: { place: 'mangonel', name: 'Old mangonel', offer: 'Mend the mangonel', steps: [{ cost: 380, range: 235, rate: 0.16, dmg: 190, splash: 26, big: true }] },
  caravan: { place: 'caravan', name: 'Caravan camp', offer: 'Hire the caravan', steps: [{ cost: 300, fare: 24, pace: 30, wary: 34 }] }, // earns `fare` at the end of each trip, and stands still with devils within `wary`
  sluice: { place: 'sluice', name: 'Lava sluice', offer: 'Mend the sluice', steps: [{ cost: 360, range: 190, rate: 0.07, pours: 30, lasts: 6, unseen: true }] }, // the way it pours is `sluice` in js/maps.js
  griffin: { place: 'griffin', name: "Griffin's crag", offer: 'Tame the griffin', steps: [{ cost: 420, range: 330, rate: 0.16, dmg: 110, splash: 24, dives: true, unseen: true }] },
  lodge: { place: 'lodge', name: "Rangers' lodge", offer: 'Hire the rangers', steps: [{ cost: 320, range: 92, men: 4, life: 260, dmg: 25, holds: 3, back: 12, shoots: 72, arrow: 75, unseen: true }] },
};
export const LURE = 60; // how far a camp draws passing hounds off their way, as walking distance
/** The numbers of what stands on a slot at a level. Undefined past the last level, and for a form that does not exist. */
export const gear = ({ kind, level, form }) => (level < FORM_LEVEL ? KINDS[kind].steps[level - 1] : KINDS[kind].forms[form]?.steps?.[level - FORM_LEVEL]);
// Every section starts with a palisade.
export const WALL = { names: ['Palisade', 'Stone wall', 'Bastion wall'], cost: [0, 70, 150], hp: [350, 900, 2200], repair: [20, 45, 90] }; // `repair` is the price of a full repair

// One guard on every standing section without archers, so a few stragglers can't gnaw at an unwatched wall for minutes.
export const GUARD = { range: 46, dmg: 4 };

// Tapped onto the field during a fight. `heals` is the share of full health that walls and buildings get back; soldiers get all of it.
// `radius` is half the width of a Dragon ride, `long` the longest line it can burn.
export const POWERS = {
  smite: { name: 'Smite', blurb: 'Lightning on a small spot', mana: 14, radius: 15, dmg: 26, delay: 0.1 },
  meteor: { name: 'Meteor', blurb: 'A burning rock flattens a crowd', mana: 45, radius: 36, dmg: 60, delay: 0.7 },
  freeze: { name: 'Freeze', blurb: 'Stops everyone in a wide circle for 4 seconds', mana: 32, radius: 46, dmg: 0, delay: 0.1, hold: 4 },
  blessing: { name: 'Blessing', blurb: 'Heals soldiers, walls and buildings in the circle, and the fallen get up again', mana: 45, radius: 55, dmg: 0, delay: 0.1, heals: 0.5 },
  knights: { name: 'Call to arms', short: 'Knights', blurb: 'Five knights ride in along the road, knock small devils over and hold the spot for 18 seconds', mana: 45, radius: 16, dmg: 0, delay: 0.1, men: 5, life: 160, blow: 12, tramples: 18, holds: 4, lasts: 18 },
  dragon: { name: 'Dragon ride', short: 'Dragon', blurb: 'Drag a line: a dragon flies along it and burns the ground for 4 seconds', mana: 50, radius: 13, dmg: 0, delay: 0.1, long: 160, fire: 40, lasts: 4 },
};
export const MANA = { max: 100, start: 60, perSecond: 2.6 };
export const POWER_GROWTH = 1.07;

// ---------- the horde ----------

// `brief` fits on one line of the wave info, `blurb` is what its tooltip says.
// `size` is the body radius, `atk` the damage per blow (one a second), `fear` how far it goes to avoid towers,
// `takes` scales the damage from a kind, `raids` sends it to your most valuable building, `hunts` to a gold camp near its way.
// `king` marks bosses, whom nothing holds, throws or swallows. `flies` is how high above the ground it is drawn: it passes over everything, and nothing on the ground touches it.
// `heals` is the share of their health the devils within `reach` get back each second, `blast` what its death does to soldiers, walls and buildings within `reach`,
// `swims` lets it cross lava anywhere, 
// `digs` takes it under standing walls, `hurls` is how far it throws at them, once in `every` seconds, `raises` how many of the dead within `reach` it calls up every two seconds, `brood` the Mites that crawl out of it.
// `trick` is what a boss does every `every` seconds once somebody is within `reach`, after standing still for `winds` seconds and before `rests` more:
// 'gulp' swallows the nearest soldier and gives back `heals` of its health, 'web' shuts the `count` nearest towers for `lasts` seconds or `taps` taps, 'drum' makes the devils around it run `haste` faster for `lasts` seconds.
export const ENEMIES = {
  imp: { name: 'Devil', brief: 'The bulk of the horde', many: 'Devils', blurb: 'Tiny, red and endless: the bulk of the horde. Anything kills it.', hp: 9, speed: 34, atk: 1, bounty: 0.42, fear: 1, size: 2.3 },
  hound: { name: 'Hound', brief: 'Fast, hunts gold camps', many: 'Hounds', blurb: 'Fast, and turns on gold camps. Cannons barely hurt it: use Bolts and archers.', hp: 11, speed: 58, atk: 1, bounty: 0.6, fear: 0.3, size: 2.8, hunts: true, takes: { cannon: 0.3 } },
  mite: { name: 'Mite', brief: 'Weak, but packed tight', many: 'Mites', blurb: 'Weaker still, and packed tight. Use Cannons.', hp: 4, speed: 40, atk: 0.4, bounty: 0.15, fear: 0.6, size: 1.8 },
  brute: { name: 'Brute', brief: 'Armored, smashes walls', many: 'Brutes', blurb: 'Armored: Bolts and arrows barely hurt it. Smashes walls. Use Cannons, Soul beams and Wall mages.', hp: 120, speed: 22, atk: 12, bounty: 5, fear: 0.6, size: 4.6, takes: { bolt: 0.3, archers: 0.25, spears: 0.6 } },
  raider: { name: 'Raider', brief: 'Runs for your best building', many: 'Raiders', blurb: 'Runs for your most valuable building, gold camps too. Slow it with Frost.', hp: 34, speed: 52, atk: 4, bounty: 2, fear: 2, size: 2.8, raids: true },
  tusker: { name: 'Tusker', brief: 'Champion: runs you over', many: 'Tuskers', blurb: 'The champion of wave 10, a boar with a burning mane. Soldiers can\'t stop it. Freeze it, and burn it down with Soul beams.', hp: 1150, speed: 17, atk: 60, bounty: 120, fear: 0.4, size: 8, king: true, takes: { cannon: 0.5, pots: 0.5 } },
  headsman: { name: 'Headsman', brief: 'Champion: chops walls', many: 'Headsmen', blurb: 'The champion of wave 10. His axe goes through walls, and soldiers can\'t stop him. Freeze him, and burn him down with Soul beams.', hp: 1000, speed: 15, atk: 55, bounty: 120, fear: 0.4, size: 8, king: true, takes: { cannon: 0.5, pots: 0.5 } },
  gatehound: { name: 'Gatehound', brief: 'Champion: three heads', many: 'Gatehounds', blurb: 'The champion of wave 10, watchdog of the Mouth. It is quick for its size, and soldiers can\'t stop it. Freeze it, and burn it down with Soul beams.', hp: 1250, speed: 18, atk: 60, bounty: 120, fear: 0.4, size: 8, king: true, takes: { cannon: 0.5, pots: 0.5 } },
  maw: { name: 'Bellymaw', brief: 'Swallows your soldiers', many: 'Bellymaws', blurb: 'His tongue takes the nearest soldier, and he heals from it. When he opens his mouth, send your soldiers away.', hp: 1200, speed: 15, atk: 60, bounty: 120, fear: 0.4, size: 12, king: true, reach: 62, trick: { kind: 'gulp', every: 8, winds: 1, rests: 1.5, heals: 0.05 }, takes: { cannon: 0.5, pots: 0.5 } },
  bomber: { name: 'Bomber', brief: 'Blows up walls and men', many: 'Bombers', blurb: 'Blows up on soldiers, walls and buildings, or where it dies. Shoot it early.', hp: 20, speed: 42, atk: 1, bounty: 1.6, fear: 0.4, size: 2.9, blast: 70, reach: 15 },
  shaman: { name: 'Shaman', brief: 'Heals the others: smite it', many: 'Shamans', blurb: 'Heals the devils around it. Smite it: lightning loves its staff.', hp: 60, speed: 30, atk: 2, bounty: 6, fear: 1.4, size: 3.2, heals: 0.1, reach: 34, takes: { smite: 6 } },
  winged: { name: 'Winged devil', brief: 'Flies over your walls', many: 'Winged devils', blurb: 'Flies over walls, traps and soldiers. Cannons can\'t aim that high: use Bolts, archers and Wall mages.', hp: 16, speed: 40, atk: 2, bounty: 1.2, fear: 0, size: 2.7, flies: 11, takes: { cannon: 0 } },
  brood: { name: 'Broodmother', brief: 'Bursts into Mites', many: 'Broodmothers', blurb: 'Bursts into Mites when it dies. Keep a Cannon behind the front.', hp: 90, speed: 24, atk: 5, bounty: 3, fear: 0.6, size: 4.4, brood: 8 },
  digger: { name: 'Digger', brief: 'Tunnels under walls', many: 'Diggers', blurb: 'Tunnels under your walls, and nothing can reach it down there. Kill it on the way, or keep soldiers in its path.', hp: 48, speed: 31, atk: 5, bounty: 2.4, fear: 0.5, size: 3.6, digs: true },
  caller: { name: 'Bonecaller', brief: 'Raises the dead: burn them', many: 'Bonecallers', blurb: 'Raises the devils that fall around it as bones. Kill it first, or use fire: burnt bodies stay down.', hp: 75, speed: 28, atk: 2, bounty: 6, fear: 1.2, size: 3.4, raises: 4, reach: 40, takes: { bell: 2 } },
  scorpion: { name: 'Scorpion', brief: 'Hurls rocks at walls', many: 'Scorpions', blurb: 'Stops far from your walls and hurls rocks at them with its tail. Go out and get it: Barracks and towers beside the roads.', hp: 70, speed: 26, atk: 45, every: 3.5, bounty: 5, fear: 0.4, size: 4.4, hurls: 105 },
  salamander: { name: 'Salamander', brief: 'Swims through the lava', many: 'Salamanders', blurb: 'Needs no bridge: it swims through the lava, and only its fin shows. Frost turns it to stone.', hp: 55, speed: 30, atk: 6, bounty: 2.6, fear: 0.3, size: 3.9, swims: true, takes: { frost: 5 } },
  warlord: { name: 'Warlord', brief: 'His drum makes them run', many: 'Warlords', blurb: 'The last one. When he drums, all devils around him run faster. Freeze or slow the crowd he walks in.', hp: 3600, speed: 14, atk: 80, bounty: 200, fear: 0.2, size: 13, king: true, reach: 90, trick: { kind: 'drum', every: 12, winds: 1, rests: 0.9, lasts: 4, haste: 0.5 }, takes: { cannon: 0.5, pots: 0.5 } },
  risen: { name: 'Bone devil', brief: 'Raised from the dead', many: 'Bone devils', blurb: 'A dead devil on its feet again. It pays nothing.', hp: 7, speed: 26, atk: 1, bounty: 0, fear: 0.6, size: 2.3, takes: { bell: 4 } },
  widow: { name: 'Cinder Widow', brief: 'Webs your towers shut', many: 'Cinder Widows', blurb: 'She throws webs over towers, and they stop shooting. Tap a webbed tower three times to tear it free. Frost hurts her most.', hp: 1500, speed: 14, atk: 70, bounty: 150, fear: 0.2, size: 12, king: true, reach: 95, trick: { kind: 'web', every: 10, winds: 1, rests: 0.9, count: 2, lasts: 8, taps: 3 }, takes: { cannon: 0.5, pots: 0.5, frost: 5 } },
};
export const HP_GROWTH = 1.135;
export const LATE_GROWTH = 1.05; // on top of that after wave 10, when towers take their final forms
export const HARD = 1.25; // enemy health in a battle's hard trial
export const SPARED = 2; // how many town buildings may fall in a win of three stars
export const waveBonus = (wave) => 36 + wave * 4;
export const EARLY_BONUS = 0.5; // share of the living enemies' bounty paid for calling the next wave on top of them

// One list per map, one row per wave with at most four entries, or the bar at the top gets too long; each is [type, count, seconds to pour in, seconds before the first].
// Every map brings enemies of its own, and keeps one of them for the second half. Wave 10 brings a champion, only the last wave a boss.
const ALL_WAVES = { 1: [
  [['imp', 60, 8, 0]],
  [['imp', 90, 9, 0]],
  [['imp', 100, 9, 0], ['hound', 25, 3, 5]],
  [['imp', 135, 10, 0], ['hound', 40, 4, 4]],
  [['imp', 125, 9, 0], ['brute', 5, 4, 3]],
  [['imp', 150, 9, 0], ['mite', 90, 6, 3], ['hound', 35, 4, 6]],
  [['imp', 190, 10, 0], ['brute', 8, 5, 3]],
  [['imp', 180, 9, 0], ['raider', 24, 3, 5]],
  [['imp', 220, 11, 0], ['mite', 150, 8, 3], ['brute', 10, 5, 4]],
  [['imp', 240, 12, 0], ['tusker', 1, 1, 4]],
  [['imp', 230, 10, 0], ['hound', 100, 8, 4], ['bomber', 12, 4, 5]],
  [['imp', 300, 12, 0], ['raider', 45, 4, 5]],
  [['imp', 340, 13, 0], ['mite', 230, 9, 3], ['brute', 14, 7, 4]],
  [['imp', 360, 13, 0], ['hound', 110, 7, 6], ['shaman', 4, 8, 2]],
  [['imp', 320, 13, 0], ['brute', 24, 10, 2], ['shaman', 4, 8, 4]],
  [['imp', 420, 14, 0], ['mite', 250, 10, 3], ['raider', 60, 6, 6]],
  [['imp', 470, 15, 0], ['hound', 160, 9, 6], ['bomber', 40, 9, 5]],
  [['imp', 330, 12, 0], ['brute', 38, 12, 2], ['raider', 80, 7, 7]],
  [['imp', 620, 16, 0], ['mite', 380, 12, 4], ['bomber', 30, 8, 7]],
  [['imp', 640, 17, 0], ['brute', 26, 12, 4], ['maw', 1, 1, 6], ['shaman', 6, 9, 5]],
], 2: [
  [['imp', 60, 8, 0]],
  [['imp', 80, 9, 0], ['mite', 30, 4, 4]],
  [['imp', 110, 9, 0], ['hound', 22, 3, 5]],
  [['imp', 110, 9, 0], ['winged', 14, 6, 3]],
  [['imp', 140, 10, 0], ['mite', 90, 6, 3]],
  [['imp', 140, 9, 0], ['brute', 7, 5, 3], ['winged', 14, 5, 5]],
  [['imp', 180, 10, 0], ['raider', 20, 4, 4]],
  [['imp', 170, 10, 0], ['brood', 9, 6, 2], ['hound', 40, 4, 6]],
  [['imp', 210, 11, 0], ['winged', 45, 8, 4]],
  [['imp', 230, 12, 0], ['brute', 10, 7, 3], ['headsman', 1, 1, 5]],
  [['imp', 240, 11, 0], ['brood', 18, 9, 2], ['bomber', 14, 4, 6]],
  [['imp', 280, 12, 0], ['hound', 120, 8, 4], ['raider', 25, 4, 6]],
  [['imp', 330, 13, 0], ['winged', 80, 10, 3], ['shaman', 4, 6, 4]],
  [['imp', 340, 13, 0], ['brute', 20, 9, 2], ['brood', 18, 9, 4]],
  [['imp', 380, 13, 0], ['mite', 260, 10, 3], ['bomber', 35, 8, 5]],
  [['imp', 390, 14, 0], ['raider', 60, 6, 6], ['winged', 80, 9, 4]],
  [['imp', 400, 14, 0], ['brute', 30, 11, 2], ['shaman', 6, 9, 3]],
  [['imp', 460, 15, 0], ['brood', 36, 12, 3], ['hound', 150, 8, 6]],
  [['imp', 560, 16, 0], ['winged', 140, 12, 4], ['bomber', 40, 9, 6]],
  [['imp', 620, 17, 0], ['brood', 30, 12, 4], ['widow', 1, 1, 6], ['winged', 90, 8, 12]],
], 3: [
  [['imp', 60, 8, 0]],
  [['imp', 85, 9, 0], ['hound', 10, 2, 5]],
  [['imp', 110, 9, 0], ['mite', 40, 5, 3]],
  [['imp', 120, 9, 0], ['hound', 30, 4, 4]],
  [['imp', 140, 10, 0], ['brute', 6, 5, 3]],
  [['imp', 140, 9, 0], ['digger', 10, 5, 3]],
  [['imp', 180, 10, 0], ['mite', 60, 5, 3], ['raider', 20, 4, 5]],
  [['imp', 180, 10, 0], ['digger', 18, 6, 2], ['hound', 40, 4, 6]],
  [['imp', 220, 11, 0], ['brute', 10, 6, 3], ['bomber', 12, 4, 6]],
  [['imp', 240, 12, 0], ['mite', 120, 8, 3], ['tusker', 1, 1, 5]],
  [['imp', 240, 11, 0], ['digger', 24, 8, 2], ['winged', 40, 7, 4]],
  [['imp', 290, 12, 0], ['raider', 45, 5, 5], ['shaman', 4, 7, 3]],
  [['imp', 330, 13, 0], ['brood', 16, 9, 2], ['hound', 100, 8, 5]],
  [['imp', 350, 13, 0], ['digger', 45, 9, 3], ['bomber', 20, 7, 5]],
  [['imp', 380, 13, 0], ['brute', 18, 9, 2], ['winged', 90, 9, 4]],
  [['imp', 400, 14, 0], ['mite', 260, 10, 3], ['digger', 50, 10, 4]],
  [['imp', 430, 14, 0], ['brute', 34, 12, 2], ['shaman', 6, 9, 3]],
  [['imp', 470, 15, 0], ['brood', 30, 12, 3], ['raider', 80, 7, 6]],
  [['imp', 580, 16, 0], ['digger', 80, 12, 3], ['winged', 90, 10, 5]],
  [['imp', 620, 17, 0], ['digger', 50, 10, 4], ['brood', 24, 10, 6], ['maw', 1, 1, 5]],
], 4: [
  [['imp', 60, 8, 0]],
  [['imp', 85, 9, 0], ['mite', 25, 4, 4]],
  [['imp', 110, 9, 0], ['hound', 22, 3, 5]],
  [['imp', 115, 9, 0], ['caller', 2, 4, 3]],
  [['imp', 140, 10, 0], ['brute', 6, 5, 3]],
  [['imp', 140, 9, 0], ['caller', 4, 6, 3], ['hound', 30, 4, 5]],
  [['imp', 180, 10, 0], ['raider', 22, 4, 5]],
  [['imp', 180, 10, 0], ['brute', 9, 6, 3], ['caller', 4, 6, 4]],
  [['imp', 210, 11, 0], ['mite', 120, 8, 3], ['shaman', 3, 6, 3]],
  [['imp', 200, 12, 0], ['mite', 60, 6, 3], ['headsman', 1, 1, 9]],
  [['imp', 220, 11, 0], ['hound', 60, 6, 4]],
  [['imp', 280, 12, 0], ['caller', 6, 9, 2], ['bomber', 16, 5, 5]],
  [['imp', 310, 13, 0], ['brute', 13, 9, 2], ['raider', 28, 5, 6]],
  [['imp', 340, 13, 0], ['winged', 70, 9, 3], ['shaman', 4, 7, 3]],
  [['imp', 380, 13, 0], ['caller', 8, 10, 2], ['brood', 16, 9, 4]],
  [['imp', 390, 14, 0], ['mite', 260, 10, 3], ['hound', 120, 8, 6]],
  [['imp', 420, 14, 0], ['caller', 8, 10, 2], ['brute', 26, 11, 4]],
  [['imp', 460, 15, 0], ['raider', 80, 7, 6], ['bomber', 40, 9, 4]],
  [['imp', 580, 16, 0], ['caller', 12, 12, 2], ['winged', 90, 10, 5]],
  [['imp', 600, 17, 0], ['caller', 12, 12, 3], ['brute', 24, 11, 5], ['widow', 1, 1, 6]],
], 5: [
  [['imp', 60, 8, 0]],
  [['imp', 85, 9, 0], ['mite', 25, 4, 4]],
  [['imp', 110, 9, 0], ['hound', 22, 3, 5]],
  [['imp', 115, 9, 0], ['scorpion', 2, 4, 3]],
  [['imp', 140, 10, 0], ['brute', 6, 5, 3]],
  [['imp', 140, 9, 0], ['scorpion', 4, 6, 3], ['hound', 30, 4, 5]],
  [['imp', 180, 10, 0], ['raider', 22, 4, 5]],
  [['imp', 180, 10, 0], ['brute', 9, 6, 3], ['scorpion', 5, 6, 4]],
  [['imp', 220, 11, 0], ['mite', 130, 8, 3], ['bomber', 10, 4, 5]],
  [['imp', 200, 12, 0], ['mite', 60, 6, 3], ['headsman', 1, 1, 9]],
  [['imp', 240, 11, 0], ['winged', 45, 7, 4]],
  [['imp', 280, 12, 0], ['scorpion', 8, 9, 2], ['shaman', 4, 6, 4]],
  [['imp', 310, 13, 0], ['brute', 13, 9, 2], ['raider', 28, 5, 6]],
  [['imp', 340, 13, 0], ['winged', 80, 9, 3], ['bomber', 20, 7, 4]],
  [['imp', 380, 13, 0], ['scorpion', 11, 10, 2], ['brood', 14, 9, 4]],
  [['imp', 390, 14, 0], ['mite', 260, 10, 3], ['hound', 120, 8, 6]],
  [['imp', 420, 14, 0], ['scorpion', 12, 10, 2], ['brute', 26, 11, 4]],
  [['imp', 460, 15, 0], ['raider', 80, 7, 6], ['bomber', 40, 9, 4]],
  [['imp', 580, 16, 0], ['scorpion', 16, 12, 2], ['winged', 90, 10, 5]],
  [['imp', 600, 17, 0], ['scorpion', 12, 12, 3], ['maw', 1, 1, 6], ['widow', 1, 1, 8]],
], 6: [
  [['imp', 60, 8, 0]],
  [['imp', 85, 9, 0], ['mite', 25, 4, 4]],
  [['imp', 110, 9, 0], ['hound', 22, 3, 5]],
  [['imp', 115, 9, 0], ['salamander', 6, 4, 3]],
  [['imp', 140, 10, 0], ['brute', 6, 5, 3]],
  [['imp', 150, 9, 0], ['salamander', 14, 6, 3], ['hound', 30, 4, 5]],
  [['imp', 170, 10, 0], ['raider', 18, 4, 5]],
  [['imp', 190, 10, 0], ['brute', 9, 6, 3], ['salamander', 12, 6, 4]],
  [['imp', 220, 11, 0], ['mite', 130, 8, 3], ['scorpion', 6, 6, 4]],
  [['imp', 200, 12, 0], ['mite', 60, 6, 3], ['gatehound', 1, 1, 9]],
  [['imp', 230, 11, 0], ['winged', 40, 7, 4]],
  [['imp', 280, 12, 0], ['salamander', 30, 9, 2], ['shaman', 4, 6, 4]],
  [['imp', 310, 13, 0], ['brute', 13, 9, 2], ['digger', 28, 6, 5]],
  [['imp', 340, 13, 0], ['scorpion', 10, 9, 2], ['bomber', 20, 7, 4]],
  [['imp', 330, 13, 0], ['salamander', 30, 9, 3]],
  [['imp', 380, 14, 0], ['brute', 22, 10, 2], ['hound', 110, 8, 6]],
  [['imp', 420, 14, 0], ['salamander', 45, 11, 2], ['brute', 26, 11, 4]],
  [['imp', 460, 15, 0], ['raider', 80, 7, 6], ['scorpion', 12, 9, 4]],
  [['imp', 580, 16, 0], ['winged', 90, 10, 5], ['salamander', 60, 12, 3]],
  [['imp', 600, 17, 0], ['brute', 24, 11, 5], ['salamander', 40, 12, 3], ['warlord', 1, 1, 6]],
] };
const WAVES = ALL_WAVES[MAP.id];
/** Every enemy of a map, in the order they turn up. */
export const castOf = (id) => [...new Set(ALL_WAVES[id].flat().map(([type]) => type))];
export const LAST_WAVE = WAVES.length;
export const waveGroups = (wave) => WAVES[wave - 1].map(([type, count, spread, after]) => ({ type, count, spread, after }));

// Points every few units along a smooth curve through all of `p` (Catmull-Rom).
export function curve(p) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const [a, b, c, d] = [p[i - 2] ?? p[i - 1], p[i - 1], p[i], p[i + 1] ?? p[i]];
    const n = Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 4);
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const mix = (key) => b[key] + 0.5 * t * (c[key] - a[key] + t * (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key] + t * (3 * (b[key] - c[key]) + d[key] - a[key])));
      out.push(Object.fromEntries(Object.keys(b).map((key) => [key, mix(key)])));
    }
  }
  return out;
}

// ---------- high ground ----------

export const CLIMB = 0.55; // speed on high ground
const [roadPoints, riftPoints] = [ROADS.flatMap(curve), curve(RIFT)];
/** High ground fills all the land between the roads, so the roads run through valleys. How deep inside it a point lies; negative in a valley. */
export function highGround(x, y) {
  const gap = (list, r) => { let best = Infinity; for (const p of list) best = Math.min(best, Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2) - (p.w ?? 0)); return best - r; };
  return Math.min(gap(roadPoints, 13), gap(riftPoints, 7), gap(PORTALS, 23), outside(x, y) - 24);
}
