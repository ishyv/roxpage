<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import OpeningDesk from '$lib/features/workroom/OpeningDesk.svelte';
	import StudioSequence from '$lib/features/workroom/StudioSequence.svelte';
	import WorkArt from '$lib/features/workroom/WorkArt.svelte';
	import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
	import StudioFooter from '$lib/features/studio/StudioFooter.svelte';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';
	import {
		buildStudioSequence,
		kinds,
		parseSaved,
		typeLabel,
		type Kind
	} from '$lib/features/workroom/workroom';

	let { data } = $props();

	const sequence = $derived(buildStudioSequence(data.works));
	const category = $derived(page.url.searchParams.get('type') ?? 'all');
	const query = $derived(page.url.searchParams.get('q')?.trim().slice(0, 100) ?? '');
	const isFiltered = $derived(category !== 'all' || Boolean(query));

	let saved = $state<string[]>([]);
	let hydrated = $state(false);

	const matching = $derived(
		data.works.filter((w) => {
			const fits =
				category === 'all' ||
				category === w.kind ||
				(category === 'saved' && saved.includes(w.slug)) ||
				!['saved', ...kinds.map((k) => k.id)].includes(category);
			return (
				fits &&
				(!query ||
					[w.title, w.alt, w.description]
						.filter(Boolean)
						.join(' ')
						.toLowerCase()
						.includes(query.toLowerCase()))
			);
		})
	);

	onMount(() => {
		const sync = () => {
			try {
				saved = parseSaved(localStorage.getItem('rox-workroom-saved-v1'));
			} catch {
				saved = [];
			}
		};
		sync();
		hydrated = true;
		addEventListener('storage', sync);
		addEventListener('pageshow', sync);
		return () => {
			removeEventListener('storage', sync);
			removeEventListener('pageshow', sync);
		};
	});

	function browse(type: Kind | 'all' | 'saved') {
		const params = new URLSearchParams();
		if (type !== 'all') params.set('type', type);
		if (query) params.set('q', query);
		return '/' + (params.size ? '?' + params.toString() : '') + '#works';
	}
</script>

<svelte:head>
	<title>RoxxanneXP — Drawings, Strips &amp; Streams</title>
	<meta
		name="description"
		content="Drawings on ruled paper, vertical comic strips, and official process recordings from RoxxanneXP."
	/>
</svelte:head>

