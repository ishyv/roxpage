<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { getPaperPhysics, destroyPaperPhysics, type PhysicsBody } from './physics/paperPhysics';

  /**
   * PaperCanvas – Overlay container for placed paper scraps
   * - Fixed overlay that covers the viewport
   * - Passes through pointer events except to scraps
   * - Manages z-index layering
   * - Desktop-only (lg+ breakpoint)
   * - Integrates with paper physics engine
   */

  import PaperScrap from './PaperScrap.svelte';
  import { uiState } from '../comp/rox-page/ui-state.svelte';

  import type { ScrapData, ShapeVariant, TintPreset, DecorationType } from './paper-types';

  interface Props {
    scraps?: ScrapData[];
    physicsEnabled?: boolean;
    onScrapUpdate?: (scraps: ScrapData[]) => void;
    onScrapRemove?: (id: string) => void;
  }

  let { 
    scraps = $bindable([]), 
    physicsEnabled = $bindable(false),
    onScrapUpdate, 
    onScrapRemove 
  }: Props = $props();

  let canvasElement: HTMLElement;
  let isDesktop = $state(false);
  let nextZIndex = $state(10);
  let prefersReducedMotion = $state(false);

  // Physics engine reference
  const physics = getPaperPhysics();

  // Track scrap elements for size measurement
  let scrapElements: Map<string, HTMLElement> = new Map();

  // ResizeObserver for viewport bounds
  let resizeObserver: ResizeObserver | null = null;

  // Sync z-index with loaded scraps
  $effect(() => {
    if (scraps.length > 0) {
      const maxZ = Math.max(...scraps.map(s => s.zIndex));
      if (maxZ >= nextZIndex) {
        nextZIndex = maxZ + 1;
      }
    }
  });

  // Sync physics enabled state
  $effect(() => {
    if (!prefersReducedMotion) {
      physics.setEnabled(uiState.physicsEnabled);
    } else {
      physics.setEnabled(false);
    }
  });

  // Sync frozen state
  $effect(() => {
    physics.setFrozen(uiState.physicsFrozen);
  });

  // Watch for clear scraps trigger - track previous value to only react to increments
  let lastClearTrigger = $state(uiState.clearScrapsTrigger);
  $effect(() => {
    const currentTrigger = uiState.clearScrapsTrigger;
    if (currentTrigger > lastClearTrigger) {
      clearAll();
    }
    lastClearTrigger = currentTrigger;
  });

  // Track wind strength
  $effect(() => {
    physics.setConfig({ windStrength: uiState.windStrength });
  });

  // Track the actual registered IDs to avoid running registration effect on every position move
  let registeredIdSet = new Set<string>();

  // Register/unregister scraps with physics ONLY when identities change
  $effect(() => {
    // We only want to track scraps length and IDs, not their properties (x, y, etc.)
    // But accessing scraps.map(s => s.id) will trigger this every time scraps is replaced
    // which happens every frame during physics.
    
    // To solve this, we can check if the count or IDs actually changed
    const currentIds = scraps.map(s => s.id);
    const currentIdSet = new Set(currentIds);
    
    // Simple identity check
    let identitiesChanged = false;
    if (currentIdSet.size !== registeredIdSet.size) {
      identitiesChanged = true;
    } else {
      for (const id of currentIdSet) {
        if (!registeredIdSet.has(id)) {
          identitiesChanged = true;
          break;
        }
      }
    }

    if (!identitiesChanged) return;

    // Register new scraps
    for (const scrap of scraps) {
      if (!registeredIdSet.has(scrap.id)) {
        physics.registerScrap(scrap.id, scrap.x, scrap.y, 120, 100, scrap.rotation * (Math.PI / 180));
      }
    }

    // Unregister removed scraps
    for (const id of registeredIdSet) {
      if (!currentIdSet.has(id)) {
        physics.unregisterScrap(id);
        scrapElements.delete(id);
      }
    }

    registeredIdSet = currentIdSet;
  });

  // Media query for desktop detection
  onMount(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    isDesktop = mediaQuery.matches;

    const handleChange = (e: MediaQueryListEvent) => {
      isDesktop = e.matches;
    };

    mediaQuery.addEventListener('change', handleChange);

    // Check reduced motion
    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Set up ResizeObserver for viewport bounds
    resizeObserver = new ResizeObserver(() => {
      if (typeof window !== 'undefined') {
        physics.setViewportBounds(window.innerWidth, window.innerHeight);
      }
    });
    resizeObserver.observe(document.body);
    physics.setViewportBounds(window.innerWidth, window.innerHeight);

    // Set up batch position update callback
    physics.setBatchUpdateCallback((bodies) => {
      if (!physicsEnabled) return;

      // Update scraps state
      let anyChanged = false;
      const updatedScraps = scraps.map(s => {
        const body = bodies.find(b => b.id === s.id);
        if (body && !body.dragging) {
          const rotDeg = body.rot * (180 / Math.PI);
          // Only update if changed enough to matter (to avoid micro-jitter state spam)
          // Higher threshold (0.2px) for even better performance
          if (
            Math.abs(s.x - body.x) > 0.1 || 
            Math.abs(s.y - body.y) > 0.1 || 
            Math.abs(s.rotation - rotDeg) > 0.1 ||
            Math.abs((s.vx || 0) - body.vx) > 1 ||
            Math.abs((s.vy || 0) - body.vy) > 1
          ) {
            anyChanged = true;
            return { ...s, x: body.x, y: body.y, rotation: rotDeg, vx: body.vx, vy: body.vy };
          }
        }
        return s;
      });

      if (anyChanged) {
        scraps = updatedScraps;
      }
    });

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  });

  onDestroy(() => {
    physics.stop();
    physics.clear();
  });

  // Handle drag start - bring scrap to front and notify physics
  function handleDragStart(id: string) {
    nextZIndex++;
    scraps = scraps.map(s => 
      s.id === id ? { ...s, zIndex: nextZIndex } : s
    );
    physics.setDragging(id, true);
  }

  // Handle drag move - update physics position tracking
  function handleDragMove(id: string, x: number, y: number) {
    physics.setPosition(id, x, y);
  }

  // Handle drag end - update position and let physics calculate throw
  function handleDragEnd(id: string, x: number, y: number, rotation: number) {
    scraps = scraps.map(s => 
      s.id === id ? { ...s, x, y, rotation } : s
    );
    physics.setDragging(id, false);
    onScrapUpdate?.(scraps);
  }

  // Handle scrap element mount - register size with physics
  function handleScrapMount(id: string, element: HTMLElement) {
    scrapElements.set(id, element);
    // Use offsetWidth/Height to get layout size, ignoring rotation transforms
    physics.setSize(id, element.offsetWidth, element.offsetHeight);
  }

  // Handle scrap removal
  function handleRemove(id: string) {
    physics.unregisterScrap(id);
    scrapElements.delete(id);
    scraps = scraps.filter(s => s.id !== id);
    onScrapRemove?.(id);
    onScrapUpdate?.(scraps);
  }

  // Add a new scrap (called from PaperTray)
  export function addScrap(scrap: Omit<ScrapData, 'zIndex'>) {
    // Ensure we don't add duplicate IDs
    if (scraps.some(s => s.id === scrap.id)) {
      console.warn(`Attempted to add duplicate scrap ID: ${scrap.id}`);
      return scraps.find(s => s.id === scrap.id) as ScrapData;
    }

    nextZIndex++;
    const newScrap: ScrapData = {
      ...scrap,
      zIndex: nextZIndex
    };
    scraps = [...scraps, newScrap];
    onScrapUpdate?.(scraps);
    
    // Register with physics
    physics.registerScrap(newScrap.id, newScrap.x, newScrap.y, 120, 100, newScrap.rotation * (Math.PI / 180));
    
    return newScrap;
  }

  // Clear all scraps - idempotent, safe to call when empty
  export function clearAll() {
    // Guard: skip if already empty
    if (scraps.length === 0 && scrapElements.size === 0) {
      return;
    }
    
    physics.clear();
    scrapElements.clear();
    registeredIdSet = new Set(); // Reset tracking set
    scraps = [];
    nextZIndex = 10;
    onScrapUpdate?.(scraps);
  }

  // Get the canvas element for coordinate calculations
  export function getCanvasElement() {
    return canvasElement;
  }

  // Expose physics controls
  export function nudgeAll() {
    physics.nudgeAll();
  }

  export function freezeAll() {
    uiState.physicsFrozen = true;
    physics.freezeAll();
  }

  export function unfreezeAll() {
    uiState.physicsFrozen = false;
    physics.setFrozen(false);
    physics.nudgeAll(0.05); // Give a tiny nudge to wake things up
  }

  export function setPhysicsEnabled(enabled: boolean) {
    physicsEnabled = enabled;
  }

  export function setWindStrength(strength: number) {
    physics.setConfig({ windStrength: strength });
  }
</script>

<div 
  bind:this={canvasElement}
  class="paper-canvas"
  aria-hidden="true"
>
  {#each scraps as scrap (scrap.id)}
    <PaperScrap
      id={scrap.id}
      variant={scrap.variant}
      tint={scrap.tint}
      text={scrap.text}
      x={scrap.x}
      y={scrap.y}
      rotation={scrap.rotation}
      zIndex={scrap.zIndex}
      decoration={scrap.decoration}
      showRules={scrap.showRules}
      vx={scrap.vx}
      vy={scrap.vy}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onMount={handleScrapMount}
      onRemove={handleRemove}
    />
  {/each}
</div>

<style>
  .paper-canvas {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 50; /* Above content, below nav (nav is z-100) */
    overflow: hidden;
  }
</style>
