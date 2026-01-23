# Admin Offline-Resilient Save & Sync System Design

**Status:** Design Phase (Recon Complete)  
**Audience:** Engineers  
**Priority:** High (improves stability of schedule admin UX)

---

## Executive Summary

This document proposes an **outbox + local mirror system** for the RoxPage admin schedule editor, enabling offline-first editing with reliable sync-on-reconnect. The goal is to prevent data loss and provide clear feedback about whether changes are "saved locally" vs "synced to server."

**Key insight:** Today's system only autosaves drafts to localStorage when _changes are made_. If the network goes down mid-edit, any unsaved changes (beyond the debounce window) are lost. Moreover, there is no mechanism for coalescing multiple failed sync attempts, leading to potential duplicates or confusion.

---

## A) Current Save Pipeline Map

### Today's Flow (Schedule Week Editing)

```
User types → onFieldChange() debounced (300ms)
    ↓
extractEditableDTO(selectedWeek)
    ↓
saveDraft(weekId, mode, dto) → localStorage only
    ↓
hasLocalDraft = true (UI indicator)

-- Meanwhile, user clicks "Save Draft" or "Save Live Changes" --
    ↓
saveWeek() async function
    ↓
fetch(PUT /api/schedule/week/{id}, payload, headers)
    ↓
[Network check: ok? → fetch resolves]
    ↓
res.ok? → updateWeek() server handler → MongoDB write
    ↓
clearCurrentDraft() → remove localStorage entry
    ↓
selectedWeek = server response
    ↓
successMsg shown for 3s
```

### Error Handling Today

| Condition                    | Today's Behavior                                                  | User Sees                                                    |
| ---------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ |
| `fetch()` times out          | Exception caught, `error = e.message`                             | Red alert with generic error                                 |
| Server 500                   | res.ok=false, extract `.error`, throw                             | Red alert                                                    |
| Server 400 (validation)      | res.ok=false, extract `.details`, throw                           | Red alert with first detail                                  |
| Auth failure (401/403)       | `handleAuthFailure()` triggers logout                             | Redirect to login (clears state)                             |
| Network down (offline event) | fetch throws (no retry)                                           | Red alert, no recovery path                                  |
| User closes tab mid-save     | In-flight request may succeed or fail; localStorage has old draft | Data inconsistency (tab was "unsaved" but request succeeded) |

### Existing Local Persistence

**Module:** `src/lib/draft-storage.ts`

- **Storage:** localStorage only
- **Lifetime:** Per-week per-mode (draft/live) entries
  - Key: `schedule_draft:{weekId}:{mode}`
  - Data: Full ScheduleDraft object (serialized JSON)
- **Size:** ~1–5 KB per week × number of weeks (browser localStorage limit ~5–10 MB)
- **Triggers:**
  - Auto-save: `debouncedSaveDraft()` on every keystroke (300ms debounce)
  - Manual clear: `clearDraft()` on successful server save
  - Load on mount: `loadWeek()` checks for existing draft and overlays it
- **No conflict resolution:** If server responds with different data, local draft is dropped without warning.

### API Endpoints (Schedule)

| Method | URL                                    | Auth     | Purpose                                                    | Response               |
| ------ | -------------------------------------- | -------- | ---------------------------------------------------------- | ---------------------- |
| GET    | `/api/schedule/weeks`                  | Required | List all weeks                                             | `[WeekSummary]`        |
| GET    | `/api/schedule/week/{id}`              | Required | Get one week                                               | `WeeklySchedule`       |
| PUT    | `/api/schedule/week/{id}`              | Required | Update week; fails if published unless `?allowPublished=1` | `WeeklySchedule`       |
| POST   | `/api/schedule/weeks`                  | Required | Create new week                                            | `WeeklySchedule` (201) |
| POST   | `/api/schedule/week/{id}?action=clone` | Required | Clone published to draft                                   | `WeeklySchedule` (201) |
| POST   | `/api/schedule/week/{id}/publish`      | Required | Publish draft (sets status=published)                      | `{ success, message }` |
| DELETE | `/api/schedule/week/{id}`              | Required | Delete draft (fails if published)                          | `{ success }`          |

