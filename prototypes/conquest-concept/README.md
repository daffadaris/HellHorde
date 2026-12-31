# Conquest

<!-- PROTOTYPE - NOT FOR PRODUCTION -->

**Question:** is HellHorde more fun as a conquest than as a defense? Soldiers take the land, you build towers behind them, and hell never stops.

**Status:** playable, waiting for the user's verdict. Nothing in the game itself was changed.

## Play it

`npm start`, then open `/prototypes/conquest-concept/`. Best on a computer or a phone held sideways.

## The rules

- Soldiers march by themselves and turn burnt land green. The town sends a few, each Barracks sends more.
- Towers and mines stand on green land only. When hell burns the land under one for 9 seconds, it falls.
- Gold comes from land and mines, a little from devils.
- Devils come from every open hell gate without a break. Time, land and shut gates make hell angrier, and every bigger step brings a counterattack.
- Tap a hell gate to send all soldiers there. Tap it again to let them choose.
- Shut all three hell gates to win. The town falls when its heart is empty.

## Files

`config.js` has every number, `sim.js` the rules, `main.js` the picture, `bot.mjs` plays battles without a picture (`node bot.mjs 3 push`), `hell-1.webp` is the first map with the green half burnt too.

## What the bots found (2026-12-31)

| How it plays | Result |
|---|---|
| Builds close to the front | wins 7 of 8, 9 to 12 minutes |
| New player, looks up every 7 seconds | wins 6 of 6, 13 to 16 minutes |
| Builds only around the town | wins 0 of 3, still stuck after 22 minutes |
| Only Barracks | loses in about 3 minutes |
| Builds nothing | loses in 2 to 4 minutes |

- Holding the town alone can't win any more, which was the complaint this started from. It doesn't lose either: hell can't break a full ring of towers.
- Land is won fast: about 80% after 4 minutes. The hell gates take the rest of the battle.
- Bots can't tell whether it is fun. That needs a person.
