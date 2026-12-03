<script lang="ts">
  import { onMount } from "svelte";
  import { PUBLIC_TWITCH_PARENTS } from "$env/static/public";
  import type { TwitchStatus } from "$lib/twitch/liveStatus.svelte";

  interface Props {
    channel: string;
    parents?: string[];
    status?: TwitchStatus | null;
    class?: string;
  }

  let {
    channel,
    parents = [],
    status = null,
    class: className = "",
  }: Props = $props();

  const envParents = (PUBLIC_TWITCH_PARENTS ?? "")
    .split(",")
    .map((parent) => parent.trim())
    .filter(Boolean);

  let playerWidth = $state(0);
  let playerHeight = $state(0);
  const hasPlayerRoom = $derived(playerWidth >= 400 && playerHeight >= 300);
  let runtimeParent = $state<string | null>(null);
  let iframeLoaded = $state(false);
  let showFallback = $state(false);

  const resolvedParents = $derived.by(() => {
    const allParents = [...envParents, ...parents, runtimeParent].filter(Boolean) as string[];
    return Array.from(new Set(allParents));
  });

  const embedSrc = $derived.by(() => {
    if (!channel || resolvedParents.length === 0) return "";

    const url = new URL("https://player.twitch.tv/");
    url.searchParams.set("channel", channel);
    url.searchParams.set("autoplay", "false");
    url.searchParams.set("muted", "true");
    resolvedParents.forEach((parent) => url.searchParams.append("parent", parent));

    return url.toString();
  });

  const viewerText = $derived.by(() => {
    if (!status?.viewerCount) return "";
    return `${status.viewerCount.toLocaleString()} watching`;
  });

  function handleIframeLoad() {
    iframeLoaded = true;
    showFallback = false;
  }

  onMount(() => { runtimeParent = window.location.hostname; });

  $effect(() => {
    if (!hasPlayerRoom || !embedSrc) return;
    iframeLoaded = false;
    showFallback = false;
    const timeout = window.setTimeout(() => {
      if (!iframeLoaded) showFallback = true;
    }, 4000);
    return () => window.clearTimeout(timeout);
  });
</script>

<div class="twitch-preview {className}" bind:clientWidth={playerWidth} bind:clientHeight={playerHeight}>
  {#if showFallback || !embedSrc || !hasPlayerRoom}
  <div class="live-sticker" aria-live="polite">
    <span class="live-dot" aria-hidden="true"></span>
    <span class="live-text">LIVE</span>
    <!-- As of now viewer count is disabled -->
    <!-- {#if viewerText}
      <span class="viewer-count">{viewerText}</span>
    {/if} -->
  </div>
  {/if}

  {#if showFallback || !embedSrc || !hasPlayerRoom}
    <div class="fallback">
      {#if status?.thumbnailUrl}
        <img
          src={status.thumbnailUrl}
          alt="Twitch stream preview"
          class="fallback-image"
          loading="lazy"
          decoding="async"
        />
      {:else}
        <div class="fallback-image fallback-blank"></div>
      {/if}
      <div class="fallback-overlay">
        <div class="fallback-text">
          <span class="fallback-title font-serif">{status?.title ?? "Rox is live on Twitch"}</span>
          {#if status?.game}
            <span class="fallback-meta font-sans">{status.game}</span>
          {/if}
        </div>
        <a
          class="fallback-link btn-press font-sans"
          href={`https://www.twitch.tv/${channel}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          Watch on Twitch
        </a>
      </div>
    </div>
  {:else}
    <iframe
      class="twitch-iframe"
      title={status?.title ?? "Twitch live stream"}
      src={embedSrc}
      allow="autoplay; fullscreen; picture-in-picture"
      loading="eager"
      onload={handleIframeLoad}
    ></iframe>
  {/if}
</div>

<style>
  .twitch-preview {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: var(--radius-card, 6px);
    overflow: hidden;
    background: var(--color-paper-dark, #f4f0e8);
    display: grid;
    place-items: stretch;
  }

  .twitch-iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
  }

  .live-sticker {
    position: absolute;
    top: 10px;
    right: 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 2px;
    background: var(--color-paper, #fdfcfa);
    color: var(--color-ink, #1f2937);
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    box-shadow: var(--shadow-sticky, 2px 2px 6px rgba(0, 0, 0, 0.08));
    border: 1px solid var(--color-border, rgba(0, 0, 0, 0.08));
    z-index: 2;
    pointer-events: none;
  }

  .live-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--color-accent-coral, #e07b67);
    box-shadow: 0 0 6px rgba(224, 123, 103, 0.55);
    animation: pulse-dot 1.5s ease-in-out infinite;
  }

  @keyframes pulse-dot {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }

  .live-text {
    display: inline-block;
  }

  .viewer-count {
    font-size: 0.6rem;
    letter-spacing: 0.04em;
    text-transform: none;
    color: var(--color-ink-soft, #374151);
  }

  .fallback {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--color-paper, #fdfcfa);
  }

  .fallback-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .fallback-blank {
    background:
      repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 27px,
        var(--color-rule-blue-soft, rgba(180, 196, 220, 0.3)) 27px,
        var(--color-rule-blue-soft, rgba(180, 196, 220, 0.3)) 28px
      ),
      var(--color-paper, #fdfcfa);
  }

  .fallback-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: rgba(253, 252, 250, 0.85);
  }

  .fallback-text {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    text-align: center;
  }

  .fallback-title {
    font-size: 1rem;
    color: var(--color-ink, #1f2937);
    font-weight: 500;
  }

  .fallback-meta {
    font-size: 0.75rem;
    color: var(--color-ink-soft, #374151);
  }

  .fallback-link {
    padding: 0.5rem 1rem;
    border-radius: 2px;
    background: var(--color-ink, #1f2937);
    color: var(--color-paper, #fdfcfa);
    font-size: 0.75rem;
    font-weight: 600;
    text-decoration: none;
    border: 1px solid var(--color-ink, #1f2937);
    box-shadow: var(--shadow-page, 0 1px 3px rgba(0, 0, 0, 0.06));
    transition: all var(--transition-smooth, 0.2s ease);
  }

  .fallback-link:hover {
    background: var(--color-ink-soft, #374151);
    transform: translateY(-1px);
  }

  @media (max-width: 768px) {
    .live-sticker {
      top: 6px;
      right: 6px;
      font-size: 0.6rem;
      padding: 4px 8px;
    }

    .fallback-overlay {
      padding: 0.75rem;
    }

    .fallback-title {
      font-size: 0.85rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .live-dot {
      box-shadow: none;
      animation: none;
    }
  }
</style>
