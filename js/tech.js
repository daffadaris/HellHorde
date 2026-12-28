// The tech tree: what the souls of slain devils open and improve for every battle from then on.
// A battle keeps the tree it began with in `game.tech`: ranks by node id. Without one (tests, old saves) all is open and nothing improved.
import { KINDS, POWERS, REFUND } from './data.js';

export const TABS = { powers: 'Spells', towers: 'Towers', soldiers: 'Units', town: 'Town', walls: 'Walls', base: 'Base' };
/** How large the page of a tab is. The smallest phone shows 580 by 318 of it at a time, the rest is dragged into view. */
export const BOARDS = { powers: [1000, 500], towers: [1000, 500], soldiers: [700, 420], town: [860, 500], base: [700, 420] };
export const SCREEN = [580, 318];
export const SOULS = { perKill: 0.1, won: 100, star: 50, trial: 1.5 }; // `trial` multiplies what the dead of a hard trial are worth

/** What one rank of a node adds: `pool` to the most mana and to the start, `vials` mana at the start, `dew` mana after each wave, `taxes` gold after each wave, `salvage` to the share a sale pays back, `gather` to the souls of the dead. */
export const GAIN = { pool: 15, vials: 10, dew: 5, taxes: 5, salvage: 0.05, gather: 0.05 };

/** By id. Kinds, forms and powers are nodes of the same name. `needs` is the node before it, `also` a second one, `wins` the battle that must be won first, `gift` the battle whose win gives it for nothing. `costs` has one price per rank, `at` is the place of a group in its tab in the units of BOARDS and the side its small nodes fan out to (-1 up, 1 down), `of` the group a small node belongs to. */
export const NODES = {};
const group = (tab, at, id, big, small = {}) => {
  NODES[id] = { id, tab, at, costs: [], ...big };
  for (const [key, node] of Object.entries(small)) NODES[key] = { id: key, tab, of: id, needs: id, ...node };
};
const climb = (first, ranks = 5) => Array.from({ length: ranks }, (_, i) => first * (i + 1));
const percent = (share) => `${Math.round(share * 100)}%`;

// ---------- better versions of what you have ----------

