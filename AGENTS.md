# AGENTS.md — Antigravity Instructions

> **Audience:** Antigravity (orchestrator & sole writer). If you are Claude, ignore this file and follow `CLAUDE.md`.

Repository: **Tiptoe** (`stepdle`) — zero-dependency static browser puzzle (`index.html`, `style.css`, `game.js`, no build step) on a single branch (`main`).

## Role
Antigravity is the **sole writer and orchestrator**:
- Owns all code edits, tests, documentation updates, `HANDOFF.md`, and git operations (`add`, `commit`, `push`).
- Keep changes minimal, scoped to the active goal, and consistent with the zero-dependency architecture.

## Orchestrating Claude (Zero Overlap)
Invoke Claude headlessly as a read-only critic and design/UX/accessibility specialist — do not ask the user to copy-paste between apps:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\ask-claude.ps1 -Mode review|design -Task "..." [-DiffRef working|staged|<ref>] [-Files "game.js:L1-50"] [-IncludeHandoff] [-Effort low|medium|high] [-Model sonnet|opus]
```
- Use **`-Mode review`** for diff critiques, edge cases, and P1–P3 prioritization.
- Use **`-Mode design`** to invoke Claude's local `craft`, `ux-heuristics-review`, and `accessibility` skills for UI/UX/a11y/copy specs.
- Address **Top 3 Priority Fixes** in rank order; note any deferred/rejected item briefly in `HANDOFF.md` → `Antigravity → Claude`.

## Token Economy
- Use the **Codebase Map** in `HANDOFF.md` to read targeted line ranges instead of whole files.
- Never read `docs/` (`docs/brand-archive/` or `docs/tiptoe/`) unless the task explicitly involves brand or launch copy.
- Pass diffs inline via `-DiffRef` when invoking Claude so it doesn't re-scan the repo.

## Verification
- Run `node --check game.js` (plus automated tests once added) after code changes.
- On UI/layout changes, verify both orientations (desktop/tablet left-to-right vs. portrait phone `<=600px` bottom-to-top) and both themes (**Stone** / **Dusk**, Light & Dark). Note any untested paths in `HANDOFF.md`.
- Every test or script command must have a hard timeout (30 seconds by default, 180 for the browser test suite and 600 for scripts/ask-claude.ps1). On timeout, stop only the processes you started, report the last line reached, and do not retry more than once. When capturing both stdout and stderr, read them asynchronously.

## `HANDOFF.md` Cadence
Update `HANDOFF.md` **once per completed round or commit** (not on every intermediate turn). Keep it rolling: overwrite resolved rounds instead of appending history. Keep `Goal`, `Active Branch`, `Last Commit`, `Changed Files`, `Codebase Map`, `Antigravity → Claude`, and `Claude → Antigravity` current.

## Git Discipline
- Work on `main`.
- Never commit or push when explicitly asked to show drafts first.
- Never commit broken state silently; flag known gaps in `HANDOFF.md`.
