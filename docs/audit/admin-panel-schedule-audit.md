# Admin Panel Schedule Audit (Recon)

## A) System Map (UI ↔ API ↔ DB)

- **Admin surface**: [src/routes/admin/+layout.svelte](src/routes/admin/+layout.svelte) (nav shell), redirect entry [src/routes/admin/+page.svelte](src/routes/admin/+page.svelte) → schedule tool [src/routes/admin/schedule/+page.svelte](src/routes/admin/schedule/+page.svelte). Auth gate: [src/lib/comp/admin/AdminAuth.svelte](src/lib/comp/admin/AdminAuth.svelte).
- **Schedule models**: Weekly schedule and days in [src/lib/server/schedules-types.ts](src/lib/server/schedules-types.ts); categories in [src/lib/server/categories-types.ts](src/lib/server/categories-types.ts).
- **Persistence**: MongoDB via [src/lib/server/db.ts](src/lib/server/db.ts). Collections `weekly_schedules`, `schedule_categories`; indexes on `status/publishedAt`, unique `weekStartISO`, unique `key`.
- **Access layer**: CRUD + validation in [src/lib/server/schedules.ts](src/lib/server/schedules.ts) and [src/lib/server/categories.ts](src/lib/server/categories.ts). Category defaults inserted on first admin categories read (`ensureDefaultCategories`).
- **Auth**: ADMIN_TOKEN required. Session cookie issued by [src/routes/api/admin/auth/login/+server.ts](src/routes/api/admin/auth/login/+server.ts), checked via [src/routes/api/admin/auth/check/+server.ts](src/routes/api/admin/auth/check/+server.ts); request guards in [src/lib/server/auth.ts](src/lib/server/auth.ts).
- **API endpoints used by admin** (all require session or `Authorization: Bearer <ADMIN_TOKEN>`):
  - `GET /api/schedule/weeks` → list summaries. [src/routes/api/schedule/weeks/+server.ts](src/routes/api/schedule/weeks/+server.ts)
  - `POST /api/schedule/weeks` → create draft (validates Monday date + timezone, optional clone). Same file.
  - `GET /api/schedule/week/:id` → full week. [src/routes/api/schedule/week/[id]/+server.ts](src/routes/api/schedule/week/%5Bid%5D/+server.ts)
  - `PUT /api/schedule/week/:id` → update draft; `?allowPublished=1` enables live edit on published. Validation normalizes category keys and enforces 7 days. Same file.
  - `POST /api/schedule/week/:id?action=clone` → clone to new draft. Same file.
  - `DELETE /api/schedule/week/:id` → delete draft (blocked if published). Same file.
  - `POST /api/schedule/week/:id/publish` → publish (unpublishes others; idempotent). [src/routes/api/schedule/week/[id]/publish/+server.ts](src/routes/api/schedule/week/%5Bid%5D/publish/+server.ts)
  - `GET /api/schedule/categories` → list (ensures defaults). [src/routes/api/schedule/categories/+server.ts](src/routes/api/schedule/categories/+server.ts)
  - `POST /api/schedule/categories` → create (slug/key generation, hex color validation). Same file.
  - `GET /api/schedule/categories/:id`, `PUT`, `DELETE` → fetch/update/delete with validation and in-use guard. [src/routes/api/schedule/categories/[id]/+server.ts](src/routes/api/schedule/categories/%5Bid%5D/+server.ts)
- **DB writes/reads per action**: list below.

### Action → Component → Function → API → DB

