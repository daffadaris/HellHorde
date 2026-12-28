# Game Brief: HellHorde

## In your words
- "redesign the style to be closer in look to kingdom rush, kingdom rush: frontier, and kingdom rush: origins"
- "still hell horde based design"
- "different maps, different placement" · "make the map no need to scroll all in one screen"
- "new upgrade should be after level 3 upgrade"
- "make it a tech tree that could upgrade spells, unlock new spells, upgrade tower/building, or unlock new tower/building upgrade, even new tower/building too, even the base too"
- "the resource to upgrade is not a star which is limited"
- "max 2 power chosen" · "also allow to choose tower"
- "more combination but not all should have combination, something fresh not just slapping element into a tower"
- "some can be unlocked by soul only, some need win battle"
- "if text is too long clip it and at a hover tooltip, or look for reference in kingdom rush and similar games"
- "ask me question everytime"
- "some walls isnt clear when it has archer or not"
- "some vfx need upgrade too, like ground scorch and meteor look ass"
- "i want to add profile saving, also the first screen should be campaign map"
- "use procedural geometry for all maps" (chosen: sharper, richer ground on the same six layouts)
- "i want to add crew to each tower too"
- "build wave restart, undo and 3x speed first" · "allow me to quit mid play too" · "still saving the latest finished wave"

**Pitch:** Hell is creeping over the land, and you hold one walled town after another against hordes of up to a thousand tiny devils. *(inferred (strong))*

**Genre:** Tower defense with huge hordes, a walled town and an economy.

**Controls:** Tap or click a spot to build or upgrade, tap a spell and then its target, drag a line for the Dragon ride. Everything also works by keyboard: arrows, Enter, 1 and 2 for spells, Space for the horn. *(inferred (strong))* With a menu open 1 to 9 take a card; U upgrades but never picks a form, X pressed twice sells, Z undoes, R repairs all, F changes the speed, P pauses. The list is under Keys in the settings, on computers only. *(you chose, 2026-12-28)*

**Hooks:** The horde weighs the danger and takes the safer road, so where you build decides where it walks. It picks between the roads and never makes one of its own: it fills a road, spreads out where roads meet and before the walls, and only a camp draws some of it up a hill *(you asked, 2026-12-28)*. Winning turns the burnt land green again. *(inferred (strong))*

