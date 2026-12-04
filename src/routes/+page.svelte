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
	<title>RoxxanneXP — Line, Light &amp; Streams</title>
	<meta
		name="description"
		content="Drawings on ruled paper, vertical comic strips, and official process recordings from RoxxanneXP."
	/>
</svelte:head>

<div class="rox-studio">
	<WorkroomHeader overlay={!isFiltered} />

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

		<!-- Act V: Unboxed Exhibition Salon Wall (#works) -->
		<section class="ruled-surface salon-wall" id="works" aria-labelledby="workbench-title">
			<div class="salon-inner">
				<div class="collection-heading">
					<h2 id="workbench-title">Collection<em>.</em></h2>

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

				{#if isFiltered}
					<p class="filter-state">
						{matching.length} {matching.length === 1 ? 'work' : 'works'}{query
							? ` matching “${query}”`
							: ''}.
						<a href="/">Return to full sequence</a>
					</p>
				{/if}

				{#if data.artworkUnavailable}
					<p class="notice">
						The artwork registry is temporarily unavailable. Rox’s verified process shorts remain listed.
					</p>
				{/if}

				{#if matching.length}
					<div class="prints">
						{#each matching as work, i (work.slug)}
							<a
								class={[
									'print',
									`aspect-${work.aspect}`,
									{
										film: work.kind === 'process',
										'paper-blend': Boolean(work.blendOnPaper),
										stagger: i % 3 === 1
									}
								]}
								href={'/work/' + work.slug}
								onpointerdown={() => activePlate.arm(work.slug, 'ledger')}
								onclick={() => activePlate.arm(work.slug, 'ledger')}
							>
								{#if saved.includes(work.slug)}
									<span class="rox-save-flag ledger-flag">Saved</span>
								{/if}
								<div
									class={[
										'print-image',
										work.aspect,
										{ 'ink-multiply': Boolean(work.blendOnPaper) }
									]}
									style:view-transition-name={activePlate.matches(work.slug, 'ledger')
										? 'active-work-plate'
										: undefined}
								>
									<WorkArt {work} sizes="(max-width: 740px) 90vw, 42vw" />
									{#if work.kind === 'process'}
										<span class="play" aria-hidden="true">▶</span>
									{/if}
								</div>
								<div class="print-caption">
									<span class="piece-title">{work.title}</span>
									<small>{typeLabel(work.kind)} <span aria-hidden="true">↗</span></small>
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

			<!-- Angled Blade Cut into Nocturnal Stream Coda -->
			<div class="salon-to-night" aria-hidden="true">
				<svg viewBox="0 0 1440 88" preserveAspectRatio="none" focusable="false">
					<polygon fill="var(--rox-night)" points="0,12 1440,80 1440,88 0,88" />
				</svg>
			</div>
		</section>

		<!-- Nocturnal Stream Coda -->
		<section class="after-hours" aria-labelledby="stream-title">
			<div class="after-inner">
				<div class="stream-copy">
					<h2 id="stream-title">Catch Rox <em>live.</em></h2>
					<p>
						{data.schedule
							? 'Weekly stream hours are posted—check the planner or step directly into Twitch.'
							: 'Follow on Twitch for unscheduled art & game streams, or check the planner and channels.'}
					</p>
				</div>
				<div class="stream-actions">
					<a class="twitch-cta" href="https://www.twitch.tv/roxxannexp">
						Watch on Twitch <span aria-hidden="true">↗</span>
					</a>
					<a class="planner-cta" href="/schedule">Schedule →</a>
					<a class="planner-cta" href="/lore">Lore →</a>
					<a class="planner-cta" href="/links">Links →</a>
				</div>
			</div>
		</section>
	</main>

	<StudioFooter />
</div>

<style>
	.salon-wall {
		scroll-margin-top: 12px;
	}

	.salon-inner {
		max-width: 1480px;
		margin-inline: auto !important;
		padding: clamp(28px, 4.5vw, 68px) clamp(18px, 5vw, 86px) clamp(44px, 6vw, 84px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	.collection-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.25rem 2rem;
	}

	.salon-wall h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(3rem, 6.4vw, 5.8rem);
		line-height: 0.86;
		letter-spacing: -0.052em;
		color: var(--rox-ink);
	}

	.salon-wall h2 em {
		font-style: italic;
		color: var(--rox-margin);
	}

	form {
		display: grid;
		gap: 0.3rem;
		font-size: 0.78rem;
		color: var(--rox-ink-soft);
	}

	form label {
		font-weight: 650;
	}

	.search-field {
		display: flex;
		border-bottom: 1.5px solid var(--rox-ink);
	}

	input[type='search'] {
		min-width: 0;
		width: min(24vw, 220px);
		min-height: 42px;
		background: transparent;
		border: 0;
		padding: 0 0.4rem;
		color: var(--rox-ink);
		font: inherit;
		font-size: 0.9rem;
	}

	form button {
		min-height: 42px;
		padding: 0 0.75rem;
		border: 0;
		background: transparent;
		color: var(--rox-ink);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	form button:hover {
		color: var(--rox-margin);
	}

	.work-types {
		display: flex;
		flex-wrap: wrap;
		gap: 0 clamp(16px, 3vw, 42px);
		margin: 1.4rem 0 2.4rem;
		border-block: 1px solid rgba(59, 152, 226, 0.3);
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
		text-underline-offset: 0.4em;
		text-decoration-thickness: 2px;
		text-decoration-color: var(--rox-margin);
	}

	.filter-state {
		margin: -1rem 0 1.8rem !important;
		font-size: 0.88rem;
		color: var(--rox-ink-soft);
	}

	.filter-state a {
		margin-left: 0.5rem;
		color: var(--rox-cerulean);
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	/*
	 * Unboxed Exhibition Salon Wall:
	 * Zero white card wrappers. White-ground sketches dissolve into the paper via multiply;
	 * full-bleed color/tonal prints cast crisp directional shadows; hover spotlights the active work.
	 */
	.prints {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		grid-auto-flow: dense;
		gap: clamp(32px, 5vw, 68px) clamp(20px, 3.4vw, 48px);
		align-items: start;
	}

	.print {
		position: relative;
		display: grid;
		gap: 0.75rem;
		min-width: 0;
		grid-column: span 4;
		transition: opacity 240ms ease, transform 240ms var(--rox-ease-out);
	}

	.print.aspect-landscape {
		grid-column: span 7;
	}

	.print.aspect-portrait {
		grid-column: span 5;
	}

	.print.aspect-tall-strip {
		grid-column: span 4;
	}

	.print.aspect-square {
		grid-column: span 4;
	}

	.print.film {
		grid-column: span 3;
	}

	.print.stagger {
		margin-top: clamp(0px, 3.2vw, 42px);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.prints:has(.print:hover) .print:not(:hover) {
			opacity: 0.46;
		}

		.print:hover {
			transform: translateY(-4px);
		}
	}

	.ledger-flag {
		position: absolute;
		top: 10px;
		right: 10px;
		z-index: 3;
	}

	.print-image {
		position: relative;
		overflow: hidden;
	}

	/* Unframed full-bleed prints cast a deep paper shadow */
	.print:not(.paper-blend) .print-image {
		box-shadow: 0 22px 48px rgba(9, 14, 26, 0.16);
	}

	/* Multiply-blended ink drawings float directly on the warm ivory sheet */
	.print.paper-blend {
		mix-blend-mode: multiply;
	}

	.print.paper-blend .print-image {
		padding: 4px 0;
	}

	.print.paper-blend .print-caption {
		mix-blend-mode: normal;
	}

	.print.film .print-image {
		aspect-ratio: 9 / 16;
		background: #060911;
		box-shadow: 0 24px 52px rgba(7, 10, 18, 0.28);
	}

	.print-image :global(picture) {
		width: 100%;
		display: block;
	}

	.print-image :global(img) {
		width: 100%;
		height: auto;
		display: block;
	}

	.print.film .print-image :global(picture),
	.print.film .print-image :global(img) {
		height: 100%;
		object-fit: cover;
		object-position: center;
	}

	.print-caption {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.75rem;
		padding-top: 0.45rem;
		border-top: 1px solid rgba(21, 29, 43, 0.16);
	}

	.piece-title {
		font-family: var(--rox-font-display);
		font-size: clamp(1.22rem, 1.7vw, 1.55rem);
		line-height: 1.05;
		letter-spacing: -0.025em;
		color: var(--rox-ink);
	}

	.print-caption small {
		white-space: nowrap;
		color: var(--rox-ink-soft);
		font-size: 0.76rem;
		font-weight: 500;
	}

	.print:hover .piece-title {
		color: var(--rox-margin);
	}

	.play {
		position: absolute;
		bottom: 10px;
		left: 10px;
		display: grid;
		place-items: center;
		width: 32px;
		height: 30px;
		background: rgba(7, 10, 18, 0.88);
		border: 1px solid rgba(240, 190, 103, 0.48);
		color: var(--rox-lamp-bright);
		font-size: 0.78rem;
	}

	.notice {
		margin: 1.4rem 0 !important;
		padding: 1rem 1.15rem;
		background: rgba(59, 152, 226, 0.08);
		border-left: 2.5px solid var(--rox-cerulean);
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

	.salon-to-night {
		height: clamp(44px, 6vw, 84px);
		pointer-events: none;
	}

	.salon-to-night svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Nocturnal Stream Coda */
	.after-hours {
		background:
			radial-gradient(55% 85% at 18% 50%, rgba(240, 190, 103, 0.12) 0%, rgba(7, 10, 18, 0) 72%),
			var(--rox-night);
		color: var(--rox-ivory-text);
	}

	.after-inner {
		max-width: 1480px;
		margin-inline: auto !important;
		padding: clamp(32px, 5.5vw, 76px) clamp(18px, 5.2vw, 86px);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1.75rem 3rem;
	}

	.after-hours h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.8rem, 5.6vw, 4.8rem);
		line-height: 0.88;
		letter-spacing: -0.048em;
		color: var(--rox-ivory-text);
	}

	.after-hours h2 em {
		font-style: italic;
		color: var(--rox-lamp-bright);
	}

	.stream-copy p {
		margin: 0.75rem 0 0 !important;
		max-width: 42ch !important;
		color: var(--rox-ivory-muted);
		font-size: 0.95rem;
	}

	.stream-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
	}

	.twitch-cta {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 46px;
		padding: 0 1.2rem;
		background: var(--rox-lamp);
		color: var(--rox-ink) !important;
		font-weight: 700;
		font-size: 0.9rem;
	}

	.twitch-cta:hover {
		background: var(--rox-lamp-bright);
	}

	.planner-cta {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		border-bottom: 1px solid rgba(183, 194, 214, 0.28);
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
			gap: 28px 20px;
		}

		.print,
		.print.aspect-portrait,
		.print.aspect-square,
		.print.aspect-tall-strip,
		.print.film {
			grid-column: span 3;
		}

		.print.aspect-landscape {
			grid-column: span 6;
		}

		.print.stagger {
			margin-top: 0;
		}
	}

	@media (max-width: 720px) {
		.salon-inner {
			padding: 24px 16px 40px calc(var(--rox-spine-offset) + 12px);
		}

		.collection-heading {
			flex-direction: column;
			align-items: flex-start;
		}

		form,
		.search-field {
			width: min(100%, 320px);
		}

		input[type='search'] {
			width: 100%;
		}

		.prints {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 22px 14px;
		}

		.print,
		.print.aspect-portrait,
		.print.aspect-square,
		.print.aspect-tall-strip,
		.print.film {
			grid-column: span 1;
		}

		.print.aspect-landscape {
			grid-column: span 2;
		}
	}
</style>
