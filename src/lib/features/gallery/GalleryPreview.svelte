<script lang="ts">
	import { vtName } from '$lib/ux/view-transitions';
	import GalleryPrint from './GalleryPrint.svelte';
	import type { GalleryPreviewProps } from './gallery.model';

	let { items = [], maxItems = 4, class: className = '' }: GalleryPreviewProps = $props();
	const selected = $derived(items.slice(0, maxItems));
	let broken = $state<Record<string, boolean>>({});
	const hasBroken = $derived(selected.some(item => broken[item.id]));
</script>

<section id="gallery" class="gallery-preview-section {className}" aria-labelledby="preview-gallery-title">
	<div class="preview-inner">
		<header>
			<div>
				<p>RoxxanneXP / Gallery</p>
				<h2 id="preview-gallery-title">Gallery</h2>
			</div>
			<a href="/gallery" data-sveltekit-preload-code="hover">Explore the gallery <span aria-hidden="true">↗</span></a>
		</header>

		<div style="view-transition-name: {vtName('gallery')}">
			{#if selected.length === 0}
				<p class="notice">No gallery items yet.</p>
			{:else}
				{#if hasBroken}<p class="notice" role="status">Some images could not be loaded.</p>{/if}
				<ol class="contact-sheet">
					{#each selected as item, i (item.id)}
						<li><GalleryPrint {item} ordinal={i+1} sizes="(max-width: 740px) 42vw, 300px" onBroken={(id) => (broken[id] = true)} /></li>
					{/each}
				</ol>
			{/if}
		</div>
	</div>
</section>

<style>
	.gallery-preview-section { background: #f0e8d8; color: #151c30; }
	.preview-inner { max-width: 77rem; margin-inline: auto; padding-inline: clamp(0.4rem, 4vw, 4rem); }
	header { display: flex; justify-content: space-between; align-items: end; gap: 1rem; flex-wrap: wrap; border-bottom: 1px solid #564b4947; padding-bottom: 0.95rem; }
	header p { color: #564b49; width: auto; margin: 0; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.11em; }
	h2 { margin: 0.18em 0 0; font: 400 clamp(3rem, 7vw, 6rem)/0.95 ETBook, Georgia, serif; letter-spacing: -0.065em; }
	a { display: inline-flex; align-items: center; gap: 0.6rem; min-height: 44px; font-weight: 600; color: #151c30; text-underline-offset: 0.24em; }
	a:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
	.contact-sheet {
		display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.2rem;
		align-items: start; width: auto; margin: 1rem 0 0; padding: 0; list-style: none;
	}
	.contact-sheet li { min-width: 0; margin: 0; }
	.notice { color: #564b49; width: auto; }
	@media (max-width: 740px) { .contact-sheet { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.85rem; } }
</style>