| Admin action             | UI component/function                                                                           | API call                                                   | DB read/write                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| Load weeks list          | loadWeeks() in [src/routes/admin/schedule/+page.svelte](src/routes/admin/schedule/+page.svelte) | GET `/api/schedule/weeks`                                  | Read `weekly_schedules` (projection)                                    |
| Select week              | loadWeek(id)                                                                                    | GET `/api/schedule/week/:id`                               | Read `weekly_schedules` doc                                             |
| Create week              | createWeek()                                                                                    | POST `/api/schedule/weeks`                                 | Insert `weekly_schedules`                                               |
| Save draft/live          | saveWeek()                                                                                      | PUT `/api/schedule/week/:id` (optional `allowPublished=1`) | Update `weekly_schedules` (sets `updatedAt`)                            |
| Clone published to draft | cloneToDraft()                                                                                  | POST `/api/schedule/week/:id?action=clone`                 | Read source + insert new `weekly_schedules`                             |
| Publish                  | publishWeek()                                                                                   | POST `/api/schedule/week/:id/publish`                      | Update many (unset published), update target with `publishedAt`, status |
| Delete draft             | deleteWeek()                                                                                    | DELETE `/api/schedule/week/:id`                            | Delete `weekly_schedules`                                               |
| Load categories          | loadCategories()                                                                                | GET `/api/schedule/categories`                             | ensure defaults + read `schedule_categories`                            |
| Create category          | createCategory()                                                                                | POST `/api/schedule/categories`                            | Insert `schedule_categories`                                            |
| Update category          | updateCategorySubmit()                                                                          | PUT `/api/schedule/categories/:id`                         | Update `schedule_categories`                                            |
| Delete category          | deleteCategory()                                                                                | DELETE `/api/schedule/categories/:id`                      | Delete `schedule_categories` after usage scan across `weekly_schedules` |

## B) Current UX flows (observed from code)

1. **Create schedule for a date**
   - Click "+ New" in Volumes list → enter Monday date (HTML date input), timezone, optional clone toggle → click "Create Volume" → list reloads → select created week auto-loaded. ~4–5 clicks; error only shown inline for date; API errors surface as toast banner.
   - Confusions: must know date must be Monday; timezone free-text with no suggestions; clone toggle lacks preview of source.
2. **Edit existing schedule entry**
   - Select week from list → inline edit text/time/select category per slot → optional add/remove slots → click "Save Draft" (or "Save Live Changes" if live mode). Autosave to localStorage occurs silently on every change. ~3–6 clicks per slot depending on edits.
   - Confusions: live vs draft modes; local draft banner appears only after autosave; date labels computed but not editable (may mismatch in display vs stored); no per-slot validation hints until API reject.
3. **Change categories/types/colors**
   - Open Categories sidebar → click "+ New" or edit icon → adjust color/name → Save. Category select list in slots updates after reload. ~3–4 clicks.
   - Confusions: order not editable in UI though supported in model; color hex not validated client-side; deleting category blocked only after API reply.
4. **Delete schedule entry (week)**
   - Only drafts deletable: select draft → click Delete → confirm. ~2 clicks.
   - Confusions: No per-slot deletion confirmation (only remove buttons), so accidental slot removal possible; for published weeks user must clone or live-edit (not obvious in UI text aside from banners).

**Error surfacing**: top-level alert banner uses `error` state; validation details truncated to first error (`saveWeek()` prepends field message). Category errors show small inline alert. No field-level markers except new-week date input.

## C) Backend/API robustness (UX-facing)

- **Validation**: `validateWeeklyScheduleInput` enforces Monday `weekStartISO`, required timezone, numeric `accuracyRate 0-1`, string `approxSpawnText`, exactly 7 days with unique `dow`, non-empty titles, category keys must exist (maps unknown types to explicit error). See [src/lib/server/schedules.ts](src/lib/server/schedules.ts).
- **Timezone handling**: server stores timezone as free-form string; date calculations in UI use UTC helpers; no server-side TZ normalization or offset storage → risk of inconsistent display.
- **Idempotency**: `publishWeek` returns success if already published; `createWeek` guarded by unique index and 409 for duplicate; updates overwrite last write (no revision).
- **Error shape**: validation returns `{ error: 'Validation failed', details: [...] }` (400); published edit without flag returns 409; other failures generic 500.
- **Concurrency**: no optimistic locking; last writer wins; no safeguard against overlapping live edits.
- **Auth**: every admin endpoint checks session/Authorization; missing ADMIN_TOKEN causes 500 on auth guard—needs env present even for public dev.

