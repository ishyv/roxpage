<script lang="ts">
  interface Props {
    opacity?: number;
    class?: string;
  }

  let { opacity = 0.07, class: className = "" }: Props = $props();
</script>

<div class="paper-grain-overlay {className}" style="--grain-opacity: {opacity}">
  <svg class="grain-svg" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="grain-overlay-noise" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves="4"
          stitchTiles="stitch"
          result="noise"
        />
        <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
        <feBlend in="SourceGraphic" in2="mono" mode="multiply" />
      </filter>
    </defs>
    <rect
      width="100%"
      height="100%"
      filter="url(#grain-overlay-noise)"
      fill="transparent"
    />
  </svg>
</div>

<style>
  .paper-grain-overlay {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 9999;
    opacity: var(--grain-opacity, 0.03);
    mix-blend-mode: multiply;
  }

  .grain-svg {
    width: 100%;
    height: 100%;
  }
</style>
