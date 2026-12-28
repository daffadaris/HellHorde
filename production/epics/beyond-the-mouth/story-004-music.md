# Story 004: Music

> **Epic**: Beyond the Mouth of Hell
> **Status**: Not Started
> **Type**: Integration
> **Estimate**: S
> **Design source**: `design/game-brief.md`, Features (Music) and Build order 3
> **Last Updated**: 2026-12-28

The user makes four tracks with the prompts in `design/music.md`. Claude checks them in the game; the code that plays them exists.

## Acceptance Criteria

- [ ] `music-calm.mp3`, `music-battle.mp3`, `music-boss.mp3` and `music-dawn.mp3` are in `assets/`
- [ ] Each plays at its moment: big map and building, fighting, boss alive, after a win
- [ ] Loops and changes between tracks have no gap or click, and the music setting turns them off
- [ ] The tracks are listed in `sw.js` and play offline, and `npm test` passes

## Dependencies

Depends on: None in the backlog; needs the user's four files

## Test Evidence

Status: Not yet created