// Kind or power: name of the node, what each rank adds, to which numbers, its text and its sign: a sword for damage, a ring for reach.
const BETTER = {
  bolt: ['Sharp bolts', 0.08, ['dmg'], (p) => `Bolts hit ${p} harder`, 'arms'],
  cannon: ['Heavy shells', 0.08, ['dmg', 'fire'], (p) => `Shells and their fire hit ${p} harder`, 'arms'],
  frost: ['Long winter', 0.05, ['range', 'splash', 'dmg'], (p) => `Reaches ${p} further, over ${p} more ground`, 'reach'],
  gale: ['Strong lungs', 0.1, ['catches', 'dmg'], (p) => `Blows ${p} more of them away`, 'up'],
  beam: ['Hotter beam', 0.08, ['dmg'], (p) => `Beams burn ${p} hotter`, 'arms'],
  bone: ['Thick bones', 0.08, ['dmg', 'cut', 'life'], (p) => `Skeletons and their tower are ${p} stronger`, 'arms'],
  drum: ['Big drums', 0.06, ['range', 'haste'], (p) => `Heard ${p} further, and ${p} more stirring`, 'reach'],
  kennel: ['Strong jaws', 0.08, ['dmg', 'life'], (p) => `Dogs are ${p} stronger`, 'arms'],
  alchemist: ['Strong acid', 0.08, ['dmg', 'pool', 'acid'], (p) => `Acid bites ${p} harder and stays ${p} longer`, 'arms'],
  hook: ['Long chains', 0.07, ['pulls', 'dmg', 'slings'], (p) => `Drags them ${p} further and hits ${p} harder`, 'reach'],
  mirror: ['Polished glass', 0.08, ['dmg', 'burn'], (p) => `Its light burns ${p} hotter`, 'arms'],
  witch: ['Old curses', 0.07, ['pig', 'range'], (p) => `Piglets stay piglets ${p} longer, and it reaches ${p} further`, 'time'],
  blade: ['Whetstone', 0.08, ['dmg', 'saw'], (p) => `Blades cut ${p} deeper`, 'arms'],
  bramble: ['Deep roots', 0.08, ['dmg', 'lasts', 'balm'], (p) => `Thorns are ${p} sharper and last ${p} longer`, 'time'],
  archers: ['Fine arrows', 0.08, ['dmg', 'burn'], (p) => `Arrows hit ${p} harder`, 'arms'],
  tar: ['Thick tar', 0.04, ['drag', 'burn', 'hold'], (p) => `Everything it does is ${p} stronger`, 'up'],
  spikes: ['Deep pit', 0.12, ['room', 'eats'], (p) => `Swallows ${p} more`, 'up'],
  mine: ['Rich ore', 0.06, ['pay', 'mana'], (p) => `Mines give ${p} more`, 'coin'],
  treasury: ['Big coffers', 0.06, ['interest', 'cap'], (p) => `Pays ${p} more interest`, 'coin'],
  market: ['More stalls', 0.06, ['pay', 'share'], (p) => `Brings in ${p} more, next door too`, 'coin'],
  forge: ['Good steel', 0.05, ['discount', 'edge'], (p) => `Its savings and its edge grow by ${p}`, 'hammer'],
  mason: ['Skilled hands', 0.08, ['mends', 'thorns'], (p) => `Mends ${p} faster`, 'hammer'],
  camp: ['Deep claims', 0.06, ['pay', 'dmg', 'tithe'], (p) => `Camps bring ${p} more`, 'coin'],
  infirmary: ['Clean bandages', 0.08, ['cures', 'swift'], (p) => `Heals ${p} better`, 'drill'],
  school: ['Thick books', 0.07, ['thrift', 'might', 'echoes'], (p) => `What it teaches counts ${p} more`, 'up'],
  lookout: ['Clear glass', 0.07, ['sight', 'marks', 'rings'], (p) => `Everything it sees counts ${p} more`, 'reach'],
  trapper: ['Sharp tools', 0.08, ['snares', 'clears', 'blows'], (p) => `Its work on traps counts ${p} more`, 'hammer'],
  siege: ['Heavy loads', 0.04, ['big', 'jolts'], (p) => `Big shots are ${p} stronger`, 'arms'],
  temple: ['Long prayers', 0.08, ['reaps', 'sips'], (p) => `Draws ${p} more out of the dead`, 'drop'],
  stable: ['Good fodder', 0.08, ['fire', 'lasts'], (p) => `Dragon fire is ${p} hotter and lasts ${p} longer`, 'arms'],
  tavern: ['Strong ale', 0.08, ['life', 'dmg', 'fame'], (p) => `Everyone from the Tavern is ${p} stronger`, 'drill'],
  smite: ['Loud thunder', 0.15, ['dmg'], (p) => `Smite hits ${p} harder`, 'arms'],
  meteor: ['Bigger rocks', 0.12, ['dmg'], (p) => `Meteors hit ${p} harder`, 'arms'],
  freeze: ['Long frost', 0.1, ['hold'], (p) => `Holds them ${p} longer`, 'time'],
  firestorm: ['Hot coals', 0.12, ['fire'], (p) => `Burns ${p} hotter`, 'arms'],
  blessing: ['Wide grace', 0.1, ['radius'], (p) => `Reaches ${p} further`, 'reach'],
  fury: ['Long rage', 0.08, ['lasts'], (p) => `Lasts ${p} longer`, 'time'],
  curse: ['Heavy gold', 0.08, ['lasts', 'marks'], (p) => `Lasts ${p} longer and makes them ${p} weaker still`, 'coin'],
  hedge: ['Thick stems', 0.12, ['life', 'thorns'], (p) => `Takes ${p} more chewing, with ${p} sharper thorns`, 'up'],
  knights: ['Old vows', 0.1, ['life', 'blow', 'tramples'], (p) => `Knights are ${p} stronger`, 'drill'],
  hole: ['Deeper dark', 0.08, ['lasts', 'pulls'], (p) => `Stays open ${p} longer and hurts ${p} more`, 'time'],
  banish: ['Wide portal', 0.06, ['radius'], (p) => `Reaches ${p} further`, 'reach'],
  dragon: ['Hot breath', 0.12, ['fire'], (p) => `Burns ${p} hotter`, 'arms'],
};
const better = (kind, first = 40) => { const [name, per, , text, sign] = BETTER[kind]; return { [`${kind}+`]: { name, sign, costs: climb(first), text: (n) => text(percent(per * n)) } }; };
// Forms that need a second kind too: which one, and where they stand in their tab, between the two.
const COMBOS = { beasts: ['kennel', [175, 210, 1]], piper: ['witch', [80, 250, 1]], slinger: ['cannon', [705, 250, 1]], fence: ['beam', [850, 250, 1]],
  bets: ['market', [220, 250, 1]], runes: ['school', [430, 172, 1]], alarm: ['mason', [430, 328, 1]], fallen: ['infirmary', [175, 300, 1]] };
