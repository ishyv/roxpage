<script lang="ts">
  /**
   * ToolRack – A desktop-only decorative left overlay sidebar
   * Displays pencils, crayons, and brushes in the left margin
   * for visual interest on the landing page.
   * 
   * - Purely decorative (aria-hidden, pointer-events: none)
   * - Hidden on mobile/tablet (shows at lg breakpoint)
   * - Subtle idle motion with reduced-motion support
   */

  // Define tool items with unique animation delays
  interface ToolItem {
    type: 'pencil' | 'crayon' | 'brush';
    id: string;
    x: number;      // horizontal offset
    y: number;      // vertical offset
    rotation: number; // base rotation in degrees
    delay: number;   // animation delay in seconds
  }

  const tools: ToolItem[] = [
    { type: 'pencil', id: 'pencil-1', x: 25, y: -10, rotation: 90, delay: 0 },
    { type: 'crayon', id: 'crayon-1', x: 20, y: 0, rotation: 90, delay: 0.3 },
    { type: 'brush', id: 'brush-1', x: 20, y: 0, rotation: 90, delay: 0.6 },
    { type: 'pencil', id: 'pencil-2', x: 20, y: 0, rotation: 90, delay: 0.9 },
    { type: 'crayon', id: 'crayon-2', x: 20, y: 0, rotation: 90, delay: 1.2 },
  ];
</script>

<aside
  class="tool-rack-container"
  aria-hidden="true"
