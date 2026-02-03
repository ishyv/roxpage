# Lore System

Public-editable lore cards with rate limiting, cooldowns, history/rollback, and admin moderation.

## Overview

- **4 fixed chapters**: prologue, interlude, bygones, epilogue
- **Editable fields**: title and content only (themes/colors are fixed in code)
- **Public editing**: Anyone can edit via the "Inscribe" button
- **Rate limiting**: Server-enforced limits prevent abuse
- **History**: Last 30 edits stored per card with rollback capability
- **Admin moderation**: Block users, reset cards, rollback changes

## API Endpoints

### Public

| Method | Endpoint              | Description                                         |
| ------ | --------------------- | --------------------------------------------------- |
| GET    | `/api/lore`           | Get all lore cards (key, title, content, updatedAt) |
| POST   | `/api/lore/:key/edit` | Edit a card (rate-limited, sets editor cookie)      |

### Admin (requires admin auth)

Admin endpoints accept either:

- Cookie session from the admin UI (`rox_admin_session`), created by `POST /api/admin/auth/login`, or
- `Authorization: Bearer <ADMIN_TOKEN>` header (useful for scripts).

| Method | Endpoint                        | Description                                                        |
| ------ | ------------------------------- | ------------------------------------------------------------------ |
| GET    | `/api/admin/lore/cards`         | Get all cards with history and metadata                            |
| POST   | `/api/admin/lore/:key/reset`    | Reset card to default content                                      |
| POST   | `/api/admin/lore/:key/rollback` | Rollback to previous version (body: `{ historyIndex }`)            |
| GET    | `/api/admin/lore/blocks`        | List active blocks                                                 |
| POST   | `/api/admin/lore/blocks`        | Create block (body: `{ editorId?, ipHash?, reason?, expiresAt? }`) |
| DELETE | `/api/admin/lore/blocks/:id`    | Remove a block                                                     |

## Rate Limits & Cooldowns

Edit `src/lib/server/lore-types.ts` to tune these values:

```typescript
export const RATE_LIMITS = {
	// Per editorId: max 2 edits per 60 seconds
	EDITOR_MAX: 2,
	EDITOR_WINDOW_SECONDS: 60,

	// Per ipHash: max 6 edits per 10 minutes
	IP_MAX: 6,
	IP_WINDOW_SECONDS: 600,

	// Cooldown: 30s between edits per editorId
	COOLDOWN_SECONDS: 30,

	// History cap per card
	HISTORY_CAP: 30
};

export const VALIDATION = {
	TITLE_MAX_LENGTH: 80,
	CONTENT_MAX_LENGTH: 2000
};
```

## Identity System

### Current Implementation (Public)

1. **Editor ID**: Random 24-char hex stored in `lore_editor_id` httpOnly cookie (1 year expiry)
2. **IP Hash**: SHA-256 hash of client IP (first 16 chars), never stored raw
3. **User-Agent Hash**: Optional SHA-256 hash of user-agent (first 12 chars)

On first edit, the server:

- Checks for existing `lore_editor_id` cookie
- If missing, generates a new ID and sets the cookie
- Hashes the client IP for rate limiting and audit

### Extending for Authentication

To restrict editing to authenticated users:

1. Add auth check in `src/routes/api/lore/[key]/edit/+server.ts`:

```typescript
// Example: require session
const session = await getSession(event);
if (!session?.user) {
	return json({ error: 'Authentication required' }, { status: 401 });
}
// Use session.user.id instead of cookie-based editorId
const editorId = session.user.id;
```

2. Update `isBlocked()` to also check user IDs
3. Update admin UI to show user info instead of hashed IDs

## MongoDB Collections

### lore_cards

```javascript
{
  key: "prologue" | "interlude" | "bygones" | "epilogue",
  title: String,
  content: String,
  defaultTitle: String,
  defaultContent: String,
  updatedAt: Date,
  updatedBy: { editorId?, ipHash?, userAgentHash? },
  history: [{ at, editorId?, ipHash?, prevTitle, prevContent, newTitle, newContent, action }]
}
```

### lore_blocks

```javascript
{
  editorId?: String,
  ipHash?: String,
  reason?: String,
  createdAt: Date,
  expiresAt?: Date  // TTL index for auto-cleanup
}
```

### rate_limits

```javascript
{
  _id: "scope:key:windowStart",
  scope: "lore_edit_editor" | "lore_edit_ip" | "lore_cooldown",
  key: String,
  count: Number,
  expiresAt: Date  // TTL index for auto-cleanup
}
```

## Indexes

Created automatically by `ensureLoreIndexes()`:

```javascript
// lore_cards
{
	key: 1;
}
unique;

// lore_blocks
{
	editorId: 1;
}
{
	ipHash: 1;
}
{
	expiresAt: 1;
}
TTL;

// rate_limits
{
	expiresAt: 1;
}
TTL;
```

## File Structure

```
src/lib/server/
  lore-types.ts      # Types, defaults, rate limit config
  lore.ts            # Service functions (CRUD, rate limits, blocks)
  db.ts              # Collection accessors

src/routes/
  api/lore/
    +server.ts                    # GET all cards
    [key]/edit/+server.ts         # POST edit card
  api/admin/lore/
    cards/+server.ts              # GET cards with history
    [key]/reset/+server.ts        # POST reset to default
    [key]/rollback/+server.ts     # POST rollback
    blocks/
      +server.ts                  # GET list, POST create
      [id]/+server.ts             # DELETE block
  admin/lore/
    +page.svelte                  # Admin panel

src/lib/comp/rox-page/sections/
  Lore.svelte        # Public component with edit modal
```

## Admin Panel

Navigate to `/admin/lore` and enter your admin token.

**Features:**

- View all cards and their current content
- See edit history with timestamps and editor identifiers
- Rollback any edit to restore previous content
- Reset cards to default content
- Block abusive editors by ID or IP hash
- Set temporary or permanent blocks

## Security Notes

1. **XSS Prevention**: Content is rendered as plain text (no HTML)
2. **No Raw IPs**: Only hashed IPs are stored
3. **Rate Limits**: Server-enforced, not bypassable client-side
4. **TTL Cleanup**: Rate limit and expired block docs auto-delete via MongoDB TTL
5. **Cookie Security**: `lore_editor_id` is httpOnly, secure, sameSite=strict

## Default Content

Edit `src/lib/server/lore-types.ts` to change defaults:

```typescript
export const DEFAULT_LORE_CARDS: Record<LoreCardKey, { title: string; content: string }> = {
	prologue: { title: 'Prologue', content: 'Yet to be written...' },
	interlude: { title: 'Interlude', content: 'Yet to be written...' },
	bygones: { title: 'Bygones', content: 'Yet to be written...' },
	epilogue: { title: 'Epilogue', content: 'Yet to be written...' }
};
```

Cards are auto-initialized on first request via `ensureLoreCards()`.
