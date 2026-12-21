# STEPDLE

A Wordle-inspired daily memory-path browser puzzle based on the Survivor stepping-stones challenge.

**[Play Live on GitHub Pages →](https://mehmetemreak.github.io/stepdle/)**

![STEPDLE Gameplay Preview](preview.svg)

## How to Play
- Cross the grid from **Column 1** to the finish.
- Each column hides **one safe green tile**, constrained to **adjacent rows (`±1` row)** from the previous safe tile—so every step narrows down your next move to 2 or 3 candidates.
- **Classic (Starter):** Hitting a wrong tile hides the board and sends you back to Column 1 to replay your discovered path from memory.
- **Flash Peek:** One-time preview of the safe path at the start, followed by Classic reset rules.
- **Deduction:** Wrong tiles stay marked red without resetting your position.
- **Memory Slips vs. Discovery Luck:** The HUD and share card track **Slips** (errors on columns you already solved) separately from frontier discovery misses, so pure recall skill is scored cleanly.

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