<div class="rox-studio">
	<WorkroomHeader />

	<main>
		{#if !isFiltered}
			<OpeningDesk
				work={sequence.lead}
				hasNextMovement={Boolean(
					sequence.studies.length || sequence.comic || sequence.process.length
				)}
			/>

			<StudioSequence
				studies={sequence.studies}
				comic={sequence.comic}
				process={sequence.process}
				{saved}
			/>
		{/if}

		<!-- Movement IV: Proportion-True Flat-File Collection Ledger (#works) -->
		<section class="ruled-surface flat-file" id="works" aria-labelledby="workbench-title">
			<div class="ledger-inner">
				<div class="collection-heading">
					<div class="heading-copy">
						<p class="ledger-kicker">Flat-file index</p>
						<h2 id="workbench-title">Every published <em>sheet &amp; reel.</em></h2>
					</div>

					<form method="GET" action="/#works" role="search" data-sveltekit-reload>
						{#if category !== 'all'}
							<input type="hidden" name="type" value={category} />
						{/if}
						<label for="work-search">Find a piece</label>
						<div class="search-field">
							<input
								id="work-search"
								name="q"
								type="search"
								defaultValue={query}
								placeholder="Title or subject"
								maxlength="100"
							/>
							<button type="submit">Search</button>
						</div>
					</form>
				</div>

				<nav class="work-types" aria-label="Type of work">
					<a href={browse('all')} aria-current={category === 'all' ? 'page' : undefined}>All work</a>
					{#each kinds as k (k.id)}
						<a href={browse(k.id)} aria-current={category === k.id ? 'page' : undefined}>
							{k.label}
						</a>
					{/each}
					{#if hydrated || category === 'saved'}
						<a href={browse('saved')} aria-current={category === 'saved' ? 'page' : undefined}>
							Saved{saved.length ? ' (' + saved.length + ')' : ''}
						</a>
					{/if}
				</nav>

				{#if query || category !== 'all'}
					<p class="filter-state">
						Showing {matching.length} {matching.length === 1 ? 'piece' : 'pieces'}{query
							? ` matching “${query}”`
							: ''}.
						<a href="/#works">Reset view</a>
					</p>
				{/if}

				{#if data.artworkUnavailable}
					<p class="notice">
						The artwork registry is temporarily unavailable. Rox’s verified process shorts remain listed.
					</p>
				{/if}

				{#if matching.length}
					<div class="prints">
						{#each matching as work (work.slug)}
							<a
								class={[
									'print',
									`aspect-${work.aspect}`,
									{ film: work.kind === 'process', bookmarked: saved.includes(work.slug) }
								]}
								href={'/work/' + work.slug}
								onpointerdown={() => activePlate.arm(work.slug, 'ledger')}
								onclick={() => activePlate.arm(work.slug, 'ledger')}
							>
								{#if saved.includes(work.slug)}
									<span class="rox-save-flag ledger-flag">Saved</span>
								{/if}
								<div
									class={['print-image', work.aspect]}
									style:view-transition-name={activePlate.matches(work.slug, 'ledger')
										? 'active-work-plate'
										: undefined}
								>
									<WorkArt {work} sizes="(max-width: 740px) 90vw, 38vw" />
									{#if work.kind === 'process'}
										<span class="play" aria-hidden="true">▶</span>
									{/if}
								</div>
								<div class="print-caption">
									<span>
										{work.title}
										<small>{typeLabel(work.kind)}</small>
									</span>
									<span class="arrow" aria-hidden="true">↗</span>
								</div>
							</a>
						{/each}
					</div>
				{:else}
					<p class="notice">
						{category === 'saved'
							? 'No saved work on this device yet. Open any piece and choose Save on this device to pin it here.'
							: 'No pieces match that search.'}
						<a href="/#works">See all work</a>
					</p>
				{/if}
			</div>
		</section>

		<!-- After-Hours Stream & Channels Desk -->
		<section class="after-hours" aria-labelledby="stream-title">
			<div class="after-inner">
				<div class="stream-copy">
					<p class="stream-kicker">Late-night desk</p>
					<h2 id="stream-title">Catch Rox <em>on stream.</em></h2>
					<p>
						{data.schedule
							? 'A weekly planner is published—check stream days or drop straight into Twitch.'
							: 'No weekly sheet posted right now. Follow on Twitch or check the planner and channels.'}
					</p>
				</div>
				<div class="stream-actions">
					<a class="twitch-cta" href="https://www.twitch.tv/roxxannexp">
						Watch on Twitch <span aria-hidden="true">↗</span>
					</a>
					<a class="planner-cta" href="/schedule">Stream schedule →</a>
					<a class="planner-cta" href="/lore">Read Lore →</a>
					<a class="planner-cta" href="/links">All channels →</a>
				</div>
			</div>
		</section>
	</main>

	<StudioFooter />
</div>

<style>
	.flat-file {
		scroll-margin-top: 16px;
	}

	.ledger-inner {
		max-width: 1440px;
		margin-inline: auto !important;
		padding: clamp(28px, 4.5vw, 68px) clamp(18px, 5vw, 84px) clamp(48px, 7vw, 96px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	.collection-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.2rem 2rem;
	}

	.ledger-kicker {
		margin: 0 0 0.4rem !important;
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--rox-margin);
	}

	.flat-file h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.35rem, 4.9vw, 4.5rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ink);
	}

	.flat-file h2 em {
		font-style: italic;
		color: #1e4f8a;
	}

	form {
		display: grid;
		gap: 0.35rem;
		font-size: 0.8rem;
		color: var(--rox-ink);
	}

	form label {
		font-weight: 700;
	}

	.search-field {
		display: flex;
	}

	input[type='search'] {
		min-width: 0;
		width: min(24vw, 230px);
		min-height: 44px;
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.28);
		padding: 0 0.7rem;
		color: var(--rox-ink);
		font: inherit;
	}

	form button {
		min-height: 44px;
		padding: 0 0.9rem;
		border: 1px solid var(--rox-ink);
		border-inline-start: 0;
		background: var(--rox-ink);
		color: var(--rox-ivory-text);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	form button:hover {
		background: #23324b;
	}

	.work-types {
		display: flex;
		flex-wrap: wrap;
		gap: 0 clamp(14px, 2.8vw, 38px);
		margin: 1.5rem 0 1.4rem;
		border-block: 1px solid rgba(59, 150, 221, 0.28);
	}

	.work-types a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 0.88rem;
		color: var(--rox-ink-soft);
	}

	.work-types a:hover {
		color: var(--rox-ink);
	}

	.work-types a[aria-current] {
		color: var(--rox-ink);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 0.38em;
		text-decoration-thickness: 2px;
		text-decoration-color: var(--rox-margin);
	}

	.filter-state {
		margin: 0 0 1.2rem !important;
		font-size: 0.88rem;
		color: var(--rox-ink-soft);
	}

	.filter-state a {
		margin-left: 0.5rem;
		color: var(--rox-cerulean);
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	/*
	 * Editorial 12-Column Asymmetric Flat-File Contact Sheet:
	 * Landscapes breathe wide, portraits stand tall, comics keep strip height,
	 * avoiding uniform postage-stamp cards.
	 */
	.prints {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		grid-auto-flow: dense;
		gap: clamp(18px, 2.8vw, 34px) clamp(14px, 2vw, 26px);
		align-items: start;
	}

	.print {
		position: relative;
		display: block;
		min-width: 0;
		grid-column: span 4;
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.12);
		padding: clamp(8px, 1.1vw, 14px);
		box-shadow: 0 8px 22px rgba(21, 29, 43, 0.06);
		transition: transform 200ms var(--rox-ease-out), box-shadow 200ms var(--rox-ease-out);
	}

	.print.aspect-landscape {
		grid-column: span 6;
	}

	.print.aspect-tall-strip {
		grid-column: span 4;
	}

	.print.aspect-square {
		grid-column: span 4;
	}

	.print.film {
		grid-column: span 6;
		background: var(--rox-night-raised);
		color: var(--rox-ivory-text);
		border-color: rgba(235, 189, 107, 0.24);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.print:hover {
			transform: translateY(-3px);
			box-shadow: 0 16px 34px rgba(21, 29, 43, 0.13);
		}
	}

	.ledger-flag {
		position: absolute;
		top: -6px;
		right: 12px;
		z-index: 3;
	}

	.print-image {
		position: relative;
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
		padding: 6px;
		overflow: hidden;
		background: #ffffff;
		border-bottom: 1px solid rgba(59, 150, 221, 0.18);
	}

	.print-image.portrait {
		aspect-ratio: 4 / 5;
	}

	.print-image.landscape {
		aspect-ratio: 16 / 10;
	}

	.print-image.square {
		aspect-ratio: 1 / 1;
	}

	.print-image.tall-strip {
		aspect-ratio: 3 / 4.8;
		background: #f5f4ee;
	}

	.print.film .print-image {
		aspect-ratio: 16 / 10;
		background: #090d16;
		border-bottom-color: rgba(235, 189, 107, 0.2);
	}

	.print-image :global(picture) {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
	}

	.print-image :global(img) {
		max-width: 100%;
		max-height: 100%;
		width: auto;
		height: auto;
		object-fit: contain;
	}

	.print.film .print-image :global(img) {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.print-caption {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.5rem;
		padding-top: 0.65rem;
		font-size: clamp(0.9rem, 1.15vw, 1.04rem);
		font-weight: 650;
	}

	.print-caption small {
		display: block;
		margin-top: 0.12rem;
		color: var(--rox-ink-soft);
		font-weight: 500;
		font-size: 0.74rem;
	}

	.print.film .print-caption small {
		color: var(--rox-lamp);
	}

	.print:hover .print-caption > span:first-child {
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	.arrow {
		color: var(--rox-margin);
		font-size: 0.95rem;
	}

	.print.film .arrow {
		color: var(--rox-lamp);
	}

	.play {
		position: absolute;
		bottom: 8px;
		left: 8px;
		display: grid;
		place-items: center;
		width: 32px;
		height: 30px;
		background: rgba(13, 19, 31, 0.9);
		border: 1px solid rgba(235, 189, 107, 0.45);
		color: var(--rox-lamp-bright);
		font-size: 0.78rem;
	}

	.notice {
		margin: 1.4rem 0 !important;
		padding: 1rem 1.15rem;
		background: rgba(59, 150, 221, 0.08);
		border-left: 3px solid var(--rox-cerulean);
		color: var(--rox-ink);
		font-size: 0.92rem;
	}

	.notice a {
		margin-left: 0.35rem;
		color: var(--rox-cerulean);
		font-weight: 650;
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	/* After-Hours Stream & Channels Desk */
	.after-hours {
		background:
			radial-gradient(60% 90% at 15% 50%, rgba(235, 189, 107, 0.12) 0%, rgba(13, 19, 31, 0) 70%),
			linear-gradient(180deg, #101828 0%, var(--rox-night) 100%);
		color: var(--rox-ivory-text);
		border-top: 1px solid rgba(235, 189, 107, 0.16);
	}

	.after-inner {
		max-width: 1440px;
		margin-inline: auto !important;
		padding: clamp(38px, 6vw, 84px) clamp(18px, 5.2vw, 86px);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1.75rem 3rem;
	}

	.stream-kicker {
		margin: 0 0 0.4rem !important;
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--rox-lamp);
	}

	.after-hours h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.3rem, 4.8vw, 4.2rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ivory-text);
	}

	.after-hours h2 em {
		font-style: italic;
		color: var(--rox-lamp-bright);
	}

	.stream-copy p:last-child {
		margin: 0.75rem 0 0 !important;
		max-width: 44ch !important;
		color: var(--rox-ivory-muted);
		font-size: 0.96rem;
	}

	.stream-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(150px, auto));
		gap: 0.65rem 1.2rem;
	}

	.twitch-cta {
		grid-column: 1 / -1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 46px;
		padding: 0 1.15rem;
		background: var(--rox-lamp);
		color: var(--rox-ink) !important;
		font-weight: 700;
		font-size: 0.92rem;
	}

	.twitch-cta:hover {
		background: var(--rox-lamp-bright);
	}

	.planner-cta {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		border-bottom: 1px solid rgba(197, 207, 223, 0.28);
		font-size: 0.9rem;
		color: var(--rox-ivory-text);
	}

	.planner-cta:hover {
		color: var(--rox-lamp-bright);
		border-bottom-color: var(--rox-lamp);
	}

	@media (max-width: 960px) {
		.prints {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}

		.print,
		.print.aspect-portrait,
		.print.aspect-square,
		.print.aspect-tall-strip {
			grid-column: span 3;
		}

		.print.aspect-landscape,
		.print.film {
			grid-column: span 6;
		}
	}

	@media (max-width: 720px) {
		.ledger-inner {
			padding: 26px 16px 44px calc(var(--rox-spine-offset) + 12px);
		}

		.collection-heading {
			flex-direction: column;
			align-items: flex-start;
		}

		form,
		.search-field {
			width: min(100%, 340px);
		}

		input[type='search'] {
			width: 100%;
		}

		.prints {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 14px 12px;
		}

		.print,
		.print.aspect-portrait,
		.print.aspect-square,
		.print.aspect-tall-strip {
			grid-column: span 1;
		}

		.print.aspect-landscape,
		.print.film {
			grid-column: span 2;
		}

		.stream-actions {
			width: 100%;
			grid-template-columns: 1fr;
		}
	}
</style>
