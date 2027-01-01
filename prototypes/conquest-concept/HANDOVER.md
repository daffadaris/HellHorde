# Handover: Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

2027-01-01. For whoever goes on with Conquest, a person or a new session. The rules, files and bot results are in `README.md`; this is what it doesn't say.

## Where it stands

- The goal: the game was only about building towers at the base. Conquest is the new core battle beside it: take the land area by area, build towers on it.
- Live at https://hellhorde.vercel.app/prototypes/conquest-concept/ , from `main` at `263a586`. Nothing in the game links to it yet.
- It is one map. It starts and ends, can be won and lost, and all 244 tests passed on 2027-01-01.
- **The user has not yet said whether it is fun.** That is the question of this prototype.
- Last done (asked for by the user after their first look): zoom as in the game, and soldiers no longer stand on the tower of the town gate or on each other. They walk behind the tower, over the arch of a bridge and between its railings, leave in a column, and wait in blocks on the street inside the gate (`evidence/soldiers-at-the-gate.webp`, `evidence/zoomed-in.webp`). Before that: nothing runs off the edge on phones from 320 wide, also with thousands in stock, and the tower cards keep their description (`evidence/narrow-upright.webp`, `evidence/narrow-sideways.webp`). Before that: the screens fit a phone on its side with the bars of the browser open, and the bars, menus and messages are those of the game.

## Decided by the user, don't ask again

- Conquest, not bridge gates. Gates on bridges were built, tried and rejected.
- Towers and powers, two of six powers, mana fills by itself. 10 to 15 minutes. You win by conquering and lose with the heart of the town.
- Hell attacks all the time. It can take an area back, slowly and with a warning, and only then do the towers there fall. That a player can hide at home stays as it is.
- One squad for each tap. Slow soldiers. Four big areas, each with a crowd of devils and its own prize. Three hell gates. Bosses only on some maps, none on this one.
- Smoke hides everything and looks dark and burning. Fixed building spots. Water goes from dirty to clean, never from lava to water.
- Basic towers cost gold only. Cannon needs iron, Frost and Soul beam need crystal, from mines on the land.
- The town lies on the coast and takes about a quarter of the map. Wide, curving roads. Nothing overlaps or is cut off. One scale: the soldier is the measure.
- The look is Kingdom Rush, in one style for everything. Outposts are bell towers.
- The HUD is that of the game, only the two large spell buttons stay as they are in Conquest, at the bottom left.
- The campaign mixes Conquest with the defended battles.

## Open

1. Is it fun? Ask after the user has played it, before building more.
2. Which maps of the campaign become Conquest, and which of those have a boss.
3. Offered, no answer yet: the bell swings and rings while an outpost is under attack.
4. Once the user likes it: write the direction into `design/game-brief.md`, then build it into the game itself. Production code must not import from `prototypes/`.

## Known flaws

- On a screen under 290 high and about 570 wide (the smallest iPhone on its side with the browser bars open), the cards of Cannon, Frost and Soul beam show no description, as there is no room for it.
- On that same phone the build menu scrolls a little below 245 high.
- From the seventh squad that waits in the same place, soldiers stand close behind those of the first. A squad leaves by itself after 26 seconds, so this is rare.
- Checked in simulated phones only, not on a real iPhone.

## Watch out

- **Start from `main`.** The branch `claude/loving-mendel-9ujwuj` has the same Conquest screens, but an older map, an older `js/` and an old loading picture. Don't merge it: everything of value in it is on `main`, apart from this file if it is not there yet.
- Another session also works on `main`, and Conquest uses the game's own drawings from `js/`. A change there has broken Conquest once. `test/conquest.test.js` now fails when it can't start. Fetch before you push.
- `main` goes live by itself in about 20 seconds.
- After a change in `map/painter.js`, `forms.js`, `look.js` or `layout.js`, run `node bake.mjs` and `node check.mjs` in `map/`.
- `?test` in the address gives the page `window.battle`: the running game, `step(n)` to run ahead, and `screen(x, y)` for taps. With `STYLES` from `bot.mjs` a browser test can play a whole battle in seconds.
- The land is one painted picture. Something on it that soldiers can walk behind has to be drawn again over them: `gateTower` in `map/painter.js` and the `rail` of a bridge do that, from `standing()` in `main.js`.
- `css`, `k`, `ox` and `oy` in `main.js` follow the zoom. `whole` has them for the whole map.
- Check 844 × 280 as well as the usual sizes: it is about what the user's phone leaves with the browser bars open.
- The HUD is a copy of the styles in the game's `index.html`. If the game's HUD changes, change it here too.
