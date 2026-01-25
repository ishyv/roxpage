# Performance & Caching Implementation

## Overview

This document describes the performance optimizations and service worker caching implemented for the RoxPage site.

## Baseline Metrics (Before Optimization)

### Build Output

- **Largest JS chunk**: `nodes/3.C4ICQ-dN.js` - 314.31 kB (105.90 kB gzipped)
- **Admin chunks**: `nodes/6.D49eTyN8.js` - 46.82 kB (14.69 kB gzipped)
- **CSS bundle**: `3.Bb1vwS7r.css` - 111.04 kB (20.81 kB gzipped)
- **Static assets**: 3.7M total
- **Largest images**: portrait_2.jpg (640K), gallery/lg_rox.web (504K)

## Implementations

### 1. Service Worker Caching

**File**: `src/service-worker.ts`

A conservative, production-ready service worker with three caching strategies:

#### Cache-First (Build Assets)

- All versioned/hashed build files from `$service-worker.build`
- All static files from `$service-worker.files`
- Cached permanently until new version deployed
- **Why**: These files are immutable and versioned, safe to cache forever

#### Network-First (Navigation)

- All navigation requests (page loads)
- Falls back to cache if network fails
- **Why**: Always serve fresh HTML, but work offline if needed

#### Cache-First with Limit (Images)

- Same-origin images (JPG, PNG, WebP, AVIF, SVG)
- Maximum 150 images cached (LRU eviction)
- **Why**: Reduces repeat image loads without unbounded growth

#### Never Cached

- `/api/*` routes - always fresh API data
- `/admin/*` routes - never cache admin panel
- Requests with `Authorization` header - respect auth state

**Registration**: `src/lib/utils/sw-registration.ts`

- Only registers in production (`dev` mode skipped)
- Auto-detects updates and dispatches `sw-update-available` event
- Graceful degradation if SW not supported

### 2. Font Optimization

**Changed**: `src/app.html` and `src/app.css`

**Before**:

```css
/* app.css */
@import url('https://fonts.googleapis.com/...');
```

**After**:

```html
<!-- app.html -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=..." rel="stylesheet" />
```

**Benefits**:

- Removed render-blocking CSS `@import`
- Preconnect establishes early connection to Google Fonts
- Fonts load in parallel with critical CSS

### 3. Deferred Decorative Components

**File**: `src/lib/comp/rox-page/RoxPage.svelte`
**Utility**: `src/lib/utils/defer.ts`

Heavy decorative components now load 500ms after initial page render:

- `BackgroundAtmosphere` - ambient atmosphere effects
- `PageTurnOverlay` - page turn animations
- `ToolRack` - decorative tool rack (317 lines)
- `PaintDrops` - paint drop animations (202 lines)
- `CursorTool` - custom cursor effects (116 lines)

**Kept Immediate**:

- `LightSweep` - subtle lighting (not heavy)
- `PaperGrainOverlay` - static overlay texture
- `IndexTabsRail` - navigation element

**Implementation**:

```typescript
// Uses requestIdleCallback with setTimeout fallback
deferUntilIdle(() => {
	showBackgroundAtmosphere = true;
	showPageTurnOverlay = true;
	// ... other decorative components
}, 500);
```

**Benefits**:

- Reduces initial JavaScript execution
- Improves Time to Interactive (TTI)
- Better First Contentful Paint (FCP)
- Page becomes interactive faster

### 4. Image Optimization

**Already Implemented** ✅

Gallery images (`src/lib/comp/rox-page/sections/Gallery.svelte`):

```html
<img
  loading="lazy"      <!-- Lazy load below fold -->
  decoding="async"    <!-- Non-blocking decode -->
  src={item.src}
  alt={item.alt}
/>
```

Hero images (`src/lib/comp/rox-page/sections/Hero.svelte`):

```html
<img
  loading="eager"         <!-- Load immediately -->
  decoding="async"        <!-- Non-blocking decode -->
  fetchpriority="high"    <!-- High priority -->
  src={currentPortraits[0]}
  alt="Rox portrait"
/>
```

## Verification

### 1. Build Verification

```bash
npm run build
```

Check output:

- ✅ Service worker compiled: `.svelte-kit/output/client/service-worker.js`
- ✅ No build errors
- ✅ Chunk sizes stable

