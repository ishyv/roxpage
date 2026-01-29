<!--
  SectionPageLayout.svelte
  
  A shared layout wrapper for all dedicated section pages.
  Provides consistent styling, view transitions, navigation, and a back-to-home link.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import type { Snippet } from 'svelte';
  
  // Assets - reuse from main page
  import PaperGrainOverlay from '$lib/comp/rox-page/assets/PaperGrainOverlay.svelte';
  import BackgroundAtmosphere from '$lib/comp/rox-page/assets/BackgroundAtmosphere.svelte';
  
  // Decor
  import BrushCursor from '$lib/decor/BrushCursor.svelte';
  import LightSweep from '$lib/decor/LightSweep.svelte';
  
  interface Props {
    /** Page title for <title> and heading */
    title: string;
    /** Section ID for view transitions (e.g., 'about', 'gallery') */
    sectionId: string;
    /** View transition name for shared element */
    viewTransitionName: string;
    /** Optional meta description */
    description?: string;
    /** Main content slot */
    children: Snippet;
    /** Optional class for main container */
    class?: string;
  }
  
  let { 
    title, 
    sectionId, 
    viewTransitionName: transitionName,
    description = '',
    children,
    class: className = ''
  }: Props = $props();
  
  function handleBackToHome() {
    // Navigate with scroll restore flag
    goto('/', { state: { restoreScroll: true } });
  }
</script>

<svelte:head>
  <title>{title} | Rox</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
</svelte:head>

<div class="section-page {className}">
  <BackgroundAtmosphere />
  <LightSweep intensity="medium" warmth="warm" durationMs={14000} />
  <PaperGrainOverlay opacity={0.25} />
  
  <!-- Back navigation -->
  <nav class="page-nav" aria-label="Page navigation">
    <button 
      type="button"
      class="back-link font-sans"
      onclick={handleBackToHome}
      data-sveltekit-preload-code="hover"
    >
      <svg class="back-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7"/>
      </svg>
      <span>Back to Home</span>
    </button>
  </nav>
  
  <main 
    id={sectionId}
    class="page-content"
    style="view-transition-name: {transitionName}"
  >
    {@render children()}
  </main>
</div>

<style>
  .section-page {
    min-height: 100svh;
    background: var(--color-paper);
    font-family: var(--font-family-sans);
    color: var(--color-text);
    position: relative;
  }
  
  @supports not (min-height: 100svh) {
    .section-page {
      min-height: 100vh;
    }
  }
  
  .page-nav {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--color-paper-warm);
    background: color-mix(in oklab, var(--color-paper-warm) 95%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    padding: 0.75rem 1rem;
    border-bottom: 1px solid var(--color-border);
    box-shadow: var(--shadow-ambient);
  }
  
  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    color: var(--color-ink);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all var(--transition-smooth);
  }
  
  .back-link:hover {
    background: var(--color-paper-edge);
    transform: translateX(-2px);
    box-shadow: var(--shadow-page);
  }
  
  .back-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }
  
  .back-icon {
    width: 1rem;
    height: 1rem;
  }
  
  .page-content {
    position: relative;
    z-index: 1;
    max-width: 1400px;
    margin: 0 auto;
    padding: 2rem 1rem;
  }
  
  @media (min-width: 768px) {
    .page-content {
      padding: 3rem 2rem;
    }
    
    .page-nav {
      padding: 1rem 2rem;
    }
  }
</style>
