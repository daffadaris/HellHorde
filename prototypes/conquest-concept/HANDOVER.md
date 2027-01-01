# Handover: Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

2027-01-01. For whoever goes on with Conquest, a person or a new session. The rules, files and bot results are in `README.md`; this is what it doesn't say.

## Where it stands

- The goal: the game was only about building towers at the base. Conquest is the new core battle beside it: take the land area by area, build towers on it.
- Live at https://hellhorde.vercel.app/prototypes/conquest-concept/ , from `main`. Nothing in the game links to it yet.
- It is one map. It starts and ends, can be won and lost, and all 244 tests passed on 2027-01-01.
- **The user has not yet said whether it is fun.** That is the question of this prototype.
- Last done, asked for by the user: everything redrawn from straight above, no eyes, at least 5 looks for every kind of unit, and a land that feels larger (`evidence/start.webp`, `battle.webp`, `whole-map.webp`).

## Decided by the user, don't ask again

- Conquest, not bridge gates. Gates on bridges were built, tried and rejected.
- Towers and powers, two of six powers, mana fills by itself. 10 to 15 minutes. You win by conquering and lose with the heart of the town.
- Hell attacks all the time. It can take an area back, slowly and with a warning, and only then do the towers there fall. That a player can hide at home stays as it is.
- One squad for each tap. Slow soldiers. Four big areas, each with a crowd of devils and its own prize. Three hell gates. Bosses only on some maps, none on this one.
- Smoke hides everything and looks dark and burning. Fixed building spots. Water goes from dirty to clean, never from lava to water.
- Basic towers cost gold only. Cannon needs iron, Frost and Soul beam need crystal, from mines on the land.
- The town lies on the coast and takes about a quarter of the map. Wide, curving roads. Nothing overlaps or is cut off. One scale: the soldier is the measure.
- The look: straight from above, like A Million Orcs, in our own cartoon style. No eyes on anybody. At least 5 looks for each kind of soldier and devil. The land has to feel large. Outposts are bell towers. Bridges have one gentle curve: straight looked stiff to the user, and an S was too bendy. No road may look cut off.
- The rest of the game gets this look too, once the user has seen Conquest.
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
- Checked in simulated phones only, not on a real iPhone.

## Watch out

- **Start from `main`.** The branch `claude/loving-mendel-9ujwuj` has the same Conquest screens, but an older map, an older `js/` and an old loading picture. Don't merge it: everything of value in it is on `main`, apart from this file if it is not there yet.
- Another session also works on `main`, and Conquest uses the game's own drawings from `js/`. A change there has broken Conquest once. `test/conquest.test.js` now fails when it can't start. Fetch before you push.
- An iPhone can zoom into the page even though it is told not to, and makes only the long lines of text bigger when it lies on its side. Conquest stops both, and two fingers zoom a page out that is zoomed in all the same (`freeWhenZoomed` in `js/taps.js`, `.zoomed` in `index.html`). Not tried on a real iPhone yet.
- `main` goes live by itself in about 20 seconds.
- After a change in `map/painter.js`, `forms.js`, `look.js` or `layout.js`, run `node bake.mjs` and `node check.mjs` in `map/`.
- `?test` in the address gives the page `window.battle`: the running game, `step(n)` to run ahead, and `screen(x, y)` for taps. With `STYLES` from `bot.mjs` a browser test can play a whole battle in seconds.
- Two measures: `MAP1`, `ROADS` and `WATER` are in that of the battle, `LAND1` and everything in `painter.js` and `forms.js` in that of the land, `BIG` times as large. In `main.js`, `thing()` paints a form of the land at the right size, `sprite()` what is measured in the battle.
- Signs, bars and words shrink on the map as the player comes nearer (`mark()`), so that they stay readable at every zoom.
- `css`, `k`, `ox` and `oy` in `main.js` follow the zoom. `whole` has them for the whole map.
- Check 844 × 280 as well as the usual sizes: it is about what the user's phone leaves with the browser bars open.
- The HUD is a copy of the styles in the game's `index.html`. If the game's HUD changes, change it here too.
