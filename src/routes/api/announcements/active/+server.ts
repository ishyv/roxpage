import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveAnnouncement } from '$lib/server/announcements';

export const GET: RequestHandler = async () => {
	try {
		const announcement = await getActiveAnnouncement();
		return json({ announcement });
	} catch (error) {
		console.error('Error fetching active announcement:', error);
		return json({ announcement: null }, { status: 200 });
	}
};
