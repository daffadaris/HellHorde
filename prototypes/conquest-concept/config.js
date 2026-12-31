// PROTOTYPE - NOT FOR PRODUCTION
// Question: is it fun to conquer a map with towers, when troops take the land and hell never stops?
// Every number of the battle.
export const C = {
  gold: 190,
  pay: { base: 1.6, land: 7, mine: 1.6 }, // gold a second: always, for all the land, for each mine
  bounty: 0.22, // share of what a devil pays in the normal game
  heart: 100, // the life of the town
  sell: 0.6,
  mine: { cost: 90 },
  militia: { men: 3, every: 13, life: 60, dmg: 8 }, // what the town itself sends out
  squad: [{ men: 3, every: 9, life: 80, dmg: 10 }, { men: 4, every: 8.5, life: 140, dmg: 18 }, { men: 5, every: 8, life: 230, dmg: 30 }], // of a barracks, per level
  troops: 110, // at most
  devils: 420, // at most
  claim: 0.05, // land a soldier wins a second, 1 is one step of road
  grip: 0.2, // how much of that is left right before a hell gate: the closer, the harder
  burn: 0.1, // land a devil burns a second
  regrow: 0.12, // a green step that nobody burns any more
  reach: 9, // of a blow
  fall: 9, // seconds a tower stands on burnt land
  gate: { hp: 8000, more: 3000, r: 20, men: 0.35, fire: { every: 5, r: 44, dmg: 90 } }, // its health, what every shut one adds to the others, how little soldiers do to it, and the fire it spits at them
  anger: { minute: 0.35, land: 5, gate: 1.3 }, // what makes hell angrier: time, all the land, each shut gate
  trickle: { base: 3, anger: 0.95 }, // devils' worth of points a second
  weak: 0.42, // health of every devil beside the normal game
  tough: 0.13, // more health per point of anger
  surge: { every: 0.09, size: 60, anger: 14, seconds: 5 }, // each new share of the land brings one, this many points
  worth: { imp: 1, mite: 0.6, hound: 1.5, brute: 9, raider: 3, winged: 2.2, shaman: 7, brood: 8, bomber: 3 },
  from: { imp: 0, hound: 1.4, mite: 2, brute: 2.6, raider: 3.4, winged: 4, bomber: 4.8, brood: 5.4, shaman: 6 }, // the anger at which each first comes
  champions: ['tusker', 'headsman', 'gatehound'], // one for each gate you shut
  champion: 0.9, // share of their normal health
};
