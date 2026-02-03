# Weekly Schedule System

## Overview

The schedule system allows managing weekly streaming schedules with:

- **Draft/Published workflow**: Only one week can be published at a time
- **Admin panel** at `/admin/schedule` for creating, editing, and publishing schedules
- **Public API** for the landing page to fetch the latest published schedule

## Environment Variables

Add these to your `.env` file:

```bash
# MongoDB connection string (required)
DB_URI=mongodb+srv://user:password@cluster.mongodb.net/?retryWrites=true&w=majority

# Admin token for protected endpoints (required)
ADMIN_TOKEN=your-secure-random-token-here
```

## API Endpoints

### Public

| Method | Endpoint               | Description                                                   |
| ------ | ---------------------- | ------------------------------------------------------------- |
| GET    | `/api/schedule/latest` | Get the latest published week. Returns 404 if none published. |

### Admin (requires admin auth)

Admin endpoints accept either:

- Cookie session from the admin UI (`rox_admin_session`), created by `POST /api/admin/auth/login`, or
- `Authorization: Bearer <ADMIN_TOKEN>` header (useful for scripts).

| Method | Endpoint                         | Description                                             |
| ------ | -------------------------------- | ------------------------------------------------------- |
| GET    | `/api/schedule/weeks`            | List all weeks (id, weekStartISO, status, updatedAtISO) |
| POST   | `/api/schedule/weeks`            | Create a new draft week                                 |
| GET    | `/api/schedule/week/:id`         | Get full week details                                   |
| PUT    | `/api/schedule/week/:id`         | Update a draft week (fails if published)                |
| DELETE | `/api/schedule/week/:id`         | Delete a draft week (fails if published)                |
| POST   | `/api/schedule/week/:id/publish` | Publish a week (unpublishes all others)                 |

### Admin Diagnostics

| Method | Endpoint                         | Description                                                     |
| ------ | -------------------------------- | --------------------------------------------------------------- |
| GET    | `/api/admin/schedule/selftest`   | Checks schedule DB connectivity and verifies expected indexes.   |

### Categories API (Admin)

| Method | Endpoint                       | Description                           |
| ------ | ------------------------------ | ------------------------------------- |
| GET    | `/api/schedule/categories`     | List all categories (sorted by order) |
| POST   | `/api/schedule/categories`     | Create a new category                 |
| GET    | `/api/schedule/categories/:id` | Get category by ID                    |
| PUT    | `/api/schedule/categories/:id` | Update category (name, color, order)  |
| DELETE | `/api/schedule/categories/:id` | Delete category (fails if in use)     |

### Create Category Body

```json
{
	"name": "Gaming",
	"color": "#FF5733",
	"order": 4
}
```

