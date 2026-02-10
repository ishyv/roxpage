<!--
  PlannerAccents.svelte
  
  Sparse decorative accents for the planner spread:
  washi tape corners, paperclip, margin doodles.
  Rule: if it doesn't add function or feel, cut it.
-->
<script lang="ts">
  interface Props {
    timezone?: string;
    accuracyRate?: number;
    class?: string;
  }

  let {
    timezone = 'GMT+8',
    accuracyRate = 0.69,
    class: className = '',
  }: Props = $props();

  const accuracyPercent = $derived(Math.round((accuracyRate ?? 0.75) * 100));
</script>

<div class="planner-accents {className}" aria-hidden="true">
  <!-- Washi tape on top-left corner of left page -->
  <div class="washi-tape washi-top-left">
    <div class="washi-strip"></div>
  </div>

  <!-- Paperclip holding timezone mini-card on top-right -->
  <div class="paperclip-group">
    <svg class="paperclip-svg" viewBox="0 0 24 48" fill="none" stroke="var(--color-ink-muted)" stroke-width="1.2" stroke-linecap="round">
      <path d="M8 2 C4 2, 2 5, 2 8 L2 38 C2 43, 6 46, 10 46 L14 46 C18 46, 22 43, 22 38 L22 12 C22 8, 19 5, 16 5 L12 5 C9 5, 6 8, 6 12 L6 34" opacity="0.4" />
    </svg>
    <div class="tz-card font-sans">
      <span class="tz-label">{timezone}</span>
      <span class="tz-accuracy">{accuracyPercent}% accuracy</span>
    </div>
  </div>

  <!-- Tiny doodle: sparkle in right margin -->
  <svg class="doodle doodle-sparkle" viewBox="0 0 16 16" fill="none" stroke="var(--color-ink-faint)" stroke-width="0.8" stroke-linecap="round">
    <path d="M8 1 L8 5 M8 11 L8 15 M1 8 L5 8 M11 8 L15 8 M3 3 L5.5 5.5 M10.5 10.5 L13 13 M13 3 L10.5 5.5 M5.5 10.5 L3 13" opacity="0.3" />
  </svg>

  <!-- Tiny doodle: pen nib in left margin -->
  <svg class="doodle doodle-pen" viewBox="0 0 12 16" fill="none" stroke="var(--color-ink-faint)" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 1 L3 11 L6 14 L9 11 Z M4 9 L8 9" opacity="0.25" />
  </svg>

  <!-- Color swatch scribbles in bottom-right margin -->
  <div class="margin-swatches">
    <div class="swatch" style="background: var(--color-swatch-blue); opacity: 0.15;"></div>
    <div class="swatch" style="background: var(--color-swatch-purple); opacity: 0.12;"></div>
    <div class="swatch" style="background: var(--color-accent-coral); opacity: 0.1;"></div>
  </div>
</div>

<style>
  .planner-accents {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 6;
    overflow: hidden;
  }

  /* Washi tape */
  .washi-tape {
    position: absolute;
  }

  .washi-top-left {
    top: -4px;
    left: 12px;
    transform: rotate(-8deg);
  }

  .washi-strip {
    width: 56px;
    height: 16px;
    background: linear-gradient(
      135deg,
      rgba(248, 187, 217, 0.35) 0%,
      rgba(248, 187, 217, 0.25) 50%,
      rgba(248, 187, 217, 0.3) 100%
    );
    border-top: 1px dashed rgba(200, 130, 170, 0.2);
    border-bottom: 1px dashed rgba(200, 130, 170, 0.2);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  }

  /* Paperclip + timezone card */
  .paperclip-group {
    position: absolute;
    top: -8px;
    right: 24px;
    display: flex;
    align-items: flex-start;
    gap: 0;
  }

  .paperclip-svg {
    width: 18px;
    height: 36px;
    flex-shrink: 0;
    margin-right: -4px;
    margin-top: 2px;
  }

  .tz-card {
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 3px;
    padding: 4px 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .tz-label {
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--color-ink-muted);
    letter-spacing: 0.06em;
  }

  .tz-accuracy {
    font-size: 0.5rem;
    color: var(--color-ink-faint);
  }

  /* Doodles */
  .doodle {
    position: absolute;
  }

  .doodle-sparkle {
    width: 14px;
    height: 14px;
    right: 8px;
    top: 45%;
  }

  .doodle-pen {
    width: 10px;
    height: 14px;
    left: 6px;
    bottom: 18%;
  }

  /* Margin swatches */
  .margin-swatches {
    position: absolute;
    bottom: 12px;
    right: 10px;
    display: flex;
    gap: 3px;
    transform: rotate(-3deg);
  }

  .swatch {
    width: 12px;
    height: 5px;
    border-radius: 1px;
  }

  /* Hide most accents on mobile to keep it clean */
  @media (max-width: 767px) {
    .washi-tape,
    .doodle,
    .margin-swatches {
      display: none;
    }

    .paperclip-svg {
      display: none;
    }

    .paperclip-group {
      top: -6px;
      right: 8px;
    }
  }
</style>
