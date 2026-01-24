<script lang="ts">
  import Frame from "$lib/comp/ui/Frame.svelte";
  import TwitchPreviewFrame from "./TwitchPreviewFrame.svelte";
  import type { TwitchStatus } from "$lib/twitch/liveStatus.svelte";

  interface Props {
    channel: string;
    status?: TwitchStatus | null;
    class?: string;
  }

  let { channel, status = null, class: className = "" }: Props = $props();
</script>

<div class="hero-live-preview {className}">
  <Frame variant="card" aspectRatio="16 / 9">
    <TwitchPreviewFrame channel={channel} status={status} />
  </Frame>
</div>

<style>
  .hero-live-preview {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: stretch;
    align-items: flex-start;
    padding: 1rem;
  }

  .hero-live-preview > :global(.frame) {
    flex: 1;
    max-width: 100%;
    height: auto;
  }

  @media (min-width: 1024px) {
    .hero-live-preview {
      padding: 0;
      align-items: center;
    }
  }
</style>