## Look and references
- Look: storybook comic look: dark warm-brown outlines, three flat tones, bright colors, comic capitals, dark stone-framed menus. Every creature has its own silhouette and one oversized feature. Rules for drawing are at the top of `js/paint.js`.
- Ground: cliffs, roads, rocks, cracks and lava are drawn as outlined shapes by `art/map.js` and saved as pictures. The layouts stay as they are.
- Effects *(you chose: motion after the pixelfx library, drawn in our own style, no pixels)*: `js/vfx.js`. A white first picture, out fast, then slowly away; pieces shrink instead of fading. Each material breaks in its own way: ice in plates and crystals, glass bursts, acid splashes, earth jumps up in slabs. Frost and acid lie under the horde, so that nobody is hidden. *(you chose, 2026-12-28)* Smoke never ends as loose balls: a hole opens in the middle and what is left curls into hooked wisps. A fire blast burns out from the inside until only its rim glows, and that rim turns to smoke. Openings come in three families: long splinters for what is hard (ice, glass, ground slam), a low swelling dome for what is wet (acid, gilt), round petals for magic and building (hex, build, new form, the start of a Blessing); the star belongs to blasts.
- Freeze and Firestorm *(you chose, 2026-12-28)*: both fill the true round circle they work in. Freeze: needles race in from the edge, plates snap shut, crystals stand only on the edge; cracks run through the plates in the last half second, then the ice bursts, also off every devil that thaws. Firestorm: the fire rolls from the middle to the edge as a wave; then tall flames of all sizes stand on the edge and low ones inside, over black ground with few embers, so that red devils stay in sight; it cools dark and the last flames leave threads of smoke. Rules, radius and timing are unchanged.
- Curse, Banish and Fury *(you chose, 2026-12-28)*: Golden curse: a giant coin with a death's head slams down as wide as the spell, its print stays in the road for about a second, cracks and comes off as gold leaf. Cursed devils turn to hard gold from the feet to the chest, the head keeps its color, the skull coin stays above. (What a Gilder gilds only gets torn leaf gold.) Banish: two heavy doors in the ground swing down over blue light, the devils hang for a moment and drop, the doors slam; a blue burst shows at which gate they come out. Fury: rough red brush strokes slash a circle, and everything inside that shoots faster has flames on top, so one sees the towers and not the ring. Rules, radius and timing are unchanged.
- Eight spell designs redrawn and five small fixes *(you approved, 2026-12-28)*: Black hole is torn into the ground, slabs tip in and arms with long nails hold the devils (glowing like embers with Collapse); every smaller fire, from a dragon, a burning crater or a tower, looks like the Firestorm, with flames on black ground; with Last oath the knights rear up as golden ghosts and leave their lances in the ground; Thorn wall is thick twisted stems with long thorns and a few roses; a Blessing grows roots and leaves to the true edge of its circle, and leaves fold around soldiers, walls and buildings; a spell is aimed with a rough ring in its own color and four claws, never a gun sight. Lightning leaves forks in the ground, no smoke, and a Conductor jumps to the nearest devil. Buttons redrawn: Banish, Thorns, Fury, Meteor, Hole. Rules, radius and timing are unchanged.
- Meteor's time freeze *(you chose, 2026-12-28)*: when a Meteor hits, the whole game stands still for 0.08 seconds on the largest picture of its flash, and some of the devils it hit stand before the white heart as black shapes, thrown back. The clock stops for everyone, so nothing changes in the balance. Not with reduced motion, and not for the weaker second Meteor of an Echo.
- Blizzard tower *(you chose, 2026-12-28)*: when it freezes everyone, a wall of ice spikes bursts out of the tower and races to the edge of its reach. It leaves patches of frost with the map showing between them and thin slivers of ice on the edge; they crack just before the 2 seconds are over, then shatter. In between, thin curling streaks of wind and small snowflakes circle the tower. With reduced motion there is no racing wall and the wind stands still. Reach, damage and timing are as they were.
- Buildings at work show it: smoke, sparks, coins, wisps. New ones land with a bounce, a form opens in gold light, a fallen one tips over into its dust.
- A wall with archers has a banner in the color of their cloaks; an empty wall has none.
- Archers on a wall are drawn with the wall, behind the towers, so they never overlap a tower *(you chose, 2026-12-28)*. Moving them in front was tried and taken back.
- The wall archer is a longbowman *(you chose, 2026-12-28)*: a steel helmet with a long tail, a coat in the color of his level, a bow taller than he is, golden for the two top forms. The same man stands on the open towers of the Gold keep.
- Eight soldiers redrawn to fit these rules *(you approved, 2026-12-28)*: Stone giant, Plague skeleton, Skeleton, Beast master, Demon hunter, Brawler, Shield maiden, Drunken giant. Small fixes to the Shieldwall soldier, Crossbowman, Ghost and Colossus.
- Enemies are living things of hell, never machines, and none wears the blue of the town. Seven were redrawn for this on 2026-12-28: Scorpion, Salamander, Digger, Furnace, Shaman, Broodmother, Archfiend. The user approved each idea before it was drawn.
- What happens to a devil shows on its body, not as an oval over it: frost on the feet, acid running down, gold flakes, cracks, three red claw cuts for a marked one, stars around the head of a stunned one. No gun sights and no real symbols (the basic soldier's shield shows a tower, not a cross).
- Nine designs redrawn to fit these rules *(you approved, 2026-12-28)*: Blizzard is a frozen wave of spikes that all lean one way; Betting house a ram's skull with dice rolling out of its mouth; Grand vault a chest with fangs; Rune forge has made-up signs (flame, claw marks, eye); flowers have uneven, pointed petals and Healing roots a half-open bloom; Burning fence a sheet of fire between horned posts; Thunder shot a cracked iron ball; the healers' sign is a stitched cloth heart on a banner. Each Barracks form has its own roof color: Shieldwall blue, Demon hunters navy, Beast masters green, Crossbowmen orange-red.
- Kingdom color *(you chose, 2026-12-28)*: blue, teal, violet, green or white; no red, because many devils are red. It colors soldiers, wall archers, flags, banners, the cloth under the core and the roofs of the town's corner towers; the other houses keep their mixed roofs. Everybody starts blue and changes it in Settings, for the whole device. A wall archer's coat now has the kingdom's color, and his scarf and the hem of his banner show the level.
- Towers redesigned *(you chose, 2026-12-28; not in the game yet, a sheet of the first five comes first)*: only the look changes; reach, damage, cost and timing stay.
  - Bodies: built the way Kingdom Rush builds them, with designs of our own *(you chose, 2026-12-28; replaces the round drum with a sign and a weapon on top)*: about as high as wide, and the weapon is part of the building. Bolt is a small fort with a great bow across its front. Cannon is one fat barrel that leans out of a stone bed; from level 2 its mouth has teeth, at level 3 eyes. Blade thrower is a sawmill with half a saw blade standing out of the roof. Hook is a reel with the chain wound round it and a crane on top. Soul beam is a stone claw out of the ground that closes over the crystal, with an eye in its palm. Trodden earth, stones and dry weeds lie around the foot. Each has its own materials for levels 1, 2 and 3: wood, then stone and iron, then dark steel with gold; Soul beam goes from raw rock to smooth stone to gold.
  - The mage on the Soul beam *(redrawn at your request, 2026-12-28)*: the keeper of the claw. He wears the tower's own stone violet with its trim, a pointed hood, a long white beard, the eye of the palm as a clasp and a claw staff; only his stole has the kingdom's color. He stands on the deck beside the crystal and touches nothing.
  - Detail *(you asked, 2026-12-28)*: towers, crew and the new soldier are painted richer than the rest of the game: soft light from the left, a thin bright edge inside every dark line, grain in the wood, single stones, plates with rivets and scratches. The "three flat tones" rule holds for everything else until you decide otherwise. Nothing floats or cuts through its neighbor. The towers face left or right instead of turning all the way round.
  - Barracks: each of the four forms gets its own roof shape.
  - Crew: every tower has its own, for looks only; how many differs by tower, as in Kingdom Rush. Two: Bolt (bowmen taking turns), Cannon (gunner and loader), Hook (at the winch), War drum (drummers). One: Blade thrower (smith), Frost (ice mage), Soul beam (an old mage in the tower's own colors), Gale (horn blower), Sun mirror (sun priestess), Alchemist (brewer), Bone tower (skeleton at the flame), Bramble grove (gardener). At the door or fence, because these have a roof: Barracks (guard), Kennel (keeper), Witch hut (witch). The Piper is his own crew.
  - The number of crew stays the same at every level and their gear gets better; in a form they wear its colors. Crew and soldier share one build *(you like Kingdom Rush's people, 2026-12-28)*: small and round, a big head, two dots for eyes, a nose, short arms and feet. All crew are drawn at one size, about a third of the tower's width; the soldier on the ground is about a third taller. They always move a little, and stand still with reduced motion.
- Basic soldier of the Barracks redrawn *(you asked, 2026-12-28; not in the game yet)*: as tall as before, in the build of the crew, with a beard. His gear shows the level: a leather cap and a round wooden shield, then iron and the town's shield, then gold trim, a plume and a short cloak. Only the look changes.
- References: Kingdom Rush series (look, forms after level 3, short cards), A Million Orcs (huge hordes, the walled town, tabs in the tech tree), Sir, We Have an Orc Problem (souls after every run, won or lost). References are studied, never copied: all art is original.
- View: 2D · Camera: tilted from above, the whole battlefield fits one screen on every device. *(you asked)* Players can zoom in up to three times (pinch, mouse wheel, + and -) and drag to look around; a battle always starts with the whole map, and nothing needs the zoom. Things that fly over the field are drawn from straight above.

## First minute
While the game loads, the logo stands over a picture of a battle (`assets/title.webp`, cut from `store/screenshot-1.png`). Then the big map opens, with the logo over it for two seconds; there is no title screen. The button in the top left corner opens the menu: profiles, how to play, settings. A new player finds the card of battle 1 already open, so one tap on Fight starts it with 260 gold. *(you chose, 2026-12-28)* Arrows on the roads show where the horde will come from, and a guide points at a glowing spot: build a tower, look at the gate, sound the horn. Sixty devils pour over the bridges into the first shots. *(inferred (strong))*

## Challenge
Each battle has 20 waves. New kinds of enemies arrive every few waves, the first boss comes in wave 10, and the last waves are the hardest. Losing costs the run, but the souls stay and buy upgrades. Battle 1 must be winnable with nothing researched *(you said)*.

## Core loop
- Before a wave: see its road, build, upgrade, repair, save gold for the interest.
- During it: cast two chosen spells, move soldiers, call the next wave early for a bonus.
- After it: the town pays. After the battle: souls open new towers, buildings, forms and spells in the tech tree.
- On the big map: pick the next battle and prepare for it with 2 spells, 5 towers and 6 buildings.

## Goal & fail state
- Win a battle: survive wave 20. Lose it: the core falls to 0. Battles 1 to 6 open one after another.
- Three stars: the core was never hit and at most two town buildings fell. A fourth star waits in the hard trial.

## Features
- [x] Six battles, each with its own map, twist, enemies, ruin and helper
- [x] Comfort *(you chose, 2026-12-28)*: Undo takes back what you bought, sold, repaired or moved since the last wave, step by step, until the horn sounds. The pause menu can quit to the map in the middle of a wave; coming back starts at the town as it was before that wave, so there is no button to restart one, and a fallen core still ends the run. Auto-start, off at first, sounds the horn 5 seconds after each wave; those seconds are for repairs. It never starts wave 1 or a battle you come back to. Auto-start, sound, music and full screen are on a Settings page, so the pause menu stays short. Speeds 1x, 2x and 3x, remembered on the device; on phones they share one button that steps through them.
- [x] 15 towers and 13 town buildings with forms after level 3, plus archers, traps and gold camps
- [x] 12 spells, two per battle
- [x] Combined forms and upgrades that need two parents and do something neither did
- [x] Tech tree paid with souls; some nodes need or come with a won battle
- [x] Big map with 22 places that heals as you win. Its land is generated (`node art/world.js <seed>` writes `js/world.js`): one big continent, two smaller lands and islands; the road hops between them, with four of its places on islands (6, 7, 10, 11); the whole map is made of small flat six-sided tiles, like in RimWorld, each of one kind (open, wood, hills, mountain, farm, or one small scene that fills it, the way Civilization VI does it), and a win heals the land tile by tile; open sea all around, drifting ice in the north only; small landmarks. The country past battle 6 is solid black in its true shape until battle 6 is won, then the black lifts tile by tile *(you chose, 2026-12-28)*
- [x] Three profiles per device, each with its own stars, souls, tech tree, running battles and first-battle guide. A profile can be saved to a file and loaded from one, here or on another device. Sound and music are set for the whole device. *(you chose, 2026-12-28)*
- [x] The website can be installed as an app and plays offline once it has loaded fully the first time (about 18 MB). `sw.js` lists the files it keeps, so a new file in `js/` or `assets/` goes in there too. *(you chose, 2026-12-28)*
- [x] Refreshing the page goes on with the battle at the same moment, paused if a wave was under way. Closing it keeps that moment too: a new visit starts on the big map, and Continue on the flag goes on from there. Quitting to the map goes back to the start of the wave. *(you chose, 2026-12-28)*
- [ ] Accounts on the website *(you asked, 2026-12-28)*: sign in with Google and go on with the three profiles on another device. Playing without an account works as before. Supabase keeps the saves; setting it up is in `docs/cloud-saves.md`, and until then the menu shows no Account. The game syncs when it opens, after each wave, on the way back to the map, and when the page is hidden or shown. A battle goes on from the start of its wave on another device. When a profile was played on two devices the player chooses, seeing stars, souls and date of both; nothing is overwritten unseen, and the question never comes in a battle. Signing out or deleting the account leaves the profiles on the device. Not in the Android app.
- [ ] Music: four slow, creepy tracks, made by you (prompts in `design/music.md`)

## Keep
- The storybook look, the horde that picks its road, whole map on one screen, zooming only by choice
- Three plain levels before a tower takes its form
- Claim spots and tower spots as the agreed mix; plots and traps from straight above
- The dragon seen from straight above

## Avoid
- Upgrades bought with stars, or that only add a few percent
- Combinations that just add an element to a tower
- Ball heads on tube bodies, and anything that looks machine-made
- Signs that look like real symbols (hexagram, runes of the SS), and modern things: snowflake icons, casino wheels, oil drums
- Smoke like a string of beads, soft glows, the same circle for every effect
- Long text on cards; scrolling battlefields; roads that all run the same way

## Out of scope
- Building the Android app: later, when you say so. `android/` and `store/` are kept up to date
- Ads and purchases *(inferred (strong))*
- Accounts in the Android app: it has no internet permission and would need Google's own sign-in for apps
- Orders while paused: no building, no spells, no freeze without the menu. Pause opens the menu, and paused is paused. *(you chose, 2026-12-28)*

## Build order
1. Accounts that save progress across devices *(you chose, 2026-12-28)*
2. You play the new towers, buildings and spells, and we adjust what feels off
3. Music tracks *(provisional)*
4. Battle 7, in sprint 2 *(you chose, 2026-12-28)*, then more battles for the empty places on the big map *(provisional)*

---
**Who it's for / what they feel:** Players who like Kingdom Rush and want far bigger hordes. *(guessed)*

**Games you love / don't:** Kingdom Rush, Frontiers and Origins (look and upgrades), A Million Orcs (hordes and town), Sir, We Have an Orc Problem and Bloons (upgrades between runs).
