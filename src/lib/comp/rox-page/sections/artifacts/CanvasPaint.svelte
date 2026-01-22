<script lang="ts">
  /**
   * CanvasPaint.svelte
   * 
   * Renders the painted background layer for the framed character sheet.
   * Includes: rainbow brush swipes with bristle marks, paint drops/drips,
   * pigment blooms, and micro pencil doodles.
   */
  
  interface Props {
    class?: string;
  }
  
  let { class: className = "" }: Props = $props();
</script>

<div class="canvas-paint-layer {className}" aria-hidden="true">
  <!-- Main paint SVG with all painterly elements -->
  <svg 
    class="paint-svg" 
    viewBox="0 0 600 400" 
    preserveAspectRatio="xMidYMid slice"
  >
    <defs>
      <!-- ============================================ -->
      <!-- BRUSH STROKE GRADIENTS - Rainbow, segmented -->
      <!-- ============================================ -->
      
      <!-- Main rainbow swipe (top-left to center-right) -->
      <linearGradient id="rainbowSwipe1" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#E07B67" stop-opacity="0.18" />
        <stop offset="15%" stop-color="#F5B895" stop-opacity="0.22" />
        <stop offset="30%" stop-color="#FFF176" stop-opacity="0.16" />
        <stop offset="50%" stop-color="#81C784" stop-opacity="0.14" />
        <stop offset="70%" stop-color="#64B5F6" stop-opacity="0.16" />
        <stop offset="85%" stop-color="#9B8BB8" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#BA68C8" stop-opacity="0.12" />
      </linearGradient>
      
      <!-- Secondary coral/peach swipe -->
      <linearGradient id="coralSwipe" x1="0%" y1="0%" x2="100%" y2="30%">
        <stop offset="0%" stop-color="#E07B67" stop-opacity="0.05" />
        <stop offset="20%" stop-color="#E07B67" stop-opacity="0.20" />
        <stop offset="50%" stop-color="#F5B895" stop-opacity="0.18" />
        <stop offset="80%" stop-color="#FFB74D" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#FFB74D" stop-opacity="0.03" />
      </linearGradient>
      
      <!-- Lavender/blue swipe (lower area) -->
      <linearGradient id="lavenderSwipe" x1="0%" y1="50%" x2="100%" y2="20%">
        <stop offset="0%" stop-color="#9B8BB8" stop-opacity="0.04" />
        <stop offset="25%" stop-color="#9B8BB8" stop-opacity="0.16" />
        <stop offset="60%" stop-color="#B8D4E8" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#64B5F6" stop-opacity="0.06" />
      </linearGradient>
      
      <!-- ============================================ -->
      <!-- FILTERS for texture and blur effects -->
      <!-- ============================================ -->
      
      <!-- Bristle texture filter (rough edges) -->
      <filter id="bristleTexture" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      
      <!-- Soft bloom filter -->
      <filter id="bloomBlur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
      </filter>
      
      <!-- Medium blur for paint strokes -->
      <filter id="strokeBlur" x="-15%" y="-15%" width="130%" height="130%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="2" />
      </filter>
      
      <!-- Slight roughness for drops -->
      <filter id="dropTexture" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    
    <!-- ============================================ -->
    <!-- PIGMENT BLOOMS / WATERCOLOR STAINS -->
    <!-- Background layer, very soft -->
    <!-- ============================================ -->
    
    <!-- Bloom 1: Coral tint, upper left -->
    <ellipse 
      cx="80" cy="70" 
      rx="90" ry="60" 
      fill="#E07B67" 
      opacity="0.08" 
      filter="url(#bloomBlur)"
    />
    
    <!-- Bloom 2: Lavender tint, center-right -->
    <ellipse 
      cx="480" cy="180" 
      rx="100" ry="80" 
      fill="#9B8BB8" 
      opacity="0.07" 
      filter="url(#bloomBlur)"
    />
    
    <!-- Bloom 3: Soft blue, lower left -->
    <ellipse 
      cx="120" cy="320" 
      rx="80" ry="55" 
      fill="#B8D4E8" 
      opacity="0.09" 
      filter="url(#bloomBlur)"
    />
    
    <!-- Bloom 4: Golden, near plaque area -->
    <ellipse 
      cx="520" cy="350" 
      rx="70" ry="45" 
      fill="#D4A84B" 
      opacity="0.06" 
      filter="url(#bloomBlur)"
    />
    
    <!-- ============================================ -->
    <!-- BRUSH SWIPES - Main visible strokes -->
    <!-- ============================================ -->
    
    <!-- === SWIPE 1: Main rainbow diagonal (upper half) === -->
    <g class="brush-swipe-group" transform="rotate(-8 300 200)">
      <!-- Base stroke with rainbow gradient -->
      <path 
        d="M -30 80 
           C 80 50, 180 90, 300 70 
           S 450 100, 620 60" 
        stroke="url(#rainbowSwipe1)" 
        stroke-width="55" 
        fill="none" 
        stroke-linecap="round"
        filter="url(#strokeBlur)"
      />
      <!-- Bristle streak lines (darker center marks) -->
      <path 
        d="M -20 82 C 90 55, 190 88, 310 72 S 440 98, 610 65" 
        stroke="#E07B67" 
        stroke-width="3" 
        fill="none" 
        opacity="0.12"
        stroke-linecap="round"
      />
      <path 
        d="M -25 78 C 85 48, 185 82, 305 66 S 445 95, 615 58" 
        stroke="#81C784" 
        stroke-width="2" 
        fill="none" 
        opacity="0.10"
        stroke-linecap="round"
      />
      <path 
        d="M -15 85 C 95 58, 195 92, 315 76 S 435 102, 605 68" 
        stroke="#9B8BB8" 
        stroke-width="2.5" 
        fill="none" 
        opacity="0.11"
        stroke-linecap="round"
      />
      <!-- Edge fraying (uneven outer edge) -->
      <path 
        d="M 40 52 Q 50 48, 65 55 Q 80 45, 100 58" 
        stroke="#F5B895" 
        stroke-width="8" 
        fill="none" 
        opacity="0.14"
        stroke-linecap="round"
      />
      <path 
        d="M 380 85 Q 400 78, 420 88 Q 440 82, 460 92" 
        stroke="#64B5F6" 
        stroke-width="6" 
        fill="none" 
        opacity="0.12"
        stroke-linecap="round"
      />
    </g>
    
    <!-- === SWIPE 2: Coral/peach curve (mid-left area) === -->
    <g class="brush-swipe-group" transform="rotate(5 300 200)">
      <path 
        d="M -40 200 
           Q 60 170, 180 210 
           T 380 180" 
        stroke="url(#coralSwipe)" 
        stroke-width="42" 
        fill="none" 
        stroke-linecap="round"
        filter="url(#strokeBlur)"
      />
      <!-- Bristle marks -->
      <path 
        d="M -30 198 Q 70 168, 190 205 T 370 178" 
        stroke="#E07B67" 
        stroke-width="2.5" 
        fill="none" 
        opacity="0.15"
        stroke-linecap="round"
      />
      <path 
        d="M -35 205 Q 65 175, 185 215 T 375 185" 
        stroke="#FFB74D" 
        stroke-width="2" 
        fill="none" 
        opacity="0.12"
        stroke-linecap="round"
      />
      <!-- Pigment pooling at end -->
      <ellipse cx="370" cy="182" rx="18" ry="12" fill="#F5B895" opacity="0.18"/>
    </g>
    
    <!-- === SWIPE 3: Lavender sweep (lower portion) === -->
    <g class="brush-swipe-group" transform="rotate(-3 300 200)">
      <path 
        d="M 150 320 
           Q 280 290, 420 330 
           T 640 300" 
        stroke="url(#lavenderSwipe)" 
        stroke-width="38" 
        fill="none" 
        stroke-linecap="round"
        filter="url(#strokeBlur)"
      />
      <!-- Bristle streaks -->
      <path 
        d="M 160 318 Q 290 288, 430 325 T 630 298" 
        stroke="#9B8BB8" 
        stroke-width="2" 
        fill="none" 
        opacity="0.14"
        stroke-linecap="round"
      />
      <path 
        d="M 155 325 Q 285 295, 425 335 T 635 305" 
        stroke="#B8D4E8" 
        stroke-width="2.5" 
        fill="none" 
        opacity="0.11"
        stroke-linecap="round"
      />
    </g>
    
    <!-- ============================================ -->
    <!-- PAINT DROPS - Scattered around canvas -->
    <!-- ============================================ -->
    
    <!-- TOP AREA DROPS (4) -->
    <!-- Drop T1: Coral, top-right -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="520" cy="35" rx="8" ry="6" fill="#E07B67" opacity="0.28"/>
      <ellipse cx="519" cy="33" rx="4" ry="3" fill="#E07B67" opacity="0.15"/>
    </g>
    
    <!-- Drop T2: Gold, top-center-left -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="180" cy="28" rx="6" ry="5" fill="#D4A84B" opacity="0.25"/>
    </g>
    
    <!-- Drop T3: Blue, top-left corner -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="45" cy="45" rx="7" ry="5.5" fill="#64B5F6" opacity="0.22"/>
      <ellipse cx="44" cy="43" rx="3" ry="2.5" fill="#64B5F6" opacity="0.12"/>
    </g>
    
    <!-- Drop T4: Lavender, top right of center -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="380" cy="20" rx="5" ry="4" fill="#9B8BB8" opacity="0.24"/>
    </g>
    
    <!-- MID AREA DROPS (4) -->
    <!-- Drop M1: Coral with drip, mid-right edge -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="575" cy="140" rx="9" ry="7" fill="#E07B67" opacity="0.26"/>
      <path d="M574 146 Q572 165 575 185" stroke="#E07B67" stroke-width="2.5" fill="none" opacity="0.18" stroke-linecap="round"/>
      <ellipse cx="575" cy="188" rx="4" ry="3" fill="#E07B67" opacity="0.14"/>
    </g>
    
    <!-- Drop M2: Green, mid-left -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="35" cy="180" rx="7" ry="6" fill="#81C784" opacity="0.24"/>
    </g>
    
    <!-- Drop M3: Peach, center area -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="320" cy="150" rx="5" ry="4" fill="#F5B895" opacity="0.20"/>
    </g>
    
    <!-- Drop M4: Blue with mini drip, mid-center-left -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="140" cy="200" rx="6" ry="5" fill="#64B5F6" opacity="0.22"/>
      <path d="M139 204 Q138 215 140 228" stroke="#64B5F6" stroke-width="1.8" fill="none" opacity="0.14" stroke-linecap="round"/>
    </g>
    
    <!-- BOTTOM AREA DROPS (4) -->
    <!-- Drop B1: Lavender with long drip, bottom-left -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="55" cy="300" rx="8" ry="6" fill="#9B8BB8" opacity="0.28"/>
      <path d="M54 305 Q52 330 56 360" stroke="#9B8BB8" stroke-width="2.2" fill="none" opacity="0.16" stroke-linecap="round"/>
      <ellipse cx="56" cy="365" rx="3.5" ry="2.5" fill="#9B8BB8" opacity="0.12"/>
    </g>
    
    <!-- Drop B2: Gold, near plaque signature area -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="540" cy="365" rx="10" ry="7" fill="#D4A84B" opacity="0.22"/>
      <ellipse cx="538" cy="363" rx="5" ry="3.5" fill="#D4A84B" opacity="0.12"/>
    </g>
    
    <!-- Drop B3: Coral tiny, bottom center -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="280" cy="375" rx="5" ry="4" fill="#E07B67" opacity="0.20"/>
    </g>
    
    <!-- Drop B4: Green with drip, bottom-right -->
    <g class="paint-drop" filter="url(#dropTexture)">
      <ellipse cx="480" cy="320" rx="7" ry="5.5" fill="#81C784" opacity="0.24"/>
      <path d="M479 324 Q478 345 480 370" stroke="#81C784" stroke-width="2" fill="none" opacity="0.15" stroke-linecap="round"/>
    </g>
    
    <!-- ============================================ -->
    <!-- MICRO DOODLES - Tiny pencil/graphite marks -->
    <!-- ============================================ -->
    
    <!-- Doodle 1: Small star, upper right -->
    <g class="micro-doodle" opacity="0.25">
      <path 
        d="M560 55 L562 60 L567 61 L563 64 L564 69 L560 66 L556 69 L557 64 L553 61 L558 60 Z" 
        fill="none" 
        stroke="#4B5563" 
        stroke-width="0.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </g>
    
    <!-- Doodle 2: Tiny swirl, mid-left margin -->
    <g class="micro-doodle" opacity="0.22">
      <path 
        d="M25 250 Q 30 245 35 250 Q 40 255 35 260 Q 28 265 22 258" 
        fill="none" 
        stroke="#4B5563" 
        stroke-width="0.7"
        stroke-linecap="round"
      />
    </g>
    
    <!-- Doodle 3: Scribble underline, near bottom -->
    <g class="micro-doodle" opacity="0.20">
      <path 
        d="M420 385 Q 430 382 440 386 Q 450 383 460 387" 
        fill="none" 
        stroke="#4B5563" 
        stroke-width="0.8"
        stroke-linecap="round"
      />
    </g>
    
    <!-- Doodle 4: Tiny heart, upper left area -->
    <g class="micro-doodle" opacity="0.18">
      <path 
        d="M90 120 Q 88 115 92 115 Q 96 115 96 120 L 92 126 L 88 120 Q 88 115 92 115" 
        fill="none" 
        stroke="#4B5563" 
        stroke-width="0.7"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </g>
    
    <!-- ============================================ -->
    <!-- ACCENT SMEARS - Palette knife / sponge dabs -->
    <!-- ============================================ -->
    
    <!-- Smear 1: Sponge dab texture, top area -->
    <g class="paint-smear" opacity="0.12">
      <ellipse cx="260" cy="40" rx="25" ry="12" fill="#F5B895" filter="url(#bloomBlur)"/>
      <ellipse cx="255" cy="38" rx="10" ry="5" fill="#FFB74D" opacity="0.6"/>
    </g>
    
    <!-- Smear 2: Palette knife drag near bottom-left -->
    <g class="paint-smear" opacity="0.10">
      <path 
        d="M70 350 Q 90 345 110 352" 
        stroke="#9B8BB8" 
        stroke-width="12" 
        fill="none" 
        stroke-linecap="round"
        filter="url(#strokeBlur)"
      />
    </g>
    
    <!-- Smear 3: Signature paint mark near ROX plaque -->
    <g class="paint-smear" opacity="0.14">
      <ellipse cx="560" cy="375" rx="20" ry="8" fill="#D4A84B" filter="url(#strokeBlur)"/>
      <path 
        d="M545 373 Q 560 368 575 375" 
        stroke="#D4A84B" 
        stroke-width="4" 
        fill="none" 
        opacity="0.5"
        stroke-linecap="round"
      />
    </g>
  </svg>
</div>

<style>
  .canvas-paint-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    overflow: hidden;
  }
  
  .paint-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  
  /* Slight shimmer on parent hover - handled by parent component */
  :global(.is-hovered) .brush-swipe-group {
    transition: opacity 0.4s ease;
  }
  
  :global(.is-hovered) .paint-drop {
    transition: opacity 0.3s ease;
  }
  
  /* Mobile: slightly reduce intensity */
  @media (max-width: 768px) {
    .paint-svg {
      opacity: 0.85;
    }
  }
  
  @media (max-width: 480px) {
    .paint-svg {
      opacity: 0.75;
    }
  }
</style>