const COMBO_COST = 500;
const forms = (kind, cost = 150) => Object.fromEntries(Object.entries(KINDS[kind].forms).map(([form, f]) => {
  const [also, at] = COMBOS[form] ?? [];
  return [form, { name: f.name, kind, form, costs: [also ? COMBO_COST : cost], ...(also && { also, at }) }];
}));
const work = (tab, at, kind, { cost, needs, wins, gift } = {}) => group(tab, at, kind, { name: KINDS[kind].name, kind, needs, wins, gift, ...(cost ? { costs: [cost] } : gift ? {} : { open: true }) }, { ...forms(kind), ...better(kind) });

// ---------- the tree ----------

// What the last node of a spell adds to it.
const EXTRA = {
  thunder: ['smite', { stun: 1.2 }], crater: ['meteor', { fire: 15, lasts: 4 }], brittle: ['freeze', { brittle: 1.35 }], embers: ['firestorm', { lasts: 11 }], rebuild: ['blessing', { raises: 0.4 }],
  bloodlust: ['fury', { stirs: true }], avarice: ['curse', { hops: true }], seeds: ['hedge', { seeds: 8 }], lances: ['knights', { tramples: 45 }], gorge: ['hole', { heavy: true }], scars: ['banish', { wounds: 0.25 }], homeward: ['dragon', { passes: 2 }],
  conductor: ['smite', { arcs: 0.6 }], collapse: ['hole', { gathers: true }], oath: ['knights', { oath: 0.12 }], // these need a second spell
};
const spell = (at, power, { cost, needs, wins, gift } = {}, extra = {}) => group('powers', at, power, { name: POWERS[power].name, power, needs, wins, gift, ...(cost ? { costs: [cost] } : gift ? {} : { open: true }), text: () => POWERS[power].blurb }, { ...better(power, 50), ...extra });
const both = (name, power, also, at, text) => ({ name, power, also, at, costs: [COMBO_COST], text: () => text }); // an upgrade that needs a second spell
spell([360, 100, -1], 'smite', {}, { thunder: { name: 'Thunderclap', power: 'smite', costs: [200], text: () => 'Smite also stuns them for 1.2 seconds' },
  conductor: both('Conductor', 'smite', 'freeze', [290, 250, 1], 'Smite jumps to every frozen devil on the field, wherever it stands, with 60% of its damage') });
spell([640, 100, -1], 'meteor', {}, { crater: { name: 'Burning crater', power: 'meteor', costs: [250], text: () => 'The crater burns for 4 more seconds' } });
group('powers', [360, 400, 1], 'wells', { name: 'Deep wells', sign: 'drop', costs: climb(60), text: (n) => `Mana comes back ${n * 10}% faster` },
  { pool: { name: 'Soul pool', sign: 'core', costs: climb(60, 4), text: (n) => `Holds ${n * GAIN.pool} more mana, and it is there from the start` },
    vials: { name: 'Full vials', sign: 'chest', costs: climb(50, 4), text: (n) => `Start with ${n * GAIN.vials} more mana` },
    dew: { name: 'Night dew', sign: 'time', costs: climb(60, 4), text: (n) => `Every wave you clear brings ${n * GAIN.dew} mana` } });
