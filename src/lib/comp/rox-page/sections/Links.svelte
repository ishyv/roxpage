<script lang="ts">
  import { onMount } from "svelte";
  import { reveal } from "$lib/motion/reveal";
  import { MarginNote } from "$lib/effects";
  import LinkArtifact from "$lib/ui/LinkArtifact.svelte";
  import YouTubePolaroid from "$lib/ui/YouTubePolaroid.svelte";
  import RivalSocial from "$lib/ui/RivalSocial.svelte";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";
  import {
    faDiscord,
    faTwitch,
  } from "@fortawesome/free-brands-svg-icons";
  import { faCoffee } from "@fortawesome/free-solid-svg-icons";

  interface Props {
    title?: string;
    twitterUrl?: string;
    blueskyUrl?: string;
    class?: string;
    home?: boolean;
  }

  let {
    title = "Find Me Here",
    twitterUrl = "https://twitter.com/roxxannexp",
    blueskyUrl = "https://bsky.app/profile/roxxannexp.bsky.social",
    class: className = "",
    home = false,
  }: Props = $props();

  // YouTube latest video state (fetched client-side, non-blocking)
  let ytData = $state<{
    videoId: string | null;
    title: string | null;
    publishedAt: string | null;
    thumbnail: string | null;
    error?: boolean;
  }>({ videoId: null, title: null, publishedAt: null, thumbnail: null });

  onMount(async () => {
    try {
      const res = await fetch('/api/youtube/latest');
      if (res.ok) {
        ytData = await res.json();
      } else {
        ytData = { videoId: null, title: null, publishedAt: null, thumbnail: null, error: true };
      }
    } catch {
      ytData = { videoId: null, title: null, publishedAt: null, thumbnail: null, error: true };
    }
  });

  // Twitch artifact (rendered explicitly in primary row)
  const twitchArtifact = {
    label: "Twitch",
    url: "https://www.twitch.tv/roxxannexp",
    icon: faTwitch,
    variant: "polaroid" as const,
    size: "large" as const,
  };

  // Secondary row artifacts
  const secondaryArtifacts = [
    {
      label: "Discord",
      url: "https://discord.com/invite/YJgjHhy3b2",
      icon: faDiscord,
      variant: "washi" as const,
      size: "small" as const,
    },
    {
      label: "Ko-fi",
      url: "https://ko-fi.com/roxxannexp",
      icon: faCoffee,
      variant: "ticket" as const,
      size: "small" as const,
    },
  ];
</script>

