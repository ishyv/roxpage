# Theme System

## Swappable tokens
Only semantic color tokens are editable. Groups are defined in `src/lib/theme/token-registry.ts`:
- Surfaces: `--color-paper`, `--color-paper-warm`, `--color-paper-edge`, `--color-paper-dark`
- Ink: `--color-ink`, `--color-ink-soft`, `--color-ink-muted`
- Borders: `--color-border`, `--color-border-soft`
- Accents: `--color-accent-coral`, `--color-accent-lavender`
- Functional: `--color-focus`, `--color-success`, `--color-error`, `--color-text-on-paper`, `--color-text-on-dark`

## Persistence
- MongoDB collection: `site_theme`
- Single document: `{ _id: 'active', tokens: ThemeTokens, updatedAt: ISOString }`
- Public endpoint: `GET /api/theme` returns `{ tokens }`
- Admin endpoint: `GET/PUT /api/admin/theme` (auth-guarded)
- All writes are sanitized via the allowlist.

## Live preview
- Admin editor applies CSS variables to `:root` on input.
- Updates propagate to other open tabs via `BroadcastChannel('rox-theme')`.
- No page reloads are required; overrides are purely client-side CSS variables.

## Why no WebSockets
Vercel Functions do not support acting as a WebSocket server, so live preview relies on
client-side CSS variable swaps and same-browser BroadcastChannel messaging only.