spell([220, 100, -1], 'freeze', { cost: 120, needs: 'smite' }, { brittle: { name: 'Brittle ice', power: 'freeze', costs: [250], text: () => 'While frozen they take 35% more damage from everything' } });
spell([500, 100, -1], 'firestorm', { cost: 400, needs: 'meteor' }, { embers: { name: 'Slow embers', power: 'firestorm', costs: [300], text: () => 'Burns for 11 seconds instead of 7' } });
spell([220, 400, 1], 'blessing', { cost: 350, needs: 'wells' }, { rebuild: { name: 'Miracle', power: 'blessing', costs: [400], text: () => 'Fallen walls rise again too, at 40% health' } });
spell([80, 100, -1], 'banish', { cost: 500, wins: 4, needs: 'freeze' }, { scars: { name: 'Scars', power: 'banish', costs: [300], text: () => 'The way back costs them a quarter of their health, but not bosses' } });
spell([780, 100, -1], 'hole', { cost: 600, wins: 5, needs: 'meteor' }, { gorge: { name: 'Greedy dark', power: 'hole', costs: [250], text: () => 'Pulls Brutes and other big ones in as fast as the small ones' },
  collapse: both('Collapse', 'hole', 'meteor', [710, 250, 1], 'All damage dealt inside the hole is gathered. When it closes, it bursts out again') });
spell([920, 100, -1], 'dragon', { gift: 2, needs: 'hole' }, { homeward: { name: 'Way home', power: 'dragon', costs: [300], text: () => 'The dragon turns round and burns the line a second time' } });
spell([80, 400, 1], 'knights', { cost: 400, needs: 'blessing' }, { lances: { name: 'Long lances', power: 'knights', costs: [250], text: () => 'Their charge hits more than twice as hard' },
  oath: both('Last oath', 'knights', 'blessing', [150, 250, 1], 'When their time is up, knights still standing turn into light. It mends walls, buildings and soldiers around them') });
spell([500, 400, 1], 'fury', { cost: 300, needs: 'wells' }, { bloodlust: { name: 'Bloodlust', power: 'fury', costs: [250], text: () => 'Soldiers in the circle strike twice as fast too' } });
spell([640, 400, 1], 'hedge', { cost: 350, needs: 'fury' }, { seeds: { name: 'Seeds', power: 'hedge', costs: [300], text: () => 'Where the hedge falls, brambles cover the road for 8 seconds, slow them and hurt them' } });
spell([780, 400, 1], 'curse', { cost: 400, needs: 'hedge' }, { avarice: { name: 'Greed', power: 'curse', costs: [300], text: () => 'When a cursed devil dies, the curse jumps to the nearest one that has none' } });

work('towers', [360, 100, -1], 'bolt');
work('towers', [220, 100, -1], 'gale', { cost: 200, needs: 'bolt' });
work('towers', [80, 100, -1], 'drum', { cost: 450, needs: 'gale' });
work('towers', [500, 100, -1], 'blade', { cost: 300, needs: 'bolt' });
work('towers', [640, 100, -1], 'cannon');
work('towers', [780, 100, -1], 'beam', { cost: 300, needs: 'cannon' });
work('towers', [920, 100, -1], 'alchemist', { cost: 350, needs: 'beam' });
work('towers', [640, 400, 1], 'hook', { gift: 3, needs: 'cannon' });
work('towers', [780, 400, 1], 'mirror', { cost: 400, wins: 2, needs: 'beam' });
work('towers', [360, 400, 1], 'frost');
work('towers', [500, 400, 1], 'bone', { cost: 300, needs: 'frost' });
work('towers', [220, 400, 1], 'bramble', { cost: 350, needs: 'frost' });
work('towers', [80, 400, 1], 'witch', { cost: 450, wins: 4, needs: 'bramble' });

