<script lang="ts">
	import WorkArt from './WorkArt.svelte';
	import SaveWork from './SaveWork.svelte';
	import { typeLabel, type Work } from './workroom';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';

	let {
		studies = [],
		comic,
		process = [],
		saved = []
	}: {
		studies?: ReadonlyArray<Work>;
		comic?: Work;
		process?: ReadonlyArray<Work>;
		saved?: ReadonlyArray<string>;
	} = $props();

	const primaryStudy = $derived(studies[0]);
	const companionStudies = $derived(studies.slice(1, 3));
</script>

{#if primaryStudy}
	<!-- Movement I: Asymmetric Paired Study Spread on Ruled Ivory Stock -->
	<section id="studies" class="ruled-surface study-spread" aria-labelledby="studies-heading">
		<div class="spread-inner">
			<header class="spread-lead">
				<p class="margin-kicker">Line, construction &amp; shadow</p>
				<h2 id="studies-heading">Where the blue lines <em>stay in sight.</em></h2>
			</header>

			<div class="asymmetric-plates">
				<article class="study-card primary-plate">
					<a
						class="plate-link"
						href={'/work/' + primaryStudy.slug}
						style:view-transition-name={activePlate.matches(primaryStudy.slug, 'sequence')
							? 'active-work-plate'
							: undefined}
						onpointerdown={() => activePlate.arm(primaryStudy.slug, 'sequence')}
						onclick={() => activePlate.arm(primaryStudy.slug, 'sequence')}
					>
						{#if saved.includes(primaryStudy.slug)}
							<span class="rox-save-flag card-flag">Saved</span>
						{/if}
						<div class="mount portrait-mount">
							<WorkArt work={primaryStudy} sizes="(max-width: 820px) 92vw, 46vw" />
						</div>
						<div class="plate-meta">
							<div>
								<h3>{primaryStudy.title}</h3>
								{#if primaryStudy.description}
									<p>{primaryStudy.description}</p>
								{/if}
							</div>
							<span class="open-cue" aria-hidden="true">↗</span>
						</div>
					</a>
				</article>

				{#if companionStudies.length}
					<div class="companion-stack">
						{#each companionStudies as item, idx (item.slug)}
							<article class={['study-card', { 'slate-study': item.slug === 'maid-study' || idx === 1 }]}>
								<a
									class="plate-link"
									href={'/work/' + item.slug}
									style:view-transition-name={activePlate.matches(item.slug, 'sequence')
										? 'active-work-plate'
										: undefined}
									onpointerdown={() => activePlate.arm(item.slug, 'sequence')}
									onclick={() => activePlate.arm(item.slug, 'sequence')}
								>
									{#if saved.includes(item.slug)}
										<span class="rox-save-flag card-flag">Saved</span>
									{/if}
									<div class={['mount', item.aspect]}>
										<WorkArt work={item} sizes="(max-width: 820px) 92vw, 38vw" />
									</div>
									<div class="plate-meta">
										<div>
											<span class="kind-pill">{typeLabel(item.kind)}</span>
											<h3>{item.title}</h3>
											{#if item.description}
												<p>{item.description}</p>
											{/if}
										</div>
										<span class="open-cue" aria-hidden="true">↗</span>
									</div>
								</a>
							</article>
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<!-- Diagonal paper cut descending into the nocturnal comic reading gutter -->
		<div class="sheet-cut-to-night" aria-hidden="true">
			<svg viewBox="0 0 1440 84" preserveAspectRatio="none" focusable="false">
				<polygon fill="var(--rox-night)" points="0,72 560,12 1440,84 0,84" />
			</svg>
		</div>
	</section>
{/if}

{#if comic}
	<!-- Movement II: In-Situ Vertical Comic Gutter (True Manhwa Reading Width) -->
	<section id="comic-strip" class="comic-well" aria-labelledby="comic-heading">
		<div class="well-inner">
			<div class="comic-intro">
				<p class="night-kicker">Vertical strip · read in full</p>
				<h2 id="comic-heading">Three panels, <em>one margin line.</em></h2>
				{#if comic.description}
					<p class="comic-note">{comic.description}</p>
				{/if}
			</div>

			<div class="strip-column" data-comic-strip>
				<a
					class="strip-sheet"
					href={'/work/' + comic.slug}
					aria-label={'Open plate for ' + comic.title}
					style:view-transition-name={activePlate.matches(comic.slug, 'comic')
						? 'active-work-plate'
						: undefined}
					onpointerdown={() => activePlate.arm(comic.slug, 'comic')}
					onclick={() => activePlate.arm(comic.slug, 'comic')}
				>
					<WorkArt work={comic} sizes="(max-width: 680px) 92vw, 540px" />
				</a>

				<div class="strip-actions">
					<a class="strip-primary" href={comic.original}>
						Open full-size comic <span aria-hidden="true">↗</span>
					</a>
					<a
						class="strip-secondary"
						href={'/work/' + comic.slug}
						onpointerdown={() => activePlate.arm(comic.slug, 'comic')}
						onclick={() => activePlate.arm(comic.slug, 'comic')}
					>
						{comic.title} plate <span aria-hidden="true">→</span>
					</a>
					{#key comic.slug}
						<SaveWork slug={comic.slug} tone="dark" />
					{/key}
				</div>
			</div>
		</div>
	</section>
{/if}

{#if process.length}
	<!-- Movement III: Verified Process Desk (Standalone Official Channel Recordings) -->
	<section id="process-desk" class="process-desk" aria-labelledby="process-heading">
		<div class="desk-inner">
			<header class="desk-header">
				<div>
					<p class="night-kicker">Hand in motion · official channel recordings</p>
					<h2 id="process-heading">Caught in the middle <em>of making it.</em></h2>
				</div>
				<p class="provenance-note">
					Standalone shorts from <a href="https://www.youtube.com/@RoxxanneXP">@RoxxanneXP on YouTube</a>—kept distinct from archive illustrations.
				</p>
			</header>

			<div class="contact-frames">
				{#each process as clip (clip.slug)}
					<article class="contact-frame">
						<a
							class="frame-screen"
							href={'/work/' + clip.slug}
							style:view-transition-name={activePlate.matches(clip.slug, 'process')
								? 'active-work-plate'
								: undefined}
							onpointerdown={() => activePlate.arm(clip.slug, 'process')}
							onclick={() => activePlate.arm(clip.slug, 'process')}
						>
							<WorkArt work={clip} sizes="(max-width: 760px) 92vw, 44vw" />
							<span class="reel-badge" aria-hidden="true">▶ Short</span>
						</a>
						<div class="frame-body">
							<div class="frame-copy">
								<h3>
									<a
										href={'/work/' + clip.slug}
										onpointerdown={() => activePlate.arm(clip.slug, 'process')}
										onclick={() => activePlate.arm(clip.slug, 'process')}
									>{clip.title}</a>
								</h3>
								{#if clip.description}
									<p>{clip.description}</p>
								{/if}
							</div>
							<div class="frame-links">
								{#if clip.source}
									<a class="watch-short" href={clip.source.url}>
										{clip.source.label} <span aria-hidden="true">↗</span>
									</a>
								{/if}
								<a
									class="plate-step"
									href={'/work/' + clip.slug}
									onpointerdown={() => activePlate.arm(clip.slug, 'process')}
									onclick={() => activePlate.arm(clip.slug, 'process')}
								>
									Details <span aria-hidden="true">→</span>
								</a>
							</div>
						</div>
					</article>
				{/each}
			</div>
		</div>

		<!-- Angled paper rise leading into the complete #works Flat-File Collection Index -->
		<div class="night-cut-to-sheet" aria-hidden="true">
			<svg viewBox="0 0 1440 76" preserveAspectRatio="none" focusable="false">
				<polygon fill="var(--rox-sheet)" points="0,68 980,8 1440,56 1440,76 0,76" />
			</svg>
		</div>
	</section>
{/if}

<style>
	/* Movement I: Paired Study Spread */
	.study-spread {
		scroll-margin-top: 24px;
	}

	.spread-inner {
		max-width: 1440px;
		margin-inline: auto !important;
		padding: clamp(28px, 4.5vw, 68px) clamp(18px, 5vw, 84px) clamp(36px, 5vw, 72px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	.spread-lead {
		margin-bottom: clamp(24px, 3.8vw, 48px);
	}

	.margin-kicker {
		margin: 0 0 0.45rem !important;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--rox-margin);
	}

	.spread-lead h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-weight: 400;
		font-size: clamp(2.35rem, 5vw, 4.6rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ink);
	}

	.spread-lead h2 em {
		font-style: italic;
		color: #1e4f8a;
	}

	.asymmetric-plates {
		display: grid;
		grid-template-columns: minmax(0, 1.14fr) minmax(0, 0.86fr);
		gap: clamp(24px, 4vw, 58px);
		align-items: start;
	}

	.companion-stack {
		display: grid;
		gap: clamp(24px, 3.6vw, 46px);
		padding-top: clamp(0px, 4.5vw, 64px);
	}

	.study-card {
		position: relative;
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.12);
		box-shadow: 0 14px 34px rgba(21, 29, 43, 0.08);
		transition: transform 220ms var(--rox-ease-out), box-shadow 220ms var(--rox-ease-out);
	}

	.study-card.slate-study {
		background: var(--rox-night-raised);
		color: var(--rox-ivory-text);
		border-color: rgba(235, 189, 107, 0.22);
		box-shadow: 0 18px 40px rgba(8, 12, 22, 0.26);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.study-card:hover {
			transform: translateY(-3px);
			box-shadow: 0 20px 44px rgba(21, 29, 43, 0.14);
		}
	}

	.plate-link {
		display: block;
		padding: clamp(12px, 1.8vw, 22px);
	}

	.card-flag {
		position: absolute;
		top: -6px;
		right: 16px;
		z-index: 3;
	}

	.mount {
		display: grid;
		place-items: center;
		background: #ffffff;
		overflow: hidden;
		border-bottom: 1px solid rgba(59, 150, 221, 0.22);
	}

	.slate-study .mount {
		background: #232b38;
		border-bottom-color: rgba(235, 189, 107, 0.2);
	}

	.portrait-mount :global(img) {
		max-height: min(76svh, 720px);
		width: 100%;
		object-fit: contain;
	}

	.companion-stack .mount :global(img) {
		max-height: 430px;
		width: 100%;
		object-fit: contain;
	}

	.plate-meta {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.85rem;
		padding-top: 0.95rem;
	}

	.kind-pill {
		display: inline-block;
		font-size: 0.72rem;
		font-weight: 650;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--rox-ink-soft);
		margin-bottom: 0.2rem;
	}

	.slate-study .kind-pill {
		color: var(--rox-lamp);
	}

	.plate-meta h3 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(1.45rem, 2.3vw, 2.05rem);
		line-height: 1.02;
		letter-spacing: -0.03em;
	}

	.plate-meta p {
		margin: 0.45rem 0 0 !important;
		font-size: 0.9rem;
		line-height: 1.48;
		color: var(--rox-ink-soft);
		max-width: 48ch !important;
	}

	.slate-study .plate-meta p {
		color: var(--rox-ivory-muted);
	}

	.open-cue {
		font-size: 1.1rem;
		color: var(--rox-margin);
		flex-shrink: 0;
	}

	.slate-study .open-cue {
		color: var(--rox-lamp);
	}

	.sheet-cut-to-night,
	.night-cut-to-sheet {
		height: clamp(40px, 5.5vw, 76px);
		pointer-events: none;
	}

	.sheet-cut-to-night svg,
	.night-cut-to-sheet svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Movement II: Vertical Comic Gutter */
	.comic-well {
		background:
			radial-gradient(54% 44% at 50% 12%, rgba(235, 189, 107, 0.1) 0%, rgba(13, 19, 31, 0) 75%),
			var(--rox-night);
		color: var(--rox-ivory-text);
		padding: clamp(32px, 5vw, 72px) clamp(16px, 4.5vw, 68px) clamp(40px, 6vw, 84px) !important;
	}

	.well-inner {
		max-width: 1120px;
		margin-inline: auto !important;
		display: grid;
		grid-template-columns: minmax(220px, 0.58fr) minmax(0, 540px);
		justify-content: center;
		align-items: start;
		gap: clamp(22px, 5vw, 68px);
	}

	.comic-intro {
		position: sticky;
		top: 28px;
		display: grid;
		gap: 0.65rem;
	}

	.night-kicker {
		margin: 0 !important;
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--rox-lamp);
	}

	.comic-intro h2,
	.desk-header h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.3rem, 4.8vw, 4.2rem);
		line-height: 0.9;
		letter-spacing: -0.045em;
		color: var(--rox-ivory-text);
	}

	.comic-intro h2 em,
	.desk-header h2 em {
		font-style: italic;
		color: var(--rox-lamp-bright);
	}

	.comic-note {
		margin: 0.25rem 0 0 !important;
		font-size: 0.94rem;
		line-height: 1.52;
		color: var(--rox-ivory-muted);
		max-width: 32ch !important;
	}

	.strip-column {
		display: grid;
		gap: 1rem;
		width: 100%;
		max-width: 540px;
		justify-self: center;
	}

	.strip-sheet {
		display: block;
		background: #f9f8f3;
		padding: clamp(6px, 1.4vw, 14px);
		box-shadow:
			0 26px 60px rgba(3, 5, 12, 0.68),
			0 0 0 1px rgba(247, 241, 227, 0.14);
	}

	.strip-sheet :global(img) {
		width: 100%;
		height: auto;
		display: block;
	}

	.strip-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 0.85rem;
	}

	.strip-primary {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 0.95rem;
		background: var(--rox-lamp);
		color: var(--rox-ink) !important;
		font-size: 0.86rem;
		font-weight: 700;
	}

	.strip-primary:hover {
		background: var(--rox-lamp-bright);
	}

	.strip-secondary {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 44px;
		padding: 0 0.65rem;
		font-size: 0.86rem;
		color: var(--rox-ivory-text);
		border: 1px solid rgba(197, 207, 223, 0.28);
	}

	.strip-secondary:hover {
		border-color: var(--rox-lamp);
		color: var(--rox-lamp-bright);
	}

	/* Movement III: Verified Process Desk */
	.process-desk {
		background: linear-gradient(180deg, var(--rox-night) 0%, #11192a 88%);
		color: var(--rox-ivory-text);
	}

	.desk-inner {
		max-width: 1400px;
		margin-inline: auto !important;
		padding: clamp(24px, 4vw, 56px) clamp(18px, 5vw, 84px) clamp(32px, 5vw, 64px);
	}

	.desk-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem 2.5rem;
		margin-bottom: clamp(22px, 3.4vw, 40px);
	}

	.provenance-note {
		margin: 0 !important;
		max-width: 38ch !important;
		font-size: 0.85rem;
		line-height: 1.48;
		color: var(--rox-ivory-muted);
	}

	.provenance-note a {
		color: var(--rox-lamp-bright);
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}

	.contact-frames {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(18px, 3vw, 36px);
	}

	.contact-frame {
		background: var(--rox-night-raised);
		border: 1px solid rgba(235, 189, 107, 0.2);
		display: grid;
		grid-template-rows: auto 1fr;
		box-shadow: 0 18px 40px rgba(4, 7, 15, 0.44);
	}

	.frame-screen {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: #090d16;
	}

	.frame-screen :global(picture) {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: grid;
		place-items: center;
	}

	.frame-screen :global(img) {
		max-width: 100%;
		max-height: 100%;
		width: auto;
		height: auto;
		object-fit: contain;
	}

	.reel-badge {
		position: absolute;
		bottom: 10px;
		left: 10px;
		padding: 0.24rem 0.58rem;
		background: rgba(13, 19, 31, 0.9);
		border: 1px solid rgba(235, 189, 107, 0.5);
		color: var(--rox-lamp-bright);
		font-size: 0.74rem;
		font-weight: 700;
		letter-spacing: 0.03em;
	}

	.frame-body {
		padding: clamp(14px, 2vw, 22px);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 1rem;
	}

	.frame-copy h3 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(1.38rem, 2.1vw, 1.85rem);
		line-height: 1.06;
		color: var(--rox-ivory-text);
	}

	.frame-copy h3 a:hover {
		color: var(--rox-lamp-bright);
	}

	.frame-copy p {
		margin: 0.45rem 0 0 !important;
		font-size: 0.88rem;
		color: var(--rox-ivory-muted);
	}

	.frame-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem 1.15rem;
		font-size: 0.86rem;
	}

	.watch-short {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		padding: 0 0.85rem;
		border: 1px solid rgba(235, 189, 107, 0.48);
		color: var(--rox-lamp-bright) !important;
		font-weight: 600;
	}

	.watch-short:hover {
		background: rgba(235, 189, 107, 0.14);
	}

	.plate-step {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 44px;
		color: var(--rox-ivory-muted);
	}

	.plate-step:hover {
		color: var(--rox-ivory-text);
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	@media (max-width: 860px) {
		.spread-inner {
			padding: 24px 16px 32px calc(var(--rox-spine-offset) + 14px);
		}

		.asymmetric-plates {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
		}

		.companion-stack {
			padding-top: 0;
			gap: 20px;
		}

		.well-inner {
			grid-template-columns: minmax(0, 1fr);
			gap: 18px;
		}

		.comic-intro {
			position: static;
		}

		.contact-frames {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
