<script lang="ts">
  import { onMount } from "svelte";
  import { EFFECTS_CONFIG } from "./constants";
  import { prefersReducedMotion } from "$lib/utils/defer";

  interface Drop {
    id: number;
    x: number;
    y: number;
    size: number;
    color: string;
    vx: number;
    vy: number;
    merging: boolean;
    scale: number;
  }

  function mixColors(colorA: string, colorB: string, ratio = 0.5): string {
    const parseHex = (hex: string) => {
      const h = hex.replace('#', '');
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16)
      };
    };
    const a = parseHex(colorA);
    const b = parseHex(colorB);
    const r = Math.round(a.r * (1 - ratio) + b.r * ratio);
    const g = Math.round(a.g * (1 - ratio) + b.g * ratio);
    const bl = Math.round(a.b * (1 - ratio) + b.b * ratio);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
  }

  const config = EFFECTS_CONFIG.paintDrops;
  
  let drops = $state<Drop[]>([]);
  let containerEl: HTMLDivElement;
  let animationId: number;
  let lastTime = 0;
  let frameInterval = 1000 / config.fps;
  let isPaused = $state(false);
  let reducedMotion = $state(false);

  function createDrop(id: number, x?: number, y?: number): Drop {
    const isRight = Math.random() > 0.5;
    return {
      id,
      x: x ?? (isRight ? 85 + Math.random() * 12 : 3 + Math.random() * 10),
      y: y ?? Math.random() * 100,
      size: config.minSize + Math.random() * (config.maxSize - config.minSize),
      color: config.colors[Math.floor(Math.random() * config.colors.length)],
      vx: (Math.random() - 0.5) * config.jitterAmount,
      vy: config.driftSpeed + Math.random() * 0.1,
      merging: false,
      scale: 1,
    };
  }

  function initDrops() {
    drops = Array.from({ length: config.count }, (_, i) => createDrop(i));
  }

  function checkMerge() {
    for (let i = 0; i < drops.length; i++) {
      for (let j = i + 1; j < drops.length; j++) {
        const a = drops[i];
        const b = drops[j];
        if (a.merging || b.merging) continue;
        
        const dx = (a.x - b.x) * (containerEl?.clientWidth || 1) / 100;
        const dy = (a.y - b.y) * (containerEl?.clientHeight || 1) / 100;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < config.mergeDistance) {
          // Merge b into a
          const newSize = Math.min(
            Math.sqrt(a.size * a.size + b.size * b.size),
            config.mergedMaxSize
          );
          
          drops[i] = {
            ...a,
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            size: newSize,
            color: mixColors(a.color, b.color, 0.5),
            scale: 1.2,
            merging: true,
          };
          
          // Replace b with a new drop at the top
          drops[j] = createDrop(b.id, undefined, -5);
          
          // Animate settle
          setTimeout(() => {
            if (drops[i]) {
              drops[i] = { ...drops[i], scale: 1, merging: false };
            }
          }, 200);
          
          return; // Only one merge per frame
        }
      }
    }
  }

  function update(timestamp: number) {
    if (isPaused || reducedMotion) {
      animationId = requestAnimationFrame(update);
      return;
    }
    
    if (timestamp - lastTime < frameInterval) {
      animationId = requestAnimationFrame(update);
      return;
    }
    lastTime = timestamp;

    drops = drops.map((drop) => {
      let newY = drop.y + drop.vy;
      let newX = drop.x + drop.vx;
      
      // Wrap around when off screen
      if (newY > 105) {
        return createDrop(drop.id, undefined, -5);
      }
      
      // Keep in margin bounds
      if (newX < 0) newX = 0;
      if (newX > 97) newX = 97;
      
      return {
        ...drop,
        x: newX,
        y: newY,
        vx: drop.vx + (Math.random() - 0.5) * 0.02,
      };
    });

    checkMerge();
    animationId = requestAnimationFrame(update);
  }

  function handleVisibilityChange() {
    isPaused = document.hidden;
  }

  onMount(() => {
    reducedMotion = prefersReducedMotion();
    
    if (reducedMotion) {
      // Static drops for reduced motion
      initDrops();
      return;
    }
    
    initDrops();
    animationId = requestAnimationFrame(update);
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    
    return () => {
      cancelAnimationFrame(animationId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  });
</script>

<div bind:this={containerEl} class="paint-drops" aria-hidden="true">
  {#each drops as drop (drop.id)}
    <div
      class="drop"
      class:merging={drop.merging}
      style="
        left: {drop.x}%;
        top: {drop.y}%;
        width: {drop.size}px;
        height: {drop.size}px;
        background: {drop.color};
        opacity: {config.opacity};
        transform: scale({drop.scale});
      "
    ></div>
  {/each}
</div>

<style>
  .paint-drops {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    overflow: hidden;
  }

  .drop {
    position: absolute;
    border-radius: 9999px;
    filter: blur(8px);
    transition: transform 0.2s ease-out;
    will-change: transform, left, top;
  }

  .drop.merging {
    transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  @media (max-width: 768px) {
    .paint-drops {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .drop {
      transition: none !important;
    }
  }
</style>
