<script lang="ts">
  /**
   * UtilityBar – A sticky bar below the main navigation
   * Contains "tabs" for various page utilities (like Paper Scraps)
   */
  import { uiState } from "./ui-state.svelte";
  
  interface Props {
    isPaperTrayExpanded?: boolean;
    onTogglePaperTray?: () => void;
    class?: string;
  }

  let {
    isPaperTrayExpanded = false,
    onTogglePaperTray,
    class: className = "",
  }: Props = $props();

  function handleClear() {
    uiState.clearScrapsTrigger++;
  }

  function handleTogglePhysics() {
    uiState.physicsEnabled = !uiState.physicsEnabled;
  }

  function handleFreeze() {
    uiState.physicsFrozen = !uiState.physicsFrozen;
  }
</script>

<div class="utility-bar {className}" aria-label="Page utilities">
  <!-- 90s Style Mobile Stamp - Moved outside container to avoid scroll clipping -->
  <div class="mobile-stamp" aria-hidden="true">
    <div class="stamp-body">
      <div class="stamp-text">
        <span class="line-1">BETTER ON</span>
        <span class="line-2">DESKTOP</span>
      </div>
      <div class="stamp-badge">NEW!</div>
    </div>
  </div>

  <div class="utility-container">
    <div class="utility-tabs">
      <button 
        class="utility-tab crayon-lavender"
        class:active={isPaperTrayExpanded}
        onclick={onTogglePaperTray}
        aria-pressed={isPaperTrayExpanded}
        aria-label="Toggle paper scraps"
      >
        <span class="tab-label">Scraps</span>
      </button>

      <!-- Physics Controls (Visible on mobile too) -->
      <div class="physics-mini-group">
        <button 
          class="utility-tab crayon-peach"
          class:active={uiState.physicsEnabled}
          onclick={handleTogglePhysics}
          aria-pressed={uiState.physicsEnabled}
          aria-label="Toggle physics"
        >
          <span class="tab-label">{uiState.physicsEnabled ? 'Gravity' : 'Float'}</span>
        </button>

        <button 
          class="utility-tab crayon-blue"
          class:active={uiState.physicsFrozen}
          onclick={handleFreeze}
          aria-pressed={uiState.physicsFrozen}
          aria-label="Freeze fragments"
        >
          <span class="tab-label">{uiState.physicsFrozen ? 'Unfreeze' : 'Freeze'}</span>
        </button>

        <button 
          class="utility-tab crayon-red"
          onclick={handleClear}
          aria-label="Clear all scraps"
        >
          <span class="tab-label">Clear</span>
        </button>
      </div>
    </div>
  </div>
</div>

