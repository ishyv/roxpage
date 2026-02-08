<script lang="ts">
  import { onMount } from 'svelte';
  import interact from 'interactjs';
  import PaperCanvas from './PaperCanvas.svelte';
  import { uiState } from '../comp/rox-page/ui-state.svelte';
  import { toast } from '../comp/ui/Toast.svelte';
  import type { ScrapData, ShapeVariant, TintPreset, DecorationType, ScrapTemplate } from './paper-types';

  const SCRAP_TEMPLATES: ScrapTemplate[] = [
    { id: 'tpl-1', variant: 'torn_top', tint: 'paper', decoration: 'tape', showRules: true, label: 'Notebook' },
    { id: 'tpl-2', variant: 'torn_side', tint: 'yellow', decoration: 'none', showRules: false, label: 'Sticky' },
    { id: 'tpl-3', variant: 'ripped_corner', tint: 'pink', decoration: 'tape', showRules: false, label: 'Memo' },
    { id: 'tpl-4', variant: 'crumple_fold', tint: 'warm', decoration: 'crease', showRules: false, label: 'Crumpled' },
    { id: 'tpl-5', variant: 'notebook_rip', tint: 'paper', decoration: 'none', showRules: true, label: 'Binder' },
    { id: 'tpl-6', variant: 'angled_cut', tint: 'blue', decoration: 'paperclip', showRules: false, label: 'Note' },
    { id: 'tpl-7', variant: 'wavy_edge', tint: 'green', decoration: 'none', showRules: false, label: 'Wavy' },
    { id: 'tpl-8', variant: 'double_tear', tint: 'orange', decoration: 'tape', showRules: false, label: 'Torn' },
  ];

  // Clip paths for thumbnail previews (simplified versions)
  const THUMBNAIL_CLIPS: Record<ShapeVariant, string> = {
    torn_top: 'polygon(0% 10%, 15% 0%, 35% 8%, 55% 0%, 75% 6%, 100% 2%, 100% 100%, 0% 100%)',
    torn_side: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 5% 85%, 0% 70%, 8% 55%, 0% 40%, 5% 25%, 0% 10%)',
    ripped_corner: 'polygon(0% 0%, 80% 0%, 100% 20%, 100% 100%, 0% 100%)',
    crumple_fold: 'polygon(5% 0%, 95% 0%, 100% 5%, 100% 95%, 95% 100%, 5% 100%, 0% 95%, 0% 5%)',
    notebook_rip: 'polygon(12% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 10%)',
    angled_cut: 'polygon(0% 0%, 100% 0%, 100% 85%, 85% 100%, 0% 100%)',
    wavy_edge: 'polygon(0% 0%, 100% 0%, 100% 100%, 85% 95%, 70% 100%, 55% 95%, 40% 100%, 25% 95%, 10% 100%, 0% 95%)',
    double_tear: 'polygon(0% 8%, 20% 0%, 50% 6%, 80% 0%, 100% 5%, 100% 92%, 80% 100%, 50% 94%, 20% 100%, 0% 95%)'
  };

  // Tint colors for thumbnails
  const TINT_COLORS: Record<TintPreset, string> = {
    paper: '#FDFCFA',
    yellow: '#FFF59D',
    pink: '#F8BBD9',
    blue: '#B3E5FC',
    green: '#C8E6C9',
    orange: '#FFCC80',
    warm: '#FAF8F5'
  };

  // Rotation presets for new scraps
  const ROTATION_PRESETS = [-4, -2, -1, 0, 1, 2, 3, 4];

  // LocalStorage key
  const STORAGE_KEY = 'paper_scraps:v1';

  // Props
  interface Props {
    isExpanded?: boolean;
    class?: string;
  }

  let { 
    isExpanded = $bindable(false),
    class: className = '' 
  }: Props = $props();

  // State
  let isDesktop = $state(false);
  let trayElement = $state<HTMLElement>();
  let canvasRef = $state<PaperCanvas>();
  let scraps = $state<ScrapData[]>([]);
  let prefersReducedMotion = $state(false);
  let scrapCounter = $state(0);
  let saveTimeout: ReturnType<typeof setTimeout> | null = null;
  let activeDragTemplate: ScrapTemplate | null = null;
  let ghostElement: HTMLElement | null = null;

  // Physics state
  const PHYSICS_STORAGE_KEY = 'paper_physics:v1';

  // NOTE: Clear trigger is handled by PaperCanvas directly to avoid race conditions
  // We only need to listen for feedback purposes
  let lastClearTrigger = $state(uiState.clearScrapsTrigger);
  $effect(() => {
    const currentTrigger = uiState.clearScrapsTrigger;
    if (currentTrigger > lastClearTrigger && scraps.length > 0) {
      // Show toast feedback (actual clearing is done by PaperCanvas)
      toast.success('Scraps cleared', { duration: 2000 });
    }
    lastClearTrigger = currentTrigger;
  });

  // Track freeze state changes for feedback
  let lastFrozenState = $state(uiState.physicsFrozen);
  $effect(() => {
    const frozen = uiState.physicsFrozen;
    if (frozen !== lastFrozenState) {
      if (frozen) {
        handleFreeze();
        toast.info('Physics frozen', { duration: 1500 });
      } else {
        canvasRef?.unfreezeAll?.();
        toast.info('Physics unfrozen', { duration: 1500 });
      }
      lastFrozenState = frozen;
    }
  });

  // Load physics settings
  function loadPhysicsSettings() {
    try {
      const stored = localStorage.getItem(PHYSICS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        uiState.physicsEnabled = parsed.enabled ?? false;
        uiState.windStrength = parsed.windStrength ?? 0.4;
      }
    } catch (e) {
      console.warn('Failed to load physics settings:', e);
    }
  }

  // Save physics settings
  function savePhysicsSettings() {
    try {
      localStorage.setItem(PHYSICS_STORAGE_KEY, JSON.stringify({
        enabled: uiState.physicsEnabled,
        windStrength: uiState.windStrength
      }));
    } catch (e) {
      console.warn('Failed to save physics settings:', e);
    }
  }

  // Physics controls
  function handleTogglePhysics() {
    uiState.physicsEnabled = !uiState.physicsEnabled;
    savePhysicsSettings();
  }

  function handleWindStrengthChange(e: Event) {
    const target = e.target as HTMLInputElement;
    uiState.windStrength = parseFloat(target.value);
    canvasRef?.setWindStrength(uiState.windStrength);
    savePhysicsSettings();
  }

  function handleNudge() {
    canvasRef?.nudgeAll();
  }

  function handleFreeze() {
    canvasRef?.freezeAll();
  }

  function clearAllScraps() {
    scraps = [];
    saveScraps([]);
    if (canvasRef) canvasRef.clearAll();
  }

  // Load persisted scraps
  function loadScraps(): ScrapData[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Filter out any duplicates that might have been saved due to the bug
          const uniqueScraps: ScrapData[] = [];
          const seenIds = new Set<string>();
          
          for (const scrap of parsed) {
            if (scrap && scrap.id && !seenIds.has(scrap.id)) {
              uniqueScraps.push(scrap);
              seenIds.add(scrap.id);
            }
          }
          
          scrapCounter = uniqueScraps.length;
          return uniqueScraps;
        }
      }
    } catch (e) {
      console.warn('Failed to load paper scraps:', e);
    }
    return [];
  }

  // Save scraps (debounced)
  function saveScraps(data: ScrapData[]) {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.warn('Failed to save paper scraps:', e);
      }
    }, 500);
  }

  // Handle scrap update from canvas
  function handleScrapUpdate(newScraps: ScrapData[]) {
    scraps = newScraps;
    saveScraps(newScraps);
  }

  // Clear all scraps (triggered by tray's own clear button)
  function handleClearScraps() {
    if (scraps.length === 0) {
      toast.info('No scraps to clear', { duration: 1500 });
      return;
    }
    if (canvasRef) {
      canvasRef.clearAll();
    }
    scraps = [];
    scrapCounter = 0;
    localStorage.removeItem(STORAGE_KEY);
    toast.success('Scraps cleared', { duration: 2000 });
  }

  // Generate unique ID
  function generateId(): string {
    scrapCounter++;
    return `scrap-${Date.now()}-${scrapCounter}`;
  }

  // Get random rotation
  function getRandomRotation(): number {
    return ROTATION_PRESETS[Math.floor(Math.random() * ROTATION_PRESETS.length)];
  }

  // Handle mobile scrap creation (tap instead of drag)
  function handleMobileScrapCreate(template: ScrapTemplate) {
    if (!canvasRef) return;
    
    // Create new scrap at center of screen with slight randomness
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    const offset = 20;
    
    const newScrap: Omit<ScrapData, 'zIndex'> = {
      id: generateId(),
      variant: template.variant,
      tint: template.tint,
      text: '',
      x: centerX - 60 + (Math.random() * offset - offset/2),
      y: centerY - 50 + (Math.random() * offset - offset/2),
      rotation: getRandomRotation(),
      decoration: template.decoration,
      showRules: template.showRules
    };
    
    canvasRef.addScrap(newScrap);
    saveScraps(scraps);
  }

  // Create ghost element for dragging from tray
  function createGhost(template: ScrapTemplate, x: number, y: number): HTMLElement {
    const ghost = document.createElement('div');
    ghost.className = 'paper-ghost';
    ghost.style.cssText = `
      position: fixed;
      left: ${x - 60}px;
      top: ${y - 50}px;
      width: 120px;
      height: 100px;
      background: ${TINT_COLORS[template.tint]};
      clip-path: ${THUMBNAIL_CLIPS[template.variant]};
      box-shadow: 2px 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 9999;
      pointer-events: none;
      transform: rotate(${getRandomRotation()}deg);
      opacity: 0.9;
      transition: transform 0.1s ease;
    `;
    document.body.appendChild(ghost);
    return ghost;
  }

  // Setup drag from tray items
  function setupTrayDrag() {
    const trayItems = trayElement?.querySelectorAll('.tray-item');
    if (!trayItems) return;

    trayItems.forEach((item, index) => {
      const template = SCRAP_TEMPLATES[index];
      
      interact(item as HTMLElement).draggable({
        inertia: false,
        autoScroll: false,
        listeners: {
          start: (event) => {
            activeDragTemplate = template;
            const rect = (event.target as HTMLElement).getBoundingClientRect();
            ghostElement = createGhost(template, rect.left + rect.width / 2, rect.top + rect.height / 2);
          },
          move: (event) => {
            if (ghostElement) {
              const currentX = parseFloat(ghostElement.style.left) || 0;
              const currentY = parseFloat(ghostElement.style.top) || 0;
              ghostElement.style.left = `${currentX + event.dx}px`;
              ghostElement.style.top = `${currentY + event.dy}px`;
            }
          },
          end: (event) => {
            if (ghostElement && activeDragTemplate && canvasRef) {
              const ghostRect = ghostElement.getBoundingClientRect();
              
              // Create new scrap at drop position
              const newScrap: Omit<ScrapData, 'zIndex'> = {
                id: generateId(),
                variant: activeDragTemplate.variant,
                tint: activeDragTemplate.tint,
                text: '',
                x: ghostRect.left,
                y: ghostRect.top,
                rotation: getRandomRotation(),
                decoration: activeDragTemplate.decoration,
                showRules: activeDragTemplate.showRules
              };
              
              canvasRef.addScrap(newScrap);
              // The bind:scraps in PaperCanvas handles updating the local scraps state
              saveScraps(scraps);
            }
            
            // Cleanup ghost
            if (ghostElement) {
              ghostElement.remove();
              ghostElement = null;
            }
            activeDragTemplate = null;
          }
        }
      });
    });
  }

  onMount(() => {
    // Check desktop media query
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    isDesktop = mediaQuery.matches;
    
    const handleChange = (e: MediaQueryListEvent) => {
      isDesktop = e.matches;
    };
    mediaQuery.addEventListener('change', handleChange);

    // Check reduced motion
    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Load persisted scraps
    scraps = loadScraps();

    // Load physics settings (only enable if not reduced motion)
    loadPhysicsSettings();
    if (prefersReducedMotion) {
      uiState.physicsEnabled = false;
    }

    // Setup tray drag after a tick to ensure DOM is ready
    setTimeout(setupTrayDrag, 100);

    // Set initial wind strength after canvas mounts
    setTimeout(() => {
      canvasRef?.setWindStrength(uiState.windStrength);
    }, 200);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      if (saveTimeout) clearTimeout(saveTimeout);
    };
  });
