# tiptoe — Launch Kit (v5)

> Companion to `tiptoe-brand-system.md`. Every mechanic term here (Miss, Slip, share precedence) follows the **Canon** table in §0 of that file. If you change the Slip definition there, re-read §4 here.
>
> **Placeholders to fill before posting:** `[link]`, `[domain]`, `[stack]`, `[tracking]`, `[seed]`. They're listed together in §7.

---

## 1. Taglines: one per job

| Job | Line | Words |
|:--|:--|--:|
| **Primary** (landing hero, meta description, OG headline) | **Misses are luck. Slips are on you.** | 7 |
| Teaser (OG alt, first post image, Bluesky header) | The floor remembers. Do you? | 5 |
| Share moment (under the copy button) | Zero slips. That's the whole flex. | 6 |
| Bio / footer | Find it once. Walk it blind. | 6 |
| Literal / SEO (directories, app stores) | A daily path you have to remember. | 7 |

**Bench** (good, not assigned): *Luck finds the path. Memory walks it.* · *Guessing is free. Forgetting costs.* · *Stepping stones with a trapdoor.* · *Loose stones forgive. Memory doesn't.*

**Cut:**
- *Your memory is worse than you think.* It's negging, and it's brain-training energy.
- *Daily grid puzzle. Zero slips allowed.* False: slips are allowed, they're just counted.
- *Luck is forgiven. Slips are not.* / *Your misses are luck. Your slips are yours.* Both duplicate the primary, which is tighter.
- *One wrong step. Back to row one.* Describes the punishment rather than the hook.

---

## 2. Open Graph Card (1200×630)

**Concept: "The One Red Tile."** One frozen moment: someone just forgot.

- **Canvas:** Dusk `#131622`. It cuts through both light and dark timelines better than limestone.
- **Left 45%: text** (people read left → right, so the words come first):
  - `tiptoe` wordmark, seafoam `#2DD4BF`, ~120px, with the stepped baseline
  - `a daily memory-path puzzle`, `#9499B8`, ~32px (the SEO guardrail is part of the image too)
  - **Misses are luck. Slips are on you.** in `#F3F1EC`, **≥ 60px**. On a ~500px-wide phone feed preview this renders at about 25px, which stays readable
- **Right 55%: board.** The 5-wide grid in low-angle 3/4 perspective, keycap tiles receding upward into the background. A seafoam path climbs; at about row 8 **one tile is rose `#D62D4C` with a hairline crack**, and the path visibly steps back down from it.
- **Proof strip** (bottom left, under the headline): one 12-tile share row containing **exactly one red**, drawn as custom tiles, **not emoji** (emoji render differently on every crawler and some render as tofu).
- **Safe zone:** 60px clear on all edges; nothing important in the bottom 80px (domain overlays on X, iMessage, Discord).
- **Weight:** PNG, aim for < 300 KB.

**Alt for Product Hunt / gallery:** *Split-theme slice.* Dusk with a Stone strip on the right edge, so both themes register in one frame, plus a cropped 5×5 board and a `0 slips?` CTA. Good as a product shot, too busy as a link unfurl.

---

## 3. `<head>` Template

```html
<title>tiptoe — a daily memory-path puzzle</title>
<meta name="description" content="Cross the grid one hidden tile at a time, then remember the way. Misses are luck. Slips are on you. Free, no signup, made for phones." />

<meta name="theme-color" content="#F3F1EC" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#131622" media="(prefers-color-scheme: dark)" />

<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />

<meta property="og:type" content="website" />
<meta property="og:site_name" content="tiptoe" />
<meta property="og:title" content="tiptoe — a daily memory-path puzzle" />
<meta property="og:description" content="Misses are luck. Slips are on you. Can you cross today's grid with 0 slips?" />
<meta property="og:image" content="https://[domain]/og-card.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="A grid of stepping-stone tiles with a glowing path and one cracked red tile, next to the text: Misses are luck. Slips are on you." />

<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="tiptoe — a daily memory-path puzzle" />
<meta name="twitter:description" content="Misses are luck. Slips are on you. Can you go 0 slips?" />
<meta name="twitter:image" content="https://[domain]/og-card.png" />
<meta name="twitter:image:alt" content="A grid of stepping-stone tiles with a glowing path and one cracked red tile." />
```
(Changes from v4: "zero-install" is gone from the user-facing description, since players say "no signup"; image alt text added; `og:site_name` added.)

---

## 4. The Share Card (the real marketing channel)

```text
Tiptoe Daily #42 (5×12)
Classic · 5 runs · 1 slip · 00:48

🟩🟩🟨🟩🟧🟩🟩🟥🟩🟩🟩🟩
mehmetemreak.github.io/stepdle
```

