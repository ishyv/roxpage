<script lang="ts">
  import Fa from "svelte-fa";
  import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";

  type Variant = "polaroid" | "tornStrip" | "washi" | "ticket";
  type Size = "large" | "small";

  interface Props {
    label: string;
    href: string;
    icon?: IconDefinition;
    variant: Variant;
    size?: Size;
    class?: string;
  }

  let {
    label,
    href,
    icon,
    variant,
    size = "small",
    class: className = ""
  }: Props = $props();

  // Deterministic hash for stable layout
  function hashString(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    }
    return Math.abs(hash);
  }

  const seed = $derived(hashString(label));
  const rotation = $derived((seed % 9) - 4); // -4 to +4 degrees
  const offsetX = $derived((seed % 5) - 2); // -2 to +2 px
  const offsetY = $derived(((seed >> 4) % 5) - 2); // -2 to +2 px
</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class="link-artifact variant-{variant} size-{size} {className}"
  style="
    --rotation: {rotation}deg;
    --offset-x: {offsetX}px;
    --offset-y: {offsetY}px;
  "
  aria-label="{label}"
>
  {#if variant === 'polaroid'}
    <!-- Polaroid photo card -->
    <div class="polaroid-frame">
      <div class="polaroid-photo">
        {#if icon}
          <span class="polaroid-icon"><Fa {icon} /></span>
        {/if}
      </div>
      <div class="polaroid-caption font-serif">{label}</div>
      <!-- Paperclip decoration -->
      <div class="paperclip" aria-hidden="true"></div>
    </div>

  {:else if variant === 'tornStrip'}
    <!-- Torn paper strip / label maker -->
    <div class="torn-strip">
      <div class="torn-edge-top" aria-hidden="true"></div>
      <div class="strip-content">
        {#if icon}
          <span class="strip-icon"><Fa {icon} /></span>
        {/if}
        <span class="strip-label font-sans">{label}</span>
      </div>
      <div class="torn-edge-bottom" aria-hidden="true"></div>
    </div>

  {:else if variant === 'washi'}
    <!-- Washi tape label -->
    <div class="washi-tape">
      <div class="washi-pattern" aria-hidden="true"></div>
      <div class="washi-content">
        {#if icon}
          <span class="washi-icon"><Fa {icon} /></span>
        {/if}
        <span class="washi-label font-sans">{label}</span>
      </div>
    </div>

  {:else if variant === 'ticket'}
    <!-- Receipt stub / café ticket -->
    <div class="ticket-stub">
      <div class="ticket-perforation" aria-hidden="true"></div>
      <div class="ticket-body">
        {#if icon}
          <span class="ticket-icon"><Fa {icon} /></span>
        {/if}
        <div class="ticket-text">
          <span class="ticket-label font-sans">{label}</span>
          <span class="ticket-subtext font-serif">♡ Tip Jar</span>
        </div>
      </div>
      <div class="ticket-barcode" aria-hidden="true"></div>
    </div>
  {/if}
</a>

<style>
  /* ========== BASE ARTIFACT ========== */
  .link-artifact {
    display: inline-block;
    position: relative;
    text-decoration: none;
    color: var(--color-ink);
    transform: 
      rotate(var(--rotation)) 
      translate(var(--offset-x), var(--offset-y));
    transition: 
      transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.2s ease;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .link-artifact:hover {
    z-index: 20;
    transform: rotate(0deg) translateY(-3px) scale(1.03);
  }

  .link-artifact:focus-visible {
    outline: 2px solid var(--color-ink-muted);
    outline-offset: 4px;
    border-radius: 4px;
  }

  /* ========== POLAROID ========== */
  .polaroid-frame {
    background: #fff;
    padding: 8px 8px 24px 8px;
    box-shadow: 
      0 2px 6px rgba(0, 0, 0, 0.12),
      0 4px 12px rgba(0, 0, 0, 0.08);
    position: relative;
    transition: box-shadow 0.2s ease;
  }

  .size-large .polaroid-frame {
    padding: 10px 10px 28px 10px;
  }

  .variant-polaroid:hover .polaroid-frame {
    box-shadow: 
      0 6px 16px rgba(0, 0, 0, 0.15),
      0 8px 24px rgba(0, 0, 0, 0.1);
  }

  .polaroid-photo {
    width: 80px;
    height: 70px;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
  }

  .size-large .polaroid-photo {
    width: 100px;
    height: 85px;
  }

  .polaroid-photo::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%);
    pointer-events: none;
  }

  .polaroid-icon {
    font-size: 1.75rem;
    color: rgba(255, 255, 255, 0.85);
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  }

  .size-large .polaroid-icon {
    font-size: 2.25rem;
  }

  .polaroid-caption {
    margin-top: 6px;
    font-size: 0.7rem;
    color: #444;
    text-align: center;
    font-style: italic;
    letter-spacing: -0.02em;
  }

  .size-large .polaroid-caption {
    font-size: 0.8rem;
    margin-top: 8px;
  }

  /* Paperclip decoration */
  .paperclip {
    position: absolute;
    top: -8px;
    right: 8px;
    width: 10px;
    height: 24px;
    border: 2px solid #aaa;
    border-radius: 6px 6px 0 0;
    border-bottom: none;
    opacity: 0.6;
  }

  .paperclip::after {
    content: '';
    position: absolute;
    top: 8px;
    left: 2px;
    width: 6px;
    height: 12px;
    border: 2px solid #aaa;
    border-radius: 4px 4px 0 0;
    border-bottom: none;
  }

  /* ========== TORN STRIP (YouTube) ========== */
  .torn-strip {
    position: relative;
    min-width: 140px;
    /* Off-white paper, NOT pure white */
    background: linear-gradient(
      to bottom,
      hsl(40, 30%, 94%) 0%,
      hsl(38, 25%, 91%) 50%,
      hsl(40, 28%, 93%) 100%
    );
    box-shadow: 
      0 2px 6px rgba(0, 0, 0, 0.1),
      0 4px 12px rgba(0, 0, 0, 0.05),
      inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  .size-large .torn-strip {
    min-width: 170px;
  }

  /* Paper texture grain */
  .torn-strip::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.15'/%3E%3C/svg%3E");
    opacity: 0.4;
    pointer-events: none;
  }

  .strip-content {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 18px;
    position: relative;
    z-index: 1;
  }

  .strip-icon {
    font-size: 1.2rem;
    color: hsl(0, 65%, 45%); /* Muted YouTube red */
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.15));
  }

  .size-large .strip-icon {
    font-size: 1.4rem;
  }

  .strip-label {
    font-size: 0.85rem;
    font-weight: 700;
    color: hsl(0, 25%, 30%);
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  .size-large .strip-label {
    font-size: 0.95rem;
  }

  /* Torn/deckled edges - jagged paper effect */
  .torn-edge-top,
  .torn-edge-bottom {
    position: absolute;
    left: 0;
    right: 0;
    height: 8px;
    pointer-events: none;
  }

  .torn-edge-top {
    top: -7px;
    /* Color matches hsl(40, 30%, 94%) from the gradient */
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 8'%3E%3Cpath d='M0,8 L5,2 L10,6 L15,1 L20,5 L25,2 L30,7 L35,3 L40,6 L45,1 L50,4 L55,2 L60,6 L65,1 L70,5 L75,2 L80,7 L85,3 L90,5 L95,1 L100,8 Z' fill='%23f2ece2'/%3E%3C/svg%3E");
    background-size: 50px 8px;
    background-repeat: repeat-x;
  }

  .torn-edge-bottom {
    bottom: -7px;
    /* Color matches hsl(40, 28%, 93%) from gradient bottom */
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 8'%3E%3Cpath d='M0,0 L5,6 L10,2 L15,7 L20,3 L25,6 L30,1 L35,5 L40,2 L45,7 L50,4 L55,6 L60,2 L65,7 L70,3 L75,6 L80,1 L85,5 L90,3 L95,7 L100,0 Z' fill='%23f0eadd'/%3E%3C/svg%3E");
    background-size: 50px 8px;
    background-repeat: repeat-x;
  }

  .variant-tornStrip:hover .torn-strip {
    box-shadow: 
      0 4px 12px rgba(0, 0, 0, 0.14),
      0 6px 20px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  /* ========== WASHI TAPE (Discord) ========== */
  .washi-tape {
    /* Paper-friendly blurple - desaturated Discord brand */
    background: linear-gradient(135deg, 
      hsla(235, 45%, 65%, 0.75) 0%, 
      hsla(235, 40%, 58%, 0.8) 100%
    );
    padding: 10px 20px;
    position: relative;
    box-shadow: 
      0 1px 4px rgba(88, 101, 242, 0.15),
      0 2px 8px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.25);
    /* Torn washi tape edges */
    clip-path: polygon(
      0% 12%, 4% 0%, 10% 10%, 16% 0%, 22% 8%, 28% 0%, 34% 10%, 40% 0%, 46% 8%, 52% 0%, 58% 10%, 64% 0%, 70% 8%, 76% 0%, 82% 10%, 88% 0%, 94% 8%, 100% 0%,
      100% 88%, 96% 100%, 90% 90%, 84% 100%, 78% 92%, 72% 100%, 66% 90%, 60% 100%, 54% 92%, 48% 100%, 42% 90%, 36% 100%, 30% 92%, 24% 100%, 18% 90%, 12% 100%, 6% 92%, 0% 100%
    );
  }

  .size-large .washi-tape {
    padding: 12px 26px;
  }

  /* Dotted washi pattern overlay */
  .washi-pattern {
    position: absolute;
    inset: 0;
    background-image: 
      radial-gradient(circle, rgba(255,255,255,0.25) 1.5px, transparent 1.5px);
    background-size: 8px 8px;
    pointer-events: none;
    opacity: 0.6;
  }

  /* Diagonal stripe pattern (optional washi texture) */
  .washi-tape::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: linear-gradient(
      45deg, 
      rgba(255,255,255,0.08) 25%, 
      transparent 25%, 
      transparent 50%, 
      rgba(255,255,255,0.08) 50%, 
      rgba(255,255,255,0.08) 75%, 
      transparent 75%, 
      transparent
    );
    background-size: 12px 12px;
    pointer-events: none;
    opacity: 0.5;
  }

  .washi-content {
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    z-index: 1;
  }

  .washi-icon {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.95);
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.2));
  }

  .size-large .washi-icon {
    font-size: 1.15rem;
  }

  .washi-label {
    font-size: 0.8rem;
    font-weight: 700;
    color: #fff;
    letter-spacing: 0.5px;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
    text-transform: uppercase;
  }

  .size-large .washi-label {
    font-size: 0.9rem;
  }

  .variant-washi:hover .washi-tape {
    filter: brightness(1.08);
    box-shadow: 
      0 2px 8px rgba(88, 101, 242, 0.25),
      0 4px 12px rgba(0, 0, 0, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.3);
  }

  /* ========== TICKET STUB ========== */
  .ticket-stub {
    background: #fffef8;
    padding: 0;
    position: relative;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
    border: 1px solid #e8e4d8;
    min-width: 100px;
  }

  .size-large .ticket-stub {
    min-width: 140px;
  }

  .ticket-perforation {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 8px;
    background: 
      radial-gradient(circle at 6px 0, transparent 4px, #fffef8 4.5px) repeat-x;
    background-size: 12px 8px;
  }

  .ticket-body {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 12px 10px;
  }

  .ticket-icon {
    font-size: 1.1rem;
    color: #8b6914;
  }

  .size-large .ticket-icon {
    font-size: 1.3rem;
  }

  .ticket-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .ticket-label {
    font-size: 0.7rem;
    font-weight: 600;
    color: #5a4a20;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .size-large .ticket-label {
    font-size: 0.8rem;
  }

  .ticket-subtext {
    font-size: 0.6rem;
    color: #8b7a50;
    font-style: italic;
  }

  .ticket-barcode {
    height: 12px;
    margin: 0 10px 8px;
    background: repeating-linear-gradient(
      90deg,
      #333 0px,
      #333 1px,
      transparent 1px,
      transparent 3px,
      #333 3px,
      #333 4px,
      transparent 4px,
      transparent 8px
    );
    opacity: 0.15;
    border-radius: 1px;
  }

  .variant-ticket:hover .ticket-stub {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
  }

  /* ========== RESPONSIVE ========== */
  @media (max-width: 640px) {
    .polaroid-photo {
      width: 70px;
      height: 60px;
    }

    .polaroid-icon {
      font-size: 1.5rem;
    }

    .size-large .polaroid-photo {
      width: 85px;
      height: 72px;
    }

    .strip-content,
    .washi-tape {
      padding: 8px 12px;
    }
  }

  /* ========== REDUCED MOTION ========== */
  @media (prefers-reduced-motion: reduce) {
    .link-artifact,
    .link-artifact:hover {
      transition: none;
      transform: rotate(var(--rotation)) translate(var(--offset-x), var(--offset-y)) !important;
    }
  }
</style>
