# Gallery System Documentation

> For resilience/state coverage and failure-mode behaviors, see `docs/gallery-pipeline.md`.

## Overview

The RoxPage gallery uses a **hybrid static/dynamic architecture**:

- **Static images** are processed at build time using Sharp
- **Gallery registry** is stored in MongoDB for runtime management
- **Responsive variants** (AVIF/WebP) are auto-generated

---

## Current Build-Time Architecture

### Source Files

| Path | Description |
|------|-------------|
| `static/rox_page_assets/gallery/` | Source images (.jpg, .png, .webp) |
| `static/rox_page_assets/gallery/generated/` | Auto-generated responsive variants |
| `src/lib/generated/gallery.generated.ts` | Generated TypeScript manifest |

### Naming Convention

Source images use a **prefix-based size convention**:

| Prefix | Size | Grid Behavior |
|--------|------|---------------|
| `lg_` | Large | 2x2 grid cells |
| `mdh_` | Medium Horizontal | 2x1 grid cells |
| `mdv_` | Medium Vertical | 1x2 grid cells |
| `sm_` | Small (default) | 1x1 grid cell |

Example: `lg_rox_eat.webp` → Large gallery item with caption "Rox Eat"

### Build Script

**File:** `scripts/gen-gallery.mjs`

```bash
bun run scripts/gen-gallery.mjs
# or
bun run prebuild
```

**What it does:**
1. Scans `static/rox_page_assets/gallery/` for images
2. Generates responsive variants at widths: `[320, 480, 768, 1024, 1280, 1600]`
3. Outputs both AVIF (quality 55) and WebP (quality 82)
4. Creates LQIP (Low Quality Image Placeholder) base64 blur data
5. Generates `gallery.generated.ts` with complete manifest

### Generated Output Format

```typescript
interface GalleryItem {
  id: number;                    // Index-based ID
  alt: string;                   // Caption from filename
  caption: string;               // Human-readable caption
  size: 'small' | 'medium-h' | 'medium-v' | 'large';
  width: number;                 // Original width
  height: number;                // Original height
  blurDataURL: string;           // Base64 LQIP
  fallbackSrc: string;           // Largest WebP
  sources: {
    avif?: string;               // srcset for AVIF
    webp?: string;               // srcset for WebP
  };
}
```

---

## Runtime Architecture (New)

### MongoDB Collection

**Collection name:** `gallery_items`

```typescript
interface GalleryItemDoc {
  _id: ObjectId;
  id: string;                    // Unique string ID (nanoid)
  kind: 'local' | 'remote';      // Source type
  
  // For local images (processed by build script)
  local?: {
    filename: string;            // e.g., "lg_rox_eat.webp"
    generated: boolean;          // Has responsive variants
  };
  
  // For remote images (Discord, Twitter, etc.)
  remote?: {
    url: string;                 // Original URL
    contentType?: string;        // image/webp, etc.
    size?: number;               // File size in bytes
  };
  
  // Common fields
  caption: string;
  alt: string;
  tags: string[];
  size: 'small' | 'medium-h' | 'medium-v' | 'large';
  published: boolean;
  order: number;                 // Sort order (ascending)
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;             // Admin username
}
```

### Server Functions

**File:** `src/lib/server/gallery.ts`

- `getGalleryItems(publishedOnly?: boolean)` - List all items
- `getGalleryItem(id: string)` - Get single item
- `createGalleryItem(data)` - Create new item
- `updateGalleryItem(id, data)` - Update item
- `deleteGalleryItem(id)` - Soft delete (set published=false)

### API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/gallery` | No | List published items |
| GET | `/api/admin/gallery` | Yes | List all items |
| POST | `/api/admin/gallery` | Yes | Create item |
| PATCH | `/api/admin/gallery/:id` | Yes | Update item |
| DELETE | `/api/admin/gallery/:id` | Yes | Soft delete |
| POST | `/api/admin/gallery/validate-url` | Yes | Validate remote URL |

### Admin UI

**File:** `src/routes/admin/gallery/+page.svelte`

Components:
- `GalleryManager.svelte` - Main container
- `GalleryItemEditor.svelte` - Create/edit form
- `GalleryItemCard.svelte` - Item display card

Features:
- View all gallery items (local + remote)
- Add remote image by URL (Discord, Twitter, Bluesky)
- Add local image reference (for pre-build workflow)
- Edit metadata (caption, tags, size, published)
- Drag-to-reorder (optional)
- Preview images

---

## Migration Path

### Phase 1: Registry-based (Current)

1. Build script still generates responsive variants
2. Admin can add remote URLs (hot-linked)
3. Admin can reference local files (need manual build for variants)

### Phase 2: Upload System (Future)

1. Add binary upload endpoint
2. Integrate with Sharp for server-side processing
3. Store in S3/R2 or Vercel Blob
4. Generate variants on upload

---

## Component Usage

### Public Gallery Page

**File:** `src/routes/gallery/+page.svelte`

```svelte
<script>
  import GalleryPage from "$lib/features/gallery/GalleryPage.svelte";
  let { data } = $props();
</script>

<GalleryPage items={data.galleryItems} />
```

### Homepage Preview

**File:** `src/lib/features/gallery/GalleryPreview.svelte`

Shows first 4 items with "View All" link.

### ResponsiveImage Component

**File:** `src/lib/ui/ResponsiveImage.svelte`

Uses `<picture>` element with AVIF/WebP srcsets + LQIP.

---

## Key Files

| File | Purpose |
|------|---------|
| `scripts/gen-gallery.mjs` | Build-time image processor |
| `src/lib/generated/gallery.generated.ts` | Build-time manifest |
| `src/lib/server/gallery.ts` | Server-side DB functions |
| `src/lib/server/gallery-types.ts` | TypeScript types |
| `src/lib/gallery/registry.ts` | Client-side registry helpers |
| `src/routes/api/gallery/+server.ts` | Public API |
| `src/routes/api/admin/gallery/+server.ts` | Admin API |
| `src/routes/admin/gallery/+page.svelte` | Admin UI |
| `src/lib/features/gallery/GalleryPage.svelte` | Public gallery UI |
| `src/lib/features/gallery/GalleryPreview.svelte` | Homepage preview |

---

## What Breaks If Changed

| Change | Risk | Mitigation |
|--------|------|------------|
| Rename source files | Gallery items lose connection | Use ID-based registry instead of filename |
| Delete source files | 404 errors | Soft-delete in registry first |
| Move generated folder | Broken image URLs | Update `OUT_ASSETS_DIR` in script |
| Change naming convention | Wrong sizes applied | Update `sizeFromFilename()` function |
| Skip build script | Missing responsive images | Ensure `prebuild` runs before `build` |

---

## Assumptions

1. All source images are in `static/rox_page_assets/gallery/`
2. Generated variants go to `static/rox_page_assets/gallery/generated/`
3. Sharp can read the source format (jpg, png, webp supported)
4. MongoDB is available for registry storage
5. Admin auth uses existing cookie session