**Rules**
- **Daily (12 steps):** single 12-tile strip. **Survivor (20 steps):** 2 lines × 10. One square per step, per the precedence rule in Canon §0 (`🟥` > `🟧` > `🟨` > `🟩`).
- **Summary line:** matches the live game (`Classic|Peek · N runs · N slips · MM:SS`, or `Deduction · N misses · MM:SS`). `0 slips 🧠` is written out explicitly when it's zero; that's the brag.
- **Multiple dailies:** when 2+ of the 6 daily modes are cleared on the same date, appends `Today: X/6 dailies` (or `Day #N: X/6 dailies` if finished after midnight).
- **High-contrast mode:** same layout with the 🟦/❌ set from brand §3 (planned).
- **No leading spaces** (v4's X draft used full-width spaces to align rows; they break on Android and in Discord).

**Sanity check on the example:** `🟨` (1 miss) + `🟧` (2+ discovery misses) + `🟥` (memory slip); `5 runs` matches 4 resets across those misses/slip. ✅

---

## 5. Launch Posts: one version each

### 5.1 r/webgames

**Title:** I made a daily path puzzle where bad luck and bad memory are scored separately

> Each day there's a hidden path across a 5×12 grid. Every row has one safe tile, always next to the one before it. Step wrong and you're back at the start, so you have to replay the route from memory.
>
> The part I'm proudest of is the share card. A first wrong guess on an unsolved step is a discovery **miss** (🟨 🟧). Missing a step you already solved, repeating a tile you already saw was wrong, or missing in Peek is a **slip** (🟥), and that one's on you. My best day: 5 runs, 0 slips. My worst: 4 runs, 3 slips.
>
> No signup, works on your phone. There's also a 6×20 Survivor mode, a Peek mode (see the path once, then play), and a Deduction mode where wrong tiles stay marked.
>
> [link]. I'd love to know whether the scoring makes sense without reading the rules.

(The title drops the descriptor. Reddit titles are for people, and the SEO guardrail is handled by the page `<title>` and the link card.)

### 5.2 Show HN

**Title:** Show HN: Tiptoe – a daily puzzle that scores luck and memory separately

> Tiptoe is a daily browser puzzle. You cross a grid one row at a time; each row hides one safe tile, within ±1 column of the previous one. A wrong step sends you back to row 1, so later attempts are mostly recall.
>
> The design problem I kept coming back to: most memory games collapse "unlucky guesses" and "bad memory" into one score. Tiptoe tracks them separately. A first wrong tile on an unsolved step (Classic/Deduction) is a discovery miss. Missing an already-solved step, repeating a known-wrong tile, or any miss in Peek counts as a memory slip. The share card is spoiler-free and separates them by color.
>
> Details: [seed — e.g. "the daily path comes from a date seed, so everyone gets the same board"]. [stack]. No accounts; [tracking — say exactly what you collect, or "no analytics"]. One static page, mobile-first. Modes: Classic, Peek (one preview, then Classic), Deduction (misses stay marked), Survivor (6×20), Chaos.
>
> [One honest technical paragraph — e.g. how you guarantee a valid path under the ±1 constraint, or how you keep the share card spoiler-free.]
>
> Feedback I'd most like: does the miss/slip split feel fair, and what share format would you actually paste into a group chat? [link]

**HN notes:** HN strips emoji, so no share card here. Don't ask for upvotes. Fill in the technical paragraph: a Show HN with no build detail reads as an ad. Be in the thread for the first ~2 hours to answer comments.

### 5.3 X / Bluesky (fits Bluesky's 300-character limit)

> made a daily puzzle called tiptoe. cross the grid, one hidden tile per row. step wrong → back to the start.
>
> 🟩 first try · 🟨🟧 luck · 🟥 you forgot
>
> Tiptoe Daily #1 (5×12)
> Classic · 5 runs · 1 slip · 00:48
>
> 🟩🟩🟨🟩🟧🟩🟩🟥🟩🟩🟩🟩
> mehmetemreak.github.io/stepdle

(Merges v4's two drafts: Set B's inline legend, which works for cold readers, plus Set A's real share card, which is the scroll-stopper.)

### 5.4 Product Hunt / directories

- **Tagline (≤ 60 chars):** `A daily memory-path puzzle that splits luck from slips.`
- **Blurb:** tiptoe is a free daily browser puzzle. Each row of the grid hides one safe tile, next to the last one. A wrong step sends you back to the start, and the share card separates unlucky misses (🟨🟧) from memory slips (🟥). No signup, made for phones.

---

## 6. Launch Sequence & Checklist

**Order:** r/webgames (cheap playtest: does the scoring read cold?) → fix whatever confused people → Show HN on a weekday → X/Bluesky and daily-puzzle directories once the share card is final.

- [x] Canon §0 Slip definition confirmed against the code; in-game rules text matches it word for word
- [x] Share precedence (🟥 > 🟧 > 🟨 > 🟩) implemented and tested on a row with both a miss and a slip
- [ ] All icon files from brand §4.7 exported; `apple-touch-icon.png` opaque and square
- [ ] Maskable icon checked in a maskable preview tool (grid corners not clipped)
- [ ] OG card exported and previewed in the X, Discord, iMessage and LinkedIn unfurls
- [ ] "a daily memory-path puzzle" in `<title>`, `og:title`, `twitter:title`
- [ ] Stone + Dusk + high-contrast share mode + `prefers-reduced-motion`, tested on iOS Safari and Android Chrome
- [ ] Share text pasted into WhatsApp, Discord and iMessage on both platforms; rows don't wrap or misalign

---

## 7. Open Decisions (only you can answer these)

| # | Question | Blocks |
|:--|:--|:--|
| 1 | Exact Slip definition, including whether Deduction mode adds a third event | Rules text, every post |
| 2 | Is the daily board identical for everyone (shared seed)? | Show HN, share-card comparability |
| 3 | What, if anything, do you track? | Show HN (they will ask) |
| 4 | Domain | Meta tags, share card, OG |
| 5 | Does Peek affect the share card beyond the ` · peeked` tag? | Share card |
| 6 | Survivor share format: full 4×5, or a summary only? | Share card |

---

## 8. After Launch (tested ideas, not launch blockers)

- **Ghost replay:** after a finished run, a 1× playback showing where each 🟥 happened. Turns frustration into a retry. Must be locked until the daily is done (spoilers).
- **Slip streaks:** consecutive 0-slip days. A second brag axis that rewards memory, not luck.
- **Daily Chaos modifier:** one rotating rule label (e.g. "reverse peek") so players come back even after clearing the Daily.
- **Shareable image card:** in-game share modal renders a PNG in the player's current theme, alongside the text strip.
