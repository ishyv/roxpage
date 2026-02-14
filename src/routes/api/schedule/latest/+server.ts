import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getLatestPublished } from '$lib/server/schedules';

export const GET: RequestHandler = async () => {
	try {
		const schedule = await getLatestPublished();

		if (!schedule) {
			return json({ error: 'No published schedule found' }, { status: 404 });
		}

		return json(schedule, {
			headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }
		});
	} catch (error) {
		console.error('Error fetching latest schedule:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
