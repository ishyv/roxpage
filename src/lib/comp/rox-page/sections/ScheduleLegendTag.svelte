<script lang="ts">
  interface Props {
    categoryKey: string;
    name: string;
    color: string;
  }

  let { categoryKey, name, color }: Props = $props();

  const VARIANTS = ['ink-tag', 'wax-seal', 'index-tab', 'bookmark', 'foil-label'] as const;
  type Variant = typeof VARIANTS[number];

  function hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  function getLuminance(hex: string): number {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0.5;
    const { r, g, b } = rgb;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function isColorTooLight(hex: string): boolean {
    return getLuminance(hex) > 0.7;
  }

  const variant = $derived<Variant>(VARIANTS[hashString(categoryKey) % VARIANTS.length]);
  const needsDarkText = $derived(isColorTooLight(color));
</script>

<span 
  class="legend-tag variant-{variant}"
  class:light-accent={needsDarkText}
  style="--accent-color: {color}"
>
  <span class="tag-ornament" aria-hidden="true"></span>
  <span class="tag-label">{name}</span>
</span>

<style>
  .legend-tag {
    --tag-bg: var(--color-paper, #faf8f5);
    --tag-border: var(--color-border, #e5e0d8);
    --tag-text: var(--color-text, #2c2416);
    --tag-shadow: 0 1px 3px rgba(44, 36, 22, 0.08);
    
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.75rem 0.375rem 0.5rem;
    background: var(--tag-bg);
    border: 1px solid var(--tag-border);
    border-radius: 2px;
    font-family: var(--font-serif, 'ET Book', Georgia, serif);
    font-size: 0.75rem;
    font-variant: small-caps;
    letter-spacing: 0.05em;
    color: var(--tag-text);
    box-shadow: var(--tag-shadow);
    cursor: default;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .legend-tag.light-accent {
    --accent-text: var(--color-text, #2c2416);
  }

  .tag-ornament {
    flex-shrink: 0;
  }

  .tag-label {
    position: relative;
  }

  /* Hover micro-interaction */
  @media (prefers-reduced-motion: no-preference) {
    .legend-tag:hover {
      transform: translateY(-2px);
      box-shadow: 0 3px 8px rgba(44, 36, 22, 0.12);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .legend-tag:hover {
      box-shadow: 0 2px 6px rgba(44, 36, 22, 0.1);
    }
  }

  /* ═══════════════════════════════════════════════════════════════
     VARIANT: ink-tag
     Thin border + ink underline under label
     ═══════════════════════════════════════════════════════════════ */
  .variant-ink-tag {
    border-left: 2px solid var(--accent-color);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0);
  }

  .variant-ink-tag .tag-ornament {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent-color);
    opacity: 0.7;
  }

  .variant-ink-tag .tag-label::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -2px;
    height: 1px;
    background: var(--accent-color);
    opacity: 0.5;
  }

  /* ═══════════════════════════════════════════════════════════════
     VARIANT: wax-seal
     Soft circle stamp with embossed look
     ═══════════════════════════════════════════════════════════════ */
  .variant-wax-seal {
    padding-left: 1.75rem;
    border-radius: 3px;
  }

  .variant-wax-seal .tag-ornament {
    position: absolute;
    left: 0.375rem;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--accent-color);
    box-shadow: 
      inset 0 1px 2px rgba(255, 255, 255, 0.3),
      inset 0 -1px 2px rgba(0, 0, 0, 0.15),
      0 1px 2px rgba(0, 0, 0, 0.1);
  }

  .variant-wax-seal .tag-ornament::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
  }

  /* ═══════════════════════════════════════════════════════════════
     VARIANT: index-tab
     Paper tab shape on top edge
     ═══════════════════════════════════════════════════════════════ */
  .variant-index-tab {
    border-top: 3px solid var(--accent-color);
    border-radius: 0 0 3px 3px;
    padding-top: 0.5rem;
  }

  .variant-index-tab .tag-ornament {
    width: 0;
    height: 0;
    border-left: 4px solid transparent;
    border-right: 4px solid transparent;
    border-bottom: 5px solid var(--accent-color);
    opacity: 0.6;
  }

  .variant-index-tab::before {
    content: '';
    position: absolute;
    top: -3px;
    left: 50%;
    transform: translateX(-50%);
    width: 60%;
    height: 3px;
    background: var(--accent-color);
    border-radius: 0 0 2px 2px;
  }

  /* ═══════════════════════════════════════════════════════════════
     VARIANT: bookmark
     Vertical ribbon accent on left
     ═══════════════════════════════════════════════════════════════ */
  .variant-bookmark {
    padding-left: 1rem;
    border-left: none;
  }

  .variant-bookmark::before {
    content: '';
    position: absolute;
    left: 0;
    top: -2px;
    bottom: -4px;
    width: 6px;
    background: var(--accent-color);
    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 4px), 50% 100%, 0 calc(100% - 4px));
    box-shadow: 1px 0 2px rgba(0, 0, 0, 0.1);
  }

  .variant-bookmark .tag-ornament {
    display: none;
  }

  /* ═══════════════════════════════════════════════════════════════
     VARIANT: foil-label
     Subtle gold-ish highlight, minimal
     ═══════════════════════════════════════════════════════════════ */
  .variant-foil-label {
    background: linear-gradient(
      135deg,
      var(--tag-bg) 0%,
      var(--tag-bg) 40%,
      color-mix(in srgb, var(--accent-color) 8%, var(--tag-bg)) 50%,
      var(--tag-bg) 60%,
      var(--tag-bg) 100%
    );
    border: 1px solid color-mix(in srgb, var(--accent-color) 30%, var(--tag-border));
  }

  .variant-foil-label .tag-ornament {
    width: 8px;
    height: 8px;
    border: 1px solid var(--accent-color);
    border-radius: 1px;
    transform: rotate(45deg);
    opacity: 0.6;
  }

  .variant-foil-label .tag-label {
    text-shadow: 0 0 1px color-mix(in srgb, var(--accent-color) 20%, transparent);
  }

  /* ═══════════════════════════════════════════════════════════════
     Slightly uneven paper edge effect (subtle)
     ═══════════════════════════════════════════════════════════════ */
  .legend-tag::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    border-radius: inherit;
    box-shadow: 
      inset 0 0 0 1px rgba(255, 255, 255, 0.5),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
  }
</style>
