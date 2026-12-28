# Sprint 1 -- 2026-12-29 to 2027-01-11

> ⚠️ **No QA Plan**: run `/qa-plan sprint` before the last story is implemented.

## Sprint Goal
A player goes on with the same progress on another device, and the towers, buildings and spells feel right.

Changed on 2026-12-28: the user put accounts first and moved battle 7 to sprint 2.

## Goal Prerequisites
| Needed to show the goal | Status |
|---|---|
| Game that runs (`npm start`), three profiles and battles 1 to 6 | exists |
| Sign-in and sync in the game | built by story 1-5 |
| Supabase project with Google sign-in | **missing**: the user sets it up, see `docs/cloud-saves.md` |

## Capacity
Two weeks, an assumed length. The user's hours are not known, so work is sized S, M or L and not in days. No velocity yet: this is the first sprint.

## Tasks

### Must Have (Critical Path)
| ID | Task | Owner | Size | Dependencies | Acceptance Criteria |
|---|---|---|---|---|---|
| 1-5 | [Accounts: cloud saves](../epics/accounts/story-001-cloud-saves.md) | Claude builds, user sets up Supabase | M | Supabase project | Progress moves between two real devices; nothing is overwritten unseen |
| 1-1 | [Playtest fixes](../epics/beyond-the-mouth/story-001-playtest-fixes.md) | User plays, Claude fixes | M | None | Battles 1 to 6 played; each problem fixed or dropped |

### Should Have
| ID | Task | Owner | Size | Dependencies | Acceptance Criteria |
|---|---|---|---|---|---|
| 1-4 | [Music](../epics/beyond-the-mouth/story-004-music.md) | User makes tracks, Claude checks | S | The user's four files | All four play, loop and switch cleanly, also offline |

### Nice to Have
None.

## Moved to Sprint 2
- 1-2 [Battle 7 design](../epics/beyond-the-mouth/story-002-battle-7-design.md)
- 1-3 [Battle 7 build](../epics/beyond-the-mouth/story-003-battle-7-build.md)

## Carryover from Previous Sprint
None: first sprint.

## Risks
| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Playtest changes upset the balance | Medium | High | Run the balance tests of all battles after each round |
| Real Supabase or Google behaves differently from the stand-in | Medium | High | Set it up early and try two devices |
| Accounts hold personal data | Low | High | Own rows only, account deletion in the game, privacy page updated |
| Work waits on the playtest or tracks | Medium | Medium | Play in the first three days; the game runs without music |

## Dependencies on External Factors
- The user's Supabase and Google Cloud accounts, playtest and music files

## Definition of Done for this Sprint
- [ ] All Must Have tasks meet their acceptance criteria
- [ ] `npm test` passes (start of sprint: 211 of 211)
- [ ] Screenshots are kept in `production/qa/evidence/`
- [ ] `design/game-brief.md` is up to date
- [ ] No serious bugs in what was delivered
