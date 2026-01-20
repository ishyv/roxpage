<script lang="ts">
  interface Props {
    position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
    class?: string;
  }

  let { position = "top-left", class: className = "" }: Props = $props();

  const rotations: Record<string, string> = {
    "top-left": "rotate(0)",
    "top-right": "rotate(90)",
    "bottom-right": "rotate(180)",
    "bottom-left": "rotate(270)",
  };
</script>

<svg
  class="corner-flourish {className}"
  style="transform: {rotations[position]}"
  viewBox="0 0 60 60"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
>
  <!-- Main flourish curve -->
  <path
    d="M5 55 Q5 30 20 20 Q30 15 45 10 Q50 8 55 5"
    stroke="var(--color-ink-blue, #223A5E)"
    stroke-width="1.5"
    stroke-linecap="round"
    fill="none"
    opacity="0.3"
  />

  <!-- Inner decorative curve -->
  <path
    d="M10 50 Q12 35 22 28 Q30 22 40 18"
    stroke="var(--color-ink-blue, #223A5E)"
    stroke-width="1"
    stroke-linecap="round"
    fill="none"
    opacity="0.2"
  />

  <!-- Small decorative leaf -->
  <path
    d="M48 12 Q52 10 55 5 Q52 8 48 12 Q45 15 42 14 Q45 13 48 12"
    fill="var(--color-ink-blue, #223A5E)"
    opacity="0.25"
  />

  <!-- Tiny dot accent -->
  <circle
    cx="38"
    cy="20"
    r="1.5"
    fill="var(--color-gold-foil, #C6A46A)"
    opacity="0.5"
  />
</svg>

<style>
  .corner-flourish {
    width: 60px;
    height: 60px;
    pointer-events: none;
    transition: opacity 0.3s ease;
  }
</style>
