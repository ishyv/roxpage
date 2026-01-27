# Gallery Pipeline (RoxPage)

## File Map (Current Pipeline)

### Public Gallery UI
- `src/routes/gallery/+page.svelte`
- `src/routes/gallery/+page.server.ts`
- `src/lib/features/gallery/GalleryPage.svelte`
- `src/lib/features/gallery/GalleryPreview.svelte`
- `src/lib/ui/ResponsiveImage.svelte`
- `src/routes/+page.server.ts` (homepage gallery preview data)

### Admin Gallery UI
- `src/routes/admin/gallery/+page.svelte`
- `src/lib/gallery/registry.ts` (client-side API helpers)

### API Endpoints
- `src/routes/api/gallery/+server.ts` (public list)
- `src/routes/api/admin/gallery/+server.ts` (admin CRUD)
- `src/routes/api/admin/gallery/validate-url/+server.ts` (remote URL validation)
- `src/routes/api/admin/gallery/health/+server.ts` (health checks)

### Server/Data Layer
- `src/lib/server/gallery.ts` (core logic + validation)
- `src/lib/server/gallery-types.ts` (types + DTOs)
- `src/lib/server/gallery-errors.ts` (error shapes + codes)
- `src/lib/server/db.ts` (MongoDB collections)

### Build/Local Image Pipeline
- `scripts/gen-gallery.mjs` (Sharp pipeline)
- `scripts/sync-gallery-db.mjs` (sync local files into DB)
- `scripts/migrate-gallery-to-db.mjs` (one-time migration)
- `src/lib/generated/gallery.generated.ts` (generated manifest)
- `static/rox_page_assets/gallery/` (source assets)
- `static/rox_page_assets/gallery/generated/` (responsive outputs)

## Current Pipeline Overview

### Data Model (MongoDB)
- Collection: `gallery_items`
- Source types: `local` (build-time file), `remote` (hot-linked URL)
- Status: `published` is the soft-delete / visibility flag
- Ordering: `order` ascending
- Timestamps: `createdAt`, `updatedAt` (server time)

Key fields (server-side `GalleryItemDoc` → client `PublicGalleryItem`):
- `id` (string)
- `kind` (`local` | `remote`)
- `caption`, `alt`, `tags`, `size`, `order`, `published`
- `local.filename` / `remote.url`
- `fallbackSrc`, `sources`, `width`, `height` (local only)
- `createdAt`, `updatedAt` (ISO strings)
  - `updatedAt` is used for optimistic concurrency via `ifMatchUpdatedAt`

### Flow (Admin → Public)

```
Admin UI
  ↳ src/lib/gallery/registry.ts
      ↳ /api/admin/gallery (+server.ts)
          ↳ src/lib/server/gallery.ts
              ↳ MongoDB gallery_items

Public UI
  ↳ /api/gallery (+server.ts)
      ↳ src/lib/server/gallery.ts
          ↳ MongoDB gallery_items
          ↳ (fallback) src/lib/generated/gallery.generated.ts
```

### Validation (Where It Happens)
- **Server** (`src/lib/server/gallery.ts`)
  - `validateCreateInput`, `validateUpdateInput`
  - `validateRemoteUrlInput` (scheme/host/size checks)
  - `validateLocalFilenameInput` (path safety + extension)
  - Tag normalization via `normalizeTagsInput`
- **Client (Admin UI)** (`src/routes/admin/gallery/+page.svelte`)
  - Basic required fields + length checks
  - URL pre-validation via `/api/admin/gallery/validate-url`

### Error Handling (Where It Happens)
- **Server**: `toErrorResponse` ensures `{ ok:false, error:{...} }`
- **Public UI**: `ResponsiveImage` + placeholders for missing/broken images
- **Admin UI**: error banner, field-level errors, broken-image badge, conflict refresh
- **Rate limiting**: `/api/admin/gallery/validate-url` is limited (20 requests/min per IP)

## State Coverage

### Server-Side States
- Item kind: `local` vs `remote`
- Status: `published` (visible) vs `hidden` (soft-delete)
- Validation errors: missing fields, invalid tags, invalid URL, unsafe filename
- Remote URL blocked: non-http(s), localhost/private network
- DB errors: connection failures, insert/update failures
- Conflicts: optimistic concurrency via `ifMatchUpdatedAt`

### UI States
- Loading list, empty list, partial list
- Image loading ok vs image error fallback
- Missing `fallbackSrc`/`remoteUrl`
- Admin stale update conflict
- Server/network errors (banner + safe fallback)

### State → Expected Behavior

| State | Expected Behavior |
| --- | --- |
| DB unavailable | Return file-based fallback or empty list; no crash |
| Invalid create/update payload | 400 with `{ ok:false, error:{ code:'VALIDATION_ERROR', details } }` |
| Remote URL blocked/invalid | Validation error + form field message |
| Missing local file | Image placeholder on public + broken badge in admin |
| Remote 404/timeout | Image placeholder on public + broken badge in admin |
| Stale update | 409 conflict with latest item in `details.current` |
| Empty gallery | Show empty-state copy; UI remains stable |

## Failure Mode Behavior (Summary)
- **Malformed data**: guarded by server validation + defensive UI rendering.
- **Broken URLs/assets**: ResponsiveImage fallback; admin shows “Broken” badge.
- **Layout extremes**: fixed grid cells + `object-fit: cover` and aspect-ratio containers.
- **Server errors**: API returns structured error; UI shows banner and continues.

## Debugging

- **Reproduce broken image**: add a remote item with a dead URL or rename a local file.
- **Logs**:
  - Server logs appear in the SvelteKit server console (Vercel logs in prod).
  - Look for `GalleryError` and `DatabaseError` entries.
- **Common Fixes**:
  - Run `bun run prebuild` to regenerate local variants.
  - Ensure `DB_URI` is set and MongoDB is reachable.
  - For conflicts: refresh the admin list to get latest `updatedAt`.
