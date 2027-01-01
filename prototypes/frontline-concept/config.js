// PROTOTYPE - NOT FOR PRODUCTION
// Question: is the normal battle more fun when its base attacks the gates of hell, and mines outside the wall are worth defending?
// Every number that differs from the normal game (js/data.js).
export const C = {
  start: { gold: 320, iron: 0, crystal: 0 },
  calm: 25, // seconds before the first devils
  step: 50, // seconds until hell grows by a level: one level is the strength and mix of one wave of the normal game
  shut: 1, // levels it grows at once for a gate that closes
  flow: 0.72, // devils beside the normal game
  most: 380, // devils on the field at once
  bounty: 0.85, // share of what a devil pays in the normal game
  pay: 2.3, // gold a second from the town itself
  yields: { camp: [1.2, 2.3, 3.7], ironworks: [0.25, 0.45, 0.7], crystals: [0.3, 0.55, 0.85], keep: [4.6, 5.8], reaper: [4.2, 5] }, // a second, per level
  // Beside gold, for each new level of these.
  also: { cannon: { iron: 25 }, hook: { iron: 25 }, barracks: { iron: 24 }, frost: { crystal: 20 }, beam: { crystal: 30 } },
  more: 0.5, // and this share of it more for every level
  bastion: 40, // iron for a Bastion wall
  squad: { every: 24, ready: 3, men: 3, life: 55, dmg: 7, holds: 3, most: 14, houses: 3 }, // the base: seconds, waiting at most, its own men without a Barracks, and how many Barracks send men along
  alive: 84, // soldiers of the base at once
  post: { r: 36, take: 4, hp: 100, heal: 3, burn: 0.7, mob: 6, warn: 75, attack: 3 }, // an outpost: reach, seconds to raise the flag, health, what one devil burns a second, how many of them count
  guards: [{ imp: 18, brute: 1 }, { imp: 26, brute: 2 }],
  again: 0.6, // share of the guards that is back when hell retakes an outpost
  gate: { hp: 2800, r: 34, room: 12, hew: [5, 0.25], spit: 5, burns: 26, reach: 26, angry: 1.6, wakes: { imp: 24, brute: 4 }, least: 12 }, // `angry`: times the devils that come out while it is hit; `wakes`: who comes out to guard it at every quarter it loses, as strong as at level `least` or more; `room`: how many soldiers can hew at it at once; `hew`: what each does a second, and for each point of his damage; `spit`: every so many seconds it burns the soldiers near it; `angry`: the flow while it is under attack
};
