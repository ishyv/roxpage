<script lang="ts">
	import SectionPageLayout from '$lib/features/shared/SectionPageLayout.svelte';
	import SchedulePlanner from '$lib/comp/schedule/SchedulePlanner.svelte';

	let { data } = $props();
	const schedule = $derived(data?.schedule);
	const categories = $derived(data?.categories ?? []);
	const pageDescription = $derived(data?.meta?.description ?? "Rox's weekly streaming schedule");
</script>

<SectionPageLayout
	title="Schedule"
	sectionId="schedule-page"
	description={pageDescription}
	subtitle="Rox’s weekly stream planner and live hours."
	viewTransitionName="section-schedule"
>
	{#if schedule?.days.length}
		<SchedulePlanner
			weekStartISO={schedule.weekStartISO}
			schedule={schedule.days}
			approxSpawnText={schedule.approxSpawnText}
			accuracyRate={schedule.accuracyRate}
			timezone={schedule.timezone}
			{categories}
			updatedAtISO={schedule.updatedAtISO}
			prevWeek={data?.prevWeek}
			nextWeek={data?.nextWeek}
			class="folio-planner"
		/>
	{:else}
		<div class="no-week">
			<p class="empty-kicker">Planner sheet</p>
			<h2>No published week right now.</h2>
			<p class="empty-body">
				Drop by Twitch to see when Rox goes live next, or browse the drawings and strips on the studio desk.
			</p>
			<div class="empty-actions">
				<a class="primary-link" href="https://www.twitch.tv/roxxannexp">
					Check Rox’s Twitch <span aria-hidden="true">↗</span>
				</a>
				<a class="secondary-link" href="/#works">Browse artwork →</a>
			</div>
		</div>
	{/if}
</SectionPageLayout>

<style>
	.no-week {
		background: #fcfaf3;
		border: 1px solid rgba(21, 29, 43, 0.14);
		border-left: 3px solid var(--rox-margin);
		padding: clamp(22px, 3.6vw, 40px);
		max-width: 44rem !important;
		box-shadow: 0 12px 28px rgba(21, 29, 43, 0.06);
	}

	.empty-kicker {
		margin: 0 0 0.4rem !important;
		font-size: 0.76rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--rox-margin);
	}

	.no-week h2 {
		margin: 0 0 0.65rem !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(1.9rem, 3.6vw, 2.9rem);
		line-height: 0.96;
		letter-spacing: -0.04em;
		color: var(--rox-ink);
	}

	.empty-body {
		margin: 0 0 1.35rem !important;
		color: var(--rox-ink-soft);
		font-size: 0.96rem;
		max-width: 48ch !important;
	}

	.empty-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.primary-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 1rem;
		gap: 0.45rem;
		background: var(--rox-ink);
		color: var(--rox-ivory-text) !important;
		font-size: 0.88rem;
		font-weight: 650;
	}

	.primary-link:hover {
		background: #23324c;
	}

	.secondary-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--rox-cerulean) !important;
		font-size: 0.9rem;
		font-weight: 600;
	}

	.secondary-link:hover {
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}
</style>
