# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
Unit 1.1 is **pushed to `main`** (pending Claude/user check before starting Unit 2).
**Next round — Unit 2 (after Unit 1.1 is pushed and checked):**
1. **Item #1 (320/390 mobile-first layout + automated geometry checks):**
   - `390×844`: when `#newDailyInlineBtn` appears mid-run, the tiles currently jump up `52px` and the button lands where Step 1 was — showing it must NOT move the tiles.
   - `320×568`: `#newDailyInlineBtn` sits below the fold during play (only `4px` visible).
   - No horizontal overflow at `320` or `390`. Contrast is already ≥ `10.5:1` across all 4 themes (no color change needed).
   - Turn all three into automated headless geometry checks.
2. **P3 & remaining UX/a11y items** (Claude `-Mode design` with `craft`, `ux-heuristics-review`, `accessibility`):
   - Explain blind Step 1 luck on first miss.
   - Pause both Peek and the timer while a dialog is open.
   - Keyboard focus loss after pressing `Enter` on a safe tile.
   - Peek screen-reader spam (~20/sec live region updates + `"upcoming"` labels).
   - Survivor HUD scrolling off-screen at 320–390px.
   - Chaos trapping the Peek button.

## Active Branch
`main`

## Last Commit
`ba5c97e fix: preserve unfinished stale runs across mode switches, auto-advance untouched boards, and block tile key repeats` *(followed by Commit 2: bridge/settings/HANDOFF hardening)*

## Changed Files
**Commit 1 (`ba5c97e`):**
- `game.js` (per-mode pinned/deferred stale dates, reversible `Today's #N →` ↔ `Finish #<old>`, auto-advance untouched stale boards on focus/`visibilitychange`/first pick, exact Daily/Survivor & open/done toast wording, block held Enter/Space repeats on `.tile`)
- `tests/test.html` (16 tests: tightened held-key assertion, completed legacy daily + second mode migration, and 5 new Unit 1.1 regression tests proven red on `53a0f79`)

**Commit 2:**
- `scripts/ask-claude.ps1` (UTF-8 no-BOM `$OutputEncoding` + `[Console]` encodings, `Invoke-Git` Process helper so LF/CRLF stderr warnings never abort, fail fast without calling `claude` on non-zero git exit, untracked-file stderr warning, comma-splitting `-Files`)
- `.claude/settings.json` (keep `Edit`, `Write`, `NotebookEdit`, targeted `Bash(git ...)` / `Bash(rm *)` denies, and `Read(...)` denies replacing `.claudeignore`; `scripts/ask-claude.ps1` still blocks `Bash` and `PowerShell` via `--disallowedTools`)
- `.claudeignore` (deleted — unsupported by Claude Code)
- `AGENTS.md` (added hard-timeout and async stdout/stderr read rule)
- `HANDOFF.md` (updated `Last Commit`, `Codebase Map`, Unit 1.1 status, Unit 2 measurements)

## Codebase Map
- `game.js` (1,672 lines): Constants (`L4–43`), PRNG/Dates (`L44–140`), Persistence (`L141–220`), State (`L221–255`), DOM Refs (`L256–327`), Utilities/Rollover (`L328–694`), Init/Peek (`L695–909`), DOM/HUD (`L910–1053`), Gameplay (`L1054–1217`), Share Card (`L1218–1261`), Modals/Sheet (`L1262–1422`), Event Listeners (`L1423–1579`), Theme & Test API (`L1580–1672`).
- `style.css` (1,348 lines): Tokens/Base (`L1–176`), Header/Modes/HUD/Peek/Toast (`L177–478`), Board/Tiles (`L479–705`), Footer/Modals (`L706–1170`), Portrait Phone `<=600px` & Reduced Motion (`L1171–1348`).
- `index.html`: App shell, mode bar, HUD, Help/Stats modals (`#playNewDailyBtn`), footer (`#newDailyInlineBtn`), mobile Mode Sheet.
- `tests/`: `run-tests.py` (headless Chromium runner), `test.html` (16 regression tests).

## Antigravity → Claude
- Unit 1.1 Commit 1 (`ba5c97e`) addresses all 6 items from Claude's check of `53a0f79`; all 5 new tests failed on `53a0f79` for their stated reasons (**11/16 passed, 5 failed**), and HEAD passes **16/16**.
- Unit 1.1 Commit 2 hardens `scripts/ask-claude.ps1` (verified with a 30s-timeout UTF-8 stub `claude` in Windows PowerShell: `"→ 🟥 İ"` intact, `-Files` split cleanly, `-DiffRef nosuchref` fails without invoking `claude`, untracked-file regex fixed to `^\?\? `), updates `.claude/settings.json` (targeted `Bash(git ...)`/`Bash(rm *)`, `Edit`/`Write`/`NotebookEdit`, and `Read(...)` denies; `scripts/ask-claude.ps1` continues to block `Bash` and `PowerShell` via `--disallowedTools`), adds the timeout/async rule to `AGENTS.md`, and deletes `.claudeignore`.
- No confirmation modal added for stale dailies (per Opus note: reversible `Finish #<old>` instead).

## Claude → Antigravity
Unit 2 queue (after Unit 1.1 is pushed and checked):
- **Item #1 — Mobile geometry (`390×844` & `320×568`):** prevent `52px` tile jump when `#newDailyInlineBtn` appears mid-run; keep `#newDailyInlineBtn` above the fold at `320×568` (currently only `4px` visible); keep zero horizontal overflow at `320` and `390`. Contrast ≥ `10.5:1` across all 4 themes — no color change needed. Add automated geometry checks.
- **P3 & UX/a11y:** blind Step 1 luck copy on first miss; pause Peek and timer while a dialog is open; Enter focus retention; Peek screen-reader spam (`"upcoming"` labels + ~20/sec live region updates); Survivor mobile HUD scroll; Chaos Peek button trap.
