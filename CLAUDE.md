# Claude Code Game Studios -- Game Studio Agent Architecture

Indie game development managed through 49 coordinated Claude Code subagents.
Each agent owns a specific domain, enforcing separation of concerns and quality.

## Technology Stack

- **Engine**: Web, plain HTML and canvas. No framework and no runtime dependencies
- **Language**: JavaScript (ES modules)
- **Version Control**: Git, branch `main`, public at https://github.com/daffadaris/HellHorde. Do not commit or push unless the user asks
- **Build System**: none. `npm start` serves the folder on port 8080, `npm test` runs the tests
- **Asset Pipeline**: `art/map.js` paints the battle maps, which are saved as WebP in `assets/`
- **Folders**: code in `js/`, tests in `test/`, not the `src/` and `tests/` used as examples in the studio docs

> **Note**: The Godot, Unity and Unreal agents do not apply to this game.

## Project Structure

@.claude/docs/directory-structure.md

## Engine Version Reference

Not imported on purpose: `docs/engine-reference/web/` covers Vite, TypeScript, three.js,
Phaser and PixiJS, and this game uses none of them.

## Technical Preferences

`project.yaml` at the repo root is the primary config store — engine, specialists,
naming, platform, performance, modes. Skills resolve it via `resolve_config`
(see `.claude/docs/config-resolution.md`).

`.claude/docs/technical-preferences.md` is the **legacy fallback**, read on demand
when a key is absent from `project.yaml`. It is not imported here: before
`/setup-engine` runs it is almost entirely `[TO BE CONFIGURED]` placeholders, and
after it runs `project.yaml` holds the real values.

## Coordination Rules

@.claude/docs/coordination-rules.md

## Collaboration Protocol

**The user decides the design, Claude does the work.** `modes.automation` is `guided`:
ask before each design decision, recommendation first, and go ahead with small steps.
The rules below about asking before every write apply in `collaborative` mode only.

- Agents MUST ask "May I write this to [filepath]?" before using Write/Edit tools
  (exempt: `active.md` appends, agent memory, a subagent's new file at the path
  its orchestrating skill named; see `.claude/rules/agent-memory.md`)
- Agents MUST show drafts or summaries before requesting approval
- Multi-file changes require explicit approval for the full changeset
- No commits without user instruction
- A skipped or dismissed question is not an answer: act on nothing, re-ask in
  plain text and wait
- Started outside this file's folder? Warn first: hooks, deny rules and the
  ask-first mode load only when Claude Code starts here

See `docs/COLLABORATIVE-DESIGN-PRINCIPLE.md` for full protocol and examples.

> **First session?** Say "make me a game" (`/prototype`), or run `/start` to begin
> the guided onboarding flow.

## Coding Standards

@.claude/docs/coding-standards.md

## Context Management

Read `.claude/docs/context-management.md` on demand — it is a reference, not
session context. Two of its conventions are load-bearing and cited by name
elsewhere in the repo, so they are restated here rather than lost:

- **`production/session-state/active.md` is the session checkpoint.** The file is
  the memory, not the conversation. Read it first after any compaction, crash, or
  `/clear`.
- **Helpers in `.claude/scripts/` emit observations, never verdicts.** A script
  that scores or judges will eventually contradict a mode or override it cannot
  see. (Cited by `artifact-check.sh` and `adr-dep-graph.sh`.)
