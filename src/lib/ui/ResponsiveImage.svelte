<script lang="ts">
  /**
   * ResponsiveImage
   * - <picture> w/ AVIF + WebP sources
   * - LQIP background + intrinsic aspect-ratio to prevent CLS
   * - opt-in eager + fetchpriority for LCP image
   */

  export type ResponsiveSources = {
    avif?: string;
    webp?: string;
  };

  export type ResponsiveImageData = {
    alt: string;
    width?: number;
    height?: number;
    blurDataURL?: string;
    sources?: ResponsiveSources;
    fallbackSrc?: string;
    // Back-compat: allow plain src
    src?: string;
  };

  interface Props {
    image: ResponsiveImageData;
    class?: string;
    sizes?: string;
    loading?: 'lazy' | 'eager';
    fetchpriority?: 'high' | 'low' | 'auto';
    decoding?: 'async' | 'sync' | 'auto';
  }

  let {
    image,
    class: className = '',
    sizes = '100vw',
    loading = 'lazy',
    fetchpriority = 'auto',
    decoding = 'async'
  }: Props = $props();

  const src = $derived(() => image.fallbackSrc ?? image.src);
  const ratio = $derived(() =>
    image.width && image.height ? `${image.width} / ${image.height}` : undefined,
  );
  const styleVars = $derived(() => {
    const lqip = image.blurDataURL ?? '';
    return ratio()
      ? `--ri-aspect:${ratio()}; --ri-lqip:url('${lqip}')`
      : `--ri-lqip:url('${lqip}')`;
  });

  let loaded = $state(false);
</script>

<div
  class="ri-wrap {className}"
  style={styleVars()}
  data-loaded={loaded}
>
  <picture class="ri-picture">
    {#if image.sources?.avif}
      <source type="image/avif" srcset={image.sources.avif} sizes={sizes} />
    {/if}
    {#if image.sources?.webp}
      <source type="image/webp" srcset={image.sources.webp} sizes={sizes} />
    {/if}

    {#if src()}
      <img
        class="ri-img"
        src={src()}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={loading}
        decoding={decoding}
        fetchpriority={fetchpriority}
        onload={() => (loaded = true)}
      />
    {/if}
  </picture>
</div>

<style>
  .ri-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: block;
    overflow: hidden;

    /* Kill CLS: reserve layout */
    aspect-ratio: var(--ri-aspect, auto);

    /* LQIP */
    background-image: var(--ri-lqip);
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  .ri-picture {
    display: block;
    width: 100%;
    height: 100%;
  }

  .ri-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;

    /* Fade in over LQIP */
    opacity: 0;
    transition: opacity 220ms ease;
  }

  .ri-wrap[data-loaded="true"] .ri-img {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .ri-img {
      transition: none;
    }
  }
</style>
