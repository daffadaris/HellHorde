# Handover: Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

2027-01-02. For whoever goes on with Conquest, a person or a new session. The rules, files and bot results are in `README.md`; this is what it doesn't say.

## Where it stands

- The goal: the game was only about building towers at the base. Conquest is the new core battle beside it: take the land area by area, build towers on it.
- Live at https://hellhorde.vercel.app/prototypes/conquest-concept/ , from `main`. Nothing in the game links to it yet.
- It is one map. It starts and ends, can be won and lost, and all 248 tests passed on 2027-01-02.
- **The user has not yet said whether it is fun.** That is the question of this prototype.
- Last done, asked for by the user: everything redrawn from straight above, no eyes, at least 5 looks for every kind of unit, a land that feels larger, roads that are never cut off, bridges with one gentle curve (`evidence/start.webp`, `battle.webp`, `whole-map.webp`). Then a fix for the start screen, which was zoomed in on the user's iPhone with no way back (`evidence/phone-start.webp`).
- The iPhone fix works: the user's own screenshot of 2027-01-02 shows the page at its normal size. They won that battle in 11:03 with 2626 devils beaten.
- Since then, not seen by the user yet: no smoke, and the new fights with companies (`evidence/battle.webp`, `phone.webp`).
- Verdict of the user on the version before, 2027-01-02: a good idea, but too little to do, fights are a mess, every attack feels the same. They hate the smoke. Towers that need iron or crystal come too late and aren't worth it: a bot that buys gold towers only wins in 9.3 minutes, with all towers in 10.2 to 11.3.

## Next, in this order

0. Done on 2027-01-02: the smoke is gone, and the text in the main game stays one size on an iPhone.
1. **New fights on today's map**: built on 2027-01-02. The user plays them before the large map is drawn. Left out for now: a long queue that takes another road, which needs the large map.
2. **The large map**: about twice the land, 8 areas, at least two roads to each, the town a small part of it, early iron and crystal, outposts that can be upgraded.
3. **Raids, finds on the land, and a hero**: pick one of three; build one first.
4. **Battle 1 of the game from straight above, on a larger map you move around.** The other five only after the user approved that one.

### What the user chose for it, 2027-01-02

- **Companies.** One Barracks is one company with its own number and flag, about 6 at most. Tap the company (or its Barracks), then a place: it goes there and stays. Fallen men are replaced from the Barracks and walk there. This replaces one squad for each tap.
- **Fights.** Three agents looked at it separately and agreed: a company stands in rows across the road and holds. The line blocks the road until fewer than 3 men are left. At most 2 small devils on one man, the others queue visibly behind. Winged devils fly over it, and a long queue takes another road. The flag empties as men fall. Cause of the old pile: any number of devils could go for one soldier, and devils never made room for each other.
- **Areas** of four kinds: walled fort (needs Cannons, or a second company through the back gate), cursed nest (spawns faster and faster), prisoners (a horde comes when you open it; hold 40 seconds, then freed heroes join), beast's lair (one huge devil with a trick).
- **Outposts, 3 levels.** 2: a wall, more building spots, healing and new men for companies nearby, and one crew of your choice: garrison, archers or miners. 3: its kind, Fortress, War camp or Trade post.
- **Towers for iron and crystal**: mines in the first areas; a little stronger in general and clearly better against their own kind of enemy.
- **Building, like Bloons TD 6 and two orc games** (chosen after the list above, comes with the large map):
  - No fixed spots any more. A tower goes to any free place inside a circle around an outpost or the town. Upgrading an outpost makes its circle larger; this takes the place of "more building spots".
  - Each tower has two paths of 3 steps, and only one of them can go to the end. Gold towers stay useful, iron and crystal buy the strong last steps.
  - From Sir, We Have an Orc Problem: blasts of cannons push devils back. Turning the firing arc was offered and not chosen.
  - From A Million Orcs: walls the player draws across a road, which devils have to break first. Still to decide with the user: what a wall costs, and how it differs from a company that holds the road.
- **Raids** are announced 20 seconds ahead and also come by side paths to old areas, so that towers there keep working. **Finds** beside the roads: chests, ruins, carts.
- **Hero**: pick one of three before the battle, tap the hero and then a place, one skill, back 30 seconds after falling.
- **Roads**: everyone keeps to them, with side paths. A battle stays 10 to 15 minutes.
- **The six battles** get larger maps you move around when they are redrawn. This replaces "all on one screen".

## Redrawing the rest of the game

