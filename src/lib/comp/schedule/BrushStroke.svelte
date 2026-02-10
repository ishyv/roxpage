<script lang="ts">
  interface Props {
    color?: string;
    width?: number;
    height?: number;
    seed?: number;
    opacity?: number;
    class?: string;
  }

  let {
    color = 'var(--color-accent-coral)',
    width = 100,
    height = 8,
    seed = 0,
    opacity = 0.55,
    class: className = '',
  }: Props = $props();

  // Deterministic wobble based on seed
  function seededRand(s: number): () => number {
    return () => {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  const path = $derived.by(() => {
    const r = seededRand(seed + 7);
    const w = width;
    const midY = height / 2;
    const wobble = height * 0.35;

    // Build a natural brush-stroke path with slight wobble
    const p1y = midY + (r() - 0.5) * wobble;
    const p2y = midY + (r() - 0.5) * wobble;
    const p3y = midY + (r() - 0.5) * wobble;
    const p4y = midY + (r() - 0.5) * wobble;

    // Vary thickness along the stroke
    const startThick = 1.5 + r() * 2;
    const midThick = 2.5 + r() * 2;
    const endThick = 1 + r() * 1.5;

    // Top edge
    const topStart = p1y - startThick / 2;
    const topMid1 = p2y - midThick / 2;
    const topMid2 = p3y - midThick / 2;
    const topEnd = p4y - endThick / 2;

    // Bottom edge (reverse)
    const botStart = p1y + startThick / 2;
    const botMid1 = p2y + midThick / 2;
    const botMid2 = p3y + midThick / 2;
    const botEnd = p4y + endThick / 2;

    return [
      `M 0 ${topStart}`,
      `C ${w * 0.3} ${topMid1}, ${w * 0.6} ${topMid2}, ${w} ${topEnd}`,
      `L ${w} ${botEnd}`,
      `C ${w * 0.6} ${botMid2}, ${w * 0.3} ${botMid1}, 0 ${botStart}`,
      `Z`,
    ].join(' ');
  });
</script>

<svg
  class="brush-stroke {className}"
  viewBox="0 0 {width} {height}"
  preserveAspectRatio="none"
  aria-hidden="true"
  style="opacity: {opacity};"
>
  <path d={path} fill={color} />
</svg>

<style>
  .brush-stroke {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
</style>