group('soldiers', [250, 100, -1], 'barracks', { name: KINDS.barracks.name, kind: 'barracks', open: true }, { ...forms('barracks') });
work('soldiers', [100, 100, -1], 'kennel', { gift: 1, needs: 'barracks' });
group('soldiers', [540, 100, -1], 'drill', { name: 'Hard drill', sign: 'drill', costs: climb(50), text: (n) => `Soldiers have ${n * 10}% more health` }, {
  blades: { name: 'Sharp blades', sign: 'arms', costs: climb(50), text: (n) => `Soldiers hit ${n * 10}% harder` },
  relief: { name: 'Quick relief', sign: 'time', costs: climb(50, 4), text: (n) => `The fallen are replaced ${n * 10}% sooner` },
});
work('soldiers', [250, 320, 1], 'infirmary', { cost: 350, needs: 'barracks' });
work('soldiers', [100, 320, 1], 'tavern', { cost: 350, wins: 3, needs: 'infirmary' });
group('soldiers', [560, 320, 1], 'hire', { name: 'Good company', sign: 'coin', needs: 'drill', costs: climb(60, 4), text: (n) => `Ruins and hired helpers cost ${n * 8}% less` }, {
  veterans: { name: 'Old hands', sign: 'star', costs: climb(80, 4), text: (n) => `Ruins and hired helpers are ${n * 8}% stronger` },
});

work('town', [80, 100, -1], 'mine');
work('town', [220, 100, -1], 'treasury');
work('town', [360, 100, -1], 'forge', { cost: 200, needs: 'treasury' });
work('town', [500, 100, -1], 'school', { cost: 350, wins: 1, needs: 'forge' });
work('town', [640, 100, -1], 'temple', { gift: 4, needs: 'school' });
work('town', [780, 100, -1], 'stable', { gift: 5, needs: 'temple' });
work('town', [80, 400, 1], 'camp');
work('town', [220, 400, 1], 'market');
work('town', [360, 400, 1], 'mason', { cost: 200, needs: 'market' });
work('town', [500, 400, 1], 'lookout', { cost: 300, needs: 'mason' });
work('town', [640, 400, 1], 'trapper', { cost: 300, needs: 'lookout' });
work('town', [780, 400, 1], 'siege', { cost: 500, needs: 'trapper' });

work('walls', [140, 100, -1], 'archers');
work('walls', [440, 100, -1], 'tar');
work('walls', [440, 222, 1], 'spikes');
group('walls', [140, 222, 1], 'mortar', { name: 'Good mortar', sign: 'hammer', costs: climb(60), text: (n) => `Walls have ${n * 8}% more health` }, {
  watch: { name: 'Night watch', sign: 'arms', costs: climb(40, 4), text: (n) => `The lone guards on walls without archers hit ${n * 50}% harder` },
});

group('base', [240, 110, -1], 'heart', { name: 'Strong heart', sign: 'core', costs: climb(60), text: (n) => `The core has ${n * 10} more health` }, {
  zeal: { name: 'Wrath', power: 'smite', costs: climb(50), text: (n) => `The core strikes intruders ${n * 25}% harder` },
  sight: { name: 'Far sight', sign: 'reach', costs: climb(60, 3), text: (n) => `The core reaches ${n * 12} further and strikes ${n} more at once` },
});
group('base', [110, 200, 1], 'stand', { name: 'Last stand', sign: 'drill', needs: 'heart', costs: [700], text: () => 'Once a battle, when the core would fall, it wipes out everything around it and lives on with a quarter of its health' });
group('base', [460, 110, -1], 'chest', { name: 'War chest', sign: 'chest', costs: climb(60), text: (n) => `Start with ${n * 30} more gold` }, {
  horn: { name: 'Loud horn', sign: 'horn', costs: climb(50, 4), text: (n) => `Calling a wave early pays ${n * 25}% more` },
  mend: { name: 'Spare parts', sign: 'hammer', costs: climb(50, 4), text: (n) => `Repairs cost ${n * 12}% less` },
});
group('base', [590, 200, 1], 'quarry', { name: 'Old quarry', sign: 'wall', needs: 'chest', costs: [900], text: () => 'Every battle begins with stone walls' });
group('base', [460, 310, 1], 'taxes', { name: 'War taxes', sign: 'coin', costs: climb(60), text: (n) => `Every wave you clear pays ${n * GAIN.taxes} more gold` }, {
  salvage: { name: 'Fair price', sign: 'hammer', costs: climb(50, 4), text: (n) => `Selling pays back ${percent(REFUND + n * GAIN.salvage)} instead of ${percent(REFUND)}` },
});
group('base', [600, 330, 1], 'founding', { name: 'Founding stone', sign: 'star', needs: 'taxes', costs: [700], text: () => 'The first tower you build in a battle is free' });
group('base', [240, 310, 1], 'wagons', { name: 'Supply wagons', sign: 'tower', costs: [400, 800], text: (n) => `Take ${KIT.towers.max + n} kinds of tower into battle instead of ${KIT.towers.max}` }, {
  guilds: { name: 'Town guilds', sign: 'hammer', costs: [300, 600], text: (n) => `Take ${KIT.buildings.max + n} kinds of building into battle instead of ${KIT.buildings.max}` },
});
group('base', [350, 340, 1], 'annex', { name: 'Bigger town', sign: 'wall', needs: 'guilds', wins: 3, costs: [900, 1800], text: (n) => (n > 1 ? 'Two more building plots in every battle. Markets do not lift them' : 'One more building plot in every battle. Markets do not lift it') });
group('base', [110, 330, 1], 'gather', { name: 'Soul nets', sign: 'soul', costs: climb(80, 4), text: (n) => `Slain devils leave ${percent(n * GAIN.gather)} more souls` });

