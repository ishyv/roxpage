<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { MarginNote } from "$lib/effects";
  import LinkCard from "$lib/ui/LinkCard.svelte";
  import RivalSocial from "$lib/ui/RivalSocial.svelte";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";
  import {
    faDiscord,
    faTwitch,
    faYoutube,
  } from "@fortawesome/free-brands-svg-icons";
  import { faCoffee } from "@fortawesome/free-solid-svg-icons";
  import type { IconDefinition } from "@fortawesome/free-brands-svg-icons";

  interface SocialLink {
    label: string;
    url: string;
    icon: IconDefinition | string;
  }

  interface Props {
    title?: string;
    links?: SocialLink[];
    twitterUrl?: string;
    blueskyUrl?: string;
    class?: string;
  }

  let {
    title = "Find Me Here",
    links = [
      {
        label: "Twitch",
        url: "https://www.twitch.tv/roxxannexp",
        icon: faTwitch,
      },
      {
        label: "YouTube",
        url: "https://www.youtube.com/@RoxxanneXP",
        icon: faYoutube,
      },
      {
        label: "Discord",
        url: "https://discord.com/invite/YJgjHhy3b2",
        icon: faDiscord,
      },
      {
        label: "Cookie Tip Jar (Ko-fi)",
        url: "https://ko-fi.com/roxxannexp",
        icon: faCoffee,
      },
    ],
    twitterUrl = "https://twitter.com/roxxannexp",
    blueskyUrl = "https://bsky.app/profile/roxxannexp.bsky.social",
    class: className = "",
  }: Props = $props();
</script>

<section id="links" class="links-section {className} relative overflow-hidden" style="view-transition-name: section-links">
  <!-- Section decor background layer -->
  <SectionDecor variant="links" />

  <!-- Glass Grid Backdrop -->
  <div class="glass-grid-layer" aria-hidden="true">
    <div class="grid-mesh"></div>
    <div class="prismatic-beams"></div>
  </div>

  <!-- Rainbow Drips -->
  <div class="drip-container" aria-hidden="true">
    {#each Array(8) as _, i}
      <div 
        class="rainbow-drip" 
        style="
          --x: {10 + i * 12}%; 
          --delay: {i * 0.4}s; 
          --h: {100 + (i % 3) * 50}px;
          --gradient: linear-gradient(to bottom, transparent, {['#ffb7b2', '#ffdac1', '#e2f0cb', '#b5ead7', '#c7ceea'][i % 5]});
        "
      ></div>
    {/each}
  </div>

  <OrnamentStamp id="links-ornament-cr" position="center-right" motif="inkRule" scale={1.8} rotation={90} opacity={0.03} offsetX="2%" />
  
  <div class="links-container relative z-10">
    <h2 class="links-title font-serif" use:reveal>{title}</h2>

    <div class="links-grid">
      {#each links as link, i}
        <div 
          class="link-wrapper"
          use:reveal={{ delay: 200 + (i * 50), scale: 0.9, duration: 400 }}
        >
          <LinkCard 
            label={link.label}
            href={link.url}
            icon={link.icon}
            accent={i % 2 === 0 ? 'var(--color-accent-coral)' : 'var(--color-accent-blue)'}
          />
        </div>
      {/each}
      
      <!-- Twitter vs Bluesky rivalry artifact -->
      <div 
        class="link-wrapper"
        use:reveal={{ delay: 200 + (links.length * 50), scale: 0.9, duration: 400 }}
      >
        <RivalSocial {twitterUrl} {blueskyUrl} />
      </div>
    </div>
    
    <!-- Scribble margin note -->
    <MarginNote text="stalk responsibly ♡" position="bottom-right" delay={500} />
  </div>
</section>

<style>
  .links-section {
    padding: 6rem 1.5rem;
    background: var(--color-paper-edge);
    position: relative;
    z-index: 1;
    overflow: hidden;
  }

  /* Glass Grid System */
  .glass-grid-layer {
    position: absolute;
    inset: 1.5rem;
    background: rgba(255, 255, 255, 0.2);
    backdrop-filter: blur(12px) saturate(160%);
    -webkit-backdrop-filter: blur(12px) saturate(160%);
    border: 1px solid rgba(255, 255, 255, 0.4);
    border-radius: 20px;
    z-index: 0;
    overflow: hidden;
    box-shadow: 
      inset 0 0 40px rgba(255, 255, 255, 0.3),
      0 12px 32px rgba(0, 0, 0, 0.04);
  }

  .grid-mesh {
    position: absolute;
    inset: 0;
    background-image: 
      linear-gradient(to right, rgba(0, 0, 0, 0.05) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 1px, transparent 1px);
    background-size: 40px 40px;
    opacity: 0.5;
  }

  .prismatic-beams {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 20% 30%, rgba(255, 183, 178, 0.1), transparent 40%),
                radial-gradient(circle at 80% 70%, rgba(181, 234, 215, 0.1), transparent 40%);
    filter: blur(40px);
  }

  /* Rainbow Drips Animation */
  .drip-container {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }

  .rainbow-drip {
    position: absolute;
    top: 0;
    left: var(--x);
    width: 3px;
    height: var(--h);
    background: var(--gradient);
    opacity: 0.6;
    border-radius: 0 0 100px 100px;
    transform-origin: top;
    animation: drip-flow 4s ease-in-out infinite alternate;
    animation-delay: var(--delay);
    filter: blur(0.5px);
  }

  @keyframes drip-flow {
    0% { transform: scaleY(0.8) translateY(0); opacity: 0.3; }
    100% { transform: scaleY(1.2) translateY(10px); opacity: 0.7; }
  }

  .links-container {
    max-width: 800px;
    margin: 0 auto;
    text-align: center;
    position: relative;
  }

  .links-title {
    font-size: 2.5rem;
    font-weight: 700;
    color: var(--color-ink);
    margin: 0 0 4rem 0;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }

  .links-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 2.5rem;
  }
  
  .link-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    transition: transform 0.3s var(--transition-bounce);
  }

  .link-wrapper:hover {
    transform: scale(1.05) translateY(-5px);
  }

  @media (max-width: 768px) {
    .links-section {
      padding: 4rem 1rem;
    }
    
    .glass-grid-layer {
      inset: 0.75rem;
    }

    .links-grid {
      gap: 1.5rem;
    }

    .rainbow-drip {
      width: 2px;
      opacity: 0.4;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rainbow-drip {
      animation: none !important;
    }
    .link-wrapper:hover {
      transform: none !important;
    }
  }
</style>
          