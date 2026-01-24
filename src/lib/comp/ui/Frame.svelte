<script lang="ts">
  /**
   * Frame – A reusable paper/card frame component that matches the site aesthetic.
   * Use this to wrap content like embeds, images, or other media.
   */
  export type FrameVariant = "paper" | "card" | "inset" | "elevated";

  interface Props {
    variant?: FrameVariant;
    aspectRatio?: string;
    class?: string;
    children?: any;
  }

  let {
    variant = "paper",
    aspectRatio = "",
    class: className = "",
    children
  }: Props = $props();
</script>

<div 
  class="frame frame--{variant} {className}"
  style:aspect-ratio={aspectRatio || undefined}
>
  <div class="frame__content">
    {@render children?.()}
  </div>
  <div class="frame__texture" aria-hidden="true"></div>
</div>

<style>
  .frame {
    position: relative;
    width: 100%;
    height: 100%;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-card, 6px);
    overflow: hidden;
    box-sizing: border-box;
  }

  /* Variants */
  .frame--paper {
    background: var(--color-paper);
    box-shadow: var(--shadow-page, 0 1px 3px rgba(0, 0, 0, 0.06));
  }

  .frame--card {
    background: var(--color-paper);
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.08),
      0 4px 12px rgba(0, 0, 0, 0.04);
    border: 1px solid rgba(0, 0, 0, 0.08);
  }

  .frame--inset {
    background: var(--color-paper-dark, #f4f0e8);
    box-shadow:
      inset 0 1px 3px rgba(0, 0, 0, 0.06),
      inset 0 0 0 1px rgba(0, 0, 0, 0.02);
    border-color: var(--color-border);
  }

  .frame--elevated {
    background: var(--color-paper);
    box-shadow:
      0 2px 4px rgba(0, 0, 0, 0.06),
      0 8px 24px rgba(0, 0, 0, 0.08),
      0 0 0 1px rgba(0, 0, 0, 0.04);
    border: none;
  }

  .frame__content {
    position: relative;
    width: 100%;
    height: 100%;
    z-index: 1;
    display: flex;
    align-items: stretch;
    justify-content: stretch;
  }

  .frame__content > :global(*) {
    width: 100%;
    height: 100%;
  }

  /* Subtle paper texture overlay */
  .frame__texture {
    position: absolute;
    inset: 0;
    opacity: 0.025;
    pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E");
    z-index: 2;
    mix-blend-mode: multiply;
  }

  /* Mobile adjustments */
  @media (max-width: 768px) {
    .frame {
      border-radius: var(--radius-card-sm, 4px);
    }
  }
</style>
