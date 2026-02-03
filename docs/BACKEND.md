# Backend Documentation

This document describes RoxPage’s backend (SvelteKit endpoints + MongoDB services): how it’s structured, how auth works, and how to operate/debug it safely.

## Architecture

- SvelteKit endpoints live in `src/routes/api/**/+server.ts` (and a few non-API `+page.server.ts` loads).
- Business logic lives in `src/lib/server/**` as “service” modules called by endpoints.
- MongoDB access is centralized in `src/lib/server/db.ts`:
  - Uses `globalThis` caching for the `MongoClient` to avoid reconnects in serverless environments (Vercel).
  - Exposes typed collection accessors via `collections.*()`.

## Environment Variables

Required:

```bash
DB_URI=mongodb+srv://...
ADMIN_TOKEN=your-secure-token
```

Recommended:

```bash
# Used to sign the admin session cookie. Set in prod.
SESSION_SECRET=your-long-random-secret

# Twitch integration
TWITCH_CLIENT_ID=...
TWITCH_CLIENT_SECRET=...
PUBLIC_TWITCH_CHANNEL=roxxannexp

# Optional: force Twitch “live” response (also supports ?force=1)
PUBLIC_FORCE_TWITCH_LIVE=0
```

Notes:

- `ADMIN_TOKEN` is used both for cookie-session login and for Bearer header fallback.
- If `SESSION_SECRET` is missing, the server falls back to a dev-only default. Do not rely on that in production.

## Admin Authentication

There are two supported mechanisms.

1. Cookie-based admin session (browser admin UI)
- Login: `POST /api/admin/auth/login` with JSON `{ "token": "<ADMIN_TOKEN>" }`
- Server sets an httpOnly cookie `rox_admin_session` for 24 hours.
- Admin endpoints validate this cookie.

2. Header-based auth (scripts/tools)
- Send `Authorization: Bearer <ADMIN_TOKEN>`
- Used as a fallback when cookie auth isn’t present.

Implementation:

- `src/lib/server/auth.ts` provides `requireAdminAuth(event)` which enforces the above.
- Admin auth endpoints are in:
  - `src/routes/api/admin/auth/login/+server.ts`
  - `src/routes/api/admin/auth/check/+server.ts`
  - `src/routes/api/admin/auth/logout/+server.ts`

## Database and Indexes

### MongoDB Connection

- `src/lib/server/db.ts` reads `DB_URI` and connects once, caching the promise on `globalThis`.
- DB name is currently hard-coded as `RoxPageMonoDB`.

### Index Initialization

Schedule indexes are ensured at runtime:

- `src/lib/server/db.ts` exports `ensureIndexes()` which creates:
  - `{ status: 1, publishedAt: -1 }` on `weekly_schedules`
  - `{ weekStartISO: 1 }` unique on `weekly_schedules`
- `src/hooks.server.ts` calls `ensureIndexes()` once per server instance (best-effort).

Other collections manage indexes on-demand:

- Schedule categories:
  - `src/lib/server/categories.ts` provides `ensureDefaultCategories()` which creates indexes on `schedule_categories`.
  - `GET /api/schedule/categories` calls `ensureDefaultCategories()` before listing.
- Lore:
  - `src/lib/server/lore.ts` provides `ensureLoreIndexes()` and `ensureLoreCards()`.
  - Lore endpoints ensure card defaults exist on read/write.

Operational note: in serverless, each “warm” instance will run its own best-effort index ensure. Index creation is idempotent in MongoDB.

## API Conventions

### JSON Responses

Most endpoints return one of:

- Success payloads: plain JSON objects (varies by endpoint).
- Errors: often `{ error: string }` and an HTTP status code.

Some endpoints (notably Gallery/Theme) return structured errors:

```json
{
  "ok": false,
  "error": {
    "code": "SOME_CODE",
    "message": "Developer-facing message",
    "userMessage": "UI-friendly message",
    "statusCode": 400
  }
}
```

There isn’t a single unified error envelope across the whole backend yet; expect both styles.

### Caching

- Most admin endpoints set `Cache-Control: no-store`.
- Twitch status endpoint is explicitly `no-store` to avoid stale “live” state.

