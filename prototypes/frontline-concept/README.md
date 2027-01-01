<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Close the gates

**Question:** is the normal battle more fun when your base attacks the gates of hell, and mines outside the wall are worth defending?

**Status:** in progress. It can be played from start to end; waiting for the designer to play it.

**Run:** `npm start`, then open `http://localhost:8080/prototypes/frontline-concept/`. It saves nothing and does not touch the progress of the game.

## Rules (agreed with the designer)

- Battle 1, normal roads, no fog, no waves. Devils come all the time, hell grows a level every 50 seconds.
- Win: close all three gates. Lose: the core falls. A battle takes 10 to 15 minutes. No boss here; only a few maps get one.
- The base trains a squad every 24 seconds. A tap sends it to an outpost. From there squads go on to the closest gate by themselves, or gather first: every outpost has a switch.
- Two outposts deep in hell, held by devils at the start. Each gives three tower spots, and squads start from there. Hell can burn one down when nobody guards it; there is a warning.
- Barracks hold a road as before. They also add a soldier per level to every squad, and with a final form soldiers of that kind.
- Gold, iron and crystal lie on the own half and pay every second. Only Hounds and Raiders hunt the mines.
- Walls, archers, traps and five buildings in town stay. The Mine in town is gone; the town earns a little by itself.

## Chosen while building, open for change

- One squad stays at an outpost as guard. New outposts are set to attack.
- Only the three best Barracks send men along, and from level 2 a Barracks needs iron. Before this, building nothing but Barracks won in 4 minutes.
- Only soldiers hurt a gate, 12 at a time, and the damage stays. At every quarter it loses, guards come out and stay there, so a failed attack costs the squad and not the town.
- A closed gate makes hell one level angrier. Repairs are allowed at any time. Two of six spells are picked before the battle. All towers and forms are open.

## What the bots found

`node bot.mjs 2 good,slow` plays battles without a picture. Two battles for each style:

| Style | Result |
|---|---|
| Builds on all the land, gathers three squads | won in 12.6 and 15.3 minutes |
| The same, every squad goes straight on | won in 13.0 and 12.3 |
| Looks up every 7 seconds, casts nothing | won in 11.7, lost at 17.7 |
| Almost only Barracks | won in 8.6 and 8.2 |
| No Barracks | lost at 15.9 and 16.0 |
| Builds only at the wall, no mines | lost at 18.2 and 18.1 |

Known: Barracks are still the fastest way. Whoever wins mostly keeps the core at 100, so it is either safe or lost. Gathering is hardly better than sending squads one by one. Not tried on a real phone.

## Files

`config.js` all numbers, `land.js` and `world.js` map and mines, `sim.js` and `main.js` changed copies of those in `js/`, `look.js` pictures, `bake.html` paints the map into `art/`, `bot.mjs` bots, `rules.test.mjs` tests (`node --test prototypes/frontline-concept/rules.test.mjs`), `evidence/` screenshots.

## Where the attack rules come from

- Kingdom Two Crowns: a squad goes to the nearest portal, and a portal under attack wakes up and sends defenders ([Dot Esports](https://dotesports.com/indies/news/how-to-destroy-portals-in-kingdom-two-crowns)).
- Mushroom Wars 2: one dense attack beats a trickle ([Level Winner](https://www.levelwinner.com/mushroom-wars-2-beginners-guide-tips-tricks-strategies/)).
- Ashes of the Singularity 2: reinforcements join the army by themselves, with a switch ([PCGamesN](https://www.pcgamesn.com/ashes-of-the-singularity-2/armies-and-reinforcements)).
