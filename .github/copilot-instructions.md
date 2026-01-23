# GitHub Copilot Instructions - RoxPage

## Big Picture Architecture

- **Framework:** Svelte 5 with full use of Runes (`$state`, `$derived`, `$effect`, `$props`). Avoid Svelte 4 store patterns unless necessary for legacy reasons.
- **Atmosphere-First Design:** The codebase follows a "Notebook / Artist Desk" theme. Components are often layered and interactive.
- **State Management:** Core UI state (visibility, physics, atmosphere) is centralized in `src/lib/comp/rox-page/ui-state.svelte.ts` using a Svelte 5 proxy.
- **Backend:** SvelteKit + MongoDB (LibSQL/Drizzle exists in `package.json` but primary server logic is currently MongoDB-based in `src/lib/server/`).
- **Styling:** Tailwind CSS 4 with extensive custom tokens defined in `src/app.css` and `docs/STYLE-GUIDE.md`.

## Core Developer Workflows

- **Package Manager:** Use **Bun** (`bun`).
- **Dev Server:** `bun run dev` (automatically runs `prebuild` for gallery generation).
- **Prebuild:** `bun run scripts/gen-gallery.mjs` updates `src/lib/generated/gallery.generated.ts`. Always run this when adding assets to `static/rox_page_assets/`.
- **Database:** MongoDB management via environment `DB_URI`. Drizzle commands exist for future migration (`db:push`, etc.).

## Project-Specific Conventions

### 1. Theming & Design Tokens

Always use the custom CSS tokens for colors and effects. Never hardcode hex values if a token exists.

- **Surface Classes:** `.paper-surface`, `.notebook-bg`, `.sticky-surface`, `.taped-surface`.
- **Key Tokens:** `--color-paper`, `--color-rule-blue` (ruled lines), `--color-accent-coral`, `--color-ink`.
- **Example Usage:** `<div class="bg-(--color-paper) text-(--color-ink) border-(--color-rule-blue)"></div>`.

### 2. Svelte 5 Patterns

- Use `{@render children()}` with `$props()` for layout/wrapper components.
- Prefer `$derived()` for any reactive state based on other state.
- Keep components small and focused on "atmosphere" or "section" logic.

### 3. Motion & Interaction

- **GSAP:** Use for complex timeline-based animations.
- **InteractJS:** Used for draggable/physics elements (see `src/lib/decor/physics/`).
- **Reduced Motion:** Always check `prefersReducedMotion()` from `src/lib/effects/constants.ts` before triggering heavy animations.

### 4. File Organization

- `src/lib/comp/rox-page/`: Main layout and structural components for the primary site.
- `src/lib/decor/`: Interactive decorations (physics objects, brushes, tools).
- `src/lib/effects/`: Visual ink/paint/sketch effects.
- `src/lib/server/`: Database collections and validation logic.

## Common Pitfalls to Avoid

- **Hardcoded Z-Index:** Refer to `src/app.css` or component-local constants to maintain the layered "notebook" stack.
- **Heavier Libs:** Avoid adding Three.js or heavy Canvas libraries; stick to CSS + SVG + GSAP as much as possible.
- **Select Highlight:** Global `user-select: none` is applied to prevent clashing with custom ink effects; be careful when adding text-heavy sections that _should_ be selectable.
