import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAllAnnouncements, createAnnouncement } from '$lib/server/announcements';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const announcements = await getAllAnnouncements();
		return json({ announcements });
	} catch (error) {
		console.error('Error fetching announcements:', error);
		return json({ error: 'Failed to fetch announcements' }, { status: 500 });
	}
};

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const body = await event.request.json();
		const result = await createAnnouncement(body);

		if (result.validation && !result.validation.valid) {
			return json({ error: 'Validation failed', details: result.validation.errors }, { status: 400 });
		}

		return json({ announcement: result.announcement }, { status: 201 });
	} catch (error) {
		console.error('Error creating announcement:', error);
		return json({ error: 'Failed to create announcement' }, { status: 500 });
	}
};
