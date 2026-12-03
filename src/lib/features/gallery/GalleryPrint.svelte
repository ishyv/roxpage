<script lang="ts">
	import ResponsiveImage from '$lib/ui/ResponsiveImage.svelte';
	import type { GalleryItem } from './gallery.model';

	let { item, ordinal, sizes, onBroken, link = false, priority = false }: {
		item: GalleryItem; ordinal: number; sizes: string; onBroken: (id: string) => void; link?: boolean; priority?: boolean
	} = $props();
	const title = $derived(item.caption?.trim() || item.alt || 'Untitled');
	const src = $derived(item.remoteUrl || item.fallbackSrc || item.src);
	const safeLink = $derived(src && (/^https:\/\//i.test(src) || src.startsWith('/rox_page_assets/')) ? src : null);
	const image = $derived(item.remoteUrl ? { ...item, fallbackSrc: item.remoteUrl, sources: undefined } : item);
</script>

<figure class="print">
	<div class="mat">
		{#if src}
			<ResponsiveImage {image} {sizes} loading={priority ? 'eager' : 'lazy'} fetchpriority={priority ? 'high' : 'auto'}
				on:error={() => onBroken(item.id)} />
		{:else}
			<div class="unavailable">Image unavailable</div>
		{/if}
	</div>
	<figcaption>
		<span class="ordinal">{String(ordinal).padStart(2, '0')}</span>
		<span class="title">{title}</span>
		{#if link && safeLink}
			<a href={safeLink} target="_blank" rel="noopener noreferrer" aria-label={'Open image: ' + title + ' (new tab)'}>Open image <span aria-hidden="true">↗</span></a>
		{/if}
	</figcaption>
</figure>

<style>
	.print { max-width: none; margin: 0; }
	.mat { padding: clamp(0.35rem, 1.15vw, 0.9rem); background: #e0d4c3; }
	.mat :global(.ri-wrap) { height: auto; }
	.mat :global(.ri-img) { opacity: 1; height: auto; max-width: none; object-fit: contain; }
	.unavailable { aspect-ratio: 4 / 3; display: grid; place-items: center; color: #564b49; }
	figcaption {
		max-width: none; float: none; clear: none; margin: 0;
		display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.45rem 0.85rem;
		padding: 0.58rem 0 0.15rem; font-size: 0.87rem;
	}
	.ordinal { color: #564b49; font-variant-numeric: tabular-nums; font-size: 0.75rem; }
	.title { font-weight: 600; }
	a { display: inline-flex; gap: 0.35rem; align-items: center; min-height: 44px; color: #151c30; margin-inline-start: auto; text-underline-offset: 0.23em; }
	a:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
</style>
