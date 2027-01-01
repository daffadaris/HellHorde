# Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

**Question:** is HellHorde more fun as a conquest than as a defense? You send squads into the smoke, take the land area by area, and build towers and mines on it.

**Status:** third version, drawn from straight above on a land that feels larger, playable, waiting for the user's verdict. Nothing in the game itself was changed.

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
- A battle starts close to the town, so most of the land lies out of sight. One finger, the mouse or the arrow keys move the map, two fingers or the mouse wheel zoom. 0 shows the whole map.
- Places out of sight that you can attack, or that hell attacks, have a sign at the edge of the screen. A tap on it goes there.
- Shut all three hell gates to win. The town falls when its heart is empty. No boss on this map.

## The look

Everything is seen from straight above, in our own cartoon style. Only shadows to the lower right show how high something is. Nobody has eyes. Every kind of soldier and devil has 5 looks (`evidence/units.webp`).

A soldier is the measure: about 9 wide, a house is three times and a tower about four times as wide. The land is painted `BIG` (1.5) times as large as the field the battle counts in, while soldiers and houses keep their size. So the land is wide, and no rule or number of the battle changed. `BIG` stands in `map/layout.js`; after a change run `bake.mjs`.

## Files

`config.js` has every number, `sim.js` the rules, `main.js` the picture, `bot.mjs` plays battles without a picture (`node bot.mjs 3 push`).
In `map/`: `layout.js` says where everything is, `painter.js` paints the land, `forms.js` has the buildings, `towers.js` the towers, `units.js` soldiers and devils, `effects.js` the effects that looked wrong from above, `scene.js` the smoke, and `look.js` the brushes they all share. `node bake.mjs` paints `hell.webp` and `green.webp` again, `node check.mjs` lists what overlaps or is cut off.

`map/forms.html` shows every building, with `?units` the figures and with `?towers` the towers. `map/index.html` shows the map. `evidence/slanted/` keeps the pictures of the version before, seen at a slant.

All roads, yards and footpaths are one piece of ground with round corners (`trodden` in `painter.js`). A bridge bends with the road that crosses it (`SPANS`), only slightly: the points of the road beside it in `layout.js` say how much. A shut gate of hell stays as a heap of rocks, so that its road doesn't end in nothing.

Figures are turned by turning their points, not the picture, so that the light always comes from the top left. Each picture is painted when it is first needed. Figures that stand on each other are moved apart in the picture only (`elbow` in `main.js`).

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

After the land was redrawn from above and the roads over the bridges were eased: 10.2 and 10.5 minutes for the first row, 9.9 and 9.5 for the second. The third lost after 15.5 minutes, and in the other battle it was still standing with a heart of 6 when the bot stopped after 25.

Bots can't tell whether it is fun. That needs a person.
