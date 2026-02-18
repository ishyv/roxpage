import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { updateAnnouncement, deleteAnnouncement } from '$lib/server/announcements';
import { apiNotFound, apiInternalError, apiInvalidJson, apiValidationFailed } from '$lib/server/api-response';

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { id } = event.params;

	try {
		let body: Record<string, unknown>;
		try {
			body = await event.request.json();
		} catch {
			return apiInvalidJson();
		}

		const result = await updateAnnouncement(id, body as unknown as Parameters<typeof updateAnnouncement>[1]);

		if (result.notFound) {
			return apiNotFound('Announcement not found');
		}

		if (result.validation && !result.validation.valid) {
			return apiValidationFailed(result.validation.errors);
		}

		return json({ announcement: result.announcement });
	} catch (error) {
		console.error('Error updating announcement:', error);
		return apiInternalError('Failed to update announcement');
	}
};

export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { id } = event.params;

	try {
		const deleted = await deleteAnnouncement(id);
		if (!deleted) {
			return apiNotFound('Announcement not found');
		}
		return json({ ok: true });
	} catch (error) {
		console.error('Error deleting announcement:', error);
		return apiInternalError('Failed to delete announcement');
	}
};
