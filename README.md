# Tiptoe

A daily memory-path browser puzzle. Find the safe tile on every step, then do it again from memory.

**[Play Live on GitHub Pages →](https://mehmetemreak.github.io/stepdle/)**

![Tiptoe Gameplay Preview](preview.svg)

## How to Play
- Cross the grid from **Step 1** to the finish (left-to-right on desktop/tablet, bottom-to-top on portrait phones).
- Each step hides **one safe tile**, constrained to **adjacent tiles (`±1`)** from the previous safe tile—keeping the path continuous and cutting down blind-guess grind to 2–3 candidates per step.
- **Classic:** Hitting a wrong tile hides the board and sends you back to Step 1 to replay your discovered path from memory.
- **Peek:** One-time preview of the safe path at the start (`max(2.5s, steps × 0.2s)` with a 2-second get-ready countdown), followed by Classic reset rules.
- **Deduction:** Wrong tiles stay marked without resetting your position.
- **Memory Slips vs. Discovery Luck:** The HUD, stats, and share card headline **Slips**—counting only memory errors (missing a step you already solved, stepping on a tile you already saw was wrong, or any miss in Peek)—so recall skill is scored cleanly apart from discovery luck.

## Modes
- **Daily (5×12):** Deterministic daily path seeded by date, with streak tracking and a spoiler-free emoji share card.
- **Survivor (6×20):** Full Survivor-scale daily grid.
- **Practice:** Unlimited random boards (`4×8`, `5×12`, `6×20`).
- **Chaos:** Unconstrained freeform paths in Peek mode.

## Themes
- **Stone** (default, warm limestone / deep moss-slate) and **Dusk** (twilight paper / midnight indigo), both with **Light** and **Dark** modes. Respects OS dark mode on first visit and remembers your choice.
- Brand exploration archive lives in [`docs/brand-archive/`](docs/brand-archive/).

## Controls
Tap or click any highlighted tile in the active step, or press keys `1`–`6` on desktop.

## Running Locally
Zero dependencies and no build step—open `index.html` directly in any modern browser.

## License
[MIT](LICENSE)
