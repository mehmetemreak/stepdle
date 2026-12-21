# tiptoe — Critiques, Edge Cases & Additions (Review of v5)

> Companion review of `tiptoe-brand-system.md` (v5) and `tiptoe-launch-kit.md` (v5).  
> v5 is a massive upgrade over v4: it makes real decisions, fixes broken SVG attributes and fractional pixels, fills in `[data-theme="dusk"]`, and adds measured contrast + shape cues. Everything below is what **still** breaks, stays ambiguous, or can be sharpened before shipping.

---

## 1. Hard Technical & Accessibility Catches

### 1.1 Text-on-Tile Contrast Gaps (Verified, WCAG 2.x)
All contrast ratios reported in `tiptoe-brand-system.md` §2.3 check out identically (`safe` 6.08 / 9.68, `miss-1` 3.16 / 9.54, `slip` 5.16 / 3.72, `miss-2 vs slip` 1.37 / 1.73).

What §2.3 leaves unstated is **ink on `miss-2` and `slip` tiles**. Measured directly:

| Tile Background | `#F3F1EC` text | `#1B1E28` / `#131622` text | Catch |
|:--|--:|--:|:--|
| Stone `miss-1` (`#B87B14`) | **3.16:1** ❌ | **4.66:1** ✅ | Use dark ink (`#1B1E28`) if placing labels/digits inside |
| Stone `miss-2` (`#C85A17`) | **3.77:1** ❌ | **3.90:1** ❌ | **Neither palette ink reaches AA 4.5:1.** Non-text pips/icons only, or darken fill slightly / use `#000`/`#FFF` |
| Stone `slip` (`#B8324F`) | **5.16:1** ✅ | **2.86:1** ❌ | Safe with `#F3F1EC` |
| Dusk `miss-2` (`#FB7124`) | **2.48:1** ❌ | **6.43:1** ✅ | Safe with `#131622` |
| Dusk `slip` (`#D62D4C`) | **4.29:1** ⚠️ | **3.72:1** ❌ | **§2.3 says "Dusk tiles take `#131622` text," which underperforms on `slip`.** `#F3F1EC` is stronger (still AA-large / UI-only; fine for cracks/icons, not tiny text) |

**Fix:** Update the one-line text-on-tile rule in `tiptoe-brand-system.md` §2.3 so `Dusk slip` uses `#F3F1EC` (or `icon-only`), and state explicitly that `Stone miss-2` never carries small body text.

### 1.2 `Keycap t` Avatar (§4.5) Optical Center & Small-Size Step
* **Split crossbar at 40px:** A `1px` drop on a `32×32` grid looks intentional at `400px` (`12.5px` step) but shrinks to `~1.25px` inside a `40px` Discord/X comment avatar—bordering on anti-aliasing jitter. Test at `32px` and `40px` circle crop; if it reads like a rendering glitch, either bump the drop to `1.5–2` units on the small export or keep the crossbar flat below `64px` (matching your own wordmark stagger rule in §1).
* **Optical centering:** In `viewBox="0 0 32 32"`, the `t` arms span `x="9"` to `x="24"` (width `15`), leaving `9px` left and `8px` right inside a symmetric `24px` keycap (`x="4"` to `28"`). Shifting the glyph group left by `-0.5` units (`translate(-0.5 0)`) centers it optically.

### 1.3 Adaptive SVG Favicon Quirk (§4.2)
`prefers-color-scheme` inside `favicon.svg` tracks the **OS theme**, not necessarily the **browser chrome theme**. A user on Dark OS with a light browser theme (or vice versa) still gets the OS-matched variant. Adding a `1px` subtle outer stroke isn't needed if you accept rare chrome mismatches; just don't mistake it for a bug during QA.

### 1.4 Maskable Safe-Zone Math Check (§4.4)
Verified: `3 × 76 + 2 × 22 = 272px` grid, offset `120px` (`120 + 272 + 120 = 512px`). Half-diagonal = `136 × √2 ≈ 192.3px`, which fits cleanly inside the `204.8px` (40%) safe-zone radius with `~12.5px` breathing room per corner. Solid spec.

### 1.5 OG Card Flagship Rule Consistency (`tiptoe-launch-kit.md` §2)
Putting the bottom-left 12-tile proof strip as **custom vector tiles rather than emoji** is the right call (zero cross-platform emoji tofu). Just make sure those custom tiles carry the **always-on shape cues** from `tiptoe-brand-system.md` §3 (1 pip on `🟨`, 2 pips on `🟧`, hairline crack on `🟥`). Otherwise the OG card breaks the brand's own accessibility rule.

---

## 2. Mechanic & Copy Edge Cases Still Open

### 2.1 Two Unresolved Slip Edge Cases Beyond Canon §0
Canon §0 neatly defines **Miss** (unsolved row) vs. **Slip** (previously solved row). Two modes bend that rule:
1. **Deduction mode:** Wrong tiles stay marked. If you step on a **previously marked wrong tile** in an *unsolved* row, does it count as a **Miss** or a **Slip**? Calling it a Miss feels unfair to players who expected marks to protect them from slips; calling it a Slip requires broadening Canon §0 to *"wrong step in a solved row, OR stepping on an already-marked wrong tile."*
2. **Peek mode:** You preview the entire path once before Row 1. Are all 12 rows considered "already known" from click 1 (meaning *every* wrong step in Peek is a Slip), or only rows you've physically cleared? Decide before adding the ` · peeked` tag—otherwise Peek players compare apples to oranges.