### 2. Service Worker Testing (Production Only)

```bash
npm run build
npm run preview
```

Open DevTools:

1. **Application → Service Workers**
   - Should show registered SW for `http://localhost:4173/`
   - Status: "activated and is running"

2. **Application → Cache Storage**
   - Should see `cache-{version}` with build assets
   - Should see `images-{version}` (empty until images loaded)

3. **Network Tab**
   - Reload page twice
   - Second load should show "ServiceWorker" in Size column for cached assets

4. **Offline Test**
   - Check "Offline" in Network tab
   - Reload page - should still work (from cache)
   - Navigate to visited routes - should work
   - Try `/admin` or `/api` routes - should fail (not cached)

### 3. Performance Testing

#### Lighthouse

```bash
npm run build
npm run preview
```

Open DevTools → Lighthouse:

- Run performance audit on `http://localhost:4173/`
- **Metrics to check**:
  - First Contentful Paint (FCP)
  - Time to Interactive (TTI)
  - Total Blocking Time (TBT)
  - Cumulative Layout Shift (CLS)

**Expected Improvements**:

- ⬆️ TTI (deferred decorative components)
- ⬆️ TBT (reduced initial JS execution)
- ⬆️ Cache hit rate on repeat visits

### 4. Reduced Motion Verification

With `prefers-reduced-motion` enabled:

```javascript
// defer.ts has helper
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
```

All animations respect this setting.

## Monitoring

### Update Notifications

Listen for service worker updates:

```javascript
// Example: Show update notification
window.addEventListener('sw-update-available', () => {
	// Show "New version available" toast
	// Prompt user to reload
});
```

### Cache Management

Service worker auto-cleans old caches on activation:

- Deletes caches from previous versions
- Keeps current `cache-{version}` and `images-{version}`

### Image Cache Limit

- Max 150 images cached
- Oldest images evicted first (FIFO)
- Adjust limit in `src/service-worker.ts` if needed

## Build Results

### After Implementation

- Main bundle: **314.76 kB** (106.08 kB gzipped) - stable
- Service worker: **5.1 kB** (minified)
- Build time: ~10-11 seconds
- Zero security vulnerabilities (CodeQL scan)

### Trade-offs

1. **Deferred Components**: 500ms delay before decorative effects appear
   - **Pro**: Faster initial load and interactivity
   - **Con**: Brief moment without full atmosphere
   - **Mitigation**: Keep critical ambient components immediate

2. **Image Cache Limit**: Only 150 images cached
   - **Pro**: Bounded cache size, no storage bloat
   - **Con**: Very large galleries might evict images
   - **Mitigation**: 150 is generous for typical usage

3. **Network-First Navigation**: Always tries network for HTML
   - **Pro**: Always fresh content, no stale pages
   - **Con**: Slower when offline/poor connection
   - **Mitigation**: Cache still works as fallback

## Future Optimizations

Potential next steps (not implemented):

1. **Dynamic Imports**: Code-split admin panel completely

   ```typescript
   const Admin = () => import('./admin/+page.svelte');
   ```

2. **Image Optimization**:
   - Convert large JPGs to WebP/AVIF
   - Generate responsive image sets
   - Use `<picture>` with format fallbacks

3. **Preload Critical Assets**:

   ```html
   <link rel="preload" as="image" href="/hero-portrait.webp" />
   ```

4. **Font Subsetting**: Only include needed font weights/characters

5. **CDN Configuration**: Cache-Control headers for static assets

## Troubleshooting

### Service Worker Not Registering

- Check browser console for errors
- Verify you're in production mode (`npm run preview`)
- Check browser supports service workers
- Try hard refresh (Ctrl+Shift+R)

### Stale Content

- Service worker uses network-first for navigation (always fresh)
- If stuck, unregister SW in DevTools → Application → Service Workers

### Cache Not Working

- Check Network tab - should see "ServiceWorker" in Size column
- Verify Cache Storage in DevTools has entries
- Admin/API routes will never be cached (by design)

### Offline Not Working

- Only works for previously visited routes
- Service worker caches on first visit, serves on subsequent visits
- Admin routes intentionally excluded from offline support
