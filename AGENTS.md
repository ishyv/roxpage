# RoxPage - Agent Documentation

> This file contains essential information for AI coding agents working on the RoxPage project.

## Project Overview

**RoxPage** is a VTuber personal website for "Rox" (roxannexp). It features an immersive "Notebook / Artist Desk" aesthetic with interactive decorations, physics-based elements, and a cohesive visual theme.

- **Live Site:** Deployed on Vercel
- **Primary Language:** English
- **Framework:** Svelte 5 + SvelteKit 2
- **Styling:** Tailwind CSS 4 with custom design tokens
- **Database:** MongoDB
- **Package Manager:** Bun

## Technology Stack

| Category | Technology |
|----------|------------|
| Framework | Svelte 5 (Runes API), SvelteKit 2 |
| Build Tool | Vite 7 |
| Styling | Tailwind CSS 4, Custom CSS |
| Database | MongoDB (native driver) |
| Animation | GSAP, InteractJS |
| Icons | FontAwesome (via svelte-fa) |
| Fonts | Cormorant Garamond, Inter (Google Fonts), ET Book (local) |
| Image Processing | Sharp |
| Deployment | Vercel (adapter-vercel) |

## Project Structure

```
src/
├── lib/
│   ├── comp/              # Components
│   │   ├── rox-page/      # Main page layout & sections
│   │   │   ├── sections/  # Hero, About, Lore, Schedule, etc.
│   │   │   └── assets/    # Visual assets (backgrounds, overlays)
│   │   ├── admin/         # Admin panel components
│   │   └── ui/            # Shared UI components
│   ├── decor/             # Interactive decorations
│   │   ├── physics/       # Physics-based interactions
│   │   └── *.svelte       # BrushCursor, PaperTray, etc.
│   ├── effects/           # Visual effects (ink, paint, sketch)
│   ├── features/          # Feature modules
│   │   └── gallery/       # Gallery feature
│   ├── server/            # Backend logic
│   │   ├── db.ts          # MongoDB connection
│   │   ├── schedules.ts   # Schedule API
│   │   ├── lore.ts        # Lore cards API
│   │   └── *-types.ts     # TypeScript types
│   ├── generated/         # Auto-generated files
│   ├── utils/             # Utility functions
│   ├── nav/               # Navigation utilities
│   └── index.ts           # Library exports
├── routes/                # SvelteKit routes
│   ├── +page.svelte       # Home page
│   ├── +layout.svelte     # Root layout
│   ├── api/               # API endpoints
│   ├── admin/             # Admin panel routes
│   ├── gallery/           # Gallery page
│   ├── links/             # Links page
│   ├── lore/              # Lore page
│   └── schedule/          # Schedule page
├── app.css                # Global styles & design tokens
├── app.html               # HTML template
└── service-worker.ts      # PWA service worker

static/
├── rox_page_assets/       # Site assets
│   ├── gallery/           # Gallery images
│   ├── about/             # About section images
│   └── *.webp             # Banners, portraits
└── fonts/                 # Local fonts (ET Book)

scripts/
└── gen-gallery.mjs        # Gallery image processor
```

## Build & Development Commands

```bash
# Install dependencies
bun install

# Development server (includes prebuild)
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview

# Generate gallery data (run manually if needed)
bun run prebuild
# or
bun run scripts/gen-gallery.mjs

# Type checking
bun run check
bun run check:watch

# Code formatting
bun run format
```

## Code Style Guidelines

### Prettier Configuration
- **Indent:** Tabs
- **Quotes:** Single
- **Trailing commas:** None
- **Print width:** 100
- **Plugins:** prettier-plugin-svelte, prettier-plugin-tailwindcss

### Svelte 5 Patterns
Use modern Svelte 5 Runes instead of legacy stores:

```svelte
<script>
  // ✅ Good - Svelte 5 Runes
  let count = $state(0);
  let doubled = $derived(count * 2);
  let { children, title } = $props();
</script>

<!-- Use {@render} for children -->
{@render children?.()}
```

### CSS / Tailwind
- **Always use design tokens** - never hardcode colors
- Theme is "Notebook / Artist Desk" with paper textures and ink effects

Key tokens:
```css
/* Colors */
--color-paper          /* Page background */
--color-rule-blue      /* Notebook line blue */
--color-accent-coral   /* Primary accent */
--color-accent-lavender/* Secondary accent */
--color-ink            /* Primary text */

/* Surface Classes */
.paper-surface
.notebook-bg
.sticky-surface
.taped-surface
.panel-surface
```

Example:
```svelte
<div class="bg-(--color-paper) text-(--color-ink) border-(--color-rule-blue)">
```

## State Management

Core UI state is centralized in `src/lib/comp/rox-page/ui-state.svelte.ts`:

```typescript
import { uiState } from '$lib/comp/rox-page/ui-state.svelte';

// Access reactive state
uiState.isPaperTrayExpanded
uiState.physicsEnabled
uiState.clearScrapsTrigger
```

## Motion & Accessibility

### Required: Reduced Motion Support
Always check for reduced motion preference before animating:

```typescript
import { prefersReducedMotion } from '$lib/effects/constants';

// Or inline:
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
```

### Animation Tools
- **GSAP:** Complex timeline animations
- **InteractJS:** Draggable/physics elements
- **CSS Transitions:** Simple hover states

## Database (MongoDB)