</script>

<!-- Paper Canvas (manages placed scraps) -->
<PaperCanvas 
  bind:this={canvasRef}
  bind:scraps={scraps}
  physicsEnabled={uiState.physicsEnabled}
  onScrapUpdate={handleScrapUpdate}
/>

<!-- Paper Tray Sidebar/Bottom-Sheet -->
<aside
  bind:this={trayElement}
  class="paper-tray {className}"
  class:expanded={isExpanded}
  class:reduced-motion={prefersReducedMotion}
  class:avoid-nav={uiState.isQuickNavVisible}
  aria-label="Paper scrap tray"
>
  <!-- Tray content -->
  <div class="tray-content">
    <div class="tray-header">
      <span class="tray-title font-serif">Scraps</span>
      {#if scraps.length > 0}
        <button 
          class="clear-btn"
          onclick={clearAllScraps}
          aria-label="Clear all scraps"
        >
          Clear
        </button>
      {/if}
      <!-- Mobile close button -->
      <button 
        class="mobile-close-btn"
        onclick={() => isExpanded = false}
        aria-label="Close tray"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none">
          <path d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>

    <div class="tray-items">
      {#each SCRAP_TEMPLATES as template (template.id)}
        <div 
          class="tray-item"
          data-template-id={template.id}
          role="button"
          tabindex="0"
          aria-label="{isDesktop ? 'Drag' : 'Tap'} to create {template.label} scrap"
          onclick={() => {!isDesktop && handleMobileScrapCreate(template)}}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); !isDesktop && handleMobileScrapCreate(template); } }}
        >
          <div 
            class="item-preview"
            style="
              --clip: {THUMBNAIL_CLIPS[template.variant]};
              --tint: {TINT_COLORS[template.tint]};
            "
          >
            {#if template.showRules}
              <div class="mini-rules"></div>
            {/if}
            {#if template.decoration === 'tape'}
              <div class="mini-tape"></div>
            {/if}
          </div>
          <span class="item-label">{template.label}</span>
        </div>
      {/each}

      </div>

      <!-- Physics Controls -->
      {#if !prefersReducedMotion}
        <div class="physics-section">
          <div class="physics-header">
            <span class="physics-title font-sans">Physics</span>
          </div>
          
          <div class="physics-controls">
            <!-- Floating toggle -->
            <label class="physics-toggle">
              <input 
                type="checkbox" 
                checked={uiState.physicsEnabled}
                onchange={handleTogglePhysics}
              />
              <span class="toggle-label">Floating</span>
            </label>

            <!-- Wind strength slider (only when enabled) -->
            {#if uiState.physicsEnabled}
              <div class="wind-control">
                <span class="wind-label">Wind</span>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  value={uiState.windStrength}
                  oninput={handleWindStrengthChange}
                  class="wind-slider"
                />
              </div>

              <div class="physics-buttons">
                <button class="physics-btn" onclick={handleNudge} aria-label="Nudge all scraps">
                  Nudge
                </button>
                <button class="physics-btn" onclick={handleFreeze} aria-label="Freeze all scraps">
                  Freeze
                </button>
              </div>
            {/if}
          </div>
        </div>
      {/if}

      <div class="tray-footer">
      <span class="scrap-count">{scraps.length} placed</span>
    </div>
  </div>
</aside>

<style>
  .paper-tray {
    position: fixed;
    right: 0;
    top: 50%;
    transform: translateY(-50%) translateX(0);
    z-index: 60; /* Above canvas (50), below nav (100) */
    display: flex;
    align-items: center;
    pointer-events: auto;
    transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  /* DETACH & AVOID NAV Animation */
  .paper-tray.avoid-nav {
    transform: translateY(-50%) translateX(-120px) rotate(-1deg);
  }

  .paper-tray.avoid-nav .tray-content {
    box-shadow: -8px 0 24px rgba(0, 0, 0, 0.12);
    border-right: 1px solid var(--color-border);
    border-radius: 8px; /* Fully rounded when detached */
  }

  .paper-tray.reduced-motion {
    transition: none !important;
  }

  /* Tray content */
  .tray-content {
    width: 0;
    height: auto;
    max-height: 85vh;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-right: none;
    border-radius: 8px 0 0 8px;
    overflow: hidden;
    transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1), height 0.35s cubic-bezier(0.4, 0, 0.2, 1), transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: -4px 0 16px rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
  }

  .paper-tray.expanded .tray-content {
    width: 140px;
  }

  @media (max-width: 1023px) {
    .paper-tray {
      top: auto;
      bottom: 0;
      left: 0;
      right: 0;
      transform: translateY(100%);
      flex-direction: column;
      height: auto;
      width: 100vw;
    }

    .paper-tray.expanded {
      transform: translateY(0);
    }

    .tray-content {
      width: 100% !important;
      height: 0;
      border-radius: 16px 16px 0 0;
      border-right: 1px solid var(--color-border);
      border-bottom: none;
    }

    .paper-tray.expanded .tray-content {
      height: 420px;
      padding-bottom: env(safe-area-inset-bottom);
    }

    .tray-items {
      grid-template-columns: repeat(4, 1fr);
      padding: 1rem;
    }
  }

  .paper-tray.reduced-motion .tray-content {
    transition: none;
  }

  /* Header */
  .tray-header {
    padding: 0.75rem;
    border-bottom: 1px solid var(--color-border-soft);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .tray-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--color-ink);
    white-space: nowrap;
  }

  .clear-btn {
    font-size: 0.65rem;
    padding: 2px 6px;
    background: var(--color-paper-edge);
    border: 1px solid var(--color-border);
    border-radius: 3px;
    color: var(--color-ink-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .clear-btn:hover {
    background: var(--color-error);
    color: white;
    border-color: var(--color-error);
  }

  .mobile-close-btn {
    display: none;
    padding: 0.25rem;
    background: transparent;
    border: none;
    color: var(--color-ink-muted);
    cursor: pointer;
  }

  @media (max-width: 1023px) {
    .mobile-close-btn {
      display: block;
    }
  }

  /* Items grid */
  .tray-items {
    flex: 1;
    overflow-y: auto;
    padding: 0.5rem;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
  }

  .tray-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 6px;
    background: var(--color-paper-warm);
    border: 1px solid var(--color-border-soft);
    border-radius: 4px;
    cursor: grab;
    touch-action: none;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }

  .tray-item:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
  }

  .tray-item:active {
    cursor: grabbing;
  }

  .tray-item:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .item-preview {
    width: 48px;
    height: 40px;
    background: var(--tint);
    clip-path: var(--clip);
    box-shadow: 1px 1px 3px rgba(0, 0, 0, 0.1);
    position: relative;
  }

  .mini-rules {
    position: absolute;
    inset: 4px;
    background-image:
      repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 5px,
        rgba(184, 212, 232, 0.4) 5px,
        rgba(184, 212, 232, 0.4) 6px
      );
    pointer-events: none;
  }

  .mini-tape {
    position: absolute;
    top: -2px;
    left: 50%;
    transform: translateX(-50%) rotate(-2deg);
    width: 16px;
    height: 5px;
    background: rgba(255, 255, 255, 0.7);
    border: 1px solid rgba(0, 0, 0, 0.05);
  }

  .item-label {
    font-size: 0.6rem;
    color: var(--color-ink-muted);
    text-align: center;
    white-space: nowrap;
  }

  /* Footer */
  .tray-footer {
    padding: 0.5rem;
    border-top: 1px solid var(--color-border-soft);
    text-align: center;
  }

  .scrap-count {
    font-size: 0.625rem;
    color: var(--color-ink-faint);
  }

  /* Physics Section */
  .physics-section {
    padding: 0.75rem 0.5rem;
    background: var(--color-paper-warm);
    border-top: 1px solid var(--color-border-soft);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .physics-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .physics-title {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-ink-faint);
  }

  .physics-controls {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .physics-toggle {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    font-size: 0.75rem;
    color: var(--color-ink-muted);
  }

  .physics-toggle input {
    width: 14px;
    height: 14px;
    cursor: pointer;
  }

  .wind-control {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .wind-label {
    font-size: 0.65rem;
    color: var(--color-ink-faint);
  }

  .wind-slider {
    width: 100%;
    height: 4px;
    background: var(--color-paper-edge);
    border-radius: 2px;
    outline: none;
    accent-color: var(--color-accent-lavender);
    cursor: pointer;
  }

  .physics-buttons {
    display: flex;
    gap: 0.25rem;
  }

  .physics-btn {
    flex: 1;
    font-size: 0.65rem;
    padding: 4px;
    background: var(--color-paper);
    border: 1px solid var(--color-border-soft);
    border-radius: 3px;
    color: var(--color-ink-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .physics-btn:hover {
    background: var(--color-paper-edge);
    color: var(--color-ink);
    border-color: var(--color-border);
  }

  .physics-btn:active {
    background: var(--color-paper-warm);
  }

  /* Removed hiding property to support mobile tray */
</style>
