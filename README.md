# STEPDLE

A Wordle-inspired daily memory-path browser puzzle based on the Survivor stepping-stones challenge.

## How to Play
- Each column hides **one safe green tile**.
- Advance column-by-column from **Column 1** to the end.
- **Classic (Starter):** Hitting a wrong tile hides the board and sends you back to Column 1 so you replay your discovered path from memory.
- **Flash Peek:** Reveals the safe path briefly at the start, then uses Classic reset rules.
- **Deduction:** Wrong tiles stay marked red without resetting your position.

## Modes
- **Daily (5×12):** Deterministic daily path seeded by date, with streak tracking and spoiler-free emoji share card.
- **Survivor (6×20):** Full Survivor-scale daily grid.
- **Practice:** Unlimited random boards (`4×8`, `5×12`, `6×20`).

## Running Locally
Open `index.html` directly in any modern browser, or serve the folder with any static server.
