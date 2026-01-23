Project purpose A VTuber landing/presentation page (not an article). Minimal text, mostly visuals + sections. Built with Svelte 5 + TypeScript + Tailwind (Vercel deploy). The site is designed to feel crafted, not corporate: “desk / notebook / collage / artist studio” vibe. Focus on visual delight, micro-interactions, and “physical” depth. VTuber vibe / theme pivot Initial theme was literature/bookworm; pivoted to artist vibe. Canon motifs: Notebook paper (white with faint blue stripes, margin line, binder holes). Post-it notes, scraps, tape, paper tray. Crayons / pencils / brushes as props. BL / fujo / manga/manhwa undertone (tasteful, not loud). Running joke: “give me a million dollars” (glorified beggar energy). Overall style: minimalist but messy, “curated chaos.” Design philosophy (non-negotiables) Avoid “corporate UI.” Avoid generic icon packs. Avoid repetitive rectangles everywhere. If rectangles exist, they must feel like physical artifacts (paper, labels, scraps). Prefer mixed-media realism: subtle paper grain, shadows, bevels, depth. elements look placed on a desk, taped/pinned, slightly tilted. “Realism” means material cues: edge wear, cast shadows, inner highlights, texture, layering. “Messy” means intentional asymmetry, not randomness. Global UI goals Make the site feel “engineered to be amazing”: strong composition + playful details. Background effects are nice, but main content must have detail too, especially on mobile. Motion should be present but controlled: use subtle reveals and hover lifts. respect prefers-reduced-motion. avoid constant busy looping everywhere. Implemented/ongoing system ideas There are existing “decor” systems: paper scraps, overlays, background details, etc. There is an admin panel (schedule + categories CRUD, lore editing, block list). A moving “light ray” overlay concept exists: diagonal masked band using backdrop-filter + mask-image, with fallbacks and reduced motion. “Paper tray” behavior: should animate and shift when quick nav is visible; utility bar must be visible on mobile too (previous requirement). Sections/components known in the site Common sections: Hero, About, Lore, Schedule, Gallery, Links, Nav, Footer. Schedule: card grid with types + colors; backed by MongoDB admin system. Lore: “Reading Corner” accordion with flourishes; now has editable system and admin moderation. Character Sheet section direction (final direction) The “Character Sheet” was considered the weakest and most repetitive section. Multiple attempts failed due to generic icons and lack of originality. Final agreed direction: Turn Character Sheet into a framed artwork: Outer picture frame (minimal, old-money gallery vibe). Inner canvas that is a mixed-media painting. Text content becomes part of the composition with refined typography: labels subdued; values expressive (italic serif / distinguished). Canvas must clearly read as “art”: 2–3 brush swipes (rainbow-ish but muted, not neon gradients). paint drops/drips (sparse, irregular). pigment blooms (watercolor stains). Optional micro pencil doodles. Text remains readable using subtle “paper patch” backing if needed. Final “last touch” animation: Frame should have an intentionally annoying idle animation like “fighting gravity”: slow tilt left, hold, quick jitter shake, tilt right, hold, jitter, loop. transform-only; no layout shift; transform-origin near bottom; reduce-motion disables. Motion / interaction rules Motion is used for: reveal/intro animations. hover micro-interactions (lift, sheen, slight wiggle). special effects (light sweep overlay). No seizure content: shakes are short, occasional, and controlled. Always include: prefers-reduced-motion handling. fallbacks for features like backdrop-filter (disable or degrade gracefully). Implementation preferences Keep things simple and maintainable: CSS + SVG + small Svelte components. Avoid heavy 3D libs. Use existing tokens/theme variables; no neon or random new palettes. Agent workflow expectation: Must preview the page while implementing and iterate based on visuals. Must inspect codebase first, follow existing patterns (layers, z-index, motion utilities). Tone target (site) Minimal, refined, artistic, slightly chaotic. “Notebook / studio desk / collage” vibe. Cute but not childish. Messy but not sloppy.

