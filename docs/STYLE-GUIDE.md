# Notebook Theme Style Guide

This document describes the "College Notebook / Artist Desk / Subtle Manga-Fujo" design system used throughout RoxPage.

## Design Philosophy

**Vibe:** Notebook paper, college ruled, sticky notes, doodles, crayon swatches, brush strokes, subtle manga screentone, cute-but-clean fujo energy.

**Principles:**

- Minimalist and airy, premium not cluttered
- Decorations stay mostly in margins
- Only 1 primary accent per section
- Respect `prefers-reduced-motion`

---

## Color Tokens

### Paper & Surfaces

| Token                | Value     | Usage                 |
| -------------------- | --------- | --------------------- |
| `--color-paper`      | `#FDFCFA` | Primary background    |
| `--color-paper-warm` | `#FAF8F5` | Warm alternative      |
| `--color-paper-edge` | `#F5F3EF` | Edge tints, shadows   |
| `--color-paper-dark` | `#EDEAE4` | Darker contrast areas |

### Notebook Rules

| Token                     | Value     | Usage                   |
| ------------------------- | --------- | ----------------------- |
| `--color-rule-blue`       | `#B8D4E8` | Ruled lines             |
| `--color-rule-blue-soft`  | `#D4E5F0` | Softer ruled background |
| `--color-margin-red`      | `#E8A5A5` | Margin line             |
| `--color-margin-red-soft` | `#F0C4C4` | Softer margin           |

### Ink & Text

| Token               | Value     | Usage               |
| ------------------- | --------- | ------------------- |
| `--color-ink`       | `#1F2937` | Primary text        |
| `--color-ink-soft`  | `#374151` | Body text           |
| `--color-ink-muted` | `#6B7280` | Secondary text      |
| `--color-ink-faint` | `#9CA3AF` | Hints, placeholders |

### Accent Colors

| Token                     | Value     | Usage                             |
| ------------------------- | --------- | --------------------------------- |
| `--color-accent-coral`    | `#E07B67` | Primary accent (CTAs, highlights) |
| `--color-accent-lavender` | `#9B8BB8` | Secondary accent (fujo touch)     |
| `--color-accent-peach`    | `#F5B895` | Warm highlight                    |

### Sticky Notes

| Token                   | Value     |
| ----------------------- | --------- |
| `--color-postit-yellow` | `#FFF59D` |
| `--color-postit-pink`   | `#F8BBD9` |
| `--color-postit-blue`   | `#B3E5FC` |
| `--color-postit-green`  | `#C8E6C9` |
| `--color-postit-orange` | `#FFCC80` |

### Crayon Swatches

For decorative markers: `--color-swatch-red`, `--color-swatch-orange`, `--color-swatch-yellow`, `--color-swatch-green`, `--color-swatch-blue`, `--color-swatch-purple`

---

## Surface Variants

### `.paper-surface`

Default card/container. Clean white background with subtle border.

```html
<div class="paper-surface depth-1">Content</div>
```

### `.notebook-bg`

Applies ruled lines background with margin line. Use on large sections.

```html
<section class="notebook-bg">...</section>
```

### `.sticky-surface`

Post-it note styling. Supports color variants.

```html
<div class="sticky-surface" style="--sticky-rotation: -2deg;">Note</div>
<div class="sticky-surface sticky-pink">Pink note</div>
<div class="sticky-surface sticky-blue">Blue note</div>
```

### `.taped-surface`

Photo/print pinned with tape corners.

```html
<div class="taped-surface">
	<img src="..." alt="..." />
</div>
```

### `.panel-surface`

Admin panels and cards with subtle shadow.

```html
<aside class="panel-surface">Panel content</aside>
```

---

## Labels & Chips

### `.marker-label`

Highlighter effect on text.

```html
<span class="marker-label">Highlighted</span>
<span class="marker-label marker-coral">Coral</span>
<span class="marker-label marker-lavender">Lavender</span>
```

### `.tab-label`

Notebook tab style.

```html
<span class="tab-label" style="--tab-color: var(--color-accent-coral);">Tab</span>
```

### `.chip`

Small badge/chip.

```html
<span class="chip">Tag</span>
```

---

## Decorative Elements

### `.brush-underline`

Animated brush stroke underline for headings.

```html
<h2 class="brush-underline">Heading</h2>
```

### `.screentone`

Subtle manga dot pattern overlay.

```html
<div class="screentone">Content with dots</div>
```

### `.binder-holes`

Decorative binder holes on left edge.

```html
<section class="binder-holes">...</section>
```

### Stamp Classes

Corner micro-decorations (use sparingly):

- `.stamp-heart::before` - ♥ coral
- `.stamp-sparkle::before` - ✦ lavender
- `.stamp-star::before` - ★ gold

---

## Depth System

| Class      | Usage                        |
| ---------- | ---------------------------- |
| `.depth-1` | Subtle lift (cards, items)   |
| `.depth-2` | Medium depth (panels)        |
| `.depth-3` | Strong depth (hero elements) |

---

## Motion

All animations respect `prefers-reduced-motion`. Key micro-animations:

- **Brush draw** - Heading underlines animate in
- **Sticky wiggle** - Post-its wiggle on hover
- **Panel lift** - Panels lift on hover
- **Tape sheen** - Tape corners brighten on hover
- **Paper tilt** - Cards tilt slightly on hover

---

## Adding New Doodles/Stamps

1. Keep opacity between `0.03–0.08` for decorative layers
2. Place in margins, not over body text
3. Use existing accent colors, don't introduce new ones
4. Add `prefers-reduced-motion` support for any animations
5. Use SVG data URIs for small decorations (no external images)

Example pattern for new stamp:

```css
.stamp-newicon::before {
	content: '✿';
	position: absolute;
	font-size: 0.875rem;
	opacity: 0.15;
	pointer-events: none;
	color: var(--color-accent-coral);
}
```

---

## Shadow Tokens

| Token                 | Usage               |
| --------------------- | ------------------- |
| `--shadow-page`       | Default card shadow |
| `--shadow-page-hover` | Hover state         |
| `--shadow-sticky`     | Sticky notes        |
| `--shadow-tape`       | Tape pieces         |
| `--shadow-panel`      | Admin panels        |
| `--shadow-lift`       | Strong hover lift   |

---

## Tuning Accents

To adjust the overall warmth/coolness:

- Increase blue in `--color-rule-blue` for cooler feel
- Shift `--color-accent-coral` toward pink for more fujo energy
- Reduce `--color-margin-red` opacity for subtler margins

Keep decorative opacity bounds: `0.03–0.08` (never louder).