Collections:
- `weekly_schedules` - Stream schedules
- `schedule_categories` - Schedule category definitions
- `lore_cards` - Lore/story cards
- `lore_blocks` - Editable lore content blocks
- `rate_limits` - API rate limiting

Connection is cached in `globalThis` for serverless environments (Vercel).

### Database Indexes
Run `ensureIndexes()` on deploy to create necessary indexes:
- `{ status: 1, publishedAt: -1 }` - For published schedule queries
- `{ weekStartISO: 1 }` (unique) - For week lookups

## Environment Variables

```bash
# Required for database
DB_URI=mongodb+srv://...

# Required for admin API
ADMIN_TOKEN=your-secure-token

# Twitch integration
TWITCH_CLIENT_ID=...
TWITCH_CLIENT_SECRET=...
PUBLIC_TWITCH_CHANNEL=roxxannexp
PUBLIC_TWITCH_PARENTS=hyvnt.dev,www.hyvnt.dev,localhost

# Optional: Force live status for testing
PUBLIC_FORCE_TWITCH_LIVE=0
```

## Gallery System

Gallery images are processed automatically:

1. Place source images in `static/rox_page_assets/gallery/`
2. Use naming prefixes to indicate size:
   - `lg_` - Large
   - `mdh_` - Medium horizontal
   - `mdv_` - Medium vertical  
   - `sm_` - Small (default)
3. Run `bun run prebuild` to generate responsive variants
4. Generated files go to `src/lib/generated/gallery.generated.ts`

## Service Worker

The PWA service worker (`src/service-worker.ts`) implements:
- Cache-first for build assets
- Network-first for navigation
- Separate image cache (150 item limit)
- **Never caches:** `/api/*`, `/admin/*`, requests with Authorization header

## Routing Structure

| Route | Description |
|-------|-------------|
| `/` | Main landing page with all sections |
| `/gallery` | Full gallery page |
| `/schedule` | Standalone schedule page |
| `/lore` | Standalone lore page |
| `/links` | Links page |
| `/admin` | Admin panel (redirects to /admin/schedule) |
| `/admin/schedule` | Schedule management |
| `/admin/lore` | Lore management |
| `/api/*` | API endpoints |

## API Endpoints

### Public Endpoints
- `GET /api/schedule/latest` - Get latest published schedule
- `GET /api/schedule/weeks` - List all weeks
- `GET /api/schedule/week/:id` - Get specific week
- `GET /api/schedule/categories` - List categories
- `GET /api/lore` - Get all lore cards
- `GET /api/twitch/status` - Get Twitch live status

### Admin Endpoints (requires authentication)
- `POST /api/admin/auth/login` - Admin login
- `POST /api/admin/auth/logout` - Admin logout
- `GET /api/admin/auth/check` - Check auth status
- `POST /api/schedule/week/:id/publish` - Publish schedule
- `PUT /api/schedule/week/:id` - Update schedule
- `PUT /api/schedule/categories/:id` - Update category
- `POST /api/admin/lore/cards` - Create/update lore card
- `POST /api/admin/lore/blocks` - Create lore block
- `PUT /api/admin/lore/blocks/:id` - Update lore block
- `POST /api/admin/lore/:key/reset` - Reset lore to default
- `POST /api/admin/lore/:key/rollback` - Rollback lore changes

## Admin Authentication

The admin panel uses token-based authentication:
1. Admin enters the `ADMIN_TOKEN` on login page
2. Token is verified server-side against environment variable
3. On success, an HTTP-only cookie is set with session info
4. All admin API endpoints validate this cookie

## Testing Considerations

- No formal test suite currently in place
- Manual testing: `bun run preview` before deploying
- Check responsive design at mobile breakpoints
- Verify reduced motion preferences work

## Common Pitfalls

1. **Z-Index Management:** The site has many layered elements. Check existing z-index values before adding new overlays.

2. **Global user-select: none:** Applied globally to prevent clashes with ink effects. Be careful when adding text that should be selectable.

3. **Heavy Libraries:** Avoid adding Three.js or heavy Canvas libraries. Prefer CSS + SVG + GSAP.

4. **Admin Routes:** The layout strips decorative overlays on `/admin/*` routes for performance. Don't add visual effects to admin pages.

5. **Color-Mix() Support:** The breathing light system uses CSS `color-mix()`. Fallbacks are provided for older browsers.

## File Aliases

Configured in `svelte.config.js`:
- `$lib` → `src/lib`
- `$comp` → `src/lib/comp`

## View Transitions

The site uses CSS View Transitions for page navigation:
- Root transitions are disabled (shell remains stable)
- Gallery section has custom lift-out/settle-in animations
- Respects `prefers-reduced-motion` setting

## Breathing Light System

A subtle ambient lighting system animates CSS variables:
- 14-second cycle with warm/neutral/cool phases
- Uses `color-mix()` to derive all dynamic tokens
- Disabled when user prefers reduced motion
- Fallbacks for browsers without `color-mix()` support

## Physics Decorations

Interactive physics elements (InteractJS + GSAP):
- Paper scraps that can be dragged
- Wind simulation affecting scraps
- Toggle via `uiState.physicsEnabled`
- Clear all scraps via `uiState.clearScrapsTrigger`

## Version

Current app version is exported from `src/lib/index.ts`:
```typescript
export const APP_VERSION = '2.2.2';
```

Bump this when making significant changes.
