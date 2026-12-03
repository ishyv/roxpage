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
          { label: 'Twitch', action: 'Watch live', url: twitchArtifact.url },
          { label: 'YouTube', action: 'Browse uploads', url: 'https://www.youtube.com/@RoxxanneXP' },
          { label: 'Discord', action: 'Join the community', url: secondaryArtifacts[0].url },
          { label: 'Ko-fi', action: 'Support Rox', url: secondaryArtifacts[1].url },
          { label: 'X / Twitter', action: 'Old haunt', url: twitterUrl },
          { label: 'Bluesky', action: 'Preferred', url: blueskyUrl }
        ] as destination (destination.label)}
          <li><a href={destination.url}><span>{destination.label}</span><small>{destination.action} <span aria-hidden="true">↗</span></small></a></li>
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
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; min-height: 62px; gap: 0.75rem;
    color: var(--rox-ink, #151d2b); padding: 0 0.65rem; text-shadow: none; background-image: none; text-decoration: none;
    font: 400 clamp(1.35rem, 3.1vw, 2.2rem)/1.15 var(--rox-font-display, ETBook, Georgia, serif);
    transition: background-color 150ms ease;
  }
  .link-index a:hover, .link-index a:focus-visible { background: #fcfaf3; text-decoration: underline; text-underline-offset: 0.22em; text-decoration-color: var(--rox-margin, #d84348); }
  .link-index a:focus-visible { outline: 2px solid var(--rox-cerulean, #1968c8); outline-offset: 2px; }
  .link-index small { color: var(--rox-ink-soft, #414f66); font: 600 0.8rem/1.4 var(--rox-font-sans, system-ui, sans-serif); text-align: end; }
  .folio-kicker { margin: 0 0 0.85rem !important; width: auto; color: var(--rox-margin, #d84348); font: 700 0.75rem/1.35 var(--rox-font-sans, system-ui, sans-serif); letter-spacing: 0.08em; text-transform: uppercase; }
  .folio-aside { margin: 1rem 0 0 !important; color: var(--rox-ink-soft, #414f66); width: auto; font: italic 1.12rem/1.35 var(--rox-font-display, ETBook, Georgia, serif); }
  .link-screen { min-width: 0; padding: clamp(1rem, 2.4vw, 2rem); background: var(--rox-night-raised, #141d2e); border: 1px solid rgba(235, 189, 107, 0.22); color: var(--rox-ivory-text, #f5ede0); box-shadow: 0 18px 40px rgba(8, 12, 22, 0.22); }
  .link-screen .folio-kicker { color: var(--rox-lamp, #ebbd6b); }
  .link-screen :global(.yt-polaroid-wrapper) { display: block; }
  .link-screen :global(.yt-polaroid) { transform: none !important; width: 100%; box-sizing: border-box; border-radius: 0; box-shadow: none; background: #fcfaf3; }
  .link-screen :global(:is(.polaroid-grain, .polaroid-tape)) { display: none; }
  @media (max-width: 740px) { .link-folio { grid-template-columns: minmax(0, 1fr); } }
</style>