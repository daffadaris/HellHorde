// PROTOTYPE - NOT FOR PRODUCTION
// Question: is it fun to conquer a map area by area, with squads you send and towers you build behind them?
// Every number of the battle.
export const C = {
  start: { gold: 200, iron: 0, crystal: 0 },
  pay: { base: 1.8, area: 0.9 }, // gold a second: always, and for each area you hold
  bounty: 0.22, // share of what a devil pays in the normal game
  heart: 100, // the life of the town
  sell: 0.6,
  every: 3, // seconds between two loads of a mine
  mines: { gold: { cost: 90, load: 5 }, iron: { cost: 80, load: 3 }, crystal: { cost: 100, load: 3 } },
  also: { cannon: { iron: 25 }, frost: { crystal: 20 }, beam: { crystal: 30 } }, // beside gold, for level 1; each level more costs this much again
  militia: { men: 4, every: 32, life: 70, dmg: 9 }, // the squads of the town itself
  squad: [{ men: 5, every: 36, life: 80, dmg: 9 }, { men: 6, every: 34, life: 130, dmg: 14 }, { men: 7, every: 32, life: 200, dmg: 22 }], // of a Barracks, per level
  troops: 90, // at most
  march: 20, // speed of a soldier
  patience: 26, // seconds a squad waits for your order before it takes the closest thing itself
  sight: 58, // how far soldiers see into the smoke
  reach: 9, // of a blow
  devils: 420, // at most
  pace: 0.8, // speed of the devils beside the normal game
  guards: [45, 120, 120, 200], // points of devils around each outpost of hell
  guardAgain: 0.6, // share of them that is back when hell takes an area again
  lair: [900, 2500, 2500, 4000], // health of each outpost of hell
  fort: { hp: 100, heal: 2.2, r: 34, burn: 0.42, most: 6 }, // yours: its health, how fast it mends, and how much one raider beside it breaks a second, up to this many
  gate: { hp: [5000, 5000, 8000], r: 21, men: 0.4, fire: { every: 5, r: 40, dmg: 70 } }, // soldiers hurt a hell gate less than towers do, and it spits fire at them
  anger: { minute: 0.42, area: 0.9, gate: 0.9 }, // what makes hell angrier
  trickle: { base: 1.4, anger: 0.6 }, // points of devils a second, from all open gates together
  raid: 0.45, // share of them that goes for your closest outpost and not for the town
  weak: 0.7, // health of every devil beside the normal game
  tough: 0.13, // more health per point of anger
  fierce: 0.09, // and harder blows
  surge: { size: 26, anger: 7, seconds: 6 }, // the revenge for each area you take
  worth: { imp: 1, mite: 0.6, hound: 1.5, brute: 9, raider: 3, winged: 2.2, shaman: 7, brood: 8, bomber: 3 },
  from: { imp: 0, hound: 1.2, mite: 2, brute: 2.8, raider: 3.6, winged: 4.4, bomber: 5.2, brood: 6, shaman: 6.8 }, // the anger at which each first comes
  often: { winged: 4 }, // more of these than of the others: soldiers can't reach them, towers can
  mana: { most: 100, start: 40, fill: 1.5 },
  power: { smite: 4, meteor: 3, dragon: 1.6 }, // times the damage in the normal game
};