### Auth Mechanism

- **Type:** Session-cookie based (httpOnly)
- **Flow:** Admin enters token → `/api/admin/auth/login` POST → server validates & sets cookie → client-side stores connection state
- **Expiry:** Session may expire while user is offline editing
- **Failure:** `handleAuthFailure()` in UI checks 401/403 status → calls `adminAuth.handleAuthFailure()` → logs out, clears state

---

## B) Failure Modes

### 1. **Offline (navigator.onoffline)**

**Today:**

- fetch() rejects with NetworkError or times out (browser-dependent)
- `saveWeek()` catch block shows generic error
- localStorage draft remains (unsaved)
- User continues editing—no feedback that changes won't sync
- On reconnect, nothing auto-retries; user must manually click "Save" again

**Risk:** User spends 20 minutes editing offline, reconnects, assumes "saved locally" means persistent, then closes tab. Request may have succeeded but client doesn't know.

### 2. **Server Down (500, 503, timeout)**

**Today:**

- fetch resolves but `res.ok=false`
- Error message extracted and shown in red alert
- Draft remains in localStorage
- No retry mechanism—user must manually re-click "Save"
- If user retries immediately, full request body is sent again (potential duplicate if server partially processed first request)

**Risk:** If publish/create is slow on the server and times out, user clicks again → duplicate week created.

### 3. **DB Down (500 with validation)**

**Today:**

- Same as server down, but error message includes validation details
- Draft preserved locally
- User can try again, but no backoff or indication it's a transient error

### 4. **Auth Expired (401/403)**

**Today:**

- `handleAuthFailure()` detects 401/403
- Calls `adminAuth.handleAuthFailure()` which logs out
- Clears `authenticated=false`, wipes `weeks`, `selectedWeek`, `categories`
- User is redirected back to login
- **Critical loss:** Any unsaved local drafts are not recoverable (UI state is wiped)

**Risk:** Worst case—user offline edits for an hour, network comes back but session expired, logout wipes all state, drafts are orphaned in localStorage but UI has no way to recover them.

### 5. **Conflict / 409**

**Today:**

- PUT returns 409 if trying to edit published week without `?allowPublished=1`
- Error is shown but no automatic recovery
- Draft stays in localStorage

**Risk:** User tries to edit published week, forgets to enable "Live Edit Mode", clicks save, gets 409, but doesn't understand why.

### 6. **Validation / 400**

**Today:**

- Response includes `details: [{ field, message }]`
- First error shown in alert
- Draft preserved locally

**Risk:** User doesn't know which field is invalid; feedback is incomplete.

---

## C) Proposed Architecture

### Overview: Outbox + Local Mirror

```
┌─────────────────────────────────────────────────────────┐
│  UI Layer                                               │
│  (Admin Schedule Editor: +page.svelte)                 │
└─────────────────────────────────────────────────────────┘
         ↓ (onChange events)
┌─────────────────────────────────────────────────────────┐
│  Local Mirror + Outbox (NEW)                            │
│  ┌──────────────────┐      ┌──────────────────┐        │
│  │ IndexedDB:       │      │ Outbox Queue:    │        │
│  │ - Drafts         │      │ - Pending ops    │        │
│  │ - Schedule cache │      │ - Coalesced PUT  │        │
│  │ - Categories     │      │ - Retry state    │        │
│  └──────────────────┘      └──────────────────┘        │
└─────────────────────────────────────────────────────────┘
         ↓ (sync engine)
┌─────────────────────────────────────────────────────────┐
│  Sync Engine (NEW)                                      │
│  - Detects online/offline                              │
│  - Triggers sync on reconnect + intervals              │
│  - Handles backoff & deduplication                     │
│  - Emits sync status events                            │
└─────────────────────────────────────────────────────────┘
         ↓ (fetch with auth check)
┌─────────────────────────────────────────────────────────┐
│  Server APIs                                            │
│  (unchanged; add ?clientId=xxx for dedup)              │
└─────────────────────────────────────────────────────────┘
```

