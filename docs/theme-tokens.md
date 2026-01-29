# Theme Tokens & Live Updates

## Semantic vs Decorative
**Semantic (tokenize):**
- Surfaces and backgrounds (paper bases, panels, cards)
- Text/ink colors
- Borders/dividers
- Focus rings
- Common UI callouts (notes, warnings)

**Decorative (leave hardcoded):**
- Doodles, brush strokes, stamps, tape textures
- SVG gradients tied to artwork
- Tool props, painterly accents, and one-off art palettes

If a color is structural UI, it should use a token. If it is part of an illustration or “artifact,” keep it as-is.

## Where tokens must be used
- Public navigation chrome (`Nav.svelte`, `IndexTabsRail.svelte`, section page nav)
- Public schedule UI (planner pages, calendar tab, legend chrome)
- Gallery chrome (frames, labels, warning callouts)
- Shared UI containers (frames, panels, buttons, chips)

## Live theme updates (public pages)
- `/api/theme/current` returns `{ theme, version }` and an `ETag`.
- Clients poll with `If-None-Match` to get `304 Not Modified` when unchanged.
- The poller pauses when the tab is hidden or offline and backs off when nothing changes.
- Theme values are applied as CSS custom properties on `:root`.
- The last theme/version is cached in `localStorage` to reduce flash on reload.

## Adding new tokens safely
1. Add the token to `src/app.css` with a default that matches the current design.
2. Add the token to `src/lib/theme/token-registry.ts` so the admin editor can manage it.
3. Replace hardcoded UI colors with the token (avoid decorative art assets).
4. Keep fallbacks for older browsers if needed, but primary values should be token-based.
