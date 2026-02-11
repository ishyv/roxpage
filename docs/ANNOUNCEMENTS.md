# Royal Decree Announcements

Time-windowed site announcements displayed as an embedded sidebar (desktop) or dismissible banner (mobile).

---

## Data Model

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string (ObjectId) | auto | Unique identifier |
| `title` | string (1–200 chars) | yes | Announcement headline |
| `body` | string (1–2000 chars) | yes | Body text |
| `ctaLabel` | string (≤100 chars) | no | Call-to-action button label |
| `ctaUrl` | string (valid URL) | no | CTA link destination |
| `enabled` | boolean | yes | Master toggle (independent of schedule) |
| `startUtc` | Date (UTC) | yes | When the announcement becomes active |
| `endUtc` | Date (UTC) | yes | When the announcement expires |
| `createdAt` | Date (UTC) | auto | Creation timestamp |
| `updatedAt` | Date (UTC) | auto | Last update timestamp |

**MongoDB collection:** `announcements`

**Types:** `src/lib/server/announcements-types.ts`  
**Server logic:** `src/lib/server/announcements.ts`

---

## Timezone Strategy

- **Storage:** All datetimes are stored as UTC `Date` objects in MongoDB.
- **Display:** The admin UI converts to/from the site's configured local timezone using `Intl.DateTimeFormat`.
- **Constant:** `SITE_TIMEZONE` is defined in `src/lib/constants.ts` as `'Asia/Manila'` (UTC+8).
- **How it works:**
  1. Admin enters a datetime in a `<input type="datetime-local">` field.
  2. The value is interpreted as being in `SITE_TIMEZONE` and converted to a UTC ISO string before sending to the API.
  3. The API stores it as a `Date` (UTC) in MongoDB.
  4. When displayed, UTC dates are formatted back to `SITE_TIMEZONE` using `Intl.DateTimeFormat`.

To change the site timezone, update the `SITE_TIMEZONE` constant. No data migration is needed — stored UTC values remain correct.

---

## Active Announcement Resolution

An announcement is **active** when all three conditions are true:
1. `enabled === true`
2. `startUtc <= now`
3. `endUtc > now`

### Overlap resolution (multiple active simultaneously)

1. Sort by `startUtc` ascending (earliest start wins).
2. If tied on `startUtc`, sort by `createdAt` descending (most recently created wins).
3. Display only the first result.
4. Log a `console.warn` with the overlap details (non-crashing).

**Implementation:** `getActiveAnnouncement()` in `src/lib/server/announcements.ts`

---

## Client Lifecycle

1. **SSR:** `+layout.server.ts` calls `getActiveAnnouncement()` and passes it as `activeAnnouncement` in page data.
2. **Hydration:** `+layout.svelte` hydrates the `announcementStore` from SSR data via `$effect`.
3. **Polling:** `setupAnnouncementPolling()` fetches `/api/announcements/active` every 60 seconds.
4. **Visibility:** Polling pauses when the tab is hidden and resumes (with an immediate fetch) on `visibilitychange`.
5. **Online/offline:** Polling pauses when offline, resumes when back online.

**Store:** `src/lib/announcements/active.svelte.ts`

---

## Styling Guide

### Design Tokens (in `src/app.css` `@theme` block)

| Token | Value | Usage |
|-------|-------|-------|
| `--color-decree-gold` | `#c9a84c` | Top accent bar, flourish, CTA border |
| `--color-decree-gold-soft` | `rgba(201, 168, 76, 0.25)` | CTA hover background |
| `--color-decree-paper` | `#faf6ee` | Sidebar/banner background |
| `--color-decree-ink` | `#2c1810` | Text color (dark sepia) |
| `--color-decree-border` | `#d4c5a0` | Border color |
| `--shadow-decree` | (see file) | Box shadow |

### Component Files

| Component | File | Purpose |
|-----------|------|---------|
| Desktop sidebar | `src/lib/comp/rox-page/RoyalDecree.svelte` | Embedded right-side decree |
| Mobile banner | `src/lib/comp/rox-page/RoyalDecreeBanner.svelte` | Dismissible top banner |

### Key CSS Variables

The sidebar uses `--font-family-serif` (Cormorant Garamond) for body text and titles, and `--font-family-sans` (Inter) for CTA buttons and labels. This matches the site's existing typography tokens — no new fonts were added.

---

## API Endpoints

### Public

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/announcements/active` | Returns `{ announcement: Announcement \| null }` |

### Admin (requires auth)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/announcements` | List all announcements |
| POST | `/api/admin/announcements` | Create announcement |
| PUT | `/api/admin/announcements/[id]` | Update announcement |
| DELETE | `/api/admin/announcements/[id]` | Delete announcement |

---

## Admin Panel

**Route:** `/admin/announcements`

Features:
- List all announcements with status badges (Active / Scheduled / Expired / Disabled)
- Create / edit form with inline validation
- Enable/disable toggle
- Delete with confirmation
- All datetimes displayed in `SITE_TIMEZONE`

---

## Manual Test Checklist

### Timing & Display
- [ ] Create an announcement with start = now, end = 1 hour from now → sidebar appears on desktop
- [ ] Wait for end time (or set end in the past) → sidebar disappears within 60s (or on visibility change)
- [ ] Create an announcement with start in the future → sidebar does not appear until start time
- [ ] Disabled announcement within its window → does not show

### Overlap Resolution
- [ ] Create two overlapping announcements → the one with earlier `startUtc` shows
- [ ] Create two with identical `startUtc` → the more recently created one shows
- [ ] Check server logs for overlap warning message

### Admin Validation
- [ ] Submit empty title → inline error "Title is required"
- [ ] Set end before start → inline error "End must be after start"
- [ ] Enter invalid CTA URL → inline error "Must be a valid URL"
- [ ] All errors clear when corrected and resubmitted

### Mobile
- [ ] On mobile/tablet (< 1024px), sidebar is hidden
- [ ] Banner appears above main content with decree styling
- [ ] Dismiss banner → it stays dismissed for the session
- [ ] Open a new tab/session → banner reappears
- [ ] On desktop (≥ 1024px), banner is hidden, sidebar shows

### Animation & Accessibility
- [ ] On desktop, decree unfurls in with scale + rotation animation
- [ ] Enable `prefers-reduced-motion: reduce` → decree fades in without motion
- [ ] Hide tab and return → animation state is preserved (no glitch)
- [ ] Sidebar toggle causes no visible layout jump (content expands/contracts smoothly)

### Data Integrity
- [ ] Create, edit, and delete announcements → changes persist after refresh
- [ ] Invalid/missing announcement data → no crashes, graceful empty state
- [ ] Server error on fetch → sidebar simply doesn't show (no crash)