### Storage Choice: IndexedDB + Outbox Queue

**Why IndexedDB over localStorage?**

- localStorage is sync-only, text strings only (JSON bloat)
- IndexedDB is async, supports objects, better performance, ~50 MB per domain
- localStorage is still used for immediate draft auto-save (fast path) but synced to IndexedDB on demand
- Outbox queue needs transactional operations

**Data Schema:**

#### Store: `drafts`

```typescript
{
  id: string,                  // weekId
  mode: 'draft' | 'live',      // which version
  data: ScheduleDraft,         // full week object
  serverVersion: number,       // optimistic lock / revision
  lastLocalChange: number,     // timestamp (ms)
  lastSyncAttempt: number,     // timestamp
  status: 'local' | 'synced' | 'conflict', // derived
  conflictServerData?: object, // if status='conflict'
}
```

#### Store: `outbox`

```typescript
{
  id: string,                  // UUID or auto-inc
  resourceId: string,          // weekId or categoryId
  resourceType: 'week' | 'category',
  operation: 'PUT' | 'POST' | 'DELETE', // scheduled op
  payload: object,             // request body (frozen at queue time)
  coalesceKey: string,         // e.g. "week:{weekId}:PUT" for dedup
  createdAt: number,
  attemptCount: number,
  nextRetryAt: number,         // backoff deadline
  lastError?: string,          // for display
  clientId: string,            // for server-side dedup
}
```

#### Store: `syncState`

```typescript
{
  key: 'global',
  isOnline: boolean,
  isSyncing: boolean,
  lastSuccessfulSync: number,
  authValid: boolean,          // until 401/403 received
}
```

### Sync Engine

**Location:** `src/lib/admin/sync-engine.ts` (new)

**Core Behaviors:**

1. **Detection:**
   - Listen to `window.online` and `window.offline` events
   - Emit `sync:online` / `sync:offline` events
   - Track auth state (set to false on 401/403, back to true on successful sync)

2. **Triggers:**
   - **Immediate:** Manual "Save" button (user action)
   - **On reconnect:** Delay 500ms, then attempt sync
   - **Interval:** Every 30s while online and there are pending ops
   - **Backoff:** Exponential (1s, 2s, 4s, 8s, 16s, 32s, cap 60s)

3. **Queue Processing:**
   - Fetch all outbox entries with status='pending' or retryable
   - **Coalesce:** If multiple PUT operations exist for the same resource, keep only the latest
   - **Serial or parallel?** Serial per resource (prevent race conditions), parallel across resources
   - For each op:
     - Check auth (if invalid, pause queue, emit event)
     - Fetch with request body + `X-Outbox-ID: {clientId}` header
     - If success (2xx): remove from outbox, update draft.status='synced'
     - If 4xx validation error: log in outbox.lastError, emit conflict event (do not retry)
     - If 409 conflict: store server response, set draft.status='conflict', emit event
     - If 5xx or timeout: increment attemptCount, schedule retry with backoff
     - If 401/403: set authValid=false, pause queue, emit event

4. **Deduplication:**
   - Server accepts optional `X-Outbox-ID` header (UUID)
   - Server stores last-seen outbox IDs per session (Redis or memory, 5-min window)
   - If same outbox ID received twice, return cached response (idempotent)
   - Prevents duplicates if sync request succeeds but response is lost

### Local Mirror (Drafts + Cache)

**Purpose:** Fast load time, conflict detection, offline UX

1. **On loadWeek():**
   - Try IndexedDB draft first (instant)
   - Parallel: fetch server version in background
   - If both exist: show local, flag if different, offer "resolve conflict" UI
   - If only server exists: use it
   - If only local exists: show it with "unsynced" badge

