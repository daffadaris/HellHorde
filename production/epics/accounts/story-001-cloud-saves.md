# Story 001: Cloud saves

> **Epic**: Accounts
> **Status**: In Progress
> **Type**: Integration
> **Estimate**: M
> **Design source**: `design/game-brief.md`, Features (Accounts) and Build order 1
> **Last Updated**: 2026-12-28

The code is written and tested against a stand-in for Supabase. It has not run against a real project yet.

## Acceptance Criteria

- [x] Without the settings in `js/cloud.js` the game is as it was, with no Account in the menu
- [x] After signing in, progress from one device appears on a second one (stand-in)
- [x] Played on both: the player chooses, and nothing is overwritten before that
- [x] Offline the game goes on, and progress is sent later
- [x] Signing out or deleting the account leaves the profiles on the device
- [x] The database rules let players reach their own rows only (tried on a local PostgreSQL)
- [ ] The user has set up Supabase and Google as in `docs/cloud-saves.md`
- [ ] The user has signed in on two real devices and gone on with a battle

## Dependencies

Depends on: the user's Supabase project and Google sign-in

## Test Evidence

Status: `test/account.test.js`, `test/progress.test.js`; `production/qa/evidence/account-*.png`