- The user asked for all of it: the six battles, towers, soldiers, devils, bosses, relics and the big map. Only Conquest is done. The game itself is still drawn at a slant.
- What is slanted now: `js/joinery.js`, `forts.js`, `forms.js`, `works.js`, `town.js`, `walls.js`, `village.js`, `relics.js`, `army.js`, `garrison.js`, `mobs.js`, `bosses.js`, `creatures.js` and `boats.js` for the battles, with the maps in `art/map.js`; `giants.js`, `solids.js`, `landmarks.js`, `props.js` and `seasights.js` for the big map.
- The method is in `map/look.js`. `brush()` turns the points before it paints, so that the light always comes from the top left. Never turn a finished picture. Height shows only through shadows to the lower right and through what lies over what.
- Conquest covers 11 kinds of soldier and devil and 5 kinds of tower. The game has more of both, and bosses, which have no drawing from above yet.
- Write it new in `js/`, don't import it from `prototypes/`. New files in `js/` or `assets/` go into `sw.js`, or the game breaks offline.
- The slant is also in how the game sorts and places things. In Conquest the order is: land, gates and building spots, figures, towers and outposts, flyers.
- Crowds need small sheets: pictures are painted when first needed, on pages of 256 pixels. Pages of 1024 made the slowest frames clearly slower.
- A Million Orcs is only a model for the view. Don't copy its pictures or put them into the repository.

## Decided by the user, don't ask again

- Conquest, not bridge gates. Gates on bridges were built, tried and rejected.
- Towers and powers, two of six powers, mana fills by itself. 10 to 15 minutes. You win by conquering and lose with the heart of the town.
- Hell attacks all the time. It can take an area back, slowly and with a warning, and only then do the towers there fall. That a player can hide at home stays as it is.
- Slow soldiers. Three hell gates. Bosses only on some maps, none on this one.
- No smoke: the whole land can be seen from the start. Building in a circle around outposts and the town replaces the fixed spots with the large map. Water goes from dirty to clean, never from lava to water.
- Basic towers cost gold only. Cannon needs iron, Frost and Soul beam need crystal, from mines on the land.
- The town lies on the coast and was a quarter of the map and becomes a smaller part of the large one. Wide, curving roads. Nothing overlaps or is cut off. One scale: the soldier is the measure.
- The look: straight from above, like A Million Orcs, in our own cartoon style. No eyes on anybody. At least 5 looks for each kind of soldier and devil. The land has to feel large. Outposts are bell towers. Bridges have one gentle curve: straight looked stiff to the user, and an S was too bendy. No road may look cut off.
- The rest of the game gets this look too.
- The HUD is that of the game, only the two large spell buttons stay as they are in Conquest, at the bottom left.
- The campaign mixes Conquest with the defended battles.

## Open

1. Which maps of the campaign become Conquest, and which of those have a boss.
2. Offered, no answer yet: the bell swings and rings while an outpost is under attack.
3. Once the user likes it: write the direction into `design/game-brief.md`, then build it into the game itself. Production code must not import from `prototypes/`.

## Known flaws

- On a screen under 290 high and about 570 wide (the smallest iPhone on its side with the browser bars open), the cards of Cannon, Frost and Soul beam show no description, as there is no room for it.
- On that same phone the build menu scrolls a little below 245 high.
- Checked by us in simulated phones only. The user plays on an iPhone held sideways.
- What zoomed the page on the user's iPhone is not known. Ask what they did just before, if it happens again.

## Watch out

- **Start from `main`.** The branch `claude/loving-mendel-9ujwuj` has the same Conquest screens, but an older map, an older `js/` and an old loading picture. Don't merge it: everything of value in it is on `main`, apart from this file if it is not there yet.
- Other sessions also work on `main` (`prototypes/frontline-concept`, "Close the gates", is from one of them), and Conquest uses the game's own drawings from `js/`. A change there has broken Conquest once. `test/conquest.test.js` now fails when it can't start. Fetch before you push.
- An iPhone can zoom into the page even though it is told not to, and makes only the long lines of text bigger when it lies on its side. Conquest is built to stop both, and two fingers zoom a page out that is zoomed in all the same (`freeWhenZoomed` in `js/taps.js`, `.zoomed` in `index.html`).
- A simulated phone in Chromium keeps to the zoom limit of the page, an iPhone doesn't. Take `maximum-scale=1` out in the test, or the test proves nothing.
- `main` goes live by itself in about 20 seconds. Commit and push only when the user asks.
- After a change in `map/painter.js`, `forms.js`, `look.js` or `layout.js`, run `node bake.mjs` and `node check.mjs` in `map/`.
- `?test` in the address gives the page `window.battle`: the running game, `step(n)` to run ahead, and `screen(x, y)` for taps. With `STYLES` from `bot.mjs` a browser test can play a whole battle in seconds.
- Two measures: `MAP1`, `ROADS` and `WATER` are in that of the battle, `LAND1` and everything in `painter.js` and `forms.js` in that of the land, `BIG` times as large. In `main.js`, `thing()` paints a form of the land at the right size, `sprite()` what is measured in the battle.
- Signs, bars and words shrink on the map as the player comes nearer (`mark()`), so that they stay readable at every zoom.
- `css`, `k`, `ox` and `oy` in `main.js` follow the zoom. `whole` has them for the whole map.
- Check 844 × 280 as well as the usual sizes: it is about what the user's phone leaves with the browser bars open.
- The HUD is a copy of the styles in the game's `index.html`. If the game's HUD changes, change it here too.
