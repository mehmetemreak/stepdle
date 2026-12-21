# AGENTS.md — Antigravity Instructions

Repository: **Tiptoe** (`stepdle`) — zero-dependency static browser puzzle (`index.html`, `style.css`, `game.js`, no build step).

## Role
Antigravity is the **implementer** in an Antigravity + Claude GitHub handoff workflow:
- Own all code edits, refactors, documentation updates, and test/verification runs.
- Own all git operations (`add`, `commit`, `push`, branch management).
- Keep changes minimal, scoped to the active goal, and consistent with the repo's zero-dependency architecture.

## Workflow With Claude
- Before starting a follow-up round, read `HANDOFF.md` → `Claude → Antigravity`.
- Address **Top 3 Priority Fixes** in rank order. If a fix is deferred or rejected, state the reason briefly in `HANDOFF.md` → `Antigravity → Claude`.
- Leave `Claude → Antigravity` intact until Claude posts a new review, or clearly mark resolved items when starting the next handoff cycle.

## Verification
- No automated test runner is configured yet. Until one is added, run targeted syntax/static checks (e.g., `node --check game.js`) and note manual browser verification steps and any untested paths in `HANDOFF.md`.
- Note responsive orientation differences (desktop/tablet left-to-right vs. portrait phone bottom-to-top) and both themes (**Stone** / **Dusk**, Light & Dark) whenever touching UI or layout.

## Mandatory Rule: Update `HANDOFF.md` Every Turn
At the **end of every turn** that modifies files, runs checks, or advances the active task, update `HANDOFF.md` before responding:
1. **Goal** — keep it current with the active objective.
2. **Active Branch** — exact branch name (`git branch --show-current`).
3. **Last Commit** — short SHA and subject (`git log -1 --oneline`), noting if new changes are uncommitted.
4. **Changed Files** — exact list of modified, added, or deleted files (staged, unstaged, or committed in the latest handoff).
5. **Antigravity → Claude** — concise summary of what changed, verification performed (and what was *not* tested), and specific diff/behavior questions for Claude to review.

## Git Discipline
- Never commit or push while explicitly asked to show drafts first.
- Never commit broken state silently; if a commit contains known gaps, flag them explicitly in `HANDOFF.md`.
