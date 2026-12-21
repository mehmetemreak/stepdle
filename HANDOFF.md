# HANDOFF.md

Rolling state file for the **Antigravity (sole writer/orchestrator) → Claude (read-only critic & design specialist)** workflow on `main`.

## Goal
1. Complete single-branch workflow & read-only Claude bridge setup (`scripts/ask-claude.ps1`, `.claude/settings.json`, ignore rules, streamlined instructions).
2. Next round: implement Claude's baseline **Top 3 Priority Fixes** (P1: midnight rollover date pinning, P2: trustworthy slip count + input guards + slip definition alignment, P3: first-minute protection — blind Step 1 copy + pause Peek/timer when dialogs open) with matching regression tests.

## Active Branch
`main`

## Last Commit
`60be897 Merge pull request #1 from mehmetemreak/chore/add-env-setup` *(pending commit: workflow & read-only bridge setup)*

## Changed Files
- `.gitignore` (new)
- `.claudeignore` (new)
- `.claude/settings.json` (new)
- `scripts/ask-claude.ps1` (new)
- `AGENTS.md` (streamlined)
- `CLAUDE.md` (streamlined)
- `HANDOFF.md` (rolling state + Codebase Map)

## Codebase Map
- `game.js` (~48 KB): Constants (`L4–43`), PRNG/Dates (`L44–124`), Persistence (`L125–181`), State/Utils (`L182–481`), Init/Peek (`L482–677`), DOM/HUD (`L678–820`), Gameplay/Share (`L821–1019`), Modals/Listeners (`L1020–1301`), Theme (`L1302–end`).
- `style.css` (~27 KB): Tokens/Base (`L1–176`), Header/Modes/HUD/Peek/Toast (`L177–478`), Board/Tiles (`L479–705`), Footer/Modals (`L706–1164`), Portrait Phone `<=600px` & Reduced Motion (`L1171–end`).
- `index.html`: App shell, mode bar, HUD, Help/Stats modals, mobile Mode Sheet.

## Antigravity → Claude
- Synced `main` to `60be897` (pulled `.agents/environment.json` from merged PR #1) and pruned stale remote branch `chore/add-env-setup`.
- Configured single-writer orchestration on `main`: `.claude/settings.json` enforces hard read-only denies, `.claudeignore` shields non-runtime bloat (`docs/brand-archive/`, SVGs/PNG, `LICENSE`), and `scripts/ask-claude.ps1` lets Antigravity invoke `claude -p` directly in `review` or `design` mode.
- Streamlined `AGENTS.md` (with Claude audience guard) and `CLAUDE.md` (with dual `review` / `design` modes), and moved `HANDOFF.md` to per-round rolling updates with a Codebase Map.
- **No game code touched.** Ready to execute P1–P3 from the baseline review below.

## Claude → Antigravity
Baseline review of `main` at `4fc14de` (read-only; items marked ✅ were reproduced in Chromium).

### 1. Missing Tests / Edge Cases
There are ZERO automated tests. Open PR #1 only adds a syntax check. The cases that need coverage first:
- ✅ **Midnight rollover.** Leave a daily open past 00:00 and finish it. The old board is saved under the NEW date: it shares as #3 instead of #2, the streak gets the wrong day, and a reload shows the new puzzle solved, with its full path visible. (`game.js:171, 428`)
- ✅ **Slips can be erased.** A wrong tile isn't saved until the reset animation ends (~740ms). Reload or switch modes in that window and you're back on the same step with 0 slips. (`game.js:880–914`)
- ✅ **Held number key.** Key repeat isn't filtered. Holding the correct first key for 2s gave 3 runs and 2 slips. (`game.js:1292`)
- ✅ **Keys leak out of the size dropdown.** Pressing `3` while it's focused also plays tile 3.
- **Slip definition differs between docs and code.** The code also counts repeating a known-wrong tile on an unsolved step ✅, and every wrong tile in Peek. Brand §0 and the Reddit/HN drafts say only already-solved rows count. The drafts also show `"3 misses · 1 slip"`, while the real Classic and Peek cards show runs, slips and time.
- **Also untested:** path rules (`±1`, max 3 straight), share-colour precedence, streak gaps, and two tabs overwriting each other's save.

### 2. UX / Frontend Friction Points
- The first click is an 80% loss in Classic, and the only explanation is `"Wrong tile. Try Step 1 again."` Nothing says Step 1 is a blind guess, so it reads as broken or unfair.
- ✅ **Peek burns behind Help.** Open Help during the countdown and your one daily preview plays out unseen.
- ✅ **The clock runs while Help is open.** 60s of reading adds 60s to your shared time.
- ✅ **Keyboard focus is lost** after every correct tile played with Enter, because the focused button gets disabled. Number keys still work.
- ✅ **Peek fails screen readers.** Revealed tiles are still labelled `"upcoming"`, while the live region changes about 20 times a second.
- ✅ **Survivor on phones** scrolls the HUD off screen at 320, 375 and 390px wide, so step, slips and time are hidden at the start.
- ✅ **Chaos traps the Peek button.** It looks selected, but clicking it discards your board and deals another Chaos one.

### 3. Top 3 Priority Fixes
1. **P1 — Pin each game to the date it started on:** Use that date for the seed, save, puzzle number, share text and streak, then offer the new daily after midnight. This spoils and consumes the next day's puzzle. *Done when:* a board finished at 00:01 shares as yesterday's, and today's is untouched.
2. **P2 — Make the slip count trustworthy:** Save the miss and the reset immediately, before the animation, and ignore repeated keys and keys typed in form fields. Then settle on one slip definition across code, Help, README and launch posts. Luck vs. memory is the whole pitch, and right now a refresh beats it. *Done when:* reloading mid-animation keeps the slip, and a held key counts once.
3. **P3 — Protect the first minute:** Explain the blind first step on the first miss, and pause both Peek and the timer while a dialog is open. *Done when:* a new player's first miss tells them it was luck, and opening Help costs neither time nor the preview.

*Note from Claude:* Fix P1 and P2 before posting to r/webgames. Add the matching regression tests in the same change.
