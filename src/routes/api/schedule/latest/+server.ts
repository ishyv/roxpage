import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getLatestPublished } from '$lib/server/schedules';
import { apiNotFound, apiInternalError } from '$lib/server/api-response';

export const GET: RequestHandler = async () => {
	try {
		const schedule = await getLatestPublished();

		if (!schedule) {
			return apiNotFound('No published schedule found');
		}

		return json(schedule, {
			headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }
		});
	} catch (error) {
		console.error('Error fetching latest schedule:', error);
		return apiInternalError();
	}
};
