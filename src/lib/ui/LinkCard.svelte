<script lang="ts">
  import Fa from "svelte-fa";
  import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";

  type Variant = "sticky" | "tape" | "tag" | "stamp" | "ticket" | "polaroid" | "washi" | "sketch";

  interface Props {
    label: string;
    href: string;
    icon?: IconDefinition | string;
    variant?: Variant;
    accent?: string;
    class?: string;
  }

  let {
    label,
    href,
    icon,
    variant,
    accent,
    class: className = ""
  }: Props = $props();

  // Deterministic variant picker
  const VARIANTS: Variant[] = ["sticky", "tape", "tag", "stamp", "ticket", "polaroid", "washi", "sketch"];
  
  function getVariant(text: string): Variant {
    let hash = 0;
    for (let i = 0; i < text.length; i++) { hash = text.charCodeAt(i) + ((hash << 5) - hash); }
    return VARIANTS[Math.abs(hash) % VARIANTS.length];
  }

  const determinedVariant = $derived(variant || getVariant(label));
  
  // Organic rotation
  function getRotation(text: string): number {
    let hash = 0;
    for (let i = 0; i < text.length; i++) { hash = text.charCodeAt(i) + ((hash << 5) - hash); }
    return (hash % 7) - 3; // -3 to +3 degrees
  }

  const rotation = $derived(getRotation(label));
  const seed = $derived(Math.abs(label.charCodeAt(0))); // Simple seed for randomness

</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class="link-artifact variant-{determinedVariant} {className}"
  style="
    --rotation: {rotation}deg; 
    --seed: {seed};
    --accent: {accent || 'var(--color-accent-coral)'};
  "
  aria-label={label}