{#if className === 'folio-links'}
  <section id="links" class="link-folio" aria-label="Find Me Here" style="view-transition-name: section-links">
    <div class="link-index" data-cursor-tool>
      {#if home}<h2 class="folio-title">Find me here</h2>{:else}<p class="folio-kicker">Find me here</p>{/if}
      <ul aria-label="Rox’s channels">
        {#each [
          { id: 'twitch', label: 'Twitch', action: 'Watch live', url: twitchArtifact.url },
          { id: 'youtube', label: 'YouTube', action: 'Browse uploads', url: 'https://www.youtube.com/@RoxxanneXP' },
          { id: 'discord', label: 'Discord', action: 'Join the community', url: secondaryArtifacts[0].url },
          { id: 'kofi', label: 'Ko-fi', action: 'Support Rox', url: secondaryArtifacts[1].url },
          { id: 'twitter', label: 'X / Twitter', action: 'Old haunt', url: twitterUrl },
          { id: 'bluesky', label: 'Bluesky', action: 'Preferred', url: blueskyUrl }
        ] as destination (destination.id)}
          <li>
            <a href={destination.url}>
              <span class="link-glyph" data-platform={destination.id} aria-hidden="true">
                {#if destination.id === 'twitch'}
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M5 3.75h14.5v10.25l-3.75 3.75h-4.25l-2.75 2.75v-2.75H5V3.75Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" />
                    <path class="glyph-accent" d="M11.25 7.75v4.25M15.25 7.75v4.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
                  </svg>
                {:else if destination.id === 'youtube'}
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect x="2.75" y="5.25" width="18.5" height="13.5" rx="3.25" stroke="currentColor" stroke-width="1.65" />
                    <path class="glyph-accent" d="M10.25 9.35L15.35 12l-5.1 2.65V9.35Z" fill="currentColor" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" />
                  </svg>
                {:else if destination.id === 'discord'}
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M8.35 5.65c1.15-.45 2.35-.68 3.65-.68s2.5.23 3.65.68c1.75 1.45 2.9 4.25 3.1 8.35-1.15 1.4-2.65 2.3-4.3 2.8l-.92-1.65c.68-.22 1.3-.56 1.82-1-.95.48-2.12.78-3.35.78s-2.4-.3-3.35-.78c.52.44 1.14.78 1.82 1l-.92 1.65c-1.65-.5-3.15-1.4-4.3-2.8.2-4.1 1.35-6.9 3.1-8.35Z" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" />
                    <circle class="glyph-accent" cx="9.65" cy="11.35" r="1.15" fill="currentColor" />
                    <circle class="glyph-accent" cx="14.35" cy="11.35" r="1.15" fill="currentColor" />
                  </svg>
                {:else if destination.id === 'kofi'}
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4.25 8.25h11.25v5.5a4.5 4.5 0 0 1-4.5 4.5h-2.25a4.5 4.5 0 0 1-4.5-4.5v-5.5Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" />
                    <path d="M15.5 9.5h2a2.25 2.25 0 0 1 0 4.5h-2" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" />
                    <path d="M8.25 5.6c0-.85.65-1.25.65-2.1M11.65 5.6c0-.85.65-1.25.65-2.1" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
                    <path class="glyph-heart" d="M9.88 15.05s-2.18-1.35-2.18-2.72c0-.74.58-1.26 1.26-1.26.42 0 .74.2.92.52.18-.32.5-.52.92-.52.68 0 1.26.52 1.26 1.26 0 1.37-2.18 2.72-2.18 2.72Z" fill="currentColor" />
                  </svg>
                {:else if destination.id === 'twitter'}
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M4.75 4.75h3.6l10.9 14.5h-3.6L4.75 4.75Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" />
                    <path class="glyph-accent" d="M18.85 4.75L13.1 11.1M10.85 13.6l-5.7 5.65" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" />
                  </svg>
                {:else}
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 10.9C10.45 7.65 6.8 4.75 4.45 5.65c-1.55.58-1.75 3.1-.88 5.35.58 1.48 2.05 2.15 3.43 2.25-1.85.42-3.02 1.75-2.15 3.4.88 1.65 3.22 2.32 5.08.28.78-.86 1.48-2.12 2.07-3.28.59 1.16 1.29 2.42 2.07 3.28 1.86 2.04 4.2 1.37 5.08-.28.87-1.65-.3-2.98-2.15-3.4 1.38-.1 2.85-.77 3.43-2.25.87-2.25.67-4.77-.88-5.35-2.35-.9-6 2-7.55 5.25Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
                  </svg>
                {/if}
              </span>
              <span class="link-name">{destination.label}</span>
              <small>{destination.action} <span aria-hidden="true">↗</span></small>
            </a>
          </li>
        {/each}
      </ul>
      <p class="folio-aside">stalk responsibly ♡</p>
    </div>
    <div class="link-screen">
      <p class="folio-kicker">Latest upload</p>
      <YouTubePolaroid
        videoId={ytData.videoId} title={ytData.title} publishedAt={ytData.publishedAt}
        thumbnail={ytData.thumbnail} error={ytData.error}
      />
    </div>
  </section>
{:else}
<section id="links" class="links-section {className}" style="view-transition-name: section-links">
  <!-- Section decor background layer -->
  <SectionDecor variant="links" />

  <OrnamentStamp id="links-ornament-cr" position="center-right" motif="inkRule" scale={1.8} rotation={90} opacity={0.03} offsetX="2%" />
  
  <div class="links-container">
    <h2 class="links-title font-serif" use:reveal>
      <a href="#links" class="section-anchor" aria-label="Link to {title}">¶</a>
      {title}
    </h2>

    <!-- Pinboard backing surface -->
    <div class="pinboard" use:reveal={{ delay: 100, y: 20 }}>
      <!-- Board texture/decorations -->
      <div class="board-texture" aria-hidden="true"></div>
      <div class="board-corner-tape top-left" aria-hidden="true"></div>
      <div class="board-corner-tape top-right" aria-hidden="true"></div>
      
      <!-- Pinboard grid layout -->
      <div class="artifact-cluster">
        <!-- Large artifacts: Twitch + YouTube Polaroid -->
        <div class="cluster-row primary-row">
          <div 
            class="artifact-slot slot-large"
            use:reveal={{ delay: 200, scale: 0.9 }}
          >
            <LinkArtifact 
              label={twitchArtifact.label}
              href={twitchArtifact.url}
              icon={twitchArtifact.icon}
              variant={twitchArtifact.variant}
              size={twitchArtifact.size}
            />
          </div>
          <div 
            class="artifact-slot slot-youtube"
            use:reveal={{ delay: 300, scale: 0.9 }}
          >
            <YouTubePolaroid
              videoId={ytData.videoId}
              title={ytData.title}
              publishedAt={ytData.publishedAt}
              thumbnail={ytData.thumbnail}
              error={ytData.error}
            />
          </div>
        </div>

        <!-- Secondary row: Discord + Ko-fi + Rivalry -->
        <div class="cluster-row secondary-row">
          {#each secondaryArtifacts as artifact, i (artifact.label)}
            <div 
              class="artifact-slot slot-small"
              use:reveal={{ delay: 400 + (i * 100), scale: 0.9 }}
            >
              <LinkArtifact 
                label={artifact.label}
                href={artifact.url}
                icon={artifact.icon}
                variant={artifact.variant}
                size={artifact.size}
              />
            </div>
          {/each}
          
          <!-- Twitter vs Bluesky rivalry -->
          <div 
            class="artifact-slot slot-rivalry"
            use:reveal={{ delay: 600, scale: 0.9 }}
          >
            <RivalSocial {twitterUrl} {blueskyUrl} />
          </div>
        </div>
      </div>

      <!-- Decorative pin heads -->
      <div class="pin-head pin-1" aria-hidden="true"></div>
      <div class="pin-head pin-2" aria-hidden="true"></div>
      
      <!-- Faint pencil mark -->
      <div class="pencil-mark" aria-hidden="true"></div>
    </div>
    
    <!-- Scribble margin note -->
    <MarginNote text="stalk responsibly ♡" position="bottom-right" delay={700} />
  </div>
</section>

{/if}

<style>
  .links-section {
    padding: 5rem 1.5rem;
    background: var(--color-paper-edge);
    position: relative;
    z-index: 1;
    overflow: hidden;
  }

  .links-container {
    max-width: 900px;
    margin: 0 auto;
    position: relative;
    z-index: 10;
  }

  .links-title {
    font-size: 2.25rem;
    font-weight: 700;
    color: var(--color-ink);
    margin: 0 0 2.5rem 0;
    letter-spacing: -0.02em;
    text-align: center;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  /* ========== PINBOARD BACKING ========== */
  .pinboard {
    position: relative;
    background: linear-gradient(
      145deg,
      hsl(40, 30%, 92%) 0%,
      hsl(38, 25%, 88%) 50%,
      hsl(36, 28%, 90%) 100%
    );
    border: 1px solid hsl(35, 20%, 80%);
    border-radius: 6px;
    padding: 2.5rem 2rem;
    box-shadow: 
      0 4px 16px rgba(0, 0, 0, 0.08),
      0 2px 4px rgba(0, 0, 0, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.5);
    transform: rotate(-0.5deg);
    overflow: visible;
  }

  /* Board texture (subtle grain) */
  .board-texture {
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E");
    opacity: 0.5;
    pointer-events: none;
    border-radius: 6px;
  }

  /* Corner tape decorations */
  .board-corner-tape {
    position: absolute;
    width: 40px;
    height: 16px;
    background: rgba(255, 255, 255, 0.6);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    z-index: 5;
  }

  .board-corner-tape.top-left {
    top: -6px;
    left: 20px;
    transform: rotate(-15deg);
  }

  .board-corner-tape.top-right {
    top: -6px;
    right: 20px;
    transform: rotate(12deg);
  }

  /* ========== ARTIFACT CLUSTER LAYOUT ========== */
  .artifact-cluster {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .cluster-row {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 1.5rem;
  }

  .primary-row {
    gap: 2.5rem;
  }

  .secondary-row {
    gap: 1.25rem;
  }

  .artifact-slot {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .slot-large {
    z-index: 3;
  }

  .slot-youtube {
    z-index: 4;
  }

  .slot-small {
    z-index: 2;
  }

  .slot-rivalry {
    z-index: 1;
  }

  /* ========== DECORATIVE ELEMENTS ========== */
  /* Push pin heads */
  .pin-head {
    position: absolute;
    width: 10px;
    height: 10px;
    background: radial-gradient(circle at 30% 30%, 
      hsl(0, 50%, 55%) 0%,
      hsl(0, 45%, 45%) 50%,
      hsl(0, 40%, 35%) 100%
    );
    border-radius: 50%;
    box-shadow: 
      0 2px 3px rgba(0, 0, 0, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.3);
    z-index: 10;
  }

  .pin-1 {
    top: 1.5rem;
    left: 50%;
    transform: translateX(-50%);
  }

  .pin-2 {
    bottom: 1.5rem;
    right: 2rem;
    background: radial-gradient(circle at 30% 30%, 
      hsl(210, 50%, 55%) 0%,
      hsl(210, 45%, 45%) 50%,
      hsl(210, 40%, 35%) 100%
    );
  }

  /* Faint pencil mark */
  .pencil-mark {
    position: absolute;
    bottom: 2rem;
    left: 1.5rem;
    width: 30px;
    height: 1px;
    background: linear-gradient(90deg, 
      transparent 0%,
      rgba(100, 100, 100, 0.15) 30%,
      rgba(100, 100, 100, 0.2) 70%,
      transparent 100%
    );
    transform: rotate(-8deg);
  }

  /* ========== RESPONSIVE ========== */
  @media (max-width: 768px) {
    .links-section {
      padding: 4rem 1rem;
    }

    .links-title {
      font-size: 1.85rem;
      margin-bottom: 2rem;
    }

    .pinboard {
      padding: 2rem 1.25rem;
      transform: rotate(0deg);
    }

    .primary-row,
    .secondary-row {
      gap: 1rem;
    }

    .board-corner-tape {
      width: 32px;
      height: 12px;
    }
  }

  @media (max-width: 480px) {
    .cluster-row {
      flex-direction: column;
      gap: 1.25rem;
    }

    .pinboard {
      padding: 1.75rem 1rem;
    }

    .pin-head {
      width: 8px;
      height: 8px;
    }
  }

  /* ========== REDUCED MOTION ========== */
  @media (prefers-reduced-motion: reduce) {
    .pinboard {
      transform: none;
    }
  }

  .link-folio { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 0.82fr); align-items: start; gap: clamp(2rem, 6vw, 5.5rem); padding: 0 !important; }
  .link-index { min-width: 0; }
  .folio-title { margin: 0 0 0.75rem; font: 400 clamp(2.35rem, 5.4vw, 4.1rem)/1 var(--rox-font-display, ETBook, Georgia, serif); color: var(--rox-ink, #151d2b); }
  .link-index ul { margin: 0; padding: 0; list-style: none; width: auto; border-block-end: 1px solid rgba(59, 150, 221, 0.28); }
  .link-index li { margin: 0; border-block-start: 1px solid rgba(59, 150, 221, 0.28); }
  .link-index a {
    display: grid; grid-template-columns: 2.35rem minmax(0, 1fr) auto; align-items: center; min-height: 64px; gap: 0.85rem;
    color: var(--rox-ink, #151d2b); padding: 0 0.65rem 0 0.35rem; text-shadow: none; background-image: none; text-decoration: none;
    font: 400 clamp(1.35rem, 3.1vw, 2.2rem)/1.15 var(--rox-font-display, ETBook, Georgia, serif);
    transition: background-color 160ms ease, color 160ms ease;
  }
  .link-glyph {
    display: inline-flex; align-items: center; justify-content: center;
    width: 2.15rem; height: 2.15rem;
    color: var(--rox-ink-soft, #414f66);
    border-inline-end: 1px solid rgba(216, 67, 72, 0.28);
    padding-inline-end: 0.55rem;
    transition: color 160ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease;
  }
  .link-glyph svg { width: 1.25rem; height: 1.25rem; overflow: visible; }
  .link-glyph .glyph-accent { color: var(--rox-cerulean, #1968c8); transition: color 160ms ease; }
  .link-glyph .glyph-heart { color: var(--rox-margin, #d84348); }
  .link-name { min-width: 0; }
  .link-index a:hover, .link-index a:focus-visible { background: rgba(252, 250, 243, 0.78); }
  .link-index a:hover .link-name, .link-index a:focus-visible .link-name { text-decoration: underline; text-underline-offset: 0.22em; text-decoration-color: var(--rox-margin, #d84348); }
  .link-index a:hover .link-glyph, .link-index a:focus-visible .link-glyph { color: var(--rox-ink, #151d2b); border-color: rgba(216, 67, 72, 0.62); transform: translateX(2px); }
  .link-index a:hover .link-glyph .glyph-accent, .link-index a:focus-visible .link-glyph .glyph-accent { color: var(--rox-margin, #d84348); }
  .link-index a:focus-visible { outline: 2px solid var(--rox-cerulean, #1968c8); outline-offset: 2px; }
  .link-index small { color: var(--rox-ink-soft, #414f66); font: 600 0.8rem/1.4 var(--rox-font-sans, system-ui, sans-serif); text-align: end; }
  .folio-kicker { margin: 0 0 0.85rem !important; width: auto; color: var(--rox-margin, #d84348); font: 700 0.75rem/1.35 var(--rox-font-sans, system-ui, sans-serif); letter-spacing: 0.08em; text-transform: uppercase; }
  .folio-aside { margin: 1rem 0 0 !important; color: var(--rox-ink-soft, #414f66); width: auto; font: italic 1.12rem/1.35 var(--rox-font-display, ETBook, Georgia, serif); }
  .link-screen { min-width: 0; padding: clamp(1.1rem, 2.5vw, 1.85rem); background: var(--rox-night-raised, #141d2e); border: 1px solid rgba(235, 189, 107, 0.24); color: var(--rox-ivory-text, #f5ede0); box-shadow: 0 18px 40px rgba(8, 12, 22, 0.24); }
  .link-screen .folio-kicker { color: var(--rox-lamp, #ebbd6b); }
  .link-screen :global(.yt-polaroid-wrapper) { display: block; perspective: none; }
  .link-screen :global(.yt-polaroid) { transform: none !important; width: 100%; padding: 0; box-sizing: border-box; border-radius: 0; box-shadow: none; background: transparent; color: var(--rox-ivory-text, #f5ede0); }
  .link-screen :global(.polaroid-photo) { border: 1px solid rgba(197, 207, 223, 0.16); background: radial-gradient(circle at 50% 35%, #1a263d 0%, #0d1320 100%); }
  .link-screen :global(.polaroid-fallback) { background: radial-gradient(circle at 50% 35%, rgba(235, 189, 107, 0.08) 0%, rgba(13, 19, 32, 0.96) 78%); color: var(--rox-ivory-muted, #b5aa99); }
  .link-screen :global(.yt-logo-fallback) { color: var(--rox-lamp, #ebbd6b); opacity: 0.85; }
  .link-screen :global(.fallback-text) { color: var(--rox-ivory-muted, #b5aa99); font-size: 0.84rem; }
  .link-screen :global(.polaroid-caption) { padding: 0.85rem 0 0.15rem; min-height: 0; gap: 0.35rem; }
  .link-screen :global(.caption-title) { color: var(--rox-ivory-text, #f5ede0); font-family: var(--rox-font-display, ETBook, Georgia, serif); font-size: 1.18rem; line-height: 1.25; text-decoration-color: rgba(235, 189, 107, 0.55); }
  .link-screen :global(.caption-title:hover) { color: var(--rox-lamp-bright, #f6d58e); text-decoration-color: var(--rox-lamp, #ebbd6b); }
  .link-screen :global(.caption-date) { color: var(--rox-ivory-muted, #b5aa99); font-size: 0.74rem; }
  .link-screen :global(.new-badge) { background: rgba(235, 189, 107, 0.18); color: var(--rox-lamp-bright, #f6d58e); border: 1px solid rgba(235, 189, 107, 0.42); }
  .link-screen :global(:is(.polaroid-grain, .polaroid-tape)) { display: none; }
  @media (max-width: 740px) { .link-folio { grid-template-columns: minmax(0, 1fr); } }
  @media (prefers-reduced-motion: reduce) { .link-glyph { transition: none; transform: none !important; } }
</style>