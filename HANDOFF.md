# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
Task 1 (`tiptoe.day` address + phone zoom guards + win meaning lines + mode sheet captions) completed on `main` (per `tiptoe-lab` `TASKS.md`).

## Active Branch
`main`

## Last Commit
`590026f Create CNAME` *(followed by Task 1 commit)*

## Changed Files (Task 1 since `590026f`)
- `game.js`, `index.html` (`style.css?v=7`, `game.js?v=8`), `style.css`, `README.md`, `docs/tiptoe/tiptoe-launch-kit.md`, `tests/test.html`, `HANDOFF.md`:
  1. Switched game address from `mehmetemreak.github.io/stepdle` to `tiptoe.day` across share text, OG tags, README link, and launch kit.
  2. Added `touch-action: manipulation` on `html`, `button`, `select`, `a`, and `font-size: 16px` on `.size-select` inside `@media (hover: none) and (pointer: coarse)` (with `min-width: 0; max-width: 100%` in `.sheet-practice-row .size-select` to prevent 320px overflow). Viewport meta tag unchanged.
  3. Added `#winMeaning` line under "Path cleared!" in `#winBanner` covering all 6 Classic/Peek/Deduction outcomes (not included in share text; persists on reopen).
  4. Added single-line captions inside `#sheetRuleGroup` buttons ("No preview", "See it once", "No resets") as part of each button's accessible name, keeping `#sheetRuleDesc` below.

## Codebase Map
- `game.js`: Constants (`L4–44`), PRNG/Dates (`L45–141`), Persistence (`L142–221`), State (`L222–262`), DOM Refs (`L263–337`), Utilities/ChromeVars/Rollover (`L338–744`), Init/Peek (`L745–1057`), DOM/HUD (`L1058–1201`), Gameplay (`L1202–1380`), Share Card (`L1381–1424`), Modals/Sheet/WinMeaning (`L1425–1618`), Event Listeners (`L1619–1786`), Theme & Test API (`L1787–1880`).
- `style.css`: Tokens/Base/touch-action/sr-only (`L1–196`), Header/Modes/HUD/Peek/Toast (`L197–498`), Board/Tiles (`L499–725`), Footer/Sheet/Modals/WinMeaning (`L726–1242`), Portrait Phone `<=600px` sticky chrome & Reduced Motion (`L1243–1446`).
- `index.html`: App shell (`style.css?v=7`, `game.js?v=8`), OG tags on `https://tiptoe.day/`, `#sheetRuleGroup` captions, `#winMeaning`.
- `tests/`: `run-tests.py` (headless Chromium runner, 180s virtual budget / 120s process timeout), `test.html` (29 regression tests).

## Antigravity → Claude
- Full test suite: **29/29 passed, 0 failed** in headless Chromium. Zero remaining matches for `mehmetemreak.github.io` in the repo.
- **Untested:** real iPhone check for the accidental zoom fix (and pinch zoom). `node --check game.js` unavailable locally (`node` absent).

## Claude → Antigravity
Follow `TASKS.md` in `tiptoe-lab` (next: Task 2).