>
  <svg
    class="tool-svg"
    viewBox="0 0 400 800"
    preserveAspectRatio="xMinYMin meet"
    xmlns="http://www.w3.org/2000/svg"
  >
    <!-- Filters for subtle depth  -->
    <defs>
      <!-- Soft shadow for tools -->
      <filter id="tool-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="1" dy="2" stdDeviation="2" flood-color="rgba(31,41,55,0.15)" />
      </filter>
      
      <!-- Contact shadow on surface -->
      <filter id="contact-shadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.5" flood-color="rgba(31,41,55,0.1)" />
      </filter>

      <!-- Very subtle noise texture (optional) -->
      <filter id="tool-grain" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" result="noise" />
        <feColorMatrix type="saturate" values="0" />
        <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
      </filter>
    </defs>

    <!-- Paper edge divider -->
    <line
      x1="115"
      y1="20"
      x2="115"
      y2="580"
      stroke="var(--color-paper-edge)"
      stroke-width="2"
      stroke-linecap="round"
      opacity="0.6"
    />

    <!-- Tools -->
    {#each tools as tool, i (tool.id)}
      <g
        class="tool-item"
        style="--delay: {tool.delay}s; --base-rotation: {tool.rotation}deg; --x: {tool.x - 80}px; --y: {140 + i * 160 + tool.y}px; --scale: 3.5;"
      >
        {#if tool.type === 'pencil'}
          <!-- Pencil: body + wood tip + graphite + band -->
          <g class="pencil" filter="url(#tool-shadow)">
            <!-- Body -->
            <rect
              x="-5"
              y="0"
              width="10"
              height="80"
              rx="1"
              fill="#F4D03F"
              stroke="var(--color-ink)"
              stroke-width="0.5"
              stroke-opacity="0.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <!-- Metal band -->
            <rect
              x="-5.5"
              y="70"
              width="11"
              height="8"
              rx="0.5"
              fill="#C0A86E"
              stroke="var(--color-ink)"
              stroke-width="0.3"
              stroke-opacity="0.15"
            />
            <!-- Wood tip (as trapezoid to meet graphite) -->
            <polygon
              points="-5,0 5,0 2,-15 -2,-15"
              fill="#D4A574"
              stroke="var(--color-ink)"
              stroke-width="0.4"
              stroke-opacity="0.2"
              stroke-linejoin="round"
            />
            <!-- Graphite tip -->
            <polygon
              points="-2,-15 2,-15 0,-22"
              fill="#374151"
            />
            <!-- Pencil stripe -->
            <rect x="-5" y="25" width="10" height="3" fill="#2D2D2D" opacity="0.15" />
          </g>

        {:else if tool.type === 'crayon'}
          <!-- Crayon: rounded body + label band + cap highlight -->
          <g class="crayon" filter="url(#tool-shadow)">
            <!-- Body -->
            <rect
              x="-6"
              y="0"
              width="12"
              height="70"
              rx="3"
              fill="var(--color-accent-coral)"
              stroke="var(--color-ink)"
              stroke-width="0.4"
              stroke-opacity="0.15"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <!-- Label band (paper wrapper) -->
            <rect
              x="-6.5"
              y="20"
              width="13"
              height="25"
              rx="1"
              fill="var(--color-paper)"
              stroke="var(--color-ink)"
              stroke-width="0.3"
              stroke-opacity="0.1"
            />
            <!-- Label stripes -->
            <line x1="-4" y1="26" x2="4" y2="26" stroke="var(--color-ink)" stroke-width="0.5" stroke-opacity="0.08" />
            <line x1="-4" y1="32" x2="4" y2="32" stroke="var(--color-ink)" stroke-width="0.5" stroke-opacity="0.08" />
            <line x1="-4" y1="38" x2="4" y2="38" stroke="var(--color-ink)" stroke-width="0.5" stroke-opacity="0.08" />
            <!-- Tip (worn) -->
            <ellipse cx="0" cy="-3" rx="4" ry="3" fill="var(--color-accent-coral)" />
            <!-- Highlight -->
            <rect x="-3" y="5" width="2" height="10" rx="1" fill="rgba(255,255,255,0.25)" />
          </g>

        {:else if tool.type === 'brush'}
          <!-- Brush: handle + ferrule + bristles -->
          <g class="brush" filter="url(#tool-shadow)">
            <!-- Handle -->
            <rect
              x="-4"
              y="25"
              width="8"
              height="65"
              rx="2"
              fill="#8B5A2B"
              stroke="var(--color-ink)"
              stroke-width="0.4"
              stroke-opacity="0.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <!-- Handle highlight -->
            <rect x="-2" y="30" width="2" height="45" rx="1" fill="rgba(255,255,255,0.15)" />
            <!-- Ferrule (metal) -->
            <rect
              x="-5"
              y="15"
              width="10"
              height="12"
              rx="1"
              fill="#A8A8A8"
              stroke="var(--color-ink)"
              stroke-width="0.3"
              stroke-opacity="0.15"
            />
            <!-- Ferrule crimp lines -->
            <line x1="-5" y1="18" x2="5" y2="18" stroke="var(--color-ink)" stroke-width="0.4" stroke-opacity="0.1" />
            <line x1="-5" y1="22" x2="5" y2="22" stroke="var(--color-ink)" stroke-width="0.4" stroke-opacity="0.1" />
            <!-- Bristles -->
            <path
              d="M -4,15 Q -5,5 -3,-2 L 0,-8 L 3,-2 Q 5,5 4,15 Z"
              fill="var(--color-accent-lavender)"
              stroke="var(--color-ink)"
              stroke-width="0.4"
              stroke-opacity="0.15"
              stroke-linejoin="round"
            />
            <!-- Bristle texture lines -->
            <line x1="-2" y1="12" x2="-2" y2="0" stroke="var(--color-ink)" stroke-width="0.3" stroke-opacity="0.08" stroke-linecap="round" />
            <line x1="0" y1="12" x2="0" y2="-5" stroke="var(--color-ink)" stroke-width="0.3" stroke-opacity="0.08" stroke-linecap="round" />
            <line x1="2" y1="12" x2="2" y2="0" stroke="var(--color-ink)" stroke-width="0.3" stroke-opacity="0.08" stroke-linecap="round" />
          </g>
        {/if}
      </g>
    {/each}
  </svg>
</aside>

<style>
  .tool-rack-container {
    position: fixed;
    left: 0;
    top: 0;
    height: 100vh;
    width: 25vw;
    pointer-events: none;
    user-select: none;
    z-index: 5;
    display: none;
    overflow: visible;
  }

  /* Show only on lg+ (1024px) */
  @media (min-width: 1024px) {
    .tool-rack-container {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      padding-top: 10vh;
    }
  }

  .tool-svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  /* Idle floating animation */
  .tool-item {
    transform-box: fill-box;
    transform-origin: 0% 50%;
    animation: tool-float 4s ease-in-out infinite;
    animation-delay: var(--delay, 0s);
  }

  @keyframes tool-float {
    0%, 100% {
      transform: 
        translate(var(--x, 0), var(--y, 0))
        scale(var(--scale, 1))
        rotate(calc(var(--base-rotation, 0deg) + 0deg))
        translateY(0px);
    }
    25% {
      transform: 
        translate(var(--x, 0), var(--y, 0))
        scale(var(--scale, 1))
        rotate(calc(var(--base-rotation, 0deg) + 0.8deg))
        translateY(-2px);
    }
    50% {
      transform: 
        translate(var(--x, 0), var(--y, 0))
        scale(var(--scale, 1))
        rotate(calc(var(--base-rotation, 0deg) - 0.5deg))
        translateY(1px);
    }
    75% {
      transform: 
        translate(var(--x, 0), var(--y, 0))
        scale(var(--scale, 1))
        rotate(calc(var(--base-rotation, 0deg) + 0.3deg))
        translateY(-1px);
    }
  }

  /* Slight sway for variety */
  .pencil,
  .crayon,
  .brush {
    animation: tool-sway 6s ease-in-out infinite;
    animation-delay: calc(var(--delay, 0s) + 0.5s);
  }

  @keyframes tool-sway {
    0%, 100% {
      transform: rotate(0deg);
    }
    33% {
      transform: rotate(1deg) translateX(1px);
    }
    66% {
      transform: rotate(-0.5deg) translateX(-1px);
    }
  }

  /* Respect reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .tool-item,
    .pencil,
    .crayon,
    .brush {
      animation: none !important;
    }
  }
</style>
