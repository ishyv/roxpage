<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';

  interface Props {
    primary: string;
    gloss: string;
    className?: string;
    glossClass?: string;
    mode?: 'hover' | 'toggle';
  }

  let { primary, gloss, className = '', glossClass = '', mode = 'hover' }: Props = $props();

  const maxLen = $derived(Math.max(primary?.length || 0, gloss?.length || 0));
  const indices = $derived(Array.from({ length: maxLen }, (_, i) => i));

  let active = $state(false);
  let prefersReduced = $state(false);
  let mediaQuery: MediaQueryList | null = null;
  let motionListener: ((event: MediaQueryListEvent) => void) | null = null;

  const ariaLabel = $derived(`${primary}, meaning ${gloss}`);

  function handleEnter() {
    if (mode === 'hover') active = true;
  }

  function handleLeave() {
    if (mode === 'hover') active = false;
  }

  function handleToggle() {
    if (mode === 'toggle') active = !active;
  }

  onMount(() => {
    if (!browser || typeof window.matchMedia !== 'function') return;
    mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReduced = mediaQuery.matches;
    motionListener = (event) => {
      prefersReduced = event.matches;
    };
    mediaQuery.addEventListener('change', motionListener);
  });

  onDestroy(() => {
    if (mediaQuery && motionListener) {
      mediaQuery.removeEventListener('change', motionListener);
    }
  });

  function charAt(str: string, i: number) {
    return str?.[i] ?? ' ';
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span
  class={`gloss-label ${className}`.trim()}
  data-active={active}
  data-reduce={prefersReduced}
  style={`--max-chars:${maxLen};`}
  role={mode === 'toggle' ? 'button' : 'img'}
  tabindex={mode === 'toggle' ? 0 : -1}
  aria-label={ariaLabel}
  onmouseenter={handleEnter}
  onmouseleave={handleLeave}
  onfocus={handleEnter}
  onblur={handleLeave}
  onclick={mode === 'toggle' ? handleToggle : undefined}
  onkeydown={mode === 'toggle' ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggle(); } } : undefined}
>
  <span class="sr-only">{ariaLabel}</span>
  <span class="rows" aria-hidden="true">
    <span class="char-row primary">
      {#each indices as i}
        <span class="char" style={`transition-delay: ${prefersReduced ? 0 : i * 18}ms`}>
          {charAt(primary, i)}
        </span>
      {/each}
    </span>
    <span class={`char-row gloss ${glossClass}`.trim()}>
      {#each indices as i}
        <span class="char" style={`transition-delay: ${prefersReduced ? 0 : i * 18}ms`}>
          {charAt(gloss, i)}
        </span>
      {/each}
    </span>
  </span>
  <span class="inline-gloss" aria-hidden="true">{gloss}</span>
</span>

<style>
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .gloss-label {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-width: calc(var(--max-chars) * 0.7ch);
    min-height: 1.2em;
    color: var(--color-ink);
    cursor: help;
    line-height: 1.1;
    padding-inline: 0.05em;
  }

  .gloss-label:focus-visible {
    outline: 1px solid var(--color-border);
    outline-offset: 2px;
  }

  .rows {
    position: relative;
    display: inline-grid;
  }

  .char-row {
    display: inline-flex;
    gap: 0.02em;
    white-space: pre;
    transition: opacity 160ms ease;
    grid-area: 1 / 1;
  }

  .char-row.primary {
    opacity: 1;
  }

  .char-row.gloss {
    opacity: 0;
    color: var(--color-ink-muted);
  }

  .char {
    display: inline-block;
    transform: translateY(0);
    transition: transform 220ms ease, opacity 220ms ease, color 220ms ease;
  }

  .gloss-label[data-active="true"] .char-row.primary {
    opacity: 0;
  }

  .gloss-label[data-active="true"] .char-row.gloss {
    opacity: 1;
    color: var(--color-ink);
  }

  .gloss-label[data-active="true"] .char-row.gloss .char {
    transform: translateY(-6%);
  }

  .gloss-label[data-reduce="true"] .char {
    transition-delay: 0ms !important;
    transform: none !important;
  }

  .inline-gloss {
    display: none;
    font-size: 0.8em;
    color: var(--color-text-muted);
    margin-left: 0.35em;
  }

  @media (hover: none), (pointer: coarse) {
    .gloss-label {
      cursor: default;
    }
    .rows {
      display: none;
    }
    .inline-gloss {
      display: inline;
    }
  }
</style>