2. **On edit (onChange):**
   - Update in-memory `selectedWeek`
   - Debounced (300ms): serialize to IndexedDB draft
   - Also serialize to outbox (if not yet in outbox): create or update PUT entry

3. **On manual save:**
   - Check if there's a pending PUT in outbox for this resource
   - If yes: update the payload (coalesce)
   - If no: create new outbox entry
   - Emit sync event to trigger engine

### UX Indicators & Status

**Status Bar (Bottom right or top banner):**

```
🟢 All Synced (0 pending) | Last synced 2s ago
🟡 Syncing (2 pending)... | Retry in 4s
🔴 Offline | Will sync when reconnected
⚠️  Auth Expired | Please log back in
🚨 Conflict | Changes on server during edit (resolve)
```

**Toast Messages:**

- **On local save (no network yet):** "Saved locally. Will sync when online." [yellow]
- **On network back:** "Reconnected. Syncing..." [blue]
- **On sync success:** "Synced!" (fade auto) [green]
- **On sync failure (retryable):** "Sync failed, retrying in 8s..." [orange]
- **On sync failure (not retryable):** "Sync failed: Invalid category key." [red] ✕ Discard | ⚙ Edit
- **On conflict:** "Your changes collide with server version. [View Diff] [Use Mine] [Use Theirs]" [red]
- **On auth expiry:** "Session expired. Please log in again." [red]

**Draft Indicator (in editor header):**

```
Status Badge updates:
- Draft: "◇ Draft [unsaved • 3 pending sync]"
- Published (live edit): "🔴 LIVE [synced]" or "🔴 LIVE [⚠ 2 pending]"
- Conflict: "⚠️ CONFLICT [resolve]"
```

---

## D) UX Spec

### Save States & Messaging

| State                                        | Badge                    | Toast                                                        | Behavior                              | User Can                                |
| -------------------------------------------- | ------------------------ | ------------------------------------------------------------ | ------------------------------------- | --------------------------------------- |
| Online, local edit (no outbox yet)           | ◇ Unsaved                | —                                                            | Auto-save to storage only             | Keep editing                            |
| Outbox pending, online                       | ◇ Syncing (1 pending)    | "Saved locally, syncing..."                                  | Sync engine running                   | Keep editing, see indicator             |
| Sync success                                 | ◇ Draft                  | "✓ Synced" (fade 2s)                                         | Local draft matches server            | Continue editing                        |
| Network offline, editing                     | ◇ Offline Editing        | "⚠ You're offline. Changes auto-saved locally."              | Can edit, changes stored locally only | Keep editing, see offline badge         |
| Offline, reconnect                           | ◇ Syncing (3 pending)    | "🟡 Reconnected, syncing..."                                 | Sync engine fires up                  | Keep editing, watch progress            |
| Sync fails (transient 5xx)                   | ◇ Sync Failed (retry 8s) | "⚠ Sync failed, retrying..." [orange]                        | Backoff timer running, will retry     | Keep editing or click "Retry Now"       |
| Sync fails (validation 400)                  | ◇ Invalid (fix needed)   | "🔴 Invalid: category key 'xx' not found. [Edit] [Discard]"  | Conflict stored, user must fix        | Click [Edit] to fix locally, then retry |
| Published week in live edit, changes pending | 🔴 LIVE (⚠ 2 pending)    | "⚠ Public site will update when synced"                      | Sync engine processing                | Confirm aware of public impact          |
| Auth session expired                         | 🔴 Auth Required         | "Your admin session expired. [Log In]"                       | Queue paused, auth invalid            | Click link or refresh page              |
| Conflict (server changed during edit)        | ⚠️ Conflict              | "⚠️ Server and local differ. [View] [Use Mine] [Use Server]" | Both stored, ask user                 | Pick one, resolve, retry sync           |

### Specific User Journeys

#### Journey 1: Normal offline + reconnect

