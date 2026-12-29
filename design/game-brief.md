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
- "battle 12 and so on should be on a new continent next to current one, and so on. 5 continent in total for much more maps than 22 too i mean. each continent have its own cultural ref too" · "build the campaign map with all the continents first" · "no need for detail put a black patch on them" · "seems too far apart" · "as a whole still feels empty too" · "should be a 6 continent as the northern pole" · "not too narrow too" · "make it varied" · "color those map but put a shadow overlay to show that its still locked"
- "use procedural geometry for all maps" (chosen: sharper, richer ground on the same six layouts)
- "i want to add crew to each tower too"
- "allow player to choose the base kingdom color" · "can only choose color once, if its an account made before this then he got a chance to choose"
- "lets cut down the number of tower and spell and building first"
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
- Spells redrawn *(you approved, 2026-12-28)*: every smaller fire, from a dragon or a burning crater, looks like the Firestorm, with flames on black ground; with Last oath the knights rear up as golden ghosts and leave their lances in the ground; a Blessing grows roots and leaves to the true edge of its circle, and leaves fold around soldiers, walls and buildings; a spell is aimed with a rough ring in its own color and four claws, never a gun sight. Lightning leaves forks in the ground, no smoke, and a Conductor jumps to the nearest devil.
- Meteor's time freeze *(you chose, 2026-12-28)*: when a Meteor hits, the whole game stands still for 0.08 seconds on the largest picture of its flash, and some of the devils it hit stand before the white heart as black shapes, thrown back. The clock stops for everyone, so nothing changes in the balance. Not with reduced motion, and not for the weaker second Meteor of an Echo.
- Blizzard tower *(you chose, 2026-12-28)*: when it freezes everyone, a wall of ice spikes bursts out of the tower and races to the edge of its reach. It leaves patches of frost with the map showing between them and thin slivers of ice on the edge; they crack just before the 2 seconds are over, then shatter. In between, thin curling streaks of wind and small snowflakes circle the tower. With reduced motion there is no racing wall and the wind stands still. Reach, damage and timing are as they were.
- Buildings at work show it: smoke, sparks, coins, wisps. New ones land with a bounce, a form opens in gold light, a fallen one tips over into its dust.
- A wall with somebody on it has a banner in the color of the kingdom, with a sign for who they are: an arrow, crossed spears, a pot or a star; an empty wall has none.
- Archers on a wall are drawn with the wall, behind the towers, so they never overlap a tower *(you chose, 2026-12-28)*. Moving them in front was tried and taken back.
- The wall archer is a longbowman *(you chose, 2026-12-28)*: a steel helmet with a long tail, a coat in the color of his level, a bow taller than he is, golden for the two top forms. The same man stands on the open towers of the Gold keep.
- Soldiers redrawn to fit these rules *(you approved, 2026-12-28)*: Demon hunter, Brawler, Shield maiden, Drunken giant. Small fixes to the Shieldwall soldier, Crossbowman and Ghost.
- Enemies are living things of hell, never machines, and none wears the blue of the town. Seven were redrawn for this on 2026-12-28: Scorpion, Salamander, Digger, Furnace, Shaman, Broodmother, Archfiend. The user approved each idea before it was drawn.
- All 14 ordinary enemies are painted like the towers, soldiers and bosses *(your answer to the sheet: "push all to main", 2026-12-29)*: the Raider is a jackal in a yellow hood with a sack of loot, the Bomber a rat under a lit keg, the Shaman an old ram with a rose flame, the Bonecaller a vulture under a devil's skull, the Broodmother drags a belly with her young in it. None wears any of the five kingdom colors, so your own side always stands out; the Shaman's healing ring is rose and the Bonecaller's magic pale gold. A swimming Salamander shows its sail, back and eyes. Names, strength and tricks did not change.
- What happens to a devil shows on its body, not as an oval over it: frost on the feet, acid running down, gold flakes, cracks, three red claw cuts for a marked one, stars around the head of a stunned one. No gun sights and no real symbols (the basic soldier's shield shows a tower, not a cross).
- Designs redrawn to fit these rules *(you approved, 2026-12-28)*: Blizzard is a frozen wave of spikes that all lean one way; Rune forge has made-up signs (flame, claw marks, eye). Each Barracks form has its own roof color: Shieldwall blue, Demon hunters navy, Crossbowmen orange-red.
- Kingdom color *(you chose, 2026-12-28)*: blue, teal, violet, green or white; no red, because many devils are red. It colors soldiers, wall archers, flags, banners, the cloth under the core and the roofs of the town's corner towers; the other houses keep their mixed roofs. A wall archer's coat has the kingdom's color, and his scarf and the hem of his banner show the level. **Chosen only once** *(you asked, 2026-12-28)*: a profile is asked before its next battle starts and sees the color on a tower and an archer first; after "Choose" it can't be changed, and Settings has no switch for it. Profiles from before are asked once too. The color belongs to the profile, so it goes along to other devices, into the account and into saved files. Until then everything is blue.
- Towers redesigned *(you chose and approved, 2026-12-28; in the game)*: only the look changes; reach, damage, cost and timing stay.
  - Bodies: built the way Kingdom Rush builds them, with designs of our own *(you chose, 2026-12-28; replaces the round drum with a sign and a weapon on top)*: about as high as wide, and the weapon is part of the building. Bolt is a small fort with a great bow across its front. Cannon is one fat barrel that leans out of a stone bed; from level 2 its mouth has teeth, at level 3 eyes. Hook is a reel with the chain wound round it and a crane on top. Soul beam is a stone claw out of the ground that closes over the crystal, with an eye in its palm. Frost is a frozen spring in a tub, with ice growing out of it. Barracks is a guardhouse with a helmet for a roof. Trodden earth, stones and dry weeds lie around the foot. Each has its own materials for levels 1, 2 and 3: wood, then stone and iron, then dark steel with gold; Soul beam goes from raw rock to smooth stone to gold.
  - The mage on the Soul beam *(redrawn at your request, 2026-12-28)*: the keeper of the claw. He wears the tower's own stone violet with its trim, a pointed hood, a long white beard, the eye of the palm as a clasp and a claw staff; only his stole has the kingdom's color. He stands on the deck beside the crystal and touches nothing.
  - Detail *(you asked, 2026-12-28)*: towers, crew and the new soldier are painted richer than the rest of the game: soft light from the left, a thin bright edge inside every dark line, grain in the wood, single stones, plates with rivets and scratches. The "three flat tones" rule holds for everything else until you decide otherwise. Nothing floats or cuts through its neighbor. The towers face left or right instead of turning all the way round.
  - Forms: all 14 are redrawn on top of their tower's build, and level 5 adds bowls of fire. Each of the three Barracks forms has its own roof shape: a dome of shields, a horned hood with a skull, a great crossbow.
  - Crew: every tower has its own, for looks only; how many differs by tower, as in Kingdom Rush. Two: Bolt (bowmen taking turns), Cannon (gunner and loader), Hook (at the winch). One: Frost (ice mage in a wolf hood), Soul beam (an old mage in the tower's own colors). At the door, because it has a roof: Barracks (guard).
  - The number of crew stays the same at every level and their gear gets better; in a form they wear its colors. Crew and soldier share one build *(you like Kingdom Rush's people, 2026-12-28)*: small and round, a big head, two dots for eyes, a nose, short arms and feet. All crew are drawn at one size, about a third of the tower's width; the soldier on the ground is about a third taller. They always move a little, and stand still with reduced motion.
- All soldiers and the wall archer redrawn in the same build *(you approved, 2026-12-28; in the game)*. Basic soldier of the Barracks *(you asked, 2026-12-28)*: as tall as before, in the build of the crew, with a beard. His gear shows the level: a leather cap and a round wooden shield, then iron and the town's shield, then gold trim, a plume and a short cloak. Only the look changes.
- New bosses *(you chose, 2026-12-28)*: three creatures replace the Hell King, the Furnace and the Archfiend, because one boss came in waves 10 and 20 of nearly every battle. A boss comes only in wave 20, and each has one trick with one answer. He stands still for a second before it, so there is time to act.
  - Bellymaw, a toad (battles 1, 3 and 5): his tongue takes the nearest soldier every 8 seconds, and he heals from it. Send the soldiers away. Heroes and giants he can't swallow.
  - Cinder Widow, a spider (battles 2, 4 and 5): she webs the two nearest towers every 10 seconds, for 8 seconds. Three taps tear a web off.
  - Warlord, with four arms (battle 6): every 12 seconds his drum makes the devils around him run half as fast again for 4 seconds. Freeze or slow the crowd.
  - In battle 5 Bellymaw and the Widow come together, one for each town.
  - Wave 10 brings a champion without a trick, a creature of its own and not a small copy of a boss: Tusker (battles 1 and 3), Headsman (2, 4 and 5), Gatehound (6).
  - They are drawn in `js/bosses.js`. An arm, a leg or a neck is one piece (`limb` in `js/craft.js`) and grows out of the body without a seam.
  - Bellymaw, a fat horned toad, swallows soldiers and heals from them. Cinder Widow, a giant ember spider, webs towers shut until you tap them free. The Warlord has four arms and a drum that makes devils run faster.
  - A boss comes only in the last wave: Bellymaw in battles 1 and 3, Cinder Widow in 2 and 4, both in battle 5 (one for each town), the Warlord only in battle 6. Wave 10 brings a smaller, weaker champion with no special attack.
  - Size as in Kingdom Rush: about one and a half times as tall as a tower and nearly twice as wide. A boss looks the same however much health it has left.
- References: Kingdom Rush series (look, forms after level 3, short cards), A Million Orcs (huge hordes, the walled town, tabs in the tech tree), Sir, We Have an Orc Problem (souls after every run, won or lost). References are studied, never copied: all art is original.
- View: 2D · Camera: tilted from above, the whole battlefield fits one screen on every device. *(you asked)* Players can zoom in up to three times (pinch, mouse wheel, + and -) and drag to look around; a battle always starts with the whole map, and nothing needs the zoom. Things that fly over the field are drawn from straight above.

## First minute
While the game loads, the logo stands over a picture of a battle (`assets/title.webp`). Then the big map opens, with the logo over it for two seconds; there is no title screen. The button in the top left corner opens the menu: profiles, how to play, settings. A new player finds the card of battle 1 already open, so one tap on Fight starts it with 260 gold. *(you chose, 2026-12-28)* Arrows on the roads show where the horde will come from, and a guide points at a glowing spot: build a tower, look at the gate, sound the horn. Sixty devils pour over the bridges into the first shots. *(inferred (strong))*

## Challenge
Each battle has 20 waves. New kinds of enemies arrive every few waves, the first boss comes in wave 10, and the last waves are the hardest. Losing costs the run, but the souls stay and buy upgrades. Battle 1 must be winnable with nothing researched *(you said)*.

## Core loop
- Before a wave: see its road, build, upgrade, repair, save gold for the interest.
- During it: cast two chosen spells, move soldiers, call the next wave early for a bonus.
- After it: the town pays. After the battle: souls open new towers, buildings, forms and spells in the tech tree.
- On the big map: pick the next battle and prepare for it with 2 spells, 5 of the 6 towers (all 6 with Supply wagons). All 6 buildings always come along.

## Goal & fail state
- Win a battle: survive wave 20. Lose it: the core falls to 0. Battles 1 to 6 open one after another.
- Three stars: the core was never hit and at most two town buildings fell. A fourth star waits in the hard trial.

## Features
- [x] Six battles, each with its own map, twist, enemies, ruin and helper
- [x] Comfort *(you chose, 2026-12-28)*: Undo takes back what you bought, sold, repaired or moved since the last wave, step by step, until the horn sounds. The pause menu can quit to the map in the middle of a wave; coming back starts at the town as it was before that wave, so there is no button to restart one, and a fallen core still ends the run. Auto-start, off at first, sounds the horn 5 seconds after each wave; those seconds are for repairs. It never starts wave 1 or a battle you come back to. Auto-start, sound, music and full screen are on a Settings page, so the pause menu stays short. Speeds 1x, 2x and 3x, remembered on the device; on phones they share one button that steps through them.
- [x] A double tap on a phone no longer zooms the page *(you reported, 2026-12-29)*: only the battle map zooms, with two fingers. Quick taps still count, as on a webbed tower. If the page is zoomed in all the same, two fingers zoom it out
- [x] 6 towers, 6 town buildings and 6 spells, plus units for the walls, traps and gold camps, with forms after level 3 *(you chose the numbers and names, 2026-12-28; before there were 15, 13 and 12)*
  - Towers, five per battle: Bolt, Cannon, Frost, Barracks, Soul beam, Hook. Buildings, all six always come along: Mine, Forge, Masons, Tavern, Mage school, Watchtower. Spells, two per battle: Smite, Meteor, Freeze, Blessing, Call to arms, Dragon ride.
  - Everything else is gone from the game for good. Souls spent on it come back, and in a battle under way the gold for it is paid back in full; a battle left in the middle of a wave goes back to the start of that wave.
  - Won battles give: 1 Tavern, 2 Dragon ride, 3 Hook, 4 Call to arms, 5 Mage school.
  - Balance: the Treasury and the Market no longer help, so a Mine pays 30, 66 and 124 a wave (it was 26, 58 and 110), and the devils have more health in battles 2 (+12%), 3 (+18%), 4 (+40%) and 6 (+12%), so the walls still fall now and then. Measured with simple computer players.
- [x] Four units for the walls *(you chose, 2026-12-29)*: Archers and three more, opened with souls in the Walls tab. Three of the four come along into a battle, picked on the "Prepare for battle" page. Each has three levels and then one of two forms.
  - Archers (free): cheapest, best against flyers. Marksmen, Fire archers.
  - Spear throwers (150 souls): a spear goes through several in a line. Javelin guard throws many at a time, Pinning spears stop whoever they go through.
  - Bombardiers (200 souls): pots of fire for crowds on the ground, short reach, can't hit flyers. Barrage throws many pots, Naphtha leaves the ground burning.
  - Wall mages (300 souls, after Bombardiers): light for the toughest, through armor, weak against swarms. Storm callers send lightning from devil to devil, Hexers make the toughest take more damage from everything.
  - They are drawn in `js/garrison.js` in the build of the crews; their numbers are in `js/data.js`. Compared by what each lets through to the walls in the same waves with only that unit on every wall.
  - Profiles and battles from before keep their Archers.
- [x] Orders from the core *(you asked, 2026-12-29)*: two nodes in the Walls tab, 200 souls each. With Master builders a tap on the core offers "Raise all walls", a level for every standing wall. With Call to the walls it offers to fill every empty wall with one unit, to train everyone by a level, and at level 3 to give all of one unit the same form. All or nothing *(you chose)*: a button stays grey until the gold is there for every wall. Undo takes a whole order back
- [x] Combined forms and upgrades that need two parents and do something neither did
- [x] Tech tree paid with souls; some nodes need or come with a won battle
- [x] Economy in the tech tree *(you chose, 2026-12-28)*. Spells tab: Soul pool adds 15 mana a rank to the most and to the start, Full vials 10 at the start, Night dew 5 after each cleared wave. Base tab: War taxes adds 5 gold a rank after each cleared wave, Fair price pays back 5% more of a sale (60% up to 80%), Soul nets brings 5% more souls a rank, Founding stone makes the first tower of a battle free (selling it pays nothing), Supply wagons take all 6 kinds of tower into battle. The numbers are in `GAIN` in `js/tech.js`.
- [x] Bigger town *(you let Claude and three independent reviewers decide, 2026-12-28)*: a node in the Base tab, after Supply wagons and a win in battle 3, for 900 and 1800 souls. Each rank opens one more building plot in every battle (in The Twin Towns one in each town). Until then houses stand there. The spots are `annex` in `js/maps.js`, their pictures come from `art/bake.html?map=<id>&annex`. A Mana cistern was turned down: Soul well, Mage school, Soul pool and Night dew already do its work.
- [x] Big map with 22 places that heals as you win. Its land is generated (`node art/world.js <seed>` writes `js/world.js`): one big continent, two smaller lands and islands; the road hops between them, with four of its places on islands (6, 7, 10, 11); the whole map is made of small flat six-sided tiles, like in RimWorld, each of one kind (open, wood, hills, mountain, farm, or one small scene that fills it, the way Civilization VI does it), and a win heals the land tile by tile; open sea all around, drifting ice in the north only; small landmarks. The country past battle 6 is burnt land like the rest, with a smoking volcano, and the smoke over it lifts when battle 6 is won; its solid black shape is gone *(you asked, 2026-12-29)*. No devils stand or march on it *(you asked, 2026-12-29)*: as on the maps of Kingdom Rush, the red flag, the trail of red dots to it and the burnt land show where the next battle is; only fire, smoke, water, boats, mills, birds and the Zaratan move. The Zaratan replaces the sea serpent on both maps *(you asked for a creature from Islamic myth, 2026-12-29)*: the beast of al-Jahiz and Sindbad's first voyage that sailors take for an island (`js/zaratan.js`); it dozes until only the island shows, and wakes again. The boats are of seven kinds (`js/boats.js`) *(you asked for more variety, 2026-12-29)*: dhow, jukung, pinisi, junk, longship, the kingdom's cog and a rowing boat. A coral reef follows a part of the coast, with fish under water, and the lighthouse is redrawn with a turning light (`js/seasights.js`) *(you asked, 2026-12-29)*. The skill `kingdom-rush-style` tells how such things are drawn. Nothing afloat hides under a button or counter *(you asked, 2026-12-29)*. The dead giant of the Bone Fields and the Mouth of Hell are redrawn in 2.5D *(you asked, 2026-12-29)*: solid forms seen from above at a slant (`js/giants.js` on `js/solids.js`), with deep eyes, teeth that grow out of the jaw and shadows on the ground; moss and ivy cover them once their battle is won. Looked at for ideas, not copied: the demon skull of Black Clover and the maps of Kingdom Rush
- [x] World view *(you asked, 2026-12-29)*: all six continents in one sea, made of the same six-sided tiles seen from far up (`js/worldview.js`). The Homeland shows what is won and what still burns; the other five have a shape and colors of their own but lie under a dark shadow with a lock until they are made *(you asked, 2026-12-29; they were solid black before)*. No trees, sights or roads on them yet. The Homeland is painted there by the big map's own painter, only smaller, so the two always show the same land, sights, bridges and flags *(you asked, 2026-12-29)*. The Drowned Harbor stands on rocks in open water, no longer in a round pool *(you asked, 2026-12-29)*. A tap on one says "This land is not open yet" *(you agreed, 2026-12-29)*. No large ship and no sailing paths on it *(you asked, 2026-12-29)*. It moves *(you asked, 2026-12-29)*, on a canvas of its own (`js/worldlife.js`): waves and surf, boats, the Zaratan, reefs along two coasts, the lighthouse, a whale now and then, clouds with their shadows, gulls, northern lights and snow at the Pole, smoke and fire where the Homeland still burns, and rings around the next battle; with reduced motion it stands still. It zooms up to three times like a battle *(you asked, 2026-12-29)*: two fingers, the wheel or + and -, 0 for the whole world again, and a finger or the mouse moves it. At first the whole world always fits the screen; a very low and wide one, such as Safari on a phone held sideways, shows more sea at the sides *(you reported it cut off, 2026-12-29)*. The game opens on it once battle 1 is won; the World button on the big map leads back to it.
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
4. Battle 7, in sprint 2 *(you chose, 2026-12-28)*, the first on the second continent. Five continents with six battles each, 30 in all *(you chose, 2026-12-28)*, and the North Pole as a sixth *(you asked, 2026-12-29; its place at the end and its battles are not decided)*, one battle at a time: 1 The Homeland (1 to 6, done), 2 The Burning Sands (7 to 12: Egypt and the desert), 3 Asia (13 to 18: Japan, Nusantara, China, India), 4 the Americas (19 to 24: Aztec and Maya jungle), 5 Old Europe (25 to 30: the Norse north, the Greek isles)

---
**Who it's for / what they feel:** Players who like Kingdom Rush and want far bigger hordes. *(guessed)*

**Games you love / don't:** Kingdom Rush, Frontiers and Origins (look and upgrades), A Million Orcs (hordes and town), Sir, We Have an Orc Problem and Bloons (upgrades between runs).
