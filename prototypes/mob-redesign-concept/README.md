PROTOTYPE - NOT FOR PRODUCTION

# Mob redesign concept

**Question:** do the 14 normal enemies, in the paint of the new bosses, towers and soldiers, stay easy to tell apart at game size without using a kingdom color?

Run `npm start` and open `/prototypes/mob-redesign-concept/`. The page shows each enemy walking, winding up, striking and dead, the Salamander in the lava, the hit flash, then all of them beside a tower, a soldier and a boss at one scale, and a crowd on the map at game size.

**Status:** concluded.

**Findings:** the user answered the sheet with "push all to main", and they are in the game: the drawings moved to `js/mobs.js`, which the page shows. Four of the old enemies wore a kingdom color (Raider teal, Brute violet, Shaman green, Mite white); the new ones do not. An independent art review asked for changes on 11 of the 14, and they were made. These drawings take longer to paint, so the game now paints each creature when it is first needed, and loads faster than before.
