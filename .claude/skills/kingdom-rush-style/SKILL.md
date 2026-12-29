---
name: kingdom-rush-style
description: >
  Designs and draws game art in a Kingdom Rush kind of cartoon, solid in 2.5D, painted in
  code on a canvas: original, from real references, with moving parts, checked in
  three rounds of review. Works for any subject and any setting: creatures, people, boats,
  buildings, plants, rocks, props, landmarks, or a varied set of one kind. Use for "draw a
  new ...", "redesign this", "make these more varied", "make it 2.5D", "make it look like
  Kingdom Rush", or when a drawn thing looks flat. Not for menus and text, or pictures
  made with an image model.
---

# Kingdom Rush style

The style is fixed; the subject and the setting are free. The user says what to draw. Take the theme
from them or from the project, and add none of your own.

The result is code that paints the thing on a canvas. No picture files. Finished examples,
to learn the method from, not the subjects: `assets/zaratan.js` (one large creature with
moving parts), `assets/boats.js` (seven small things of one kind) and
`assets/seasights.js` (a building, and a reef that follows a coast).

## 1. Choose what to draw

- Say in one sentence what makes this thing itself, and put that in the picture.
- It must be told from its outline alone at the size it has in the game.
- **For a set**, make each member differ in outline first, then in color, then in detail.
  A new color on the same shape is not variety. Look for real kinds of the thing (seven
  boats: dhow, jukung, pinisi, junk, longship, cog, rowing boat).
- Draw what was asked and nothing beside it. If an empty place seems to need something more,
  offer it in a sentence; do not add it.
- If the request leaves the subject open, offer one idea with a reason, or draw it if
  the user wants no questions.

## 2. Collect references, and write down what they teach

Look at them side by side on one sheet:

1. **The real thing**, in photos from several sides. Note proportions, how parts attach,
   how the surface is patterned. Museums and iNaturalist (`cc0`, `cc-by`) are good sources.
   Ask slowly, one request at a time; many sites block a burst of them.
2. **The style**: official Kingdom Rush store pictures. Note line, tones, and how large
   things are simplified.

Write about five facts you will use. References are studied, never traced or copied,
and never saved in the repository. Send no project or personal details to the sites. If
you could not find a picture of something, say so to the user.

## 3. Draw it solid

Use `js/solids.js`. If the project has none, copy `assets/solids.js`; it needs the
helpers `darker`, `lighter`, `ellipse` and `ink` from a `paint.js` beside it. The examples
are copies; where the project has the same file in `js/`, that one is newer.

| Need | Use |
| --- | --- |
| Where it stands and which way it looks | `view(x, y, yaw)`; a yaw of about 0.3 to 0.4 shows the front and one side |
| Neck, limb, pole, horn | `tube(points, wide)` |
| Body, hull, rock, tower | `loft(rings, true)` for smooth, without `true` for facets |
| Paint a form with its tones and outline | `solid(g, V, form, color, width)` |
| Holes with walls inside | `hollow` |
| Shadow on the ground | `shade` |
| Scales, shingles, tiles | `plates` in `assets/zaratan.js`: cells on the bent surface, each with its own tone |
| Cloth, sails, banners | `sail` in `assets/boats.js`: a sheet between four corners, full of wind |

Rules of the look:

- Seen from above at a slant: a circle on the ground is about 0.46 as high as it is wide.
- Light from the top left, also when the thing is turned to the other side: turn the form,
  do not mirror the picture.
- Four flat tones. No soft gradients on the body.
- Thick dark outline `#21130f` around each form; thin lines or none inside it. Where many
  lines meet, make them thinner or leave parts out.
- Chunky proportions: large heads, thick limbs, short masts, few large parts.
- Leave open space between the parts, and around the whole thing up to the nearest shore,
  road or neighbor. If it does not fit, leave parts out; do not push them together.
- Clear, warm colors; one accent color that stands out.
- Pattern lies **on the form**: give points on its surface, never flat marks on the picture.
- Eyes, where there are any, carry the character: iris, dark pupil, one white glint, and a
  lid that cuts across.
- Parts begin **under** the body: draw them before what covers them.
- What lies under water has no black outline on top of it: tint it with the water, and draw
  what swims as soft shapes seen from above.
- On land it throws a shadow to the right. In water it is cut by an oval at the waterline,
  with foam around it, never by a straight line.

## 4. Make it live

- Paint still parts once into canvases at the final sharpness, then only move them. A
  frame must cost next to nothing.
- Everything follows from the time `t`: no random numbers while drawing (`hash` for fixed variety).
- One to three slow motions, and for a main sight one rare event.
- With reduced motion one still frame is shown; it must look good.

## 5. Three rounds of review

Render, **look at the picture**, write down what is wrong, fix, and render again. Three
rounds, even when the first looks good. Each round asks something else:

1. **Against the references.** Is it that thing? What would a stranger take it for? In a
   set: can each be told from the others at the smallest size?
2. **As a drawing.** Tones, clean edges, clipped parts, clogged lines? Do parts touch or
   crowd each other? Fewer and larger parts if colors turn to mush when small. Every moment
   of the motion, and both directions, not only the best one.
3. **In the game.** Desktop and phone. Does it cover or touch a button, label, road
   or coast, on every map that shows it? Does it outshine what the player must see? Is its size right beside its neighbors?

```bash
NODE_PATH=$(npm root -g) node .claude/skills/kingdom-rush-style/scripts/sheet.cjs js/zaratan.js zaratan sheet.png 2,9,19.7,23.6
NODE_PATH=$(npm root -g) node .claude/skills/kingdom-rush-style/scripts/sheet.cjs js/boats.js fleet sheet.png 2 4.3
```

It draws the thing large at each second given, and small beside it. Needs Playwright, and
opens the project's own files on this machine only.

Tell the user honestly who reviewed: you, or separate reviewers. Use separate agents only
when the user asks for them.

## 6. Put it in the game

1. Place it clear of buttons and labels at every screen shape, and let it belong there:
   something that spreads follows the shape of the land (`coastline` in
   `assets/seasights.js`), never a round patch dropped on the map.
2. Remove what it replaces, with its unused code.
3. Follow the project's rules for new files, run its tests, update its design notes. In
   HellHorde: each file in `js/` goes into `sw.js`, decisions into `design/game-brief.md`,
   pictures into `production/qa/evidence/`.
4. Show the user a picture. Commit and push only when they ask.
