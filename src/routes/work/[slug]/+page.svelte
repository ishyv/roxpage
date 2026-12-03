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
		<section class={['detail', { comic }]} aria-labelledby="plate-title">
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
				<figure class="plate" style:view-transition-name="active-work-plate">
					<div class="plate-sheet">
						<WorkArt
							{work}
							priority
							sizes={comic ? '(max-width: 760px) 94vw, 660px' : '(max-width: 860px) 94vw, 58vw'}
						/>
					</div>
				</figure>

				<div class="copy ruled-note">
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
							<SaveWork slug={work.slug} tone="light" />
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
		</section>

		{#if data.related.length}
			<section class="ruled-surface next" aria-labelledby="related">
				<div class="next-inner">
					<div class="next-header">
						<p class="next-kicker">Continue through the folio</p>
						<h2 id="related">Keep <em>looking.</em></h2>
					</div>
					<div class="related">
						{#each data.related as item (item.slug)}
							<a
								class="related-card"
								href={'/work/' + item.slug}
								onpointerdown={() => activePlate.arm(item.slug, 'related')}
								onclick={() => activePlate.arm(item.slug, 'related')}
							>
								<div class={['related-image', item.aspect]}>
									<WorkArt work={item} sizes="(max-width: 760px) 88vw, 28vw" />
								</div>
								<span class="related-caption">
									<span>
										{item.title}
										<small>{typeLabel(item.kind)}</small>
									</span>
									<span aria-hidden="true">↗</span>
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
		background:
			radial-gradient(64% 70% at 30% 20%, rgba(235, 189, 107, 0.12) 0%, rgba(13, 19, 31, 0) 74%),
			linear-gradient(180deg, #0b101b 0%, var(--rox-night) 100%);
		color: var(--rox-ivory-text);
		padding: clamp(18px, 3vw, 38px) clamp(16px, 5vw, 84px) clamp(40px, 6vw, 88px) !important;
	}

	.detail-bar {
		max-width: 1440px;
		margin-inline: auto !important;
		margin-bottom: clamp(16px, 2.5vw, 28px);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		border-bottom: 1px solid rgba(197, 207, 223, 0.14);
		padding-bottom: 0.5rem;
	}

	.back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 0.9rem;
		font-weight: 650;
		color: var(--rox-ivory-text);
	}

	.back:hover {
		color: var(--rox-lamp-bright);
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.plate-stepper {
		display: flex;
		align-items: center;
		gap: 1.15rem;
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
		text-underline-offset: 0.25em;
	}

	.detail-stage {
		max-width: 1440px;
		margin-inline: auto !important;
		display: grid;
		grid-template-columns: minmax(0, 1.38fr) minmax(300px, 0.92fr);
		align-items: start;
		gap: clamp(22px, 4vw, 56px);
	}

	.detail.comic .detail-stage {
		grid-template-columns: minmax(0, 660px) minmax(280px, 0.8fr);
		justify-content: center;
	}

	.plate {
		margin: 0 !important;
		background: var(--rox-night-raised);
		border: 1px solid rgba(235, 189, 107, 0.2);
		padding: clamp(12px, 2vw, 24px);
		box-shadow: 0 28px 64px rgba(3, 6, 14, 0.62);
	}

	.plate-sheet {
		background: #faf7ef;
		padding: clamp(8px, 1.2vw, 14px);
		display: grid;
		place-items: center;
	}

	.plate :global(img) {
		max-height: min(76svh, 860px);
		max-width: 100%;
		width: 100%;
		height: auto;
		object-fit: contain;
	}

	.detail.comic .plate :global(img) {
		max-height: none;
		max-width: 620px;
		margin-inline: auto;
	}

	/* Ruled Margin Caption Card */
	.copy.ruled-note {
		position: sticky;
		top: 24px;
		background:
			linear-gradient(90deg, transparent 0, transparent 20px, rgba(216, 67, 72, 0.65) 20px, rgba(216, 67, 72, 0.65) 21.5px, transparent 21.5px),
			linear-gradient(180deg, var(--rox-sheet) 0%, var(--rox-sheet-warm) 100%);
		color: var(--rox-ink);
		padding: clamp(22px, 3vw, 38px) clamp(20px, 2.8vw, 34px) clamp(24px, 3vw, 38px) 38px;
		box-shadow: 0 22px 48px rgba(4, 7, 15, 0.5);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 16px), calc(100% - 20px) 100%, 0 100%);
	}

	.copy.ruled-note :where(a, :global(button)):focus-visible {
		outline: 2px solid var(--rox-cerulean);
		outline-offset: 3px;
	}

	.medium {
		margin: 0 0 0.6rem !important;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--rox-margin);
	}

	.copy h1 {
		margin: 0 0 1rem !important;
		font-family: var(--rox-font-display);
		font-weight: 400;
		font-size: clamp(2.45rem, 4.8vw, 4.4rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ink);
		overflow-wrap: anywhere;
	}

	.description {
		margin: 0 0 1.4rem !important;
		font-size: clamp(0.96rem, 1.2vw, 1.06rem);
		line-height: 1.54;
		color: var(--rox-ink-soft);
		max-width: 40ch !important;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.65rem;
		margin: 0 0 1.2rem;
		align-items: center;
	}

	.primary {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 1rem;
		background: var(--rox-ink);
		color: var(--rox-ivory-text) !important;
		font-size: 0.88rem;
		font-weight: 650;
	}

	.primary:hover {
		background: #24334d;
	}

	.credit {
		display: block !important;
		margin: 0 !important;
		padding-top: 0.85rem;
		border-top: 1px solid rgba(59, 150, 221, 0.25);
		font-size: 0.8rem;
		color: var(--rox-ink-soft);
	}

	a.credit:hover {
		color: var(--rox-cerulean);
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	/* Related Continuation Strip */
	.next-inner {
		max-width: 1440px;
		margin-inline: auto !important;
		padding: clamp(36px, 5vw, 76px) clamp(18px, 5vw, 84px) clamp(44px, 6vw, 88px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	.next-header {
		margin-bottom: clamp(20px, 3vw, 34px);
	}

	.next-kicker {
		margin: 0 0 0.35rem !important;
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--rox-margin);
	}

	.next h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.2rem, 4.4vw, 3.9rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ink);
	}

	.next h2 em {
		font-style: italic;
		color: #1e4f8a;
	}

	.related {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(14px, 2.2vw, 28px);
	}

	.related-card {
		display: block;
		min-width: 0;
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.12);
		padding: clamp(8px, 1.1vw, 14px);
		transition: transform 180ms var(--rox-ease-out), box-shadow 180ms var(--rox-ease-out);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.related-card:hover {
			transform: translateY(-3px);
			box-shadow: 0 14px 30px rgba(21, 29, 43, 0.12);
		}
	}

	.related-image {
		aspect-ratio: 4 / 3;
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
		padding: 6px;
		background: #ffffff;
		overflow: hidden;
		border-bottom: 1px solid rgba(59, 150, 221, 0.18);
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
		align-items: flex-start;
		gap: 0.5rem;
		margin-top: 0.65rem;
		font-weight: 650;
		font-size: clamp(0.88rem, 1.15vw, 1.02rem);
	}

	.related-caption small {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.73rem;
		font-weight: 500;
		color: var(--rox-ink-soft);
	}

	@media (max-width: 860px) {
		.detail-stage,
		.detail.comic .detail-stage {
			grid-template-columns: minmax(0, 1fr);
			gap: 18px;
		}

		.plate {
			padding: 10px;
		}

		.plate :global(img) {
			max-height: 68svh;
		}

		.copy.ruled-note {
			position: static;
			padding: 20px 18px 22px 32px;
		}

		.next-inner {
			padding: 28px 16px 38px calc(var(--rox-spine-offset) + 12px);
		}

		.related {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}
	}
</style>
