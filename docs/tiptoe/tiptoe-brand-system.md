# tiptoe — Brand System (v5)

> **What changed from v4:** v4 kept every idea ("zero ideas erased"), which left 8 icon concepts, 13 taglines and two copy sets competing with each other. v5 **decides**. Each section has one primary choice; alternatives you didn't pick are in the [Parked](#appendix--parked-ideas) appendix, one line each with the reason, so nothing is lost and nothing fights for attention.
>
> **Bugs fixed from v4 and the separate brief:** broken `xmlns` in every SVG in the separate brief (a markdown link pasted inside the attribute, so those files won't render); half-pixel coordinates in v4's Concepts B and C (they blur at 16px); an inconsistent Slip definition across documents; no precedence rule for a row that is both a miss and a slip; contrast claims that hadn't been measured (now measured, §2.3).
>
> Launch copy, taglines, OG card and meta tags are in `tiptoe-launch-kit.md`.

---

## 0. Canon (decide once, copy everywhere)

| Item | Canonical form |
|:--|:--|
| Name in text | `tiptoe` (lowercase) in UI and brand surfaces; `Tiptoe` only where the platform capitalizes sentence starts (HN title, Reddit title) |
| Descriptor | **a daily memory-path puzzle** — always next to the name in `<title>`, OG title and post titles (SEO guardrail vs. the French furniture brand TIPTOE) |
| One-liner | Cross the grid one hidden tile at a time, then remember the way. |
| Adjacency rule | Each step hides one safe tile, always within ±1 column of the previous safe tile. |
| **Miss** | Stepping on a wrong tile **in a row whose safe tile you haven't found yet**. That's discovery, i.e. luck. |
| **Slip** | Stepping wrong **in a row whose safe tile you'd already found**. That's memory. |
| Share precedence (per row) | `🟥` if the row had any slip → else `🟧` if 2+ misses → `🟨` if 1 miss → `🟩` |

> ⚠️ **Confirm against your code before launch.** The three drafts used three different Slip definitions ("known wrong tile", "tile you'd already found", "row you'd already solved"). They aren't the same thing. In Deduction mode especially, "stepping on an already-marked wrong tile" would be a separate, third event. The canonical row above is the most likely reading of your mechanic. If the code says otherwise, change **this table only**; every other line in both docs refers back to it.

---

## 1. Wordmark & Type

- **Wordmark:** `tiptoe`, Bricolage Grotesque ExtraBold (800), tracking `-0.03em`. Baseline stagger: letters alternate ±2% of cap height (`t` 0, `i` +, `p` 0, `t` +, `o` 0, `e` +), like footsteps. The stagger must be visible at 96px and invisible-but-felt at 24px; if it reads as a rendering bug at 24px, use the flat version below 32px.
- **Numbers:** `font-variant-numeric: tabular-nums` everywhere scores, step counts and puzzle numbers appear.
- **Stacks:**
  ```css
  --font-display: "Bricolage Grotesque", ui-rounded, "SF Pro Rounded", system-ui, sans-serif;
  --font-ui:      "Bricolage Grotesque", system-ui, -apple-system, sans-serif;
  --font-mono:    ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  ```
  Self-host one variable `.woff2`, subset to Latin + digits + `×±·`, weights 500–800. A static puzzle page shouldn't ship a Google Fonts round-trip.

---

## 2. Color

### 2.1 Tokens

| Token | Stone (light) | Dusk (dark) | Role |
|:--|:--|:--|:--|
| `--bg` | `#F3F1EC` limestone | `#131622` midnight indigo | Canvas |
| `--surface` | `#EAE6DC` wet sand | `#1A1E2E` raised indigo | Modals, share preview, stats |
| `--ink` | `#1B1E28` | `#F3F1EC` | Headlines, scores |
| `--ink-muted` | `#5E6272` | `#9499B8` | Helper text, descriptor label |
| `--stone` | `#E5E1D8` | `#2A3047` | Unlit tile face |
| `--stone-border` | `#D9D4C8` | `#2A3047` | Unlit tile border |
| `--stone-lip` | `#C4BEB0` | `#1C2033` | Unlit keycap lip |
| `--safe` 🟩 | `#2A6457` moss-teal | `#2DD4BF` seafoam | Found / first-try step |
| `--safe-lip` | `#1D473E` | `#0E7C6E` | Safe keycap lip |
| `--miss-1` 🟨 | `#B87B14` ochre | `#F5B027` amber | 1 discovery miss |
| `--miss-2` 🟧 | `#C85A17` terracotta | `#FB7124` tangerine | 2+ discovery misses |
| `--slip` 🟥 | `#B8324F` rose-crimson | `#D62D4C` dusk rose | Memory slip |
| `--focus` | `#2A6457`, 2px offset | `#2DD4BF`, 2px offset | Keyboard / switch focus |

(The 🟧 tier now has its own color in both palettes. That fixes the mismatch where four share-card tiers mapped onto three game colors.)

### 2.2 Drop-in CSS

```css
:root {
  --bg:#F3F1EC; --surface:#EAE6DC; --ink:#1B1E28; --ink-muted:#5E6272;
  --stone:#E5E1D8; --stone-border:#D9D4C8; --stone-lip:#C4BEB0;
  --safe:#2A6457; --safe-lip:#1D473E;
  --miss-1:#B87B14; --miss-2:#C85A17; --slip:#B8324F; --focus:#2A6457;
}
:root[data-theme="dusk"] {
  --bg:#131622; --surface:#1A1E2E; --ink:#F3F1EC; --ink-muted:#9499B8;
  --stone:#2A3047; --stone-border:#2A3047; --stone-lip:#1C2033;
  --safe:#2DD4BF; --safe-lip:#0E7C6E;
  --miss-1:#F5B027; --miss-2:#FB7124; --slip:#D62D4C; --focus:#2DD4BF;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="stone"]) {
    --bg:#131622; --surface:#1A1E2E; --ink:#F3F1EC; --ink-muted:#9499B8;
    --stone:#2A3047; --stone-border:#2A3047; --stone-lip:#1C2033;
    --safe:#2DD4BF; --safe-lip:#0E7C6E;
    --miss-1:#F5B027; --miss-2:#FB7124; --slip:#D62D4C; --focus:#2DD4BF;
  }
}
```
(v4 left the `[data-theme="dusk"]` block as an empty comment, so the manual Dusk toggle did nothing on a light-mode OS. It's filled in now.)

### 2.3 Measured contrast (WCAG 2.x, computed — not estimated)

| Color | on Stone `#F3F1EC` | on Dusk `#131622` | Verdict |
|:--|--:|--:|:--|
| safe | 6.08 | 9.68 | ✅ fine for text and tiles |
| miss-1 | **3.16** | 9.54 | Stone: tile fill only (≥3:1 non-text); **never small text** |
| miss-2 | 3.77 | 6.43 | Stone: tile fill / large text only |
| slip | 5.16 | **3.72** | Dusk: tile fill / large text only |
| ink | 14.73 | 15.96 | ✅ |
| ink-muted | 5.37 | 6.44 | ✅ body text OK |
| stone (unlit) | **1.31** | **1.38** | Unlit tiles are *not* distinguishable by fill alone. **The lip and border do that work; never drop them** |

**Text on tiles:** Dusk tiles take `#131622` text (9.7:1 on seafoam, 9.5:1 on amber). Stone safe tiles take `#F3F1EC` (6.1:1).

**The critical pair:** 🟧 vs 🟥 measure only **1.37:1 (Stone)** and **1.73:1 (Dusk)** against *each other*. Missing vs. forgetting is the core distinction of the brand, and it's the one pair users with red-green colorblindness are most likely to confuse. So §3 below is required, not optional.

---

## 3. Accessibility: never encode state by color alone

| State | Shape cue (always on) |
|:--|:--|
| Safe 🟩 | Clean face + crisp inset bevel |
| 1 miss 🟨 | One corner pip |
| 2+ misses 🟧 | Two corner pips |
| Slip 🟥 | Hairline crack across the face + 140ms micro-shake |

**High-contrast share mode** (settings toggle; also auto-suggested if the OS reports increased contrast):

| Tier | Default | High-contrast |
|:--|:--|:--|
| First try | 🟩 | 🟦 |
| 1 miss | 🟨 | 🟨 |
| 2+ misses | 🟧 | 🟧 |
| Slip | 🟥 | ❌ |

The slip changes *shape*, not just hue. That's the only fix that survives a screenshot. (`⬛` was considered and rejected: it disappears in dark-mode group chats.)

**Motion:** `prefers-reduced-motion: reduce` → no shake, ripple or bounce; plain color and opacity swaps only. The crack stays, because it's static.

---

## 4. Icon System

### 4.1 Decision

| Use | Mark | Why |
|:--|:--|:--|
| **Favicon + app icon (primary)** | **The Path**: 3×3 board, three lit tiles zig-zagging ±1 | The only concept that shows the mechanic with zero words; can't be mistaken for furniture |
| **Avatar** (X, Bluesky, Discord, GitHub) | **Keycap t** | Circle crops destroy a 3×3 grid's corners; a single glyph survives |
| Fallback if 3×3 feels busy in real tabs | **Zigzag** polyline | Thickest strokes, zero micro-detail |

Everything else is parked (appendix).

### 4.2 The Path: favicon (adaptive, 16×16 integer grid)

One file, switches with the OS color scheme. Every coordinate is an integer, so nothing blurs at 16px.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <style>
    .bg{fill:#131622}.d{fill:#2A3047}.s{fill:#2DD4BF}
    @media (prefers-color-scheme: light){.bg{fill:#F3F1EC}.d{fill:#D9D4C8}.s{fill:#2A6457}}
  </style>
  <rect class="bg" width="16" height="16" rx="3"/>
  <g class="d">
    <rect x="1"  y="1"  width="4" height="4" rx="1"/>
    <rect x="11" y="1"  width="4" height="4" rx="1"/>
    <rect x="1"  y="6"  width="4" height="4" rx="1"/>
    <rect x="6"  y="6"  width="4" height="4" rx="1"/>
    <rect x="1"  y="11" width="4" height="4" rx="1"/>
    <rect x="11" y="11" width="4" height="4" rx="1"/>
  </g>
  <g class="s">
    <rect x="6"  y="11" width="4" height="4" rx="1"/>
    <rect x="11" y="6"  width="4" height="4" rx="1"/>
    <rect x="6"  y="1"  width="4" height="4" rx="1"/>
  </g>
</svg>
```
Lit path reads bottom → top: center → right → center. Each step is ±1, so the icon itself obeys the rule.

Also ship `favicon-32.png` (Dusk) as a fallback for browsers that ignore SVG favicons.

### 4.3 The Path: iOS 180×180 (authored, not just scaled)

Scaling the 16px file ×11.25 puts tiles at 45px with 11.25px gaps (fractional) and gives no room for lips. This version is drawn natively at 180: tiles 40×40 (34 face + 6 lip), gaps 12, margin 18. The background is **opaque and square**; iOS applies its own mask.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <rect width="180" height="180" fill="#131622"/>
  <g fill="#1C2033">
    <rect x="18"  y="18"  width="40" height="40" rx="8"/><rect x="122" y="18"  width="40" height="40" rx="8"/>
    <rect x="18"  y="70"  width="40" height="40" rx="8"/><rect x="70"  y="70"  width="40" height="40" rx="8"/>
    <rect x="18"  y="122" width="40" height="40" rx="8"/><rect x="122" y="122" width="40" height="40" rx="8"/>
  </g>
  <g fill="#2A3047">
    <rect x="18"  y="18"  width="40" height="34" rx="8"/><rect x="122" y="18"  width="40" height="34" rx="8"/>
    <rect x="18"  y="70"  width="40" height="34" rx="8"/><rect x="70"  y="70"  width="40" height="34" rx="8"/>
    <rect x="18"  y="122" width="40" height="34" rx="8"/><rect x="122" y="122" width="40" height="34" rx="8"/>
  </g>
  <g fill="#0E7C6E">
    <rect x="70"  y="122" width="40" height="40" rx="8"/>
    <rect x="122" y="70"  width="40" height="40" rx="8"/>
    <rect x="70"  y="18"  width="40" height="40" rx="8"/>
  </g>
  <g fill="#2DD4BF">
    <rect x="70"  y="122" width="40" height="34" rx="8"/>
    <rect x="122" y="70"  width="40" height="34" rx="8"/>
    <rect x="70"  y="18"  width="40" height="34" rx="8"/>
  </g>
</svg>
```
Why Dusk for the app icon: a limestone icon disappears on iOS's light home-screen wallpapers and looks like a blank tile next to other app icons.

### 4.4 Android / PWA

- `icon-192.png`, `icon-512.png` with `"purpose": "any"`: the 180 artwork scaled.
- `icon-maskable-512.png` with `"purpose": "maskable"`: full-bleed `#131622`; the 3×3 grid's **bounding square must fit inside the central safe-zone circle (radius 40% = 204.8px)**. A 272px grid (tiles 76, gaps 22, offset 120) has a half-diagonal of 192px, which fits with margin. v4's spec said "inside the 80% zone" without numbers; at 288px+ the corners get clipped.

### 4.5 Keycap t: avatar mark (integer geometry, 32×32 master)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="#131622"/>
  <rect x="4" y="6" width="24" height="23" rx="6" fill="#0E7C6E"/>
  <rect x="4" y="3" width="24" height="23" rx="6" fill="#2DD4BF"/>
  <g fill="#131622">
    <rect x="14" y="7"  width="5" height="15" rx="2"/>
    <rect x="9"  y="11" width="7" height="4"  rx="1"/>
    <rect x="17" y="12" width="7" height="4"  rx="1"/>
  </g>
</svg>
```
The crossbar is split, with the right half 1px lower: the wordmark's stepping baseline at glyph scale. At 400px avatar size, swap the geometric `t` for the real Bricolage ExtraBold `t` with the same split crossbar.

### 4.6 Zigzag: fallback

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#131622"/>
  <polyline points="6,25 13,18 19,22 26,9" fill="none" stroke="#2DD4BF"
            stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

### 4.7 Export checklist

| File | Size | Source |
|:--|:--|:--|
| `favicon.svg` | any | §4.2 |
| `favicon-32.png` | 32 | §4.2 Dusk |
| `apple-touch-icon.png` | 180, opaque, square | §4.3 |
| `icon-192.png`, `icon-512.png` | 192 / 512 | §4.3 scaled |
| `icon-maskable-512.png` | 512 | §4.4 |
| `avatar.png` | 400 | §4.5 (real glyph) |

---

## 5. Feel: motion, audio, haptics

| Moment | Motion | Sound | Haptic |
|:--|:--|:--|:--|
| Safe step | Face drops `3px`, lip shrinks `4→1px`, 80ms ease-out, slight spring back | soft stone click | none |
| Miss 🟨/🟧 | Brief amber glow, then reset wipe. *A loose floorboard, not a buzzer* | muted tap | light tick |
| Slip 🟥 | 140ms damped shake ±4px, hairline crack appears | low woody thud | `navigator.vibrate?.([18,28,18])`; this API is not available on iOS Safari, so treat it as Android-only |
| Clean finish | Ripple climbs the path bottom → top, 45ms/row | rising marimba | one pulse |
| 0-slip finish | Same + faint seafoam shimmer. **No confetti** | same, one note higher | same |

Audio: Web Audio synthesis (no audio files), **off by default**, mute toggle always visible in the top bar.

---

## 6. Voice & Microcopy

**Pillars:** dry, fair, tactile, quietly competitive. The game never scolds for misses (that's luck) and never gloats about slips (the player already knows).

**Never:** "Game Over!", "Memory Score: 72%", "Train your brain", "Oopsie!", any percentage claim about memory.

| Moment | Copy |
|:--|:--|
| First visit | One safe tile per row. Always next to the last. |
| Miss | New row — that's luck, not a slip. |
| Slip | Slip. You knew that row. |
| 0-slip finish | 0 slips. Clean walk. |
| 1-slip finish | 1 slip. Painfully close. |
| 3+ slips | The floor remembers. Tomorrow. |
| Share button | `Share` → `Copied` |

(The first-visit hint says "next to the last" instead of "±1". New players read words, not math symbols. Keep `±1` for HN.)

---

## Appendix — Parked ideas

Kept so nothing is lost; each has a reason it isn't primary.

**Icons**
- *Stepping Stones (3 diagonal tiles, v4-B / my earlier A):* good 16px fallback, but it doesn't show the "one per row" structure.
- *Keycap with slip-pip (v4-E):* the brand mark would permanently show an error. Clever, but reads as "broken" at a glance.
- *Stairway of Three, amber→moss→seafoam (v4-F):* mixes the Stone and Dusk safe colors on one background and makes amber (miss) the first step. Breaks the color semantics.
- *Toe-Touch footprint (v4-D):* reads as a paw at 16px; too literal.
- *"t" on a ledge (v4-H):* weaker version of §4.5.
- *Slip Keycap cluster (separate brief #1):* 2×2 with an offset red tile; at 16px the offset is a 1px smear.
- *Stepping t with red crossbar (separate brief #4):* red as a brand accent dilutes red as "slip".

**Color**
- Initial Stone dim `#CFC8BA` (chat draft): replaced by token `#D9D4C8` for consistency.
- `⬛` slip in high-contrast mode: invisible in dark chats.