>
  <!-- --- VARIANT: STICKY NOTE --- -->
  {#if determinedVariant === 'sticky'}
    <div class="sticky-body">
      <div class="sticky-shadow"></div>
      <div class="sticky-paper">
        <div class="content-row">
          {#if icon} <span class="icon-ink"><Fa {icon} /></span> {/if}
          <span class="label-handwritten">{label}</span>
        </div>
      </div>
    </div>

  <!-- --- VARIANT: TAPE LABEL --- -->
  {:else if determinedVariant === 'tape'}
    <div class="tape-strip-overlay"></div>
    <div class="tape-paper">
      {#if icon} <span class="icon-small"><Fa {icon} /></span> {/if}
      <span class="label-typewriter">{label}</span>
    </div>

  <!-- --- VARIANT: CHIPBOARD TAG --- -->
  {:else if determinedVariant === 'tag'}
    <div class="tag-body">
      <div class="hole-punch"></div>
      <div class="string-tie"></div>
      <div class="tag-content">
        {#if icon} <span class="icon-emboss"><Fa {icon} /></span> {/if}
        <span class="label-sans">{label}</span>
      </div>
    </div>

  <!-- --- VARIANT: INK STAMP --- -->
  {:else if determinedVariant === 'stamp'}
    <div class="stamp-mark">
      <svg class="stamp-border" viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d="M2,2 L98,2 L98,38 L2,38 Z" fill="none" class="border-path" />
      </svg>
      <div class="stamp-inner">
        {#if icon} <span class="icon-stamp"><Fa {icon} /></span> {/if}
        <span class="label-stencil">{label}</span>
      </div>
    </div>

  <!-- --- VARIANT: CINEMA TICKET --- -->
  {:else if determinedVariant === 'ticket'}
    <div class="ticket-stub">
      <div class="serration left"></div>
      <div class="serration right"></div>
      <div class="ticket-content">
        {#if icon} <span class="icon-fade"><Fa {icon} /></span> {/if}
        <span class="label-mono">{label}</span>
      </div>
      <div class="barcode"></div>
    </div>

  <!-- --- VARIANT: POLAROID / CARD --- -->
  {:else if determinedVariant === 'polaroid'}
    <div class="polaroid-frame">
      <div class="polaroid-image">
        {#if icon} <span class="icon-lg"><Fa {icon} /></span> {/if}
      </div>
      <span class="label-marker">{label}</span>
    </div>

  <!-- --- VARIANT: WASHI TAPE STRIP --- -->
  {:else if determinedVariant === 'washi'}
    <!-- Washi is just a colored strip with torn edges content inside -->
    <div class="washi-body" style="--washi-color: {['#ffb7b2', '#b5ead7', '#e2f0cb'][seed % 3]}">
      {#if icon} <span class="icon-white"><Fa {icon} /></span> {/if}
      <span class="label-bold">{label}</span>
    </div>

  <!-- --- VARIANT: SKETCH MARK --- -->
  {:else}
    <div class="sketch-group">
      <div class="sketch-content">
        {#if icon} <span class="icon-pencil"><Fa {icon} /></span> {/if}
        <span class="label-serif">{label}</span>
      </div>
      <!-- Animated SVG Scribble -->
      <svg class="scribble-line" viewBox="0 0 100 15" preserveAspectRatio="none">
         <path 
           d="M0,8 Q20,15 40,8 T80,8 T100,5" 
           fill="none" 
           stroke="currentColor" 
           stroke-width="2"
           stroke-linecap="round"
           vector-effect="non-scaling-stroke"
         />
      </svg>
    </div>
  {/if}
</a>

<style>
  /* --- BASE LINK --- */
  .link-artifact {
    display: inline-block;
    position: relative;
    text-decoration: none;
    color: var(--color-ink);
    transform: rotate(var(--rotation));
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.2s ease;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    margin: 8px; /* Breathing room for rotations */
  }

  .link-artifact:hover {
    z-index: 10;
    transform: rotate(0deg) scale(1.05);
    filter: brightness(1.02);
  }

  /* --- 1. STICKY NOTE --- */
  .sticky-body {
    position: relative;
    width: 130px;
    height: 100px;
  }
  .sticky-paper {
    position: absolute;
    inset: 0;
    background: #fdf5c9; /* Classic yellow */
    background-image: 
      linear-gradient(rgba(0,0,0,0.02) 1px, transparent 1px);
    background-size: 100% 20px;
    padding: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    clip-path: polygon(0 0, 100% 0, 100% 85%, 90% 100%, 0 100%);
    box-shadow: 0 0 2px rgba(0,0,0,0.1);
    transition: background-color 0.2s ease;
  }
  .sticky-shadow {
    position: absolute;
    bottom: 2px;
    right: 2px;
    width: 20px;
    height: 20px;
    background: rgba(0,0,0,0.2);
    filter: blur(4px);
    transform: skewX(45deg);
  }
  .variant-sticky:hover .sticky-paper {
    background-color: #fff9db;
  }
  .label-handwritten {
    font-family: var(--font-family-serif); /* Fallback to serif if no handwritten */
    font-size: 1rem;
    color: #4a4a4a;
    transform: rotate(-5deg);
  }
  .icon-ink { color: #555; font-size: 0.9em; margin-right: 6px; }

  /* --- 2. TAPE LABEL --- */
  .variant-tape {
    /* No bg on wrapper */
  }
  .tape-paper {
    background: #faf7f2;
    padding: 0.5rem 1.25rem;
    border: 1px solid #e0e0d0;
    color: #333;
    display: flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  }
  .tape-strip-overlay {
    position: absolute;
    top: -8px;
    left: 10%;
    right: 10%;
    height: 20px;
    background: rgba(255,255,255,0.4);
    border-left: 1px solid rgba(255,255,255,0.6);
    border-right: 1px solid rgba(255,255,255,0.6);
    backdrop-filter: blur(1px);
    transform: rotate(1deg);
    box-shadow: 0 1px 1px rgba(0,0,0,0.05);
  }
  .label-typewriter {
    font-family: 'Courier New', monospace;
    font-weight: 600;
    font-size: 0.85rem;
    letter-spacing: -0.5px;
  }

  /* --- 3. CHIPBOARD TAG --- */
  .tag-body {
    background: #e6dac8; /* Cardboard color */
    padding: 0.5rem 1rem 0.5rem 2.2rem;
    border-radius: 4px 2px 2px 4px;
    position: relative;
    clip-path: polygon(15px 0, 100% 0, 100% 100%, 15px 100%, 0 50%);
    box-shadow: inset 0 0 10px rgba(0,0,0,0.05);
    display: flex;
    align-items: center;
  }
  /* Paper texture grain */
  .tag-body::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.3'/%3E%3C/svg%3E");
    opacity: 0.3;
  }
  .hole-punch {
    position: absolute;
    left: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 6px;
    height: 6px;
    background: var(--color-paper-edge); /* See-through illusion */
    border-radius: 50%;
    box-shadow: inset 1px 1px 1px rgba(0,0,0,0.2);
  }
  .string-tie {
    position: absolute;
    left: 8px;
    top: 50%;
    width: 20px;
    height: 2px;
    background: #fff;
    transform: rotate(-15deg) translate(-10px, -10px);
    opacity: 0.8;
  }
  .tag-content { position: relative; z-index: 2; display: flex; gap: 6px; }
  .label-sans { font-family: var(--font-family-sans); font-size: 0.8rem; font-weight: 600; color: #5a4b3c; }

  /* --- 4. INK STAMP --- */
  .stamp-mark {
    padding: 10px 20px;
    color: var(--accent);
    position: relative;
    mix-blend-mode: multiply; /* Realistic ink blending */
    transform: rotate(var(--rotation));
  }
  .stamp-border {
    position: absolute;
    inset: -2px;
    width: 100%;
    height: 100%;
    pointer-events: none;
    fill: none;
  }
  .border-path {
    stroke: var(--accent);
    stroke-width: 2;
    stroke-dasharray: 4 2;
    /* Rough path jitter effect via svg filters could go here, simplified for now */
  }
  .stamp-inner {
    display: flex;
    align-items: center;
    gap: 8px;
    border: 1px solid transparent; 
  }
  .label-stencil {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 800;
    letter-spacing: 1px;
    font-size: 0.85rem;
    opacity: 0.9;
  }
  .variant-stamp:hover .stamp-mark {
    transform: scale(0.98); /* Press down effect */
  }

  /* --- 5. TICKET STUB --- */
  .ticket-stub {
    background: #eef2f5;
    background-image: radial-gradient(#d0dbe5 1px, transparent 1px);
    background-size: 8px 8px;
    padding: 0.6rem 1.25rem;
    position: relative;
    display: flex;
    align-items: center;
    border: 1px solid #d0dbe5;
    border-left: none;
    border-right: none;
    mask-image: radial-gradient(circle at left center, transparent 6px, black 6.5px),
                radial-gradient(circle at right center, transparent 6px, black 6.5px);
    mask-size: 51% 100%;
    mask-position: left, right;
    mask-repeat: no-repeat;
  }
  .ticket-content {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
    border-top: 1px solid rgba(0,0,0,0.05);
    border-bottom: 1px solid rgba(0,0,0,0.05);
  }
  .label-mono {
    font-family: monospace;
    font-size: 0.85rem;
    color: #5d7083;
    text-transform: uppercase;
  }
  .icon-fade { opacity: 0.6; }

  /* --- 6. POLAROID / MINI CARD --- */
  .polaroid-frame {
    background: #fff;
    padding: 6px 6px 20px 6px; /* Thick bottom border */
    box-shadow: 0 1px 3px rgba(0,0,0,0.15);
    transition: box-shadow 0.2s;
    text-align: center;
    width: 90px;
  }
  .polaroid-image {
    background: #333;
    height: 70px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ddd;
    overflow: hidden;
  }
  .icon-lg { font-size: 1.5rem; opacity: 0.8; }
  .label-marker {
    display: block;
    margin-top: 6px;
    font-family: 'Comic Sans MS', 'From Ink', cursive; /* Fallback to cursive */
    font-size: 0.7rem;
    color: #333;
    line-height: 1;
  }
  .variant-polaroid:hover .polaroid-frame {
    box-shadow: 0 8px 16px rgba(0,0,0,0.15);
  }

  /* --- 7. WASHI TAPE STRIP --- */
  .washi-body {
    background: var(--washi-color);
    padding: 4px 16px;
    color: #fff;
    font-size: 0.85rem;
    position: relative;
    /* Irregular torn edges via clip-path */
    clip-path: polygon(
      0% 5%, 5% 0%, 15% 5%, 25% 0%, 35% 4%, 45% 0%, 55% 5%, 65% 0%, 75% 4%, 85% 0%, 95% 5%, 100% 0%,
      100% 95%, 95% 100%, 85% 95%, 75% 100%, 65% 96%, 55% 100%, 45% 96%, 35% 100%, 25% 95%, 15% 100%, 5% 95%, 0% 100%
    );
    opacity: 0.9;
    display: flex;
    gap: 6px;
    align-items: center;
    text-shadow: 0 1px 1px rgba(0,0,0,0.2);
  }
  /* Overlay pattern */
  .washi-body::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: linear-gradient(45deg, rgba(255,255,255,0.2) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.2) 75%, transparent 75%, transparent);
    background-size: 10px 10px;
  }
  .label-bold { font-weight: 700; letter-spacing: 0.5px; }

  /* --- 8. SKETCH --- */
  .sketch-group {
    position: relative;
    padding: 4px 0;
  }
  .sketch-content {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--color-ink);
  }
  .label-serif {
    font-family: var(--font-family-serif);
    font-size: 1rem;
    font-style: italic;
  }
  .scribble-line {
    position: absolute;
    bottom: -4px;
    left: -5%;
    width: 110%;
    height: 10px;
    pointer-events: none;
    opacity: 0.4;
    transition: opacity 0.2s ease, stroke-dashoffset 0.4s ease;
    stroke-dasharray: 100;
    stroke-dashoffset: 20; /* Partially drawn */
  }
  .variant-sketch:hover .scribble-line {
    opacity: 1;
    stroke-dashoffset: 0;
    color: var(--accent);
  }

  /* Reduced Motion */
  @media (prefers-reduced-motion: reduce) {
    .link-artifact, .link-artifact:hover { transform: none !important; }
    .scribble-line { transition: none; }
  }
</style>
