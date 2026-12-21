# STEPDLE

A Wordle-inspired daily memory-path browser puzzle based on the Survivor stepping-stones challenge.

**[Play Live on GitHub Pages →](https://mehmetemreak.github.io/stepdle/)**

![STEPDLE Gameplay Preview](preview.svg)

## How to Play
- Cross the grid from **Column 1** to the finish.
- Each column hides **one safe green tile**, constrained to **adjacent rows (`±1` row)** from the previous safe tile—keeping the path continuous and cutting down blind-guess grind to 2–3 candidates per step.
- **Classic (Starter):** Hitting a wrong tile hides the board and sends you back to Column 1 to replay your discovered path from memory.
- **Flash Peek:** One-time preview of the safe path at the start, followed by Classic reset rules.
- **Deduction:** Wrong tiles stay marked red without resetting your position.
- **Memory Slips vs. Discovery Luck:** The HUD, stats, and share card headline **Slips**—counting only memory errors (missing a column you already solved, or stepping on a frontier tile you already saw was wrong)—so recall skill is scored cleanly apart from discovery luck.

## Modes
- **Daily (5×12):** Deterministic daily path seeded by date, with streak tracking and a spoiler-free emoji share card.
- **Survivor (6×20):** Full Survivor-scale daily grid.
- **Practice:** Unlimited random boards (`4×8`, `5×12`, `6×20`).

## Controls
Click any highlighted tile in the active column, or press keys `1`–`6` on your keyboard.

## Running Locally
Zero dependencies and no build step—open `index.html` directly in any modern browser.

## License
[MIT](LICENSE)
