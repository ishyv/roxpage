<script lang="ts">
	import { vtName } from '$lib/ux/view-transitions';
	import GalleryPrint from './GalleryPrint.svelte';
	import type { GalleryPageProps } from './gallery.model';

	let { title = 'Gallery', items = [], unavailable = false, class: className = '' }: GalleryPageProps = $props();
	let broken = $state<Record<string, boolean>>({});
	const hasBroken = $derived(items.some(item => broken[item.id]));
</script>

<section id="gallery" class="gallery-room {className}" aria-labelledby="gallery-title">
	<header class="room-heading">
		<div class="heading-inner">
			<a href="/">← Back to home</a>
			<h1 id="gallery-title">{title}<span aria-hidden="true">.</span></h1>
			<p>Fan art &amp; memories from who knows where</p>
		</div>
	</header>

	<div class="room-floor" style="view-transition-name: {vtName('gallery')}" data-cursor-tool>
		<div class="collection-heading">
			<span>RoxxanneXP / Gallery</span><span>{items.length} works</span>
		</div>
		{#if unavailable}
			<p class="notice" role="status">The gallery is temporarily unavailable.</p>
		{:else if items.length === 0}
			<p class="notice">No artwork available yet.</p>
		{:else}
			{#if hasBroken}<p class="notice" role="status">Some images could not be loaded.</p>{/if}
			<ol class="prints">
				{#each items as item, i (item.id)}
					<li class={{ featured: item.size === 'large', vertical: item.size === 'medium-v', upright: (item.height ?? 0) > (item.width ?? 0) }}>
						<GalleryPrint {item} ordinal={i+1} sizes={item.size === 'large' ? '(max-width: 740px) 90vw, ' + ((item.height ?? 0) > (item.width ?? 0) ? '620px' : '1024px') : '(max-width: 740px) 90vw, 520px'}
							link priority={i === 0} onBroken={(id) => (broken[id] = true)} />
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</section>

<style>
	.gallery-room {
		font-family: var(--font-family-sans, system-ui, sans-serif);
		padding: 0 !important;
		position: relative;
		background: #f0e8d8;
		color: #151c30;
		min-height: 100svh;
	}
	.room-heading { background: #151c30; color: #f0e8d8; }
	.heading-inner, .room-floor {
		width: min(100% - clamp(2rem, 14vw, 17.5rem), 76rem);
		margin-inline: auto;
	}
	.heading-inner { padding-block: clamp(1.3rem, 4vw, 3rem) clamp(2.2rem, 5vw, 4.6rem); }
	.heading-inner a { display: inline-flex; align-items: center; min-height: 44px; color: #f0e8d8; }
	h1 { margin: 0.15em 0; color: inherit; font: 400 clamp(4.5rem, 10vw, 9rem)/0.88 ETBook, Georgia, serif; letter-spacing: -0.065em; }
	h1 span { color: #92acce; }
	.heading-inner p { margin: 0; color: #b9af9c; width: auto; font-size: 1rem; }
	.room-floor { padding-block: 1.1rem 4rem; }
	.collection-heading {
		display: flex; justify-content: space-between; gap: 1rem;
		border-bottom: 1px solid #564b4947; padding-bottom: 0.8rem;
		font-size: 0.75rem; letter-spacing: 0.11em; text-transform: uppercase; color: #564b49;
	}
	.prints {
		display: grid; grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: clamp(1.2rem, 4vw, 4rem); row-gap: clamp(1.5rem, 5vw, 5rem);
		align-items: start; margin: 1.5rem 0 0; padding: 0; list-style: none; width: auto;
	}
	.prints li { grid-column: span 6; min-width: 0; margin: 0; }
	.prints li:nth-child(even):not(.featured) { margin-top: clamp(0rem, 5vw, 5rem); }
	.prints li.featured { grid-column: 2 / span 10; }
	.prints li.featured:nth-child(even) { grid-column: 3 / span 10; }
	.prints li.upright.featured { width: min(100%, 41rem); justify-self: center; }
	.prints li.vertical { max-width: 24rem; justify-self: center; }
	.notice { color: #564b49; width: auto; }
	@media (max-width: 740px) {
		.heading-inner, .room-floor { width: calc(100% - 2.5rem); }
		.prints { display: grid; grid-template-columns: minmax(0, 1fr); }
		.prints li, .prints li.featured, .prints li.featured:nth-child(even) { grid-column: auto; }
		.prints li:nth-child(even):not(.featured) { margin-top: 0; }
	}
</style>