```
1. User editing schedule, all changes synced ✓
2. Network drops (wifi disconnect)
3. User keeps editing for 5 min
   - onChange → saveDraft() → IndexedDB (instant)
   - Sync engine detects offline, pauses queue
   - Badge: "◇ Offline Editing"
   - Toast: "⚠ You're offline, changes saved locally"
4. Network returns
   - Sync engine detects online, waits 500ms
   - Fetch all pending outbox entries (1 PUT for this week)
   - Send PUT /api/schedule/week/{id} with coalesced payload
   - Server accepts, returns updated doc
   - Clear outbox entry, set draft.status='synced'
   - Badge: "◇ Draft [synced]"
   - Toast: "✓ Synced"
5. User closes tab → no data loss
```

#### Journey 2: Offline, auth expires, then reconnect

```
1. User editing offline for 1 hour
   - localStorage + IndexedDB have all changes
   - Outbox has 1 pending PUT
2. Network returns, sync tries
   - Fetch /api/schedule/week/{id}
   - Server: 401 (session cookie expired)
   - Sync engine sets authValid=false, pauses queue
   - Badge: "🔴 Auth Required [log in]"
   - Toast: "Session expired, please log back in"
3. User logs back in
   - AdminAuth component handles login flow
   - Sync engine detects authValid restored
   - Retries pending outbox entries
   - Changes sync successfully
4. Drafts are recovered
```

#### Journey 3: User edits published week (live edit), changes pending

```
1. User views published week, clicks "Edit Published"
   - Modal warning shown
   - liveEditMode=true
   - Badge: "🔴 LIVE EDITING"
   - Toast: "⚠ Changes will affect the public site immediately"
2. User edits slots
   - onChange → saveDraft('live' mode) → IndexedDB
   - Outbox entry: PUT /api/schedule/week/{id}?allowPublished=1
3. User clicks "Save Live Changes"
   - Sync engine runs immediately
   - Send PUT with allowPublished=1
   - Server processes (changes visible on public site in seconds)
   - Badge: "🔴 LIVE [synced]"
   - Toast: "✓ Published changes live"
4. If sync fails before success:
   - Badge: "🔴 LIVE [⚠ pending]"
   - Toast: "⚠ Changes pending. Public site will update when synced."
   - User can keep editing (more outbox entries) or wait
```

#### Journey 4: Offline edit, validation error when online

```
1. User offline, edits schedule
2. Changes category type from 'gaming' to 'zzz' (typo)
3. Reconnect, sync runs
   - PUT /api/schedule/week/{id} sent
   - Server: 400 Validation error: "type: invalid category key 'zzz'"
   - Outbox entry: status='validation_error', lastError stored
   - Badge: "⚠️ Invalid [fix]"
   - Toast: "🔴 Validation error: invalid category key 'zzz'. [Edit] [Discard local]"
4. User clicks [Edit]
   - Focus category field with error highlighted
   - Show inline error: "Unknown category 'zzz'"
   - User fixes to 'gaming'
5. onChange updates outbox entry payload (coalesce)
   - Toast: "Retrying..." [blue]
   - Sync engine processes again → success
   - Badge: "◇ Draft [synced]"
```

---

## E) Phased Rollout Plan

### Phase 1: Schedule Draft Editing (Core, High Confidence)

**Goal:** Reliable offline editing for schedule weeks, coalesced PUT sync on reconnect.

**Scope:**

- Implement IndexedDB storage wrapper (`src/lib/admin/indexeddb.ts`)
- Implement sync engine core (`src/lib/admin/sync-engine.ts`)
- Implement outbox queue store + processing
- Update `+page.svelte` (admin/schedule) to use new sync engine
- Add sync status event emitter (Svelte store or custom event)
- Add status indicator badge to schedule header
- Add toast notifications for sync events

**Out of Scope (Phase 1):**

