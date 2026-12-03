<script lang="ts">
  import { tick } from "svelte";
  import { prefersReducedMotion } from "$lib/utils/defer";

  interface Props {
    videoId: string | null;
    title: string | null;
    publishedAt: string | null;
    thumbnail: string | null;
    channelUrl?: string;
    error?: boolean;
    class?: string;
  }

  let {
    videoId,
    title,
    publishedAt,
    thumbnail,
    channelUrl = "https://www.youtube.com/@RoxxanneXP",
    error = false,
    class: className = "",
  }: Props = $props();

  const NEW_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

  let playing = $state(false);
  let thumbnailError = $state(false);
  let photoWidth = $state(0);
  let cardEl = $state<HTMLDivElement>();
  let iframeEl = $state<HTMLIFrameElement>();
  let tiltX = $state(0);
  let tiltY = $state(0);

  const reducedMotion = $derived(prefersReducedMotion());
  const hasVideo = $derived(!!videoId && !error);

  const isNew = $derived.by(() => {
    if (!publishedAt) return false;
    const diff = Date.now() - new Date(publishedAt).getTime();
    return diff < NEW_THRESHOLD_MS && diff > 0;
  });

  const relativeDate = $derived.by(() => {
    if (!publishedAt) return null;
    const diff = Date.now() - new Date(publishedAt).getTime();
    if (diff < 0) return "just now";
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return mins <= 1 ? "just now" : `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return days === 1 ? "1 day ago" : `${days} days ago`;
    const months = Math.floor(days / 30);
    return months === 1 ? "1 month ago" : `${months} months ago`;
  });

  const embedUrl = $derived(
    videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`
      : ""
  );

  async function handlePlay() {
    if (!hasVideo) return;
    playing = true;
    await tick();
    iframeEl?.focus({ preventScroll: true });
  }

  function handlePointerMove(e: PointerEvent) {
    if (reducedMotion || !cardEl || playing) return;
    const rect = cardEl.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    // Map 0..1 to -5..5 degrees
    tiltY = (x - 0.5) * 10;
    tiltX = (0.5 - y) * 10;
  }

  function handlePointerLeave() {
    tiltX = 0;
    tiltY = 0;
  }

  function handleThumbnailError() {
    thumbnailError = true;
  }
</script>

<!--
  YouTubePolaroid: A 3D polaroid card showing the channel's latest upload.
  - Click-to-play: thumbnail + play button initially, iframe on click
  - Card link: opens YouTube channel in new tab
  - 3D tilt on desktop hover (pointer-tracking), disabled for reduced motion
  - "NEW" badge if published within 7 days
-->
<div class="yt-polaroid-wrapper {className}">
  <div
    class="yt-polaroid" role="group" aria-label="YouTube upload"
    class:no-motion={reducedMotion}
    class:is-playing={playing}
    style="--tilt-x: {tiltX}deg; --tilt-y: {tiltY}deg;"

    bind:this={cardEl}
    onpointermove={handlePointerMove}
    onpointerleave={handlePointerLeave}
  >
    <!-- Paper grain texture overlay -->
    <div class="polaroid-grain" aria-hidden="true"></div>

    <!-- Photo area: 16:9 -->
    <div class="polaroid-photo" class:player-room={photoWidth >= 200 && hasVideo} bind:clientWidth={photoWidth}>
      {#if playing && hasVideo && photoWidth >= 200}
        <iframe
          bind:this={iframeEl}
          class="yt-iframe"
          src={embedUrl}
          title={title ?? "YouTube video"}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowfullscreen
          loading="lazy"
        ></iframe>
      {:else if hasVideo && thumbnail && !thumbnailError}
        <img
          src={thumbnail}
          alt={title ? `Thumbnail: ${title}` : "Latest YouTube upload"}
          class="polaroid-thumbnail"
          loading="lazy"
          decoding="async"
          onerror={handleThumbnailError}
        />
        {#if photoWidth >= 200}
        <!-- Play button overlay -->
        <button
          type="button"
          class="play-btn"
          onclick={handlePlay}
          aria-label="Play video"
        >
          <svg class="play-icon" viewBox="0 0 68 48" aria-hidden="true">
            <path class="play-bg" d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#212121" fill-opacity=".8"/>
            <path d="M45 24L27 14v20" fill="#fff"/>
          </svg>
        </button>
        {/if}
      {:else}
        <!-- Fallback: no video or thumbnail error -->
        <div class="polaroid-fallback">
          <svg class="yt-logo-fallback" viewBox="0 0 68 48" aria-hidden="true">
            <path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="currentColor" opacity="0.15"/>
            <path d="M45 24L27 14v20" fill="currentColor" opacity="0.3"/>
          </svg>
          <span class="fallback-text font-serif">
            {error ? "Latest upload unavailable" : "No video available"}
          </span>
        </div>
      {/if}
    </div>

    <!-- Caption area -->
    <div class="polaroid-caption">
      <a
        class="caption-title font-serif"
        href={hasVideo ? `https://www.youtube.com/watch?v=${videoId}` : channelUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={hasVideo ? `Watch: ${title ?? "Latest upload"}` : "Visit YouTube channel"}
      >{hasVideo && title ? title : "YouTube"} <span aria-hidden="true">↗</span></a>

      <div class="caption-meta">
        {#if relativeDate}
          <span class="caption-date font-sans">{relativeDate}</span>
        {/if}
        {#if isNew}
          <span class="new-badge font-sans">NEW</span>
        {/if}
      </div>
    </div>

    <!-- Tape decoration at top -->
    <div class="polaroid-tape" aria-hidden="true"></div>
  </div>
</div>

<style>
  /* ========== WRAPPER ========== */
  .yt-polaroid-wrapper {
    display: inline-block;
    perspective: 600px;
  }

  /* ========== CARD ========== */
  .yt-polaroid {
    display: block;
    position: relative;
    background: #fff;
    padding: 10px 10px 0 10px;
    text-decoration: none;
    color: var(--color-ink, #1f2937);
    transform-style: preserve-3d;
    transform:
      rotate(-2deg)
      rotateX(var(--tilt-x, 0deg))
      rotateY(var(--tilt-y, 0deg));
    transition:
      transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.2s ease;
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.10),
      0 6px 20px rgba(0, 0, 0, 0.07);
    -webkit-tap-highlight-color: transparent;
    width: 260px;
    will-change: transform;
  }

  .yt-polaroid:hover {
    box-shadow:
      0 8px 24px rgba(0, 0, 0, 0.13),
      0 12px 36px rgba(0, 0, 0, 0.08);
    z-index: 20;
  }

  .yt-polaroid:focus-within {
    outline: 2px solid var(--color-focus, #93c5fd);
    outline-offset: 4px;
    border-radius: 2px;
  }

  /* When playing, flatten the card so iframe isn't distorted */
  .yt-polaroid.is-playing {
    transform: rotate(0deg) rotateX(0deg) rotateY(0deg);
  }

  /* ========== PAPER GRAIN ========== */
  .polaroid-grain {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.03;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
    background-repeat: repeat;
    z-index: 5;
  }

  /* ========== PHOTO AREA ========== */
  .polaroid-photo {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    overflow: hidden;
  }

  .polaroid-thumbnail {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .yt-iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
  }

  /* ========== PLAY BUTTON ========== */
  .play-btn {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    z-index: 3;
    transition: opacity 0.15s ease;
  }

  .play-btn:hover .play-bg {
    fill: #cc0000;
    fill-opacity: 0.95;
  }

  .play-btn:focus-visible {
    outline: 2px solid #fff;
    outline-offset: -4px;
    border-radius: 4px;
  }

  .play-icon {
    width: 56px;
    height: 40px;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
    transition: transform 0.15s ease;
  }

  .play-btn:hover .play-icon {
    transform: scale(1.08);
  }

  /* ========== FALLBACK ========== */
  .polaroid-fallback {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    background: var(--color-paper-dark, #edeae4);
  }

  .yt-logo-fallback {
    width: 48px;
    height: 34px;
    color: var(--color-ink-muted, #6b7280);
  }

  .fallback-text {
    font-size: 0.7rem;
    color: var(--color-ink-muted, #6b7280);
    font-style: italic;
  }

  /* ========== CAPTION ========== */
  .polaroid-caption {
    padding: 10px 2px 14px 2px;
    min-height: 52px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .caption-title {
    font-size: 0.78rem;
    font-weight: 500;
    line-height: 1.3;
    color: var(--color-ink, #1f2937);
    /* 2-line truncation */
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .caption-meta {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .caption-date {
    font-size: 0.65rem;
    color: var(--color-ink-muted, #6b7280);
    letter-spacing: 0.01em;
  }

  /* ========== NEW BADGE ========== */
  .new-badge {
    display: inline-block;
    padding: 1px 6px;
    font-size: 0.55rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    background: var(--color-accent-coral, #e07b67);
    color: #fff;
    border-radius: 2px;
    line-height: 1.5;
  }

  /* ========== TAPE DECORATION ========== */
  .polaroid-tape {
    position: absolute;
    top: -7px;
    left: 50%;
    transform: translateX(-50%) rotate(1deg);
    width: 52px;
    height: 16px;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.55) 0%,
      rgba(240, 238, 228, 0.75) 50%,
      rgba(255, 255, 255, 0.5) 100%
    );
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
    z-index: 6;
  }

  /* ========== RESPONSIVE ========== */
  @media (max-width: 640px) {
    .yt-polaroid {
      width: 220px;
      padding: 8px 8px 0 8px;
    }

    .play-icon {
      width: 44px;
      height: 32px;
    }

    .polaroid-caption {
      padding: 8px 2px 12px 2px;
      min-height: 44px;
    }

    .caption-title {
      font-size: 0.72rem;
    }

    .polaroid-tape {
      width: 42px;
      height: 13px;
    }
  }

  /* ========== REDUCED MOTION ========== */
  @media (prefers-reduced-motion: reduce) {
    .yt-polaroid,
    .yt-polaroid:hover {
      transition: none;
      transform: rotate(-2deg) !important;
    }

    .yt-polaroid.is-playing {
      transform: rotate(0deg) !important;
    }

    .play-icon,
    .play-btn:hover .play-icon {
      transition: none;
      transform: none !important;
    }
  }

  .no-motion {
    --tilt-x: 0deg !important;
    --tilt-y: 0deg !important;
  }
  .polaroid-photo.player-room { min-height: 200px; }
  a.caption-title { overflow-wrap: anywhere; background-image: none; text-shadow: none; text-decoration: underline; text-underline-offset: 0.15em; }
  a.caption-title:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
</style>
