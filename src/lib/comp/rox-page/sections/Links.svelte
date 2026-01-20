<script lang="ts">
  import Fa from "svelte-fa";
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";
  import {
    faDiscord,
    faTwitter,
    faTwitch,
    faYoutube,
    faInstagram,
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
        label: "Twitter",
        url: "https://twitter.com/roxxannexp",
        icon: faTwitter,
      },
      {
        label: "Discord",
        url: "https://discord.com/invite/YJgjHhy3b2",
        icon: faDiscord,
      },
      {
        label: "Instagram",
        url: "https://www.instagram.com/roxxannexp/",
        icon: faInstagram,
      },
      {
        label: "Cookie Tip Jar (Ko-fi)",
        url: "https://ko-fi.com/roxxannexp",
        icon: faCoffee,
      },
    ],
    class: className = "",
  }: Props = $props();
</script>

<section id="links" class="links-section {className} relative overflow-hidden">
  <OrnamentStamp id="links-ornament-cr" position="center-right" motif="inkRule" scale={1.8} rotation={90} opacity={0.05} offsetX="2%" />
  
  <div class="links-container relative z-10">
    <h2 class="links-title font-serif" use:reveal>{title}</h2>

    <div class="links-grid">
      {#each links as link, i}
        <a
          href={link.url}
          class="link-stamp btn-press depth-1 paper-tilt"
          target="_blank"
          rel="noopener noreferrer"
          use:reveal={{ delay: 200 + (i * 50), scale: 0.95, duration: 300 }}
        >
          <span class="stamp-icon">
            {#if typeof link.icon === "string"}
              {link.icon}
            {:else}
              <Fa icon={link.icon} />
            {/if}
          </span>
          <span class="stamp-label font-sans">{link.label}</span>
        </a>
      {/each}
    </div>
  </div>
</section>

<style>
  .links-section {
    padding: 4rem 1.5rem;
    background: var(--color-paper-edge);
  }

  .links-container {
    max-width: 600px;
    margin: 0 auto;
    text-align: center;
  }

  .links-title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-text);
    margin: 0 0 2rem 0;
  }

  .links-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 1rem;
  }

  .link-stamp {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.875rem 1.5rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    text-decoration: none;
    color: var(--color-text);
    position: relative;
    overflow: hidden;
  }

  /* Stamp edge effect */
  .link-stamp::before {
    content: "";
    position: absolute;
    inset: 2px;
    border: 1px dashed var(--color-border);
    border-radius: 1px;
    pointer-events: none;
  }

  .link-stamp:hover {
    background: var(--color-text);
    color: var(--color-paper);
    border-color: var(--color-text);
  }

  .link-stamp:hover::before {
    border-color: rgba(247, 243, 234, 0.2);
  }

  .link-stamp:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: 2px;
  }

  .stamp-icon {
    font-size: 1.25rem;
  }

  .stamp-label {
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: 0.05em;
  }

  @media (max-width: 480px) {
    .links-grid {
      flex-direction: column;
    }

    .link-stamp {
      width: 100%;
      justify-content: center;
    }
  }
</style>
