# Foreground Effects Tuning Map

This document shows where to adjust foreground effect intensities, delays, and content.

---

## Scribble Margin Notes

The `MarginNote` component adds small, italicized text in card/section corners for an authored feel.

### Component Location

`src/lib/effects/MarginNote.svelte`

### Global Tuning (MarginNote.svelte)

| Property             | Line  | Default     | Description             |
| -------------------- | ----- | ----------- | ----------------------- |
| `font-size`          | 67    | `0.6rem`    | Base text size          |
| `opacity` (revealed) | 81    | `0.5`       | How visible the note is |
| `transition`         | 72-74 | `0.4s ease` | Animation timing        |
| Mobile font-size     | 121   | `0.55rem`   | Size on small screens   |

### Per-Section Note Content

| Section               | File                       | Line | Text                               | Position     |
| --------------------- | -------------------------- | ---- | ---------------------------------- | ------------ |
| **Hero**              | `sections/Hero.svelte`     | ~169 | "commission fund: $0 / $1,000,000" | bottom-right |
| **About** (main card) | `sections/About.svelte`    | ~93  | "(brb drawing)"                    | bottom-right |
| **About** (fujo card) | `sections/About.svelte`    | ~96  | "✓ real"                           | top-right    |
| **Gallery**           | `sections/Gallery.svelte`  | ~135 | "(art crimes in progress)"         | bottom-right |
| **Schedule**          | `sections/Schedule.svelte` | ~153 | "sleep schedule: 404"              | bottom-left  |
| **Lore**              | `sections/Lore.svelte`     | ~271 | "(definitely not lore dumping)"    | bottom-right |
| **Links**             | `sections/Links.svelte`    | ~94  | "stalk responsibly ♡"              | bottom-right |

### Adjusting Notes

To change a note's text or position:

```svelte
<MarginNote
  text="your custom text"     <!-- The scribble text -->
  position="bottom-right"     <!-- top-left | top-right | bottom-left | bottom-right -->
  delay={500}                 <!-- Delay in ms before reveal animation -->
/>
```

---

## PaletteStrip Component

Tiny color swatches that wipe-in as visual separators.

### Component Location

`src/lib/effects/PaletteStrip.svelte`

### Global Tuning

| Property             | Line  | Default  | Description               |
| -------------------- | ----- | -------- | ------------------------- |
| Default swatches     | 13-19 | 5 colors | Theme token colors        |
| `--swatch-size` (sm) | 94    | `10px`   | Small swatch size         |
| `--swatch-size` (md) | 98    | `14px`   | Medium swatch size        |
| `opacity` (revealed) | 102   | `0.85`   | Final opacity             |
| Stagger delay        | 67    | `60ms`   | Delay between each swatch |

### Usage Locations

| Section     | Line   | Notes             |
| ----------- | ------ | ----------------- |
| **Hero**    | ~160   | Under CTA buttons |
| **Gallery** | ~83-85 | Top of pinboard   |

---

## SketchLine Component (Underlines/Dividers)

### Component Location

`src/lib/effects/SketchLine.svelte`

### Global Tuning (constants.ts)

| Property            | Line | Default | Description          |
| ------------------- | ---- | ------- | -------------------- |
| `strokeWidth`       | 5    | `2.5`   | Line thickness       |
| `strokeOpacity`     | 6    | `0.35`  | Line opacity         |
| `underlineDuration` | 7    | `600ms` | Animation duration   |
| `wobbleAmount`      | 10   | `2`     | How wavy the line is |

---

## BrushSwipe Component (Highlight Behind Text)

### Component Location

`src/lib/effects/BrushSwipe.svelte`

### Global Tuning (constants.ts)

| Property   | Line  | Default                     | Description      |
| ---------- | ----- | --------------------------- | ---------------- |
| `opacity`  | 15    | `0.15`                      | Swipe intensity  |
| `duration` | 16    | `800ms`                     | Animation time   |
| `colors`   | 17-22 | coral, lavender, blue, pink | Available colors |

---

## Stamp Component

### Component Location

`src/lib/effects/Stamp.svelte`

### Global Tuning

| Property             | Line | Default  | Description        |
| -------------------- | ---- | -------- | ------------------ |
| `font-size`          | 71   | `0.6rem` | Stamp text size    |
| `opacity` (revealed) | 88   | `0.75`   | Stamp visibility   |
| `--stamp-rotation`   | 16   | `-5deg`  | Default tilt angle |

---

## Reduced Motion Support

All foreground effects respect `prefers-reduced-motion`:

- Animations are instant or disabled
- Static positions/opacities are used instead
- No jarring movements

Check individual component files for `@media (prefers-reduced-motion: reduce)` sections.

---

## Quick Reference: Adjustment Priority

**To make notes MORE visible:**

- Increase `opacity` in MarginNote.svelte (line 81)
- Increase `font-size` (line 67)

**To make notes LESS visible:**

- Decrease `opacity` to ~0.3
- Decrease `font-size` to `0.5rem`

**To change animation speed:**

- Adjust `transition` duration in component styles
- Change `delay` prop when using components

**To add new margin notes:**

1. Import `MarginNote` from `$lib/effects`
2. Add inside a `position: relative` container
3. Set text, position, and delay props
