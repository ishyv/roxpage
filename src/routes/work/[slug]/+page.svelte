<script lang="ts">
	import { goto } from '$app/navigation';
	import WorkArt from '$lib/features/workroom/WorkArt.svelte';
	import SaveWork from '$lib/features/workroom/SaveWork.svelte';
	import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
	import StudioFooter from '$lib/features/studio/StudioFooter.svelte';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';
	import { typeLabel } from '$lib/features/workroom/workroom';

	let { data } = $props();

	const work = $derived(data.work);
	const comic = $derived(work.kind === 'comics');
	const prevWork = $derived(data.prevWork);
	const nextWork = $derived(data.nextWork);

	function handleKeydown(event: KeyboardEvent) {
		if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			(target.isContentEditable ||
				['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName))
		) {
			return;
		}
		if (event.key === 'ArrowLeft' && prevWork) {
			event.preventDefault();
			void goto('/work/' + prevWork.slug);
		} else if (event.key === 'ArrowRight' && nextWork) {
			event.preventDefault();
			void goto('/work/' + nextWork.slug);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>{work.title} · RoxxanneXP</title>
</svelte:head>

<div class="rox-studio">
	<WorkroomHeader />

	<main>
		<!-- Act VI: Borderless Darkroom Inspection Stage -->
		<section class={['detail', { comic }]} aria-labelledby="plate-title">
			<div class="darkroom-backdrop" aria-hidden="true">
				<img
					src="/rox_page_assets/workroom/studio-chiaroscuro-1600.webp"
					alt=""
					width="1600"
					height="900"
					decoding="async"
					fetchpriority="low"
				/>
			</div>

			<div class="detail-bar">
				<a class="back" href="/#works">← All work</a>
				{#if prevWork || nextWork}
					<nav class="plate-stepper" aria-label="Adjacent pieces">
						{#if prevWork}
							<a href={'/work/' + prevWork.slug} title={'Previous: ' + prevWork.title}>
								← Previous
							</a>
						{/if}
						{#if nextWork}
							<a href={'/work/' + nextWork.slug} title={'Next: ' + nextWork.title}>
								Next →
							</a>
						{/if}
					</nav>
				{/if}
			</div>

			<div class="detail-stage">
				<figure
					class={['plate', { 'warm-paper-backing': Boolean(work.blendOnPaper) || comic }]}
					style:view-transition-name="active-work-plate"
				>
					<WorkArt
						{work}
						priority
						sizes={comic ? '(max-width: 760px) 94vw, 640px' : '(max-width: 860px) 94vw, 62vw'}
					/>
				</figure>

				<div class="copy">
					<p class="medium">
						{typeLabel(work.kind)}
						{#if work.source?.date}
							<span> · </span>
							<time datetime={work.source.date}>
								{new Intl.DateTimeFormat('en-US', {
									dateStyle: 'medium',
									timeZone: 'UTC'
								}).format(new Date(work.source.date))}
							</time>
						{/if}
					</p>

					<h1 id="plate-title" data-plate-heading tabindex="-1">{work.title}</h1>

					{#if work.description}
						<p class="description">{work.description}</p>
					{/if}

					<div class="actions">
						{#if work.source}
							<a class="primary" href={work.source.url}>
								{work.source.label} <span aria-hidden="true">↗</span>
							</a>
						{:else}
							<a class="primary" href={work.original}>
								{comic ? 'Open original comic' : 'View original image'} <span aria-hidden="true">↗</span>
							</a>
						{/if}
						{#key work.slug}
							<SaveWork slug={work.slug} tone="dark" />
						{/key}
					</div>

					{#if work.credit?.url}
						<a class="credit" href={work.credit.url}>Source: {work.credit.name}</a>
					{:else if work.credit}
						<p class="credit">Source: {work.credit.name}</p>
					{:else}
						<p class="credit">From the RoxPage artwork archive.</p>
					{/if}
				</div>
			</div>

			<!-- Angled Blade Cut into Unboxed Continuation Strip -->
			{#if data.related.length}
				<div class="plate-to-sheet" aria-hidden="true">
					<svg viewBox="0 0 1440 96" preserveAspectRatio="none" focusable="false">
						<polygon fill="var(--rox-sheet)" points="0,88 1440,12 1440,96 0,96" />
					</svg>
				</div>
			{/if}
		</section>

		{#if data.related.length}
			<section class="ruled-surface next" aria-labelledby="related">
				<div class="next-inner">
					<h2 id="related">Keep <em>looking.</em></h2>
					<div class="related">
						{#each data.related as item (item.slug)}
							<a
								class={['related-card', { 'paper-blend': Boolean(item.blendOnPaper) }]}
								href={'/work/' + item.slug}
								onpointerdown={() => activePlate.arm(item.slug, 'related')}
								onclick={() => activePlate.arm(item.slug, 'related')}
							>
								<div
									class={[
										'related-image',
										item.aspect,
										{ 'ink-multiply': Boolean(item.blendOnPaper) }
									]}
								>
									<WorkArt work={item} sizes="(max-width: 760px) 88vw, 28vw" />
								</div>
								<span class="related-caption">
									<span class="related-title">{item.title}</span>
									<small>{typeLabel(item.kind)} <span aria-hidden="true">↗</span></small>
								</span>
							</a>
						{/each}
					</div>
				</div>
			</section>
		{/if}
	</main>

	<StudioFooter />
</div>

<style>
	.detail {
		position: relative;
		background:
			radial-gradient(54% 64% at 34% 38%, rgba(240, 190, 103, 0.13) 0%, rgba(7, 10, 18, 0) 72%),
			var(--rox-night);
		color: var(--rox-ivory-text);
		overflow: clip;
		isolation: isolate;
	}

	.darkroom-backdrop {
		position: absolute;
		inset: 0;
		z-index: 0;
		opacity: 0.24;
		mix-blend-mode: lighten;
		pointer-events: none;
		mask-image: linear-gradient(180deg, #000 0%, transparent 90%);
	}

	.darkroom-backdrop img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: right top;
	}

	.detail-bar {
		position: relative;
		z-index: 2;
		max-width: 1480px;
		margin-inline: auto !important;
		padding: 6px clamp(16px, 5vw, 84px) 14px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 0.88rem;
		color: var(--rox-ivory-muted);
	}

	.back:hover {
		color: var(--rox-ivory-text);
	}

	.plate-stepper {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		font-size: 0.86rem;
	}

	.plate-stepper a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--rox-lamp-bright);
	}

	.plate-stepper a:hover {
		text-decoration: underline;
		text-underline-offset: 0.26em;
	}

	/*
	 * Unboxed Darkroom Inspection Stage:
	 * Single-plane suspended artwork + nocturnal margin copy anchored by one crimson rule.
	 */
	.detail-stage {
		position: relative;
		z-index: 2;
		max-width: 1480px;
		margin-inline: auto !important;
		padding: clamp(8px, 1.8vw, 24px) clamp(16px, 5vw, 84px) clamp(38px, 6vw, 76px);
		display: grid;
		grid-template-columns: minmax(0, 1.45fr) minmax(280px, 0.85fr);
		align-items: center;
		gap: clamp(28px, 5vw, 76px);
	}

	.detail.comic .detail-stage {
		grid-template-columns: minmax(0, 620px) minmax(280px, 0.78fr);
		align-items: start;
		justify-content: center;
	}

	.plate {
		margin: 0 !important;
		justify-self: center;
		filter: drop-shadow(0 38px 82px rgba(0, 0, 0, 0.78));
	}

	.plate.warm-paper-backing {
		background: linear-gradient(160deg, #fcf8ee 0%, var(--rox-sheet) 100%);
		padding: clamp(8px, 1.2vw, 14px);
	}

	.plate.warm-paper-backing :global(img) {
		mix-blend-mode: multiply;
	}

	.plate :global(img) {
		max-height: min(80svh, 880px);
		max-width: 100%;
		width: auto;
		height: auto;
		margin-inline: auto;
		object-fit: contain;
	}

	.detail.comic .plate :global(img) {
		max-height: none;
		width: 100%;
		max-width: 600px;
		mix-blend-mode: normal;
	}

	.copy {
		position: sticky;
		top: 32px;
		border-left: 1.5px solid var(--rox-margin);
		padding-left: clamp(18px, 2.6vw, 32px);
		display: grid;
		gap: 1rem;
	}

	.medium {
		margin: 0 !important;
		font-size: 0.78rem;
		font-weight: 650;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--rox-lamp);
	}

	.copy h1 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-weight: 400;
		font-size: clamp(2.85rem, 5.4vw, 4.9rem);
		line-height: 0.88;
		letter-spacing: -0.048em;
		color: var(--rox-ivory-text);
		overflow-wrap: anywhere;
	}

	.description {
		margin: 0 !important;
		font-size: clamp(0.95rem, 1.18vw, 1.05rem);
		line-height: 1.56;
		color: var(--rox-ivory-muted);
		max-width: 38ch !important;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 0.35rem;
		align-items: center;
	}

	.primary {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 1.05rem;
		background: var(--rox-lamp);
		color: var(--rox-ink) !important;
		font-size: 0.88rem;
		font-weight: 700;
	}

	.primary:hover {
		background: var(--rox-lamp-bright);
	}

	.credit {
		display: block !important;
		margin: 0.25rem 0 0 !important;
		font-size: 0.8rem;
		color: rgba(183, 194, 214, 0.72);
	}

	a.credit:hover {
		color: var(--rox-lamp-bright);
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	.plate-to-sheet {
		position: relative;
		z-index: 2;
		height: clamp(48px, 6.5vw, 88px);
		pointer-events: none;
	}

	.plate-to-sheet svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Unboxed Continuation Strip */
	.next-inner {
		max-width: 1480px;
		margin-inline: auto !important;
		padding: clamp(28px, 4.5vw, 64px) clamp(18px, 5vw, 84px) clamp(48px, 6.5vw, 92px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	.next h2 {
		margin: 0 0 clamp(22px, 3.4vw, 38px) !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.4rem, 4.6vw, 4.1rem);
		line-height: 0.9;
		letter-spacing: -0.046em;
		color: var(--rox-ink);
	}

	.next h2 em {
		font-style: italic;
		color: var(--rox-margin);
	}

	.related {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(20px, 3vw, 40px);
		align-items: start;
	}

	.related-card {
		display: grid;
		gap: 0.65rem;
		min-width: 0;
		transition: transform 200ms var(--rox-ease-out);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.related-card:hover {
			transform: translateY(-4px);
		}
	}

	.related-image {
		aspect-ratio: 4 / 3;
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
		overflow: hidden;
	}

	.related-card:not(.paper-blend) .related-image {
		box-shadow: 0 18px 40px rgba(9, 14, 26, 0.14);
	}

	.related-image :global(picture) {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
	}

	.related-image :global(img) {
		max-width: 100%;
		max-height: 100%;
		width: auto;
		height: auto;
		object-fit: contain;
	}

	.related-caption {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
		padding-top: 0.45rem;
		border-top: 1px solid rgba(21, 29, 43, 0.15);
	}

	.related-title {
		font-family: var(--rox-font-display);
		font-size: clamp(1.15rem, 1.5vw, 1.42rem);
		color: var(--rox-ink);
	}

	.related-caption small {
		font-size: 0.74rem;
		color: var(--rox-ink-soft);
	}

	@media (max-width: 860px) {
		.detail-stage,
		.detail.comic .detail-stage {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}

		.plate :global(img) {
			max-height: 68svh;
		}

		.copy {
			position: static;
		}

		.next-inner {
			padding: 24px 16px 40px calc(var(--rox-spine-offset) + 12px);
		}

		.related {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
	}
</style>
