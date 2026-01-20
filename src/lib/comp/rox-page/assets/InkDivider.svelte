<script lang="ts">
  interface Props {
    variant?: "simple" | "ornate";
    class?: string;
  }

  let { variant = "simple", class: className = "" }: Props = $props();
</script>

{#if variant === "simple"}
  <svg
    class="ink-divider {className}"
    viewBox="0 0 400 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="xMidYMid meet"
  >
    <line
      x1="0"
      y1="10"
      x2="170"
      y2="10"
      stroke="var(--color-warm-gray, #B9B2A6)"
      stroke-width="1"
      stroke-linecap="round"
    />
    <circle
      cx="200"
      cy="10"
      r="3"
      fill="var(--color-ink-blue, #223A5E)"
      opacity="0.4"
    />
    <line
      x1="230"
      y1="10"
      x2="400"
      y2="10"
      stroke="var(--color-warm-gray, #B9B2A6)"
      stroke-width="1"
      stroke-linecap="round"
    />
  </svg>
{:else}
  <svg
    class="ink-divider ornate {className}"
    viewBox="0 0 400 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="xMidYMid meet"
  >
    <!-- Left line -->
    <line
      x1="20"
      y1="15"
      x2="150"
      y2="15"
      stroke="var(--color-warm-gray, #B9B2A6)"
      stroke-width="1"
      stroke-linecap="round"
    />

    <!-- Left flourish -->
    <path
      d="M150 15 Q165 5 180 15 Q185 18 190 15"
      stroke="var(--color-ink-blue, #223A5E)"
      stroke-width="1.5"
      fill="none"
      opacity="0.4"
    />

    <!-- Center diamond -->
    <path
      d="M195 8 L200 3 L205 8 L200 13 Z"
      fill="var(--color-gold-foil, #C6A46A)"
      opacity="0.6"
    />
    <path
      d="M195 22 L200 17 L205 22 L200 27 Z"
      fill="var(--color-ink-blue, #223A5E)"
      opacity="0.3"
    />

    <!-- Right flourish -->
    <path
      d="M210 15 Q215 12 220 15 Q235 25 250 15"
      stroke="var(--color-ink-blue, #223A5E)"
      stroke-width="1.5"
      fill="none"
      opacity="0.4"
    />

    <!-- Right line -->
    <line
      x1="250"
      y1="15"
      x2="380"
      y2="15"
      stroke="var(--color-warm-gray, #B9B2A6)"
      stroke-width="1"
      stroke-linecap="round"
    />
  </svg>
{/if}

<style>
  .ink-divider {
    width: 100%;
    max-width: 400px;
    height: 20px;
    margin: 1.5rem auto;
  }

  .ink-divider.ornate {
    height: 30px;
    margin: 2rem auto;
  }
</style>
