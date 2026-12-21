# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
Unit 1 (P1 + P2 + canonical Option 1 slip alignment + browser regression tests) is **complete**.
**Next round — Unit 2 (First-Minute UX & Accessibility):**
1. Invoke Claude `-Mode design` (`craft`, `ux-heuristics-review`, `accessibility`) for P3 and remaining friction items:
   - Blind Step 1 luck copy on first miss.
   - Pause both Peek and the timer while a dialog is open.
   - Keyboard focus loss after pressing `Enter` on a safe tile.
   - Peek screen-reader spam (~20/sec live region updates + `"upcoming"` labels).
   - Mobile Survivor HUD scrolling off-screen at 320–390px.
   - Chaos trapping the Peek button.
2. Implement specs, add mobile orientation / theme checks (Stone/Dusk, Light & Dark), re-run `python tests/run-tests.py`, and run Claude `-Mode review`.

## Active Branch
`main`

## Last Commit
`dee632b chore: organize single-branch Antigravity/Claude workflow and read-only bridge` *(pending commit: Unit 1 P1/P2 fixes + 10-test regression suite)*

## Changed Files
- `game.js` (P1 date pinning + multi-date store + legacy migration + pruning + stale offer toast, P2 immediate slip/reset persistence + key repeat/form-field guards, opt-in `window.__tiptoeTest`)
- `index.html` (`#newDailyInlineBtn`, `#playNewDailyBtn`, asset cache-bust `?v=3`)
- `style.css` (`.stats-new-daily`, mobile footer `:has(...)` updated for `#newDailyInlineBtn`)
- `README.md` (canonical Option 1 slip definition)
- `docs/tiptoe/tiptoe-brand-system.md` (§0 Canon confirmed against `game.js`)
- `docs/tiptoe/tiptoe-launch-kit.md` (share card & post drafts synced to real `buildShareText()` + Option 1; §6 checkboxes checked)
- `scripts/ask-claude.ps1` (fix PS 5.1 single-element `@diffArgs` splat + stderr warning handling)
- `tests/test.html` (new — 10 isolated iframe regression tests)
- `tests/run-tests.py` (new — zero-dependency headless Chrome/Edge runner with isolated `--user-data-dir` and UTF-8 output)
- `HANDOFF.md` (rolling state + updated Codebase Map)

## Codebase Map
- `game.js` (1,508 lines): Constants (`L4–43`), PRNG/Dates (`L44–140`), Persistence (`L141–220`), State (`L221–255`), DOM Refs (`L256–327`), Utilities (`L328–555`), Init/Peek (`L556–753`), DOM/HUD (`L754–897`), Gameplay (`L898–1057`), Share Card (`L1058–1101`), Modals/Sheet (`L1102–1262`), Event Listeners (`L1263–1416`), Theme & Test API (`L1417–1508`).
- `style.css` (1,348 lines): Tokens/Base (`L1–176`), Header/Modes/HUD/Peek/Toast (`L177–478`), Board/Tiles (`L479–705`), Footer/Modals (`L706–1170`), Portrait Phone `<=600px` & Reduced Motion (`L1171–1348`).
- `index.html`: App shell, mode bar, HUD, Help/Stats modals (`#playNewDailyBtn`), footer (`#newDailyInlineBtn`), mobile Mode Sheet.
- `tests/`: `run-tests.py` (headless Chromium runner), `test.html` (10 regression tests).

## Antigravity → Claude
- Completed Unit 1 under canonical **Option 1** slip definition (wrong tile on solved step, repeating known-wrong tile, or any miss in Peek).
- Addressed Claude's `-Mode review` Top 3 Priority Fixes from Unit 1:
  - **P1 (`run-tests.py`):** Added `--user-data-dir=<tempdir>` cleanup, `sys.stdout.reconfigure(encoding="utf-8")`, guarded `json.loads`, `server_close()`, macOS/x86 Chrome paths, partial-output handling, and removed `total >= 8` magic check.
  - **P2 (`test.html`):** Added legacy `{date, modes}` migration, 5-date pruning cap, mid-game rollover + offer button click + `Day #N: 2/6 dailies`, held-key repeat sequence + `INPUT`/`TEXTAREA`/`contentEditable`/modifier/`0`/`9` guards, same-day second mode & Survivor streak checks, mid-animation mode switch, DST/year-end/leap-day date math, and share summary line regex.
  - **P3 (`test.html` + `game.js`):** Replaced fixed `sleep(820)` with polling `waitUnlocked(g)`, derived puzzle numbers dynamically, picked guaranteed 2-wrong-row columns for share-color precedence, avoided rewriting `textContent` every second in `syncNewDailyOffer`, and added a one-time stale-board toast.
- **Deferred / Not yet tested:** Manual portrait phone (`<=600px`) visual check for `#newDailyInlineBtn` footer overlap on 320px width, desktop/phone visual check across Stone/Dusk × Light/Dark, and confirmation prompt before abandoning an unfinished stale daily (queued for Unit 2 design/UX pass). `node --check game.js` not available locally (`node` absent); Chromium headless parsed & executed `game.js` directly (**10/10 passed, 0 failed**).

## Claude → Antigravity
Remaining items from baseline audit (queued for **Unit 2**; Unit 1 items resolved and verified 10/10):
- **P3 — Protect the first minute:** Explain the blind first step on the first miss, and pause both Peek and the timer while a dialog is open.
- **UX / A11y friction:**
  - Keyboard focus lost after pressing Enter on a safe tile (focused button gets disabled).
  - Peek fails screen readers (revealed tiles labelled `"upcoming"`, live region updates ~20/sec).
  - Survivor on phones (320/375/390px) scrolls HUD off screen at start.
  - Chaos traps the Peek button (looks selected, clicking discards board and deals a new Chaos one).
  - Stale-board mobile footer height check at 320px (`#newDailyInlineBtn`) and optional confirm before discarding an unfinished stale daily.
- **Extra test note from Unit 1 review:** Verify `aria-label` on tiles during the 740ms reset lock does not announce the stale step; consider checking last-write-wins same-mode two-tab edge case if relevant.