<style>
  .utility-bar {
    position: absolute;
    top: 56px;
    z-index: 90;
    width: 100%;
    pointer-events: none;
    display: flex;
    justify-content: center;
  }

  .utility-container {
    width: 100%;
    max-width: 1400px;
    display: flex;
    justify-content: center;
    padding: 0.75rem 0;
    pointer-events: none;
    position: relative;
  }

  .utility-tabs {
    display: flex;
    gap: 1.5rem;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
    flex-wrap: nowrap;
    padding: 0 1rem;
    overflow-x: auto;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE/Edge */
    -webkit-overflow-scrolling: touch;
  }

  .utility-tabs::-webkit-scrollbar {
    display: none; /* Chrome/Safari/Webkit */
  }

  .physics-mini-group {
    display: flex;
    gap: 1.25rem;
  }

  .utility-tab {
    --crayon-color: var(--color-accent-lavender);
    --crayon-shadow: rgba(0, 0, 0, 0.12);
    
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 14px 0 10px;
    height: 22px;
    min-width: 85px;
    background: var(--crayon-color);
    background: linear-gradient(
      to bottom,
      var(--crayon-color) 0%,
      var(--crayon-color) 45%,
      rgba(0,0,0,0.05) 50%,
      var(--crayon-color) 55%,
      var(--crayon-color) 100%
    );
    border: none;
    border-radius: 2px 6px 6px 2px;
    color: white;
    font-family: var(--font-family-sans);
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    position: relative;
    filter: drop-shadow(2px 3px 3px var(--crayon-shadow));
    transform: rotate(-1.5deg);
  }

  /* Color variants */
  .crayon-lavender { --crayon-color: var(--color-accent-lavender); }
  .crayon-peach { --crayon-color: var(--color-accent-peach); }
  .crayon-blue { --crayon-color: #64B5F6; }
  .crayon-red { --crayon-color: #E57373; }

  /* Tapered Crayon Tip */
  .utility-tab::before {
    content: '';
    position: absolute;
    right: 100%;
    top: 2px;
    bottom: 2px;
    border-top: 9px solid transparent;
    border-bottom: 9px solid transparent;
    border-right: 16px solid var(--crayon-color);
    filter: brightness(0.92);
  }

  /* Tip wax point */
  .utility-tab::after {
    content: '';
    position: absolute;
    right: calc(100% + 14px);
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 4px;
    background: var(--crayon-color);
    border-radius: 50%;
    filter: brightness(0.85);
  }

  .tab-label {
    position: relative;
    z-index: 2;
    background: #fdfdfd;
    background: linear-gradient(175deg, #fff 0%, #f0f0f0 100%);
    color: var(--crayon-color);
    padding: 1px 10px;
    border-radius: 1px;
    border-left: 1px solid rgba(0,0,0,0.1);
    border-right: 1px solid rgba(0,0,0,0.1);
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    mix-blend-mode: normal;
    font-size: 0.55rem;
  }

  .utility-tab:hover {
    transform: rotate(-3deg) translateY(-3px) scale(1.05);
    filter: drop-shadow(4px 6px 8px var(--crayon-shadow));
  }

  .utility-tab.active {
    transform: rotate(0deg) translateY(2px) scale(1.02);
    filter: drop-shadow(1px 2px 2px var(--crayon-shadow));
  }

  /* 90s Mobile Stamp */
  .mobile-stamp {
    position: absolute;
    right: 1.5rem;
    top: 5px;
    pointer-events: none;
    display: none;
    filter: drop-shadow(3px 3px 0px rgba(0,0,0,0.15));
    transform: rotate(8deg);
    z-index: 100;
  }

  @media (max-width: 1024px) {
    .mobile-stamp {
      display: block;
      top: -35px; /* Adjust if needed */
      right: 1rem;
      transform: rotate(8deg) scale(0.85);
    }
    .utility-tabs {
       justify-content: flex-start;
       padding: 0 1.5rem;
    }
    .physics-mini-group {
       gap: 0.75rem;
    }
    .utility-tab {
       min-width: 70px;
       height: 20px;
    }
    .utility-tab::before {
       border-right-width: 12px;
    }
  }

  @media (max-width: 480px) {
     .utility-tabs {
        gap: 0.5rem;
     }
     .utility-tab {
        min-width: 60px;
        padding: 0 8px 0 6px;
     }
  }

  .stamp-body {
    background: #ff0000;
    padding: 3px 10px;
    border: 2px solid white;
    outline: 2px solid #ff0000;
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    box-shadow: inset 0 0 10px rgba(0,0,0,0.2);
  }

  .stamp-text {
    display: flex;
    flex-direction: column;
    line-height: 0.9;
    color: white;
    font-family: 'Impact', 'Arial Black', sans-serif;
    text-align: center;
    transform: skewX(-5deg);
  }

  .line-1 { 
    font-size: 0.65rem; 
    font-weight: 900; 
    letter-spacing: 0.05em;
  }
  
  .line-2 { 
    font-size: 1rem; 
    font-weight: 900; 
    letter-spacing: -0.02em; 
  }

  .stamp-badge {
    position: absolute;
    top: -12px;
    left: -18px;
    background: #ffea00;
    color: #000;
    font-size: 0.7rem;
    font-weight: 900;
    padding: 2px 6px;
    border: 2px solid #000;
    transform: rotate(-15deg);
    box-shadow: 2px 2px 0 rgba(0,0,0,1);
  }

  @media (max-width: 1023px) {
    .utility-bar {
      display: flex;
      justify-content: center;
      overflow: visible;
      top: 51px; /* Adjust for mobile nav height */
      height: auto;
      min-height: 48px;
    }
    
    .utility-tabs {
      display: flex;
      gap: 0.75rem;
      padding: 0.5rem 1.5rem;
      justify-content: center;
      align-items: center;
      min-width: max-content;
      margin: 0 auto;
    }
    
    .mobile-stamp {
      display: block;
      position: absolute;
      right: 1rem;
      top: 45px; /* Move below the utility bar buttons */
      transform: rotate(12deg) scale(0.7);
      z-index: 10;
      pointer-events: none;
    }
    
    .utility-container {
      justify-content: center;
      padding: 0.5rem 0;
      overflow-x: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
      display: flex;
      align-items: center;
      pointer-events: auto;
      width: 100%;
    }

    .utility-container::-webkit-scrollbar {
      display: none;
    }

    .utility-tab {
      min-width: 65px;
      flex-shrink: 0;
      height: 18px;
      font-size: 0.5rem;
    }

    .tab-label {
      padding: 0 4px;
      font-size: 0.45rem;
    }

    .physics-mini-group {
      gap: 0.5rem;
      flex-shrink: 0;
    }
  }
</style>
