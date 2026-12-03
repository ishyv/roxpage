<script lang="ts">
	import SectionPageLayout from '$lib/features/shared/SectionPageLayout.svelte';
	import { vtName } from '$lib/ux/view-transitions';
	import GalleryPrint from './GalleryPrint.svelte';
	import type { GalleryPageProps } from './gallery.model';

	let {
		title = 'Gallery',
		items = [],
		unavailable = false,
		class: className = ''
	}: GalleryPageProps = $props();

	let broken = $state<Record<string, boolean>>({});
	const hasBroken = $derived(items.some((item) => broken[item.id]));
</script>

<SectionPageLayout
	{title}
	sectionId="gallery"
	subtitle="Published archive sheets and community memories."
	description="Browse the published gallery of Rox artwork and archive pieces."
	viewTransitionName={vtName('gallery')}
	class={className}
>
	<div class="room-floor">
		<div class="collection-heading">
			<span>Archive contact sheets · {items.length} published {items.length === 1 ? 'work' : 'works'}</span>
			<a class="sequence-jump" href="/#works">Interactive studio collection →</a>
		</div>

		{#if unavailable}
			<p class="notice" role="status">The gallery registry is temporarily unavailable.</p>
		{:else if items.length === 0}
			<p class="notice">No published artwork available right now.</p>
		{:else}
			{#if hasBroken}
				<p class="notice" role="status">Some images could not be loaded.</p>
			{/if}
			<ol class="prints">
				{#each items as item, i (item.id)}
					<li
						class={{
							featured: item.size === 'large',
							vertical: item.size === 'medium-v',
							upright: (item.height ?? 0) > (item.width ?? 0)
						}}
					>
						<GalleryPrint
							{item}
							ordinal={i + 1}
							sizes={item.size === 'large'
								? '(max-width: 740px) 90vw, ' +
									((item.height ?? 0) > (item.width ?? 0) ? '620px' : '1024px')
								: '(max-width: 740px) 90vw, 520px'}
							link
							priority={i === 0}
							onBroken={(id) => (broken[id] = true)}
						/>
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</SectionPageLayout>

<style>
	.collection-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
		border-bottom: 1px solid rgba(59, 150, 221, 0.28);
		padding-bottom: 0.85rem;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--rox-ink-soft);
	}

	.sequence-jump {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		color: var(--rox-cerulean) !important;
		letter-spacing: 0.01em;
		text-transform: none;
		font-size: 0.86rem;
	}

	.sequence-jump:hover {
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	.prints {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: clamp(1.2rem, 3.6vw, 3.5rem);
		row-gap: clamp(1.5rem, 4.5vw, 4.5rem);
		align-items: start;
		margin: 1.75rem 0 0 !important;
		padding: 0;
		list-style: none;
	}

	.prints li {
		grid-column: span 6;
		min-width: 0;
		margin: 0;
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.12);
		padding: clamp(10px, 1.4vw, 18px);
		box-shadow: 0 10px 26px rgba(21, 29, 43, 0.06);
	}

	.prints li:nth-child(even):not(.featured) {
		margin-top: clamp(0rem, 4vw, 4rem);
	}

	.prints li.featured {
		grid-column: 2 / span 10;
	}

	.prints li.featured:nth-child(even) {
		grid-column: 3 / span 10;
	}

	.prints li.upright.featured {
		width: min(100%, 41rem) !important;
		justify-self: center;
	}

	.prints li.vertical {
		max-width: 26rem !important;
		justify-self: center;
	}

	.notice {
		margin: 1.5rem 0 !important;
		padding: 1rem 1.15rem;
		background: rgba(59, 150, 221, 0.08);
		border-left: 3px solid var(--rox-cerulean);
		color: var(--rox-ink);
	}

	@media (max-width: 740px) {
		.prints {
			grid-template-columns: minmax(0, 1fr);
		}

		.prints li,
		.prints li.featured,
		.prints li.featured:nth-child(even) {
			grid-column: auto;
		}

		.prints li:nth-child(even):not(.featured) {
			margin-top: 0;
		}
	}
</style>
