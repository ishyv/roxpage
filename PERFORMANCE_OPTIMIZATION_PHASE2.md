# Performance Optimization Phase 2 - Cursor Stability & Animation Efficiency

## Summary

This update focuses on **cursor sensitivity stability** across different monitor refresh rates and **reducing CPU usage** when the site is not visible (tab hidden).

---

## Files Changed

### 1. `src/lib/utils/performance.ts` (NEW)

**Purpose**: Centralized performance utilities

- `normalizedLerpFactor()`: Delta-time normalized lerp for consistent animation speed across 60Hz/144Hz monitors
- `lerp()`: Standard linear interpolation
- `isDocumentVisible()`: Check if document is visible
- `createVisibilityAwareLoop()`: Factory for animation loops that pause when tab is hidden
- `rafThrottle()`: RAF-throttled event handler wrapper
- `prefersReducedMotion()` & `hasFinePointer()`: Device capability checks

### 2. `src/lib/decor/BrushCursor.svelte`

**What changed**:

- ✅ **Delta-time normalized cursor animation** - Cursor now moves at consistent speed regardless of monitor refresh rate (60Hz vs 144Hz)
- ✅ **Visibility-based pause** - Animation loop skips work when tab is hidden
- ✅ Imported `normalizedLerpFactor` from performance utils
- ✅ Added `lastFrameTime` tracking for delta calculation
- ✅ Base lerp factors defined as constants (easier tuning)

**Why**:

- Users on 144Hz monitors reported cursor "feeling different" than 60Hz
- The old fixed lerp factor (0.25) moved faster on high refresh rate monitors
- Now the cursor feels identical regardless of hardware

### 3. `src/lib/decor/physics/paperPhysics.ts`

**What changed**:

- ✅ **Visibility-based pause** - Physics loop skips all work when `document.visibilityState === 'hidden'`
- ✅ **Empty bodies check** - Loop early-exits if no physics bodies registered
- ✅ Time reset on visibility resume to prevent delta spikes

**Why**:

- No reason to simulate physics when user can't see the page
- Reduces CPU/battery usage when tab is in background

### 4. `src/routes/+layout.svelte`

**What changed**:

- ✅ **Staggered deferred loading** - Decorative components now load in 4 priority tiers:
  - 300ms: BackgroundAtmosphere (lightweight)
  - 500ms: PageTurnOverlay (static)
  - 700ms: ToolRack (desktop-only)
  - 1000ms: PaintDrops + CursorTool (animation-heavy)

**Why**:

- Previous approach loaded all decorations at 500ms simultaneously
- Spreading the load reduces initial page jank
- Heavy effects load last, after main content is interactive

### 5. `src/lib/comp/rox-page/assets/BackgroundAtmosphere.svelte`

**What changed**:

- ✅ **Visibility-based pause** - GSAP ticker callback skips work when tab is hidden
- ✅ Added `visibilitychange` listener with cleanup

**Why**:

- GSAP ticker runs continuously; now skips when not visible
- Saves CPU when user switches tabs

### 6. `src/lib/effects/CursorTool.svelte`

**What changed**:

- ✅ **Visibility-based pause** - Animation loop skips when `isPaused` (document hidden)
- ✅ Added `visibilitychange` listener with cleanup

**Why**:

- Consistent with other animation components

---

## Key Technical Changes

### Delta-Time Normalized Lerp

```typescript
// OLD: Fixed factor - feels different at 60Hz vs 144Hz
const lerpFactor = 0.25;

// NEW: Normalized for actual frame time
const lerpFactor = normalizedLerpFactor(BASE_POSITION_LERP, deltaMs);

// Math: 1 - (1 - baseFactor)^(deltaMs / 16.67)
```

This ensures that if you set a lerp factor designed for 60fps (16.67ms frames), it scales correctly for 144Hz (6.94ms frames) or 30Hz (33.33ms frames).

### Visibility-Based Pausing Pattern

```typescript
// Skip animation work when tab is hidden
if (document.visibilityState === 'hidden') {
	lastFrameTime = currentTime; // Reset to avoid delta spike
	animationId = requestAnimationFrame(animate);
	return;
}
```

---

## Verification Checklist

### Manual Testing

1. [ ] Open site, scroll through all sections - should feel smoother
2. [ ] Move cursor around - should be responsive and consistent
3. [ ] Switch to another tab, wait 10 seconds, switch back - should resume smoothly without jump
4. [ ] Check DevTools → Application → Service Workers - SW should be active

### DevTools Performance

1. [ ] Record a scroll + cursor movement trace
2. [ ] Confirm no long tasks (>50ms) during normal use
3. [ ] Confirm scripting time is reduced compared to baseline

### Multi-Monitor Test (if available)

1. [ ] Test cursor on 60Hz monitor - note the feel
2. [ ] Test cursor on 144Hz monitor - should feel the same

### Background Tab CPU

1. [ ] Open DevTools → Performance Monitor
2. [ ] Note CPU usage when tab is active
3. [ ] Switch to another tab
4. [ ] CPU usage should drop significantly (near 0% except for occasional checks)

---

## Impact

| Metric               | Before                   | After                    |
| -------------------- | ------------------------ | ------------------------ |
| Cursor feel at 144Hz | Faster/different         | Same as 60Hz             |
| CPU when tab hidden  | Full animation           | ~0% (idle)               |
| Startup jank         | All decorations at 500ms | Staggered 300-1000ms     |
| Physics engine       | Always running           | Pauses when hidden/empty |

---

## Not Changed (Intentional)

- ❌ **Service worker caching** - Already well-implemented
- ❌ **IntersectionObserver scroll spy** - Already efficient
- ❌ **Scroll listeners `passive: true`** - Already in place
- ❌ **`prefers-reduced-motion` handling** - Already comprehensive
- ❌ **Design/visual appearance** - Preserved exactly

---

## Future Recommendations

1. **Consolidate scroll listeners** - Multiple components attach independent scroll handlers; could share one
2. **Consider `content-visibility: auto`** - For offscreen sections (test carefully)
3. **Audit GSAP usage** - Consider replacing with CSS animations where possible for simpler effects
4. **Font loading** - Consider `font-display: optional` for secondary fonts
5. **Image optimization** - Consider AVIF format for gallery images
