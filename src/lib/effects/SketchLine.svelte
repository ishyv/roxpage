<script lang="ts">
  import { onMount } from "svelte";
  import { EFFECTS_CONFIG } from "./constants";
  import { prefersReducedMotion } from "$lib/utils/defer";

  type Mode = "underline" | "divider" | "corner";

  interface Props {
    mode?: Mode;
    color?: string;
    width?: number;
    delay?: number;
    trigger?: "reveal" | "hover" | "immediate";
    class?: string;
  }

  let {
    mode = "underline",
    color = "var(--color-ink)",
    width = 100,
    delay = 0,
    trigger = "reveal",
    class: className = "",
  }: Props = $props();

  const config = EFFECTS_CONFIG.sketchLine;
  
  let pathEl: SVGPathElement;
  let isVisible = $state(false);
  let isAnimated = $state(false);
  let reducedMotion = $state(false);

  // Generate path based on mode
  function getPath(): string {
    const wobble = config.wobbleAmount;
    
    if (mode === "underline") {
      // Wavy underline
      return `M 0 ${wobble} Q ${width * 0.25} ${-wobble} ${width * 0.5} ${wobble} T ${width} ${-wobble}`;
    } else if (mode === "divider") {
      // Short centered divider with wobble
      const start = width * 0.3;
      const end = width * 0.7;
      return `M ${start} ${wobble} Q ${width * 0.5} ${-wobble * 1.5} ${end} ${wobble}`;
    } else if (mode === "corner") {
      // Corner flourish (top-right style)
      return `M 0 12 Q 4 8 8 4 T 16 0`;
    }
    return "";
  }

  function getDuration(): number {
    if (mode === "underline") return config.underlineDuration;
    if (mode === "divider") return config.dividerDuration;
    return config.cornerDuration;
  }

  function getViewBox(): string {
    if (mode === "corner") return "0 -2 20 16";
    return `0 -${config.wobbleAmount + 2} ${width} ${config.wobbleAmount * 2 + 4}`;
  }

  function animate() {
    if (!pathEl || reducedMotion || isAnimated) return;
    
    const length = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${length}`;
    pathEl.style.strokeDashoffset = `${length}`;
    
    // Force reflow
    pathEl.getBoundingClientRect();
    
    pathEl.style.transition = `stroke-dashoffset ${getDuration()}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    pathEl.style.strokeDashoffset = "0";
    isAnimated = true;
  }

  onMount(() => {
    reducedMotion = prefersReducedMotion();
    
    if (trigger === "immediate" || !pathEl) {
      setTimeout(animate, delay);
      return;
    }
    
    if (trigger === "reveal") {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setTimeout(animate, delay);
            observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      
      const target = pathEl.closest('h1, h2, h3, span') || pathEl.parentElement;
      if (target) {
        observer.observe(target);
      }
      
      return () => observer.disconnect();
    }
  });

  function handleMouseEnter() {
    if (trigger === "hover" && !isAnimated) {
      animate();
    }
  }
</script>

<svg
  class="sketch-line {mode} {className}"
  viewBox={getViewBox()}
  preserveAspectRatio="none"
  aria-hidden="true"
  onmouseenter={handleMouseEnter}
>
  <path
    bind:this={pathEl}
    d={getPath()}
    fill="none"
    stroke={color}
    stroke-width={config.strokeWidth}
    stroke-linecap="round"
    stroke-linejoin="round"
    opacity={reducedMotion ? config.strokeOpacity : (isAnimated ? config.strokeOpacity : 0)}
  />
</svg>

<style>
  .sketch-line {
    pointer-events: none;
    overflow: visible;
  }

  .sketch-line.underline {
    position: absolute;
    bottom: -8px;
    left: 0;
    width: 100%;
    height: 12px;
  }

  .sketch-line.divider {
    width: 100%;
    height: 6px;
    display: block;
  }

  .sketch-line.corner {
    width: 20px;
    height: 16px;
    position: absolute;
  }

  @media (prefers-reduced-motion: reduce) {
    .sketch-line path {
      stroke-dasharray: none !important;
      stroke-dashoffset: 0 !important;
      transition: none !important;
    }
  }
</style>
