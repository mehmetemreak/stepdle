# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
**Unit 2 is complete and pushed to `main`.**
Next round: **Unit 3 — Launch Polish** (sync remaining launch copy/checks in `docs/tiptoe/`, manual real-device pass across Stone/Dusk × Light & Dark, and tag/ship).

## Active Branch
`main`

## Last Commit
`c3afee8 fix(a11y): manage keyboard tile focus, fix Peek SR announcements, let Peek exit Chaos, bump assets` *(followed by Unit 2 review-fix + HANDOFF commit)*

## Changed Files (Unit 2 since `db38a35`)
- **Commit 1 (`e8e3f5e`):** `style.css`, `index.html` (`?v=4`), `tests/test.html`, `tests/run-tests.py` — sticky mobile header & HUD, zero-shift fixed `#newDailyInlineBtn`, Survivor HUD visibility, 320/375/390 geometry tests.
- **Commit 2 (`93d3b8b`):** `game.js`, `index.html` (`?v=5`), `tests/test.html` — first-ever Classic Step 1 blind-guess tip (`4.5s`), timer pause during all modals/mode sheet, Peek countdown & reveal pause with path hidden/neutral labels while paused.
- **Commit 3 (`c3afee8`):** `game.js`, `index.html` (`?v=6`), `style.css`, `tests/test.html` — keyboard focus retention after Enter/Space (not mouse/touch), `#peekStatus` start/end-only SR announcements & `"safe"` revealed labels, Chaos unselects Peek so clicking Peek opens normal Practice Peek.
- **Review Fixes commit:** `game.js`, `style.css`, `index.html` (`?v=6` CSS / `?v=7` JS), `tests/test.html`, `tests/run-tests.py`, `HANDOFF.md` — toast clears `#newDailyInlineBtn` on phones, measured `--topbar-h`/`--hud-bottom`/`--offer-h` offsets for 130% text scaling, Peek end restores focus to Step 1 safely without stealing from non-grid controls, updated runner timeout message to 120s.

## Codebase Map
- `game.js` (1,864 lines): Constants (`L4–44`), PRNG/Dates (`L45–141`), Persistence (`L142–221`), State (`L222–262`), DOM Refs (`L263–336`), Utilities/ChromeVars/Rollover (`L337–743`), Init/Peek (`L744–1056`), DOM/HUD (`L1057–1200`), Gameplay (`L1201–1379`), Share Card (`L1380–1423`), Modals/Sheet (`L1424–1601`), Event Listeners (`L1602–1769`), Theme & Test API (`L1770–1864`).
- `style.css` (1,393 lines): Tokens/Base/sr-only (`L1–188`), Header/Modes/HUD/Peek/Toast (`L189–490`), Board/Tiles (`L491–717`), Footer/Modals (`L718–1182`), Portrait Phone `<=600px` sticky chrome & Reduced Motion (`L1183–1393`).
- `index.html`: App shell, mode bar, HUD, `#peekStatus` SR live region, Help/Stats modals (`#playNewDailyBtn`), footer (`#newDailyInlineBtn`), mobile Mode Sheet (`style.css?v=6`, `game.js?v=7`).
- `tests/`: `run-tests.py` (headless Chromium runner, 180s virtual budget / 120s process timeout), `test.html` (25 regression tests).

## Antigravity → Claude
- All 3 Unit 2 commits implemented with red-before-green proof for every new test:
  - Commit 1 (`e8e3f5e`): both geometry tests failed on `db38a35` (`320×568` offer below viewport at `top=594`, Survivor HUD off-screen at `top=-470`).
  - Commit 2 (`93d3b8b`): blind-tip & 60s Help timer failed on `e8e3f5e`; behavioral probe confirmed all 12 Peek tiles stayed visible and burned out behind Help on `e8e3f5e`.
  - Commit 3 (`c3afee8`): all 3 tests failed on `93d3b8b` for their exact stated reasons.
- Claude `-Mode review -DiffRef db38a35` caught 3 real defects — all fixed in the review-fixes commit (toast vs. offer overlap, measured chrome offsets for 130% text scaling, focus restore after Peek ends) plus stale `90s` timeout string in `run-tests.py`.
- Full test suite: **25/25 passed, 0 failed** in headless Chromium. Slip rules, streak rules, colors, and date logic untouched.
- **Skipped / untested:** manual physical-device check on iOS Safari / Android Chrome across Stone/Dusk × Light & Dark; `node --check game.js` unavailable locally (`node` absent); AT-synthesized clicks without `pointerdown` and duplicate back-to-back Peek start announcements deferred as minor edge cases.

## Claude → Antigravity
Unit 2 complete. Ready for Unit 3 (launch polish & real-device QA) when requested.
