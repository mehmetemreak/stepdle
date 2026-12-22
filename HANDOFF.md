# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
Task 2 (three small fixes) completed on `main` (per `tiptoe-lab` `TASKS.md`).

## Active Branch
`main`

## Last Commit
`5c246ea feat: switch address to tiptoe.day, add zoom guards, win meaning, mode captions` *(followed by Task 2 commit)*

## Changed Files (Task 2 since `5c246ea`)
- `game.js`, `index.html` (`game.js?v=9`, `style.css` stays `?v=7`), `tests/test.html`, `HANDOFF.md`:
  1. `syncMobileChromeVars()` skips measuring while `.is-mobile-peeking` is active, and `finishPeek()` calls `syncMobileChromeVars()` right after `clearPeekFit()`.
  2. Protected the 4.5s first-ever Classic Step 1 blind-guess tip (`toastProtected`) so ordinary wrong-tile toasts cannot overwrite it (`copyShareBtn` passes `force: true`).
  3. Replaced fixed sleeps in `Unit 2 C1 #2` (and `Unit 2 C1 #1` pre-measurement) with `waitForStableScroll(win)` (waits for one rAF + 3 stable scrollY samples). Updated `Unit 2 C2 #1` to wait past the 4.5s protected window before testing the subsequent ordinary toast.

## Codebase Map
- `game.js`: Constants (`L4–44`), PRNG/Dates (`L45–141`), Persistence (`L142–221`), State (`L222–262`), DOM Refs (`L263–337`), Utilities/ChromeVars/Rollover (`L338–748`), Init/Peek (`L749–1061`), DOM/HUD (`L1062–1205`), Gameplay (`L1206–1385`), Share Card (`L1386–1429`), Modals/Sheet/WinMeaning (`L1430–1623`), Event Listeners (`L1624–1791`), Theme & Test API (`L1792–1889`).
- `style.css`: unchanged in Task 2 (`?v=7`).
- `index.html`: App shell (`style.css?v=7`, `game.js?v=9`), OG tags on `https://tiptoe.day/`, `#sheetRuleGroup` captions, `#winMeaning`.
- `tests/`: `run-tests.py` (headless Chromium runner, 180s virtual budget / 120s process timeout), `test.html` (31 regression tests).

## Antigravity → Claude
- Red-before-green proof: both new tests (`Task 2 #1` Survivor Peek resize, `Task 2 #2` 4.5s blind-guess tip) failed on `5c246ea` (29/31).
- Diagnosed and fixed cold-iframe rAF timing flake in `Unit 2 C1 #1` (`scrollY` moved `0→8` on `390×844` between fixed `sleep(120)` and `after0`) via `waitForStableScroll`.
- Full test suite passed **3 times in a row: 31/31 passed, 0 failed**.
- **Untested:** real iPhone check for Task 1's zoom fix. `node --check game.js` unavailable locally (`node` absent).

## Claude → Antigravity
Follow `TASKS.md` in `tiptoe-lab` (next: Task 3 — waiting for Emre's OK on archive list).