## Project Purpose

A VTuber landing/presentation page (not an article). Minimal text, mostly visuals + sections. Built with Svelte 5 + TypeScript + Tailwind (Vercel deploy). The site is designed to feel crafted, not corporate: "desk / notebook / collage / artist studio" vibe. Focus on visual delight, micro-interactions, and "physical" depth.

## VTuber Vibe / Theme Pivot

- **Initial theme:** literature/bookworm; pivoted to artist vibe
- **Canon motifs:** Notebook paper (white with faint blue stripes, margin line, binder holes), post-it notes, scraps, tape, paper tray
- **Props:** Crayons, pencils, brushes
- **Undertone:** BL / fujo / manga/manhwa (tasteful, not loud)
- **Running joke:** "Give me a million dollars" (glorified beggar energy)
- **Overall style:** Minimalist but messy, "curated chaos"

## Design Philosophy (Non-Negotiables)

- Avoid "corporate UI"
- Avoid generic icon packs
- Avoid repetitive rectangles everywhere
- Rectangles must feel like physical artifacts (paper, labels, scraps)
- Prefer mixed-media realism: subtle paper grain, shadows, bevels, depth
- Elements look placed on a desk, taped/pinned, slightly tilted
- "Realism" means material cues: edge wear, cast shadows, inner highlights, texture, layering
- "Messy" means intentional asymmetry, not randomness

## Global UI Goals

- Make the site feel "engineered to be amazing": strong composition + playful details
- Background effects are nice, but main content must have detail too, especially on mobile
- Motion should be present but controlled: use subtle reveals and hover lifts
- Respect `prefers-reduced-motion`
- Avoid constant busy looping everywhere

## Implemented/Ongoing System Ideas

- **Decor systems:** Paper scraps, overlays, background details
- **Admin panel:** Schedule + categories CRUD, lore editing, block list
- **Light ray overlay:** Diagonal masked band using backdrop-filter + mask-image, with fallbacks and reduced motion
- **Paper tray behavior:** Animates and shifts when quick nav is visible; utility bar must be visible on mobile

## Sections/Components

Common sections: Hero, About, Lore, Schedule, Gallery, Links, Nav, Footer

- **Schedule:** Card grid with types + colors; backed by MongoDB admin system
- **Lore:** "Reading Corner" accordion with flourishes; editable system and admin moderation

## Character Sheet Section Direction (Final)

Turn Character Sheet into a framed artwork:

- Outer picture frame (minimal, old-money gallery vibe)
- Inner canvas as mixed-media painting
- Text content becomes part of composition with refined typography: labels subdued; values expressive (italic serif / distinguished)
- Canvas must clearly read as "art": 2–3 brush swipes (rainbow-ish but muted), paint drops/drips (sparse, irregular), pigment blooms (watercolor stains)
- Optional micro pencil doodles
- Text backed by subtle "paper patch" if needed for readability
- **Animation:** Frame has intentionally annoying idle animation like "fighting gravity": slow tilt left, hold, quick jitter shake, tilt right, hold, jitter, loop (transform-only; no layout shift; transform-origin near bottom; reduce-motion disables)

## Motion / Interaction Rules

Motion is used for:

- Reveal/intro animations
- Hover micro-interactions (lift, sheen, slight wiggle)
- Special effects (light sweep overlay)

Requirements:

- No seizure content: shakes are short, occasional, and controlled
- Always include `prefers-reduced-motion` handling
- Fallbacks for features like backdrop-filter (disable or degrade gracefully)

## Implementation Preferences

- Keep things simple and maintainable: CSS + SVG + small Svelte components
- Avoid heavy 3D libs
- Use existing tokens/theme variables; no neon or random new palettes
- Must preview the page while implementing and iterate based on visuals
- Inspect codebase first, follow existing patterns (layers, z-index, motion utilities)

## Tone Target

Minimal, refined, artistic, slightly chaotic. "Notebook / studio desk / collage" vibe. Cute but not childish. Messy but not sloppy.
