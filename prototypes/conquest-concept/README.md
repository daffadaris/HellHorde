# Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

**Question:** is HellHorde more fun as a conquest than as a defense? You send companies of soldiers out, take the land area by area, and build towers and mines on it.

**Status:** third version, drawn from straight above on a land that feels larger, playable, waiting for the user's verdict. Nothing in the game itself was changed.

## Play it

`npm start`, then open `/prototypes/conquest-concept/`. Best on a computer or a phone held sideways.

## The rules

- The map has four areas, and all of it can be seen from the start.
- The town has one company of soldiers, and each Barracks has one more, six at most. Every company has a number and a flag. Tap the flag (or its button at the right edge, or its Barracks), then a place: it goes there along the roads and stays.
- A company stands in rows of three across the road, two on a bridge. While it has three men or more, nobody on foot gets past. At most two small devils fight one man; the others wait behind. Winged devils fly over.
- The flag empties as men fall. New men come from the Barracks one by one and walk to their company. A company that is wiped out gathers again at home.
- An outpost is a stone tower with a bell. While hell holds it, its roof is burnt away and the bell lies on the ground. It has a crowd of devils around it. When it falls, the area is yours: the land turns green, the water clean, and its building spots open.
- Three areas have a hell gate. It stays open until companies and towers near it break it. Devils come out of every open gate all the time, some for the town, some for your closest outpost.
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

`config.js` has every number, `sim.js` the rules, `line.js` the roads as lines that companies stand on, `main.js` the picture, `bot.mjs` plays battles without a picture (`node bot.mjs 3 push`).
In `map/`: `layout.js` says where everything is, `painter.js` paints the land, `forms.js` has the buildings, `towers.js` the towers, `units.js` soldiers and devils, `effects.js` the effects that looked wrong from above, `scene.js` the signs and the edge of the green land, and `look.js` the brushes they all share. `node bake.mjs` paints `hell.webp` and `green.webp` again, `node check.mjs` lists what overlaps or is cut off.

`map/forms.html` shows every building, with `?units` the figures and with `?towers` the towers. `map/index.html` shows the map. `evidence/slanted/` keeps the pictures of the version before, seen at a slant.

All roads, yards and footpaths are one piece of ground with round corners (`trodden` in `painter.js`). A bridge bends with the road that crosses it (`SPANS`), only slightly: the points of the road beside it in `layout.js` say how much. A shut gate of hell stays as a heap of rocks, so that its road doesn't end in nothing.

Figures are turned by turning their points, not the picture, so that the light always comes from the top left. Each picture is painted when it is first needed. Figures on foot keep apart by the rules of the battle (`apart` in `sim.js`), flyers only in the picture (`elbow` in `main.js`).

## What the bots found (2027-01-02, with companies)

| How it plays | Result |
|---|---|
| Builds close to the front, sends companies together | wins 3 of 3, 13.2 to 14.4 minutes, areas lost and won back on the way |
| The same with towers for gold only | wins 2 of 2, 8.3 and 12.2 minutes: still the faster way, and still to be solved |
| New player, looks up every 7 seconds | wins 3 of 3, 10.2 to 19.5 minutes |
| Builds only inside the town, never attacks | still stands after 20 minutes with a full heart: a company on the road holds everything. It can't win that way |
| Only Barracks | loses 2 of 2, after 7 minutes |
| Towers only, no Barracks | not finished after 20 minutes, heart at 79 |
| Does nothing | loses after 8.5 minutes |

Bots can't tell whether it is fun. That needs a person.