### 2.2 The 80% First-Click Bounce Risk (UX, Not Just Brand)
In Classic, Row 1 is a pure 1-in-5 blind guess. **80% of first-time players will hit a wrong tile on their very first click.** Without clear onboarding framing, a fraction will assume the game is punishingly random or broken and close the tab in 3 seconds.
* **Low-effort mitigation:** Add one tiny contextual line on the very first miss in Row 1: `Row 1 is a blind guess. Now you know where it isn't.` (Actually, in Classic, Row 1 isn't even remembered visually unless they mentally track it—so even better: `Row 1 starts blind. Resetting is how you map the board.`)

### 2.3 X / Bluesky Character Budget Verified
Measured the exact `tiptoe-launch-kit.md` §5.3 post with a placeholder 22-char URL: **220 characters**. Comfortably inside Bluesky's 300-grapheme limit and X's 280-char limit.

### 2.4 Daily-Reset Timezone & Seed Transparency
Date-seed daily puzzles always trigger *"When does #42 roll over?"* in HN/Discord threads:
* **Local midnight** = best daily habit feel; slight timezone drift across group chats.
* **UTC midnight** = everyone plays the exact same board simultaneously; cleaner for HN launch day.
Pick one and put a tiny countdown (`Next path in HH:MM:SS`, `tabular-nums`) on the post-win card.

### 2.5 Minor Word Choice Note in `tiptoe-launch-kit.md` §5.1
* Reddit body says: `a wrong step on a row you'd already solved`. Clean and matches Canon §0!
* `r/webgames` title drops the descriptor (`a daily memory-path puzzle`) — smart for human readability, since `<title>` and OG handle SEO. Just double-check that your live `og:title` and `<title>` both render properly in the Reddit link preview card before posting.

---

## 3. High-Leverage Additions (Worth Doing Before or Right After Launch)

### 3.1 Non-Color Accessibility Beyond Tiles
* **Keyboard play (desktop / HN audience):** Arrow keys or `1`–`5` columns (`A/S/D/F/G` optional) + `Enter` to confirm, with visible `--focus` ring (`2px` offset). `Show HN` commenters routinely test desktop keyboard support within 30 seconds.
* **Screen-reader live region:** One polite `aria-live="polite"` status node announcing row state cleanly (`"Row 4 safe"`, `"Miss on row 4 — back to row 1"`, `"Slip on row 3 — you knew that row"`).

### 3.2 Mid-Run Persistence & Anti-Spoil Hygiene
* **`localStorage` checkpoint:** Save today's run state (`dateSeed`, `discoveredRows`, `misses`, `slips`, `completed`, `peeked`) after every click so an accidental mobile pull-to-refresh or app switch doesn't wipe a run at Row 11.
* **Post-completion lock / "Replay" label:** After completing Daily #N, don't let accidental replay overwrite the share card's `0 slips` honesty. Offer a separate Practice mode or label replays clearly as `unscored`.

### 3.3 Minimal OG Proof-of-Concept Spec
Since `tiptoe-launch-kit.md` §2 specifies custom vector tiles on Dusk `#131622`, build the OG card once as a `1200×630` vector/HTML template and export a static PNG (`< 300KB`) via headless Chromium or Figma/Penpot. Keep one editable template file so you can later swap headlines for seasonal or Survivor launches in 10 seconds.

### 3.4 Metrics Worth Checking After `r/webgames` (Before `Show HN`)
You don't need invasive tracking to validate the design. If you collect zero analytics, just watch the **comments** for these three failure signals:
1. *"I didn't know why some wrong tiles were yellow and some were red."* → Scoring/legend copy needs tightening.
2. *"Resetting to Row 1 got tedious around Row 9."* → Classic pacing or animation reset delay (`>350ms` feels sluggish on repeat runs) needs tuning.
3. *"I hit a wrong tile on click 1 and thought I lost."* → First-visit onboarding hint needs more visibility.

### 3.5 One Extra Post-Launch Idea: Shareable "Worst Slip" Row
You already listed **Ghost replay** and **Slip streaks** in §8. A cheaper, viral-friendly intermediate: on the win summary card, highlight **the single highest row you slipped on** (e.g., `Heartbreaker: row 10`) — pure emotional storytelling in 3 words, zero spoiler risk.

---

## 4. Suggested Action Priority

1. **Fix now in `tiptoe-brand-system.md`:** Add exact text-on-tile ink rules for `Stone miss-2` and `Dusk slip` (§1.1), and nudge `Keycap t` left `0.5` units (§1.2).
2. **Decide before coding final copy:** Deduction slip rule, Peek slip rule, and Local vs. UTC daily rollover (§2.1, §2.4).
3. **Add before `Show HN`:** Keyboard controls (`1–5`), `aria-live` status announcements, `localStorage` save-on-click, and crisp reset animation timing (`~250–350ms` so replays feel snappy).
4. **Ship & learn:** Post to `r/webgames`, watch the 3 signals in §3.4, then post to `Show HN`.
