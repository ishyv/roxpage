import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getDb } from '$lib/server/db';
import { apiInternalError } from '$lib/server/api-response';

const WEEK_START_INDEX = { weekStartISO: 1 };
const STATUS_PUBLISHED_INDEX = { status: 1, publishedAt: -1 };

function isSameIndexKey(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const db = await getDb();
		const schedulesCol = db.collection('weekly_schedules');
		const categoriesCol = db.collection('schedule_categories');

		const [scheduleCount, categoriesCount, latestWeek, indexes] = await Promise.all([
			schedulesCol.countDocuments({}),
			categoriesCol.countDocuments({}),
			schedulesCol.findOne(
				{},
				{
					sort: { weekStartISO: -1 },
					projection: { weekStartISO: 1, status: 1, updatedAt: 1, publishedAt: 1 }
				}
			),
			schedulesCol.listIndexes().toArray()
		]);

		const hasWeekStartUnique = indexes.some(
			(index) =>
				isSameIndexKey(index.key as Record<string, unknown>, WEEK_START_INDEX) && index.unique
		);
		const hasStatusPublishedAt = indexes.some((index) =>
			isSameIndexKey(index.key as Record<string, unknown>, STATUS_PUBLISHED_INDEX)
		);

		return json({
			ok: true,
			serverTimeISO: new Date().toISOString(),
			db: {
				scheduleCount,
				categoriesCount,
				latestWeekStartISO: latestWeek?.weekStartISO ?? null,
				latestStatus: latestWeek?.status ?? null
			},
			indexes: {
				weekStartISOUnique: hasWeekStartUnique,
				statusPublishedAt: hasStatusPublishedAt
			}
		});
	} catch (error) {
		console.error('Schedule selftest failed:', error);
		return apiInternalError('Selftest failed');
	}
};
