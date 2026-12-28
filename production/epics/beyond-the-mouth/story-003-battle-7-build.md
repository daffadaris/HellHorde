# Story 003: Battle 7 build

> **Epic**: Beyond the Mouth of Hell
> **Status**: Blocked
> **Type**: Integration
> **Estimate**: L
> **Design source**: `design/game-brief.md`, Features and Build order 4
> **Sprint**: 2
> **Last Updated**: 2026-12-28

Build the battle approved in story 002.

**Blocked by:** the approved design. Building can start then; final balancing waits for story 001.

## Acceptance Criteria

- [ ] Battle 7 stays locked until battle 6 is won, then can be picked on the big map
- [ ] It runs 20 waves with the approved map, twist, enemies, boss, ruin and helper
- [ ] Winning it saves stars and souls and heals its land; profiles from before battle 7 load without loss
- [ ] Refresh, Continue, Undo and quitting to the map work in it as in the other battles
- [ ] Rule tests and a balance test for battle 7 are added to `npm test`, and the whole suite passes
- [ ] It plays offline: its new files are listed in `sw.js`
- [ ] Screenshots on a computer and a phone are in `production/qa/evidence/`
- [ ] The user has played it from start to finish

## Implementation Notes

- Battles are listed in `MAPS` in `js/maps.js`; `spot` places each on the big map
- The ground is painted by `art/map.js` and saved as WebP: `map-7`, `healed-7` and `glow-7`, like the other six
- `js/realm.js` keeps the country past battle 6 black until it is won
- Models for the tests: `test/map6.test.js` and `test/balance-map6.test.js`

## Dependencies

Depends on: story-002-battle-7-design.md (approved); story-001-playtest-fixes.md (before final balancing)

## Test Evidence

Status: Not yet created