- `key` is auto-generated from name if not provided (slugified)
- `color` must be valid hex (#RGB or #RRGGBB)
- System categories (chaos, art, yap, off) cannot be deleted

### Create Week Body

```json
{
	"weekStartISO": "2025-01-20",
	"timezone": "GMT+8",
	"cloneFromLatest": true,
	"autoPublish": false
}
```

- `autoPublish` is optional. If `true`, the newly created week becomes the live schedule and any other published week is unpublished. Use with caution.

### Update Week Body

```json
{
	"weekStartISO": "2025-01-20",
	"timezone": "GMT+8",
	"accuracyRate": 0.75,
	"approxSpawnText": "Mon / Wed / Thu · Around 9PM GMT+8",
	"days": [
		{
			"dow": 0,
			"dayLabel": "Monday",
			"dateLabel": "Jan 20",
			"slots": [{ "title": "Chat Brainwash", "time": "9:00 PM-ish", "type": "chaos" }]
		}
	]
}
```

## Testing with cURL

```bash
# Set your token
TOKEN="your-admin-token"

# List weeks
curl -H "Authorization: Bearer $TOKEN" http://localhost:5173/api/schedule/weeks

# Create a week
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"weekStartISO":"2025-01-20","timezone":"GMT+8","cloneFromLatest":true}' \
  http://localhost:5173/api/schedule/weeks

# Get a week
curl -H "Authorization: Bearer $TOKEN" http://localhost:5173/api/schedule/week/<ID>

# Update a week
curl -X PUT -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"weekStartISO":"2025-01-20","timezone":"GMT+8","days":[...]}' \
  http://localhost:5173/api/schedule/week/<ID>

# Publish a week
curl -X POST -H "Authorization: Bearer $TOKEN" http://localhost:5173/api/schedule/week/<ID>/publish

# Get latest published (public)
curl http://localhost:5173/api/schedule/latest
```

## Admin Panel Usage

1. Go to `/admin/schedule`
2. Enter your `ADMIN_TOKEN` in the token field
3. Click **+ New** to create a week draft
4. Select a week from the list to edit
5. Edit the schedule days and slots
6. Click **Save Draft** to persist changes
7. Click **Publish** to make it live (this unpublishes any other week)

### Editing Published Weeks

You have two options when you need to modify a published schedule:

#### Option A: Clone to Draft (Recommended)

1. Select the published week
2. Click **Clone to Draft**
3. Edit the cloned draft safely
4. When ready, click **Publish** on the draft (this replaces the old published version)

#### Option B: Live Edit Mode (Use with Caution)

1. Select the published week
2. Click **Edit Published**
3. Confirm the warning dialog
4. Make your changes (note the "🔴 LIVE EDITING" indicator)
5. Click **Save Live Changes** — changes are **immediately** visible on the public site
6. Click **Exit Live Edit** to return to read-only mode (discards unsaved changes)

**Warning:** Live editing affects the public site immediately. Use this only for urgent fixes.

## How Publishing Works

- Only **one week** can be published at a time
- Publishing a week automatically unpublishes all others
- Published weeks are **read-only by default** but can be edited via Live Edit mode
- The landing page always shows the latest published week
- If no week is published, the landing shows a hardcoded fallback

## Data Model

### ScheduleCategory

- `id`: string (ObjectId)
- `key`: string (slug, e.g., "chaos", "gaming")
- `name`: string (display name, e.g., "Chaos")
- `color`: string (hex color, e.g., "#2B5CFF")
- `order`: number (for sorting)
- `isSystem`: boolean (optional, protects default categories)

### StreamSlot

- `title`: string (required)
- `time`: string (optional, e.g., "9:00 PM-ish")
- `type`: string (category key, required)

### ScheduleDay

- `dow`: 0-6 (0=Monday, 6=Sunday)
- `dayLabel`: string (e.g., "Monday")
- `dateLabel`: string (optional, e.g., "Jan 20")
- `slots`: StreamSlot[]

### WeeklySchedule

- `id`: string
- `weekStartISO`: "YYYY-MM-DD"
- `timezone`: string (e.g., "GMT+8")
- `accuracyRate`: number 0-1 (optional)
- `approxSpawnText`: string (optional)
- `days`: ScheduleDay[] (always 7)
- `status`: "draft" | "published"

## MongoDB Indexes

The following indexes are created automatically:

- `{ status: 1, publishedAt: -1 }` - for finding latest published
- `{ weekStartISO: 1 }` unique - prevents duplicate weeks

Indexes are ensured at runtime by `src/hooks.server.ts` (best-effort, once per server instance).

## File Structure

```
src/lib/server/
  db.ts                 # MongoDB connection with Vercel caching
  auth.ts               # Admin token authentication
  schedules.ts          # Schedule service functions
  schedules-types.ts    # TypeScript types for schedules
  categories.ts         # Category service functions
  categories-types.ts   # TypeScript types for categories

src/routes/
  +page.server.ts       # Landing page load (fetches schedule)
  api/schedule/
    latest/+server.ts   # GET latest published
    weeks/+server.ts    # GET list, POST create
    week/[id]/
      +server.ts        # GET, PUT, DELETE
      publish/+server.ts # POST publish
    categories/
      +server.ts        # GET list, POST create
      [id]/+server.ts   # GET, PUT, DELETE
  admin/
    +layout.svelte      # Admin layout
    +page.svelte        # Redirect to /admin/schedule
    schedule/
      +page.svelte      # Schedule admin panel with category sidebar
```

## Categories Tuning Guide

### Default Categories

Default categories are defined in `src/lib/server/categories-types.ts`:

```typescript
export const DEFAULT_CATEGORIES = [
	{ key: 'chaos', name: 'Chaos', color: '#2B5CFF', order: 0, isSystem: true },
	{ key: 'art', name: 'Art', color: '#9B59B6', order: 1, isSystem: true },
	{ key: 'yap', name: 'Yap', color: '#27AE60', order: 2, isSystem: true },
	{ key: 'off', name: 'Off', color: '#95A5A6', order: 3, isSystem: true }
];
```

To change default colors, edit this file and redeploy. Existing categories in the database will NOT be updated automatically.

### Backward Compatibility

- Existing schedules use `slot.type` as a string key (e.g., "chaos", "art")
- Categories are loaded on first admin request via `ensureDefaultCategories()`
- If a slot references an unknown category key, it falls back to the "off" category color
- The `isSystem: true` flag protects default categories from deletion

### Missing Category Behavior

When rendering a slot with an unknown category key:

1. The color map returns the "off" category color as fallback
2. The type selector will show all available categories
3. Admin can reassign the slot to a valid category

### Adding New Default Categories

1. Add to `DEFAULT_CATEGORIES` array in `categories-types.ts`
2. Categories are inserted on first load if their `key` doesn't exist
3. Existing categories with the same key are NOT overwritten

### MongoDB Collections

- `schedule_categories` - stores category documents
- Indexes: `{ key: 1 }` unique, `{ order: 1 }`