- Conflict resolution UI (store conflicts, but don't surface resolve UI yet)
- Category sync (read-only; load from server only)
- Publish/delete/create queue (no outbox for these yet)
- Service worker / background sync

**Success Criteria:**

1. User can edit offline, changes are in IndexedDB
2. Network reconnect triggers auto-sync
3. Multiple edits coalesce into single PUT (no duplicate requests)
4. Badge shows "syncing", "synced", "offline", "sync failed (retry X)"
5. Toasts inform user of status without blocking UI
6. Auth failure pauses sync, shows login prompt
7. No data loss when tab closes during offline editing
8. Manual "Save" button works offline (updates outbox, doesn't fetch)

**Effort:** ~2–3 days (Svelte 5, Bun, no new deps)

### Phase 2: Categories & Safe Handling

**Goal:** Make category operations offline-safe; read-only fallback for offline.

**Scope:**

- Load categories from IndexedDB cache on mount
- Background refresh from server when online
- Prevent category create/edit/delete while offline (disable UI, explain why)
- Warn if category is in-use in pending week edits when trying to delete

**Out of Scope (Phase 2):**

- Offline category creation (wait for Phase 3)

**Success Criteria:**

1. Admin can view cached categories offline
2. Add/edit/delete category buttons disabled with tooltip if offline
3. Deleting a category in-use by pending week ops shows warning

**Effort:** ~1 day

### Phase 3 (Optional): Publish/Delete/Create Outbox & Background Sync

**Goal:** Queue publish, delete, create operations for offline resilience.

**Scope:**

- Add `POST /api/schedule/weeks` and `DELETE /api/schedule/week/{id}` to outbox
- Handle idempotence: server accepts `X-Outbox-ID` header, caches responses
- Service worker for background sync (optional, PWA-style)
- Conflict resolution UI for diffs when server != local

**Challenges:**

- Publish must be idempotent (can't publish twice to same week)
- Create must be idempotent (duplicate create should return existing)
- Delete must handle "already deleted" gracefully
- Outbox table grows if many creates; need cleanup policy

**Out of Scope (Phase 3):**

- Multi-device sync or server conflict resolution
- Real-time collaboration

**Effort:** ~3–5 days

---

## F) Verification Plan

### Manual Testing (Phase 1)

#### Setup

1. Open admin schedule page
2. Open DevTools → Network tab → throttle to "Offline"
3. Open DevTools → Storage tab (show IndexedDB)

#### Test 1: Offline Edit & Reconnect

```
1. Throttle to Offline
2. Edit schedule (change a slot title)
3. ✓ Badge shows "Offline Editing"
4. ✓ Toast: "Changes saved locally"
5. ✓ IndexedDB.drafts has entry for this week
6. ✓ Outbox has 1 PUT entry (coalesceKey = "week:{weekId}:PUT")
7. Throttle to Fast 3G
8. ✓ Badge changes to "Syncing (1 pending)..."
9. ✓ Outbox entry disappears after 1–2s
10. ✓ Toast: "✓ Synced"
11. ✓ Server data matches local edits
12. ✓ Refresh page → data persists (from server)
```

#### Test 2: Coalesce Multiple Edits

```
1. Offline
2. Edit 3 different fields in the schedule
3. Each onChange → debounce 300ms → IndexedDB update
4. ✓ Outbox still has only 1 PUT entry (not 3)
5. ✓ Outbox payload includes all 3 edits (latest state)
6. Go online
7. ✓ Only 1 fetch request is made (no duplicates)
```

#### Test 3: Validation Error

```
1. Offline, edit category key to invalid value 'zzz'
2. Go online, sync
3. ✓ Server responds 400 with validation error
4. ✓ Outbox entry marked 'validation_error'
5. ✓ Badge: "⚠️ Invalid [fix]"
6. ✓ Toast shows error message
7. User fixes the field
8. ✓ Outbox payload updated (coalesce)
9. ✓ Sync retries automatically, succeeds
```

#### Test 4: Auth Failure During Sync

```
1. Offline edit for several minutes
2. Go online
3. Manually clear session cookie (DevTools → Storage → Cookies, delete rox_admin_session)
4. Sync engine tries to fetch
5. ✓ Server: 401 Unauthorized
6. ✓ handleAuthFailure() triggered
7. ✓ Badge: "🔴 Auth Required"
8. ✓ Toast: "Session expired, [log in]"
9. ✓ Outbox queue paused (no more retries)
10. User logs back in
11. ✓ Session cookie re-set
12. ✓ Sync engine detects authValid=true
13. ✓ Retries outbox entries, succeeds
14. ✓ Changes synced
```

#### Test 5: Offline + Close Tab + Reopen

```
1. Offline, edit schedule for 5 min
2. Close tab (don't save or export anything)
3. Reopen admin page
4. ✓ IndexedDB draft loads instantly
5. ✓ UI shows "Offline Editing" badge
6. ✓ All changes from before are visible
7. Go online
8. ✓ Sync runs, changes persisted to server
```

#### Test 6: Live Edit (Published Week) with Pending Sync

```
1. Load published week, click "Edit Published"
2. liveEditMode=true
3. Go offline
4. Edit schedule
5. Go online
6. ✓ Badge: "🔴 LIVE [syncing]"
7. ✓ Toast: "⚠ Public changes pending sync"
8. ✓ Sync completes, changes visible on public site
```

#### Test 7: Concurrent Tabs

```
1. Open admin page in Tab A, edit schedule offline
2. Open admin page in Tab B (same browser)
3. ✓ Both tabs share IndexedDB (same browser storage)
4. Go online in Tab A
5. Tab A syncs successfully
6. Switch to Tab B
7. ✓ Tab B detects sync complete (either via IndexedDB observer or manual refresh)
8. ✓ No duplicate requests (outbox was cleared by Tab A's sync)
```

### Automated Testing (Phase 1)

**Unit Tests:**

- Outbox coalesce logic (same resourceId + operation → keep latest)
- Backoff calculation (1s, 2s, 4s, ... 60s cap)
- IndexedDB draft serialization / deserialization
- Sync event emission

**Integration Tests:**

- Offline → online → fetch (mock server)
- Auth failure handling
- Validation error handling

### Logging & Debugging

**In-browser Console (dev mode):**

```typescript
// Global sync engine for debugging
window.__syncEngine = {
	getOutbox: () => db.outbox.toArray(),
	getDrafts: () => db.drafts.toArray(),
	getSyncState: () => db.syncState.get('global'),
	forceSyncNow: () => syncEngine.sync(),
	setOffline: (bool) => syncEngine.setOnline(!bool)
};
```

**Server-side Logging:**

- Log all outbox dedup headers (X-Outbox-ID) and cache hits
- Log all 400/409 responses with detail
- Alert on 409 from published week PUT without allowPublished=1

**Metrics to Track (optional, Phase 2+):**

- Avg outbox processing time
- % of syncs that complete in 1 attempt vs multiple retries
- % of offline-edited weeks that sync successfully on reconnect
- Auth failure rate during sync

---

## G) Implementation Notes & Gotchas

### Storage & Privacy

**localStorage vs IndexedDB:**

- Keep localStorage for immediate draft auto-save (sync API, instant response)
- Migrate to IndexedDB on demand (background, no UI blocking)
- Clear both on logout (`handleDisconnect()` in admin page)
- Don't store sensitive data beyond schedule edits (no tokens, no auth headers)

**Admin Data on Device:**

- IndexedDB lives in browser, survives across sessions
- If device is stolen, attacker can access unpublished schedule data
- **Mitigation:** Require auth to load admin page; logout clears IndexedDB
- Document this in security guidelines (if any)

### Idempotence & Dedup

**Problem:** If sync request succeeds but response is lost (network cut during response), client retries, server processes twice.

**Solution:** Server-side outbox ID cache

- Client sends `X-Outbox-ID: {uuid}` in all outbox requests
- Server caches last response per session (Redis, in-memory, 5-min TTL)
- If same outbox ID received again, return cached response without re-processing
- Implement as middleware in SvelteKit `+server.ts` files

**Requires server changes:**

- New middleware or hook in SvelteKit
- Redis or in-memory store for cache
- ~1 day of server-side work

### Conflict Resolution (deferred to Phase 2)

**Issue:** If server state changes while client is offline, local edits may conflict.

**Example:**

- Offline edit: change slot title to "New Game"
- Server (public site): slot was deleted by another admin
- Reconnect, sync sends PUT with old slot
- Server processes, recreates deleted slot → not desired

**Phase 1 approach:** Store conflict, don't auto-sync, wait for user.

**Phase 2+ approach:** Show diff UI, offer "use mine" / "use theirs" / "manual merge".

---

## H) Risks & Mitigations

| Risk                                                     | Impact                                  | Mitigation                                                                         |
| -------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| IndexedDB quota exceeded                                 | Sync fails, can't store new drafts      | Implement cleanup: delete synced drafts >7 days old; warn user at 80% quota        |
| Auth cookie expires during sync                          | Queue pauses, user unaware              | Toast appears immediately, clear instruction to re-login                           |
| Multiple browser tabs conflict                           | Duplicate sync attempts, race condition | Use IndexedDB transaction isolation + version numbers per resource                 |
| User edits while offline, server data changes, reconnect | Local edits may be incompatible         | Phase 1: Don't auto-sync, ask user. Phase 2+: Show diff.                           |
| Outbox table grows unbounded                             | Performance, storage bloat              | Add cleanup: delete entries >30 days old or after 50 retries                       |
| Sync engine emits noise / false positives                | User ignores real errors                | Emit only actionable events; debounce status changes; hide transient errors (< 2s) |
| Public site goes live during sync of draft               | Stale data served                       | Sync returns immediately on publish success; public fetch is separate endpoint     |

---

## I) Open Questions for Refinement

1. **Outbox ID format:** UUID4 or simpler hash of timestamp+weekId+nonce?
   - Recommendation: UUID4 (lowest collision risk, standard)

2. **Retry backoff cap:** 60s or higher?
   - Recommendation: 60s (admin unlikely to wait longer; user will refresh)

3. **Conflict resolution UI:** Manual merge or "use mine / use theirs" buttons?
   - Recommendation: Start with simple buttons; full merge in Phase 3+ if needed

4. **Service Worker:** Required for background sync?
   - Recommendation: No, out of scope Phase 1. Browser offline = user is gone from tab.

5. **Cross-tab sync notification:** IndexedDB observer or localStorage change event?
   - Recommendation: IndexedDB observer (more robust); skip localStorage (slower, brittle)

---

## Summary Table

| Aspect                   | Phase 1         | Phase 2        | Phase 3+        |
| ------------------------ | --------------- | -------------- | --------------- |
| **Offline week drafts**  | ✓ Full          | ✓ Read-cache   | ✓ Read-cache    |
| **Category handling**    | ✗ (server only) | ✓ Offline view | ✓ Offline queue |
| **Publish/delete queue** | ✗ (no queue)    | ✗              | ✓ Queued        |
| **Conflict resolution**  | ✗ (store only)  | ✗              | ✓ UI            |
| **Service worker**       | ✗               | ✗              | ✓ Optional      |
| **Server dedup**         | ✓ (X-Outbox-ID) | ✓              | ✓               |
| **Effort**               | 2–3 days        | 1 day          | 3–5 days        |
| **Risk**                 | Low             | Low–Medium     | Medium–High     |

---

## Next Steps

1. **Recon Done:** This document
2. **Phase 1 Kickoff:** Create `src/lib/admin/indexeddb.ts` and `src/lib/admin/sync-engine.ts` stubs
3. **Server-side prep:** Add `X-Outbox-ID` dedup middleware (optional, can ship Phase 1 without it)
4. **UI Integration:** Bind sync event emitter to status indicator in schedule editor
5. **Testing:** Manual offline tests + browser devtools verification
6. **Review & iterate:** Gather feedback from admin UX, refine Phase 2+ plan
