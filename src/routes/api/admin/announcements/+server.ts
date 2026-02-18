import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAllAnnouncements, createAnnouncement } from '$lib/server/announcements';
import { apiInternalError, apiInvalidJson, apiValidationFailed } from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const announcements = await getAllAnnouncements();
		return json({ announcements });
	} catch (error) {
		console.error('Error fetching announcements:', error);
		return apiInternalError('Failed to fetch announcements');
	}
};

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		let body: Record<string, unknown>;
		try {
			body = await event.request.json();
		} catch {
			return apiInvalidJson();
		}

		const result = await createAnnouncement(body as unknown as Parameters<typeof createAnnouncement>[0]);

		if (result.validation && !result.validation.valid) {
			return apiValidationFailed(result.validation.errors);
		}

		return json({ announcement: result.announcement }, { status: 201 });
	} catch (error) {
		console.error('Error creating announcement:', error);
		return apiInternalError('Failed to create announcement');
	}
};
