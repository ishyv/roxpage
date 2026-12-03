<script lang="ts">
  import { goto } from '$app/navigation';
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    sectionId: string;
    viewTransitionName?: string;
    description?: string;
    subtitle?: string;
    children: Snippet;
    class?: string;
  }

  let {
    title, sectionId, viewTransitionName, description = '', subtitle = '',
    children, class: className = ''
  }: Props = $props();

  function returnHome(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void goto('/', { state: { restoreScroll: true } });
  }
</script>

<svelte:head>
  <title>{title} | Rox</title>
  {#if description}<meta name="description" content={description} />{/if}
</svelte:head>

<div class="section-page {className}">
  <header class="folio-heading">
    <div class="folio-inner">
      <nav aria-label="Page navigation">
        <a href="/" onclick={returnHome} data-sveltekit-preload-code="hover"><span aria-hidden="true">←</span> Back to home</a>
      </nav>
      <h1>{title}<span aria-hidden="true">.</span></h1>
      {#if subtitle}<p>{subtitle}</p>{/if}
    </div>
  </header>
  <main id={sectionId} class="folio-inner page-content" style:view-transition-name={viewTransitionName}>
    {@render children()}
  </main>
</div>

<style>
  .section-page {
    --folio-ink: #151c30;
    --folio-paper: #f0e8d8;
    --folio-rule: #564b4947;
    min-height: 100svh;
    position: relative;
    background: var(--folio-paper);
    color: var(--folio-ink);
    font-family: var(--font-family-sans, system-ui, sans-serif);
  }
  .folio-heading { background: var(--folio-ink); color: var(--folio-paper); }
  .folio-inner { width: min(100% - clamp(2.5rem, 14vw, 17.5rem), 76rem); margin-inline: auto; }
  .folio-heading .folio-inner { padding-block: clamp(1.25rem, 3vw, 2.75rem) clamp(2.1rem, 4.6vw, 4rem); }
  nav a {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 44px;
    color: inherit;
    text-underline-offset: 0.24em;
    text-shadow: none;
    background-image: none;
  }
  nav a:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
  h1 { margin: 0.12em 0; color: inherit; font: 400 clamp(4.1rem, 9vw, 8rem)/0.91 ETBook, Georgia, serif; letter-spacing: -0.065em; }
  h1 span { color: #92acce; }
  p { margin: 0; color: #c8bdac; width: auto; line-height: 1.5; font-size: 1rem; }
  .page-content { position: relative; padding-block: clamp(1.8rem, 5vw, 4.5rem) 5rem; }
</style>