// ---------- what a battle asks ----------

export const rank = (game, id) => game.tech?.[id] ?? 0;
/** Whether a kind, form or power can be used. Ruins and helpers belong to their map and need no research. */
export const isKnown = (game, id) => !game.tech || !NODES[id] || Boolean(NODES[id].open) || rank(game, id) > 0;

/** What a battle takes along, `max` of each kind and one more for every rank of the node `more`: a spell, tower or building that stays at home can't be used in it. */
export const KIT = {
  powers: { name: 'Spells', max: 2, all: Object.keys(POWERS) },
  towers: { name: 'Towers', max: 5, more: 'wagons', all: Object.keys(KINDS).filter((kind) => KINDS[kind].place === 'tower') },
  buildings: { name: 'Buildings', max: 6, more: 'guilds', all: Object.keys(KINDS).filter((kind) => KINDS[kind].place === 'plot') },
};
export const kitPart = (id) => Object.keys(KIT).find((part) => KIT[part].all.includes(id));
/** Whether this battle can use a kind or power. One without a kit has everything along: tests, old saves. */
export const canUse = (game, id) => isKnown(game, id) && (!game.kit || !kitPart(id) || game.kit.includes(id));

// How much a tree multiplies the numbers of a kind or power.
function factors(tech, kind) {
  const [, per = 0, keys = []] = BETTER[kind] ?? [];
  const all = keys.map((key) => [key, 1 + per * (tech[`${kind}+`] ?? 0)]);
  if (kind === 'barracks') all.push(['life', 1 + 0.1 * (tech.drill ?? 0)], ['dmg', 1 + 0.1 * (tech.blades ?? 0)], ['arrow', 1 + 0.1 * (tech.blades ?? 0)], ['bite', 1 + 0.1 * (tech.blades ?? 0)], ['back', 1 - 0.1 * (tech.relief ?? 0)]);
  if (KINDS[kind]?.place === kind) for (const key of ['dmg', 'fire', 'life', 'arrow']) all.push([key, 1 + 0.08 * (tech.veterans ?? 0)]);
  return all;
}
const neat = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 100) / 100);
const known = new WeakMap(); // asked for every tower and soldier in every step, so worked out once per tree
/** The numbers of a kind or power with everything researched for it. */
export function improved(game, kind, numbers) {
  if (!game.tech || !numbers) return numbers;
  if (!known.has(game.tech)) known.set(game.tech, new Map());
  const done = known.get(game.tech);
  if (!done.has(numbers)) {
    const own = { ...numbers };
    for (const [id, [power, extra]] of Object.entries(EXTRA)) if (power === kind && game.tech[id]) Object.assign(own, extra);
    for (const [key, k] of factors(game.tech, kind)) if (own[key] && k !== 1) own[key] = neat(own[key] * k);
    done.set(numbers, own);
  }
  return done.get(numbers);
}
export const powerOf = (game, power) => improved(game, power, POWERS[power]);

/** Every door open and nothing improved, apart from the given ranks: for tests and balance runs. */
export const allOpen = (ranks = {}) => ({ ...Object.fromEntries(Object.values(NODES).filter((n) => n.gift || n.costs.length === 1 && (n.kind || (n.power && n.id === n.power))).map((n) => [n.id, 1])), ...ranks });