## Schedule Backend

Primary service module:

- `src/lib/server/schedules.ts`
- Types: `src/lib/server/schedules-types.ts`

Collections:

- `weekly_schedules`
- `schedule_categories`

Endpoints:

- Public:
  - `GET /api/schedule/latest` → latest published week (404 if none).
- Admin-protected (cookie session or Bearer token):
  - `GET /api/schedule/weeks` → list weeks
  - `POST /api/schedule/weeks` → create a week
  - `GET /api/schedule/week/:id` → get week detail
  - `PUT /api/schedule/week/:id` → update a week (draft-only by default)
    - `?allowPublished=1` allows “live editing” of a published week
  - `DELETE /api/schedule/week/:id` → delete a draft week
  - `POST /api/schedule/week/:id/publish` → publish a week (unpublishes other published weeks)

Admin diagnostics:

- `GET /api/admin/schedule/selftest` (admin-authenticated)
  - Returns basic counts, latest week info, and whether expected indexes exist.

Admin UI note (offline/outbox):

- The schedule admin UI queues operations in localStorage and syncs when online.
- Placeholder week IDs are generated locally and later mapped to Mongo ObjectIds after creation.
- If you see 404s from publish/create in logs, verify the client is calling `/api/schedule/...` (not `/api/admin/schedule/...`).

## Lore Backend

Service module:

- `src/lib/server/lore.ts`
- Types/config: `src/lib/server/lore-types.ts`

Collections:

- `lore_cards`
- `lore_blocks`
- `rate_limits`

Endpoints:

- Public:
  - `GET /api/lore`
  - `POST /api/lore/:key/edit`
- Admin-protected:
  - `GET /api/admin/lore/cards`
  - `POST /api/admin/lore/:key/reset`
  - `POST /api/admin/lore/:key/rollback`
  - `GET /api/admin/lore/blocks`
  - `POST /api/admin/lore/blocks`
  - `DELETE /api/admin/lore/blocks/:id`

## Gallery Backend

Admin endpoints:

- `GET /api/admin/gallery`
- `POST /api/admin/gallery`
- `PATCH /api/admin/gallery?id=<id>`
- `DELETE /api/admin/gallery?id=<id>`

Notes:

- Gallery uses both generated local image metadata (`src/lib/generated/gallery.generated.ts`) and DB-stored metadata.
- Admin endpoint can return “unregistered local files” to help add assets that exist on disk but not in DB.

## Theme Backend

Admin endpoints:

- `GET /api/admin/theme` → fetch active token record
- `PUT /api/admin/theme` → update tokens (sanitized via `src/lib/theme/token-registry.ts`)

## Atmosphere Backend

Admin endpoints:

- `GET /api/admin/atmosphere`
- `PUT /api/admin/atmosphere` (partial patch)
- `DELETE /api/admin/atmosphere` (reset defaults)

## Twitch Status Backend

Public endpoint:

- `GET /api/twitch/status`

Features:

- Uses Twitch app access token (client credentials) and caches token in-memory for its TTL.
- Supports forced “live” mode via `PUBLIC_FORCE_TWITCH_LIVE=1` or query `?force=1`.
- Always responds with `Cache-Control: no-store`.

## Operational Testing

### 1) Verify admin auth (cookie)

```bash
curl -i -X POST -H "Content-Type: application/json" \
  -d "{\"token\":\"$ADMIN_TOKEN\"}" \
  http://localhost:5173/api/admin/auth/login
```

### 2) Verify schedule indexes + counts

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:5173/api/admin/schedule/selftest
```

### 3) Basic schedule flow smoke test (manual)

1. Create a draft week via `POST /api/schedule/weeks`
2. Update it via `PUT /api/schedule/week/:id`
3. Publish via `POST /api/schedule/week/:id/publish`
4. Validate public response via `GET /api/schedule/latest`

## Security Notes

- Do not expose `ADMIN_TOKEN` client-side. The browser admin UI uses a session cookie after login.
- Most admin endpoints are `no-store` to avoid caching sensitive responses.
- Lore stores only hashed IPs (never raw IPs) for rate limiting/audit.
