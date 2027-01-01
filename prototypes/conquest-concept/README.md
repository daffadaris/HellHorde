# Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

**Question:** is HellHorde more fun as a conquest than as a defense? You send squads into the smoke, take the land area by area, and build towers and mines on it.

**Status:** second version, playable, waiting for the user's verdict. Nothing in the game itself was changed.

## Play it

`npm start`, then open `/prototypes/conquest-concept/`. Best on a computer or a phone held sideways.

## The rules

- The map has four areas. Smoke hides everything in an area that hell holds, and opens only around your soldiers.
- The town sends a squad now and then, each Barracks sends more. They gather at the outpost you took last. Each tap on crossed swords sends one squad there. A squad that waits 26 seconds goes by itself.
- An outpost is a stone tower with a bell. While hell holds it, its roof is burnt away and the bell lies on the ground. It has a crowd of devils around it. When it falls, the area is yours: the smoke rolls off, the land turns green, the water clean, and its building spots open.
- Three areas have a hell gate. It stays open until squads and towers near it break it. Devils come out of every open gate all the time, some for the town, some for your closest outpost.
- An outpost without soldiers loses health slowly, with a warning. If it falls, the area and everything built on it are lost.
- Mines fill a stock every 3 seconds: gold, iron in the north, crystal in the south. Cannons need iron, Frost and Soul beams need crystal.
- Two of six powers, picked before the battle. Mana fills by itself. Their two large buttons stand at the bottom left.
- All other bars, menus and messages look like those of the game: heart, gates and hell's strength in the middle, cards in two columns, sound and a new start behind the pause button.
- Two fingers or the mouse wheel zoom, up to 3 times nearer. One finger or the mouse then moves the map. With keys: + and - zoom, 0 shows the whole map.
- Shut all three hell gates to win. The town falls when its heart is empty. No boss on this map.

## Scale

A soldier, about 14 map units high, is the measure of everything: doors are 10 to 11 high, the men on towers as large as those on the road, the town wall about 19, and trees and houses more than twice a man. `evidence/scale-sheet.webp` shows each thing beside a soldier.

## Files

`config.js` has every number, `sim.js` the rules, `main.js` the picture, `bot.mjs` plays battles without a picture (`node bot.mjs 3 push`).
In `map/`: `layout.js` says where everything is, `painter.js` paints the land, `forms.js` the buildings, `scene.js` the smoke, and `look.js` gives the towers and creatures of the game the same line, stone, ground and shadow as the rest. `node bake.mjs` paints `hell.webp` and `green.webp` again, `node check.mjs` lists what overlaps or is cut off.

The town wall is built from parts by `raiseWall`: one shadow, one foot without a seam, then every part from the back to the front. The trodden earth under a building is part of the land, not of the building, so that rivers and walls end it. Bridges are open under their arch, and the river of the map runs through. Houses and bridges are those of the game (`js/village.js`, `js/bridge.js`). Houses, outposts, mines and hell gates can look 8 ways, also from behind; `turns` in `layout.js` says which. `evidence/eight-angles.webp` shows them all. Towers and soldiers get clearer colors (`tune` in `js/paint.js`), as in the game.

## What the bots found (2026-12-31)

| How it plays | Result |
|---|---|
| Builds close to the front, sends squads together | wins 4 of 4, 10.6 to 11.1 minutes |
| New player, looks up every 7 seconds | wins 4 of 4, 9.0 to 10.9 minutes |
| Builds only inside the town | loses 2 of 2, after 17 and 25 minutes |
| Only Barracks | wins 2 of 3 with 10 and 22 of 100 heart left, loses 1 |
| No Barracks | never finished in 25 minutes (1 battle, before the last tuning) |
| Does nothing | loses after 6 minutes |

After the buildings grew and some spots moved a little, a shorter run gave the same picture: 11.0 and 11.4 minutes for the first row, 9.0 and 11.1 for the second, the third lost after 17 minutes, and only Barracks won 1 of 2.

Bots can't tell whether it is fun. That needs a person.
