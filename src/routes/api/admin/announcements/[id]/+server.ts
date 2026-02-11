import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { updateAnnouncement, deleteAnnouncement } from '$lib/server/announcements';

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { id } = event.params;

	try {
		const body = await event.request.json();
		const result = await updateAnnouncement(id, body);

		if (result.notFound) {
			return json({ error: 'Announcement not found' }, { status: 404 });
		}

		if (result.validation && !result.validation.valid) {
			return json({ error: 'Validation failed', details: result.validation.errors }, { status: 400 });
		}

		return json({ announcement: result.announcement });
	} catch (error) {
		console.error('Error updating announcement:', error);
		return json({ error: 'Failed to update announcement' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { id } = event.params;

	try {
		const deleted = await deleteAnnouncement(id);
		if (!deleted) {
			return json({ error: 'Announcement not found' }, { status: 404 });
		}
		return json({ ok: true });
	} catch (error) {
		console.error('Error deleting announcement:', error);
		return json({ error: 'Failed to delete announcement' }, { status: 500 });
	}
};