## D) Pain points + root causes

1. **Live vs draft mode cognitive load**
   - Symptom: Users juggle "Clone to Draft", "Edit Published", "Live Edit" modal, and `allowPublished` flag; easy to edit wrong copy.
   - Root: Two modes wired into single page with banners and duplicated actions. Logic in [src/routes/admin/schedule/+page.svelte](src/routes/admin/schedule/+page.svelte).
2. **Date rigidity and quiet failures**
   - Symptom: Must pick a Monday; other dates rejected after submit with generic banner.
   - Root: Server-only Monday check in [src/routes/api/schedule/weeks/+server.ts](src/routes/api/schedule/weeks/+server.ts); UI only shows simple message, no helper picker.
3. **Category management detached from slots**
   - Symptom: Adding/editing categories requires sidebar, then user must manually reselect in slots; order not adjustable despite backend support.
   - Root: UI lacks drag/order controls and in-slot add; categories API supports `order` but UI ignores it. Code in [src/routes/admin/schedule/+page.svelte](src/routes/admin/schedule/+page.svelte) and [src/lib/server/categories.ts](src/lib/server/categories.ts).
4. **Autosave opacity**
   - Symptom: Local drafts silently stored; user sees banner only after reload or detection, not per-change.
   - Root: Draft storage via `debouncedSaveDraft` in [src/lib/draft-storage.ts](src/lib/draft-storage.ts) with limited UX cues.
5. **Environment friction**
   - Symptom: Dev server requires ADMIN_TOKEN and DB_URI; missing values cause 500/exit with little guidance.
   - Root: Hard throw in [src/lib/server/db.ts](src/lib/server/db.ts) and auth guard in [src/lib/server/auth.ts](src/lib/server/auth.ts) without fallback/mocks.

## E) Simplified UX proposal

- **Single focused editor**: Keep one "Schedule Editor" pane with a selected date, inline slot list, and category palette on the same plane. Remove separate live vs draft affordances unless selected week is published.
- **Proposed flows**
  1. Create week: Choose Monday via calendar (restrict non-Mondays client-side), pick timezone from preset dropdown, optional "clone latest" toggle → auto-open editor.
  2. Edit entry: Select week → inline edits auto-draft, "Save" persists draft; published week shows "Edit as draft" (clones) and "Edit live" secondary.
  3. Change categories: Inline palette with "+" to add; reorder via drag; editing color opens inline popover; slot selector updates immediately.
  4. Delete week: From draft only, with inline banner describing effect; disable delete for published with tooltip.
- **Lowest-risk implementation plan** (no schema changes):
  - Gate non-Monday dates in UI before POST; add timezone select with sensible defaults.
  - Surface draft status per change ("Saved locally" chip) and a manual "Clear draft" beside Save.
  - Collapse actions: for published weeks show two buttons only: "Edit as Draft" (clone) and "Edit Live" (modal confirms, toggles `allowPublished`).
  - Category quick-add inside slot selector (opens minimal form) while reusing existing endpoints.
- **Quick wins (≤1h)**: client-side Monday validation + timezone preset list; clearer error strings from `details[0]` shown inline; rename buttons to "Save Draft"/"Save Live" with badges.
- **Medium (1–2 days)**: integrate category ordering UI; add inline category creation modal; consolidate banners to single status bar; show last-saved timestamp (from `updatedAtISO`).
- **Larger (if needed)**: introduce optimistic version/etag to prevent overwrite; add server-side draft revision history; add mock DB adapter for local dev.

## F) Proof

- Commands run:
  - `bun install` (success).
  - `bun run dev` (starts Vite, then exits code 58; likely due to missing required env/DB session). No admin UI reachable without ADMIN_TOKEN + DB_URI.
- Screenshots: Not captured because dev server could not stay up without required env/DB access; admin UI gated behind session token and Mongo instance. Documented stop condition.
