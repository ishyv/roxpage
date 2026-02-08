<script lang="ts">
  import { onMount } from "svelte";
  import { EFFECTS_CONFIG } from "./constants";
  import { prefersReducedMotion } from "$lib/utils/defer";

  function isTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  interface TrailPoint {
    x: number;
    y: number;
    age: number;
  }

  const config = EFFECTS_CONFIG.cursorTool;
  
  let trail = $state<TrailPoint[]>([]);
  let isActive = $state(false);
  let isEnabled = $state(false);
  let mouseX = $state(0);
  let mouseY = $state(0);
  let animationId: number;
  let lastTrailTime = 0;

  let isPaused = $state(false);

  function update() {
    if (!isEnabled || !isActive || isPaused) {
      animationId = requestAnimationFrame(update);
      return;
    }

    const now = Date.now();
    
    // Add new trail point every ~50ms
    if (now - lastTrailTime > 50 && trail.length < config.trailLength) {
      trail = [...trail, { x: mouseX, y: mouseY, age: 0 }];
      lastTrailTime = now;
    }
    
    // Age and fade trail
    trail = trail
      .map((p) => ({ ...p, age: p.age + 16 }))
      .filter((p) => p.age < config.trailFadeDuration);

    animationId = requestAnimationFrame(update);
  }

  function handleMouseMove(e: MouseEvent) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }

  function handleMouseEnter() {
    isActive = true;
    trail = [];
  }

  function handleMouseLeave() {
    isActive = false;
    trail = [];
  }

  onMount(() => {
    // Disable on touch devices and reduced motion
    if (isTouchDevice() || prefersReducedMotion()) {
      isEnabled = false;
      return;
    }
    
    isEnabled = true;
    animationId = requestAnimationFrame(update);

    // Handle visibility changes
    const handleVisibilityChange = () => {
      isPaused = document.visibilityState === 'hidden';
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Find interactive zones
    const zones = document.querySelectorAll('[data-cursor-tool]');
    zones.forEach((zone) => {
      zone.addEventListener('mouseenter', handleMouseEnter);
      zone.addEventListener('mouseleave', handleMouseLeave);
      zone.addEventListener('mousemove', handleMouseMove as EventListener);
    });

    return () => {
      cancelAnimationFrame(animationId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      zones.forEach((zone) => {
        zone.removeEventListener('mouseenter', handleMouseEnter);
        zone.removeEventListener('mouseleave', handleMouseLeave);
        zone.removeEventListener('mousemove', handleMouseMove as EventListener);
      });
    };
  });
</script>

{#if isEnabled && isActive && trail.length > 1}
  <svg class="cursor-trail" aria-hidden="true">
    <polyline
      points={trail.map((p) => `${p.x},${p.y}`).join(' ')}
      fill="none"
      stroke="var(--color-ink)"
      stroke-width={config.strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity={config.opacity * (1 - trail[0]?.age / config.trailFadeDuration)}
    />
  </svg>
{/if}

<style>
  .cursor-trail {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    pointer-events: none;
    z-index: 9999;
  }

  @media (prefers-reduced-motion: reduce) {
    .cursor-trail {
      display: none;
    }
  }
</style>
