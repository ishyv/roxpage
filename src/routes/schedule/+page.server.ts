/**
 * Server load function for /schedule page.
 *
 * Supports week navigation via ?week=<id> query param.
 * Loads adjacent published weeks for prev/next navigation.
 */
import type { PageServerLoad } from './$types';
import { getLatestPublished, getWeekById, getAdjacentPublishedWeeks } from '$lib/server/schedules';
import { listCategories } from '$lib/server/categories';
import type { WeeklySchedule } from '$lib/server/schedules-types';
import type { ScheduleCategory } from '$lib/server/categories-types';
import { SITE_URL, type PageMeta } from '$lib/seo/meta';

function formatWeekRange(weekStartISO: string): string {
	const [y, m, d] = weekStartISO.split('-').map(Number);
	const start = new Date(Date.UTC(y, m - 1, d));
	const end = new Date(Date.UTC(y, m - 1, d + 6));
	const fmt = (dt: Date) =>
		dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
	return `${fmt(start)} — ${fmt(end)}`;
}

function buildScheduleDescription(schedule: WeeklySchedule | null): string {
	if (!schedule) return "Rox's weekly streaming schedule";

	const parts: string[] = [];
	if (schedule.weekStartISO) {
		parts.push(formatWeekRange(schedule.weekStartISO));
	}
	if (schedule.approxSpawnText) {
		parts.push(schedule.approxSpawnText);
	}

	return parts.join(' · ') || "Rox's weekly streaming schedule";
}

function buildScheduleMeta(schedule: WeeklySchedule | null, canonicalPath: string): PageMeta {
	let version = 'none';
	if (schedule?.updatedAtISO) {
		const timestamp = Date.parse(schedule.updatedAtISO);
		version = Number.isFinite(timestamp) ? String(timestamp) : schedule.updatedAtISO;
	}

	return {
		title: "Rox's Weekly Schedule",
		description: buildScheduleDescription(schedule),
		ogImage: `${SITE_URL}/api/og/schedule.png?v=${encodeURIComponent(version)}`,
		ogType: 'website',
		twitterCard: 'summary_large_image',
		ogUrl: new URL(canonicalPath, SITE_URL).toString()
	};
}

export const load: PageServerLoad = async ({ url }) => {
	const weekId = url.searchParams.get('week');

	let schedule: WeeklySchedule | null = null;
	let categories: ScheduleCategory[] = [];
	let prevWeek: { id: string; weekStartISO: string } | null = null;
	let nextWeek: { id: string; weekStartISO: string } | null = null;

	try {
		if (weekId) {
			schedule = await getWeekById(weekId);
			// Only show published schedules publicly
			if (schedule && schedule.status !== 'published') {
				schedule = null;
			}
		}
		// Fall back to latest published
		if (!schedule) {
			schedule = await getLatestPublished();
		}
	} catch (e) {
		console.error('Failed to load schedule:', e);
	}

	try {
		categories = await listCategories();
	} catch (e) {
		console.error('Failed to load categories:', e);
	}

	// Load adjacent weeks for navigation
	if (schedule) {
		try {
			const adjacent = await getAdjacentPublishedWeeks(schedule.weekStartISO);
			prevWeek = adjacent.prev;
			nextWeek = adjacent.next;
		} catch (e) {
			console.error('Failed to load adjacent weeks:', e);
		}
	}

	const canonicalPath = `${url.pathname}${url.search}`;
	const meta = buildScheduleMeta(schedule, canonicalPath);

	return { schedule, categories, prevWeek, nextWeek, meta };
};
