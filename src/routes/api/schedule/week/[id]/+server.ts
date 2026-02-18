import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import {
	getWeekById,
	updateWeek,
	deleteWeek,
	validateWeeklyScheduleInput,
	cloneWeekToDraft
} from '$lib/server/schedules';
import {
	apiBadRequest,
	apiNotFound,
	apiConflict,
	apiInternalError,
	apiInvalidJson,
	apiValidationFailed
} from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;
		const schedule = await getWeekById(id);

		if (!schedule) {
			return apiNotFound('Schedule not found');
		}

		return json(schedule);
	} catch (error) {
		console.error('Error fetching week:', error);
		return apiInternalError();
	}
};

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;

		let body: unknown;
		try {
			body = await event.request.json();
		} catch {
			return apiInvalidJson();
		}

		// Check for allowPublished flag via query param
		const allowPublished = event.url.searchParams.get('allowPublished') === '1';

		const validation = await validateWeeklyScheduleInput(body);

		if (!validation.valid) {
			console.error('Validation failed for week update:', validation.errors);
			return apiValidationFailed(validation.errors);
		}

		const result = await updateWeek(id, validation.normalized!, { allowPublished });

		if (!result.success) {
			if (result.error?.includes('published')) {
				return apiConflict(result.error);
			}
			return apiBadRequest(result.error || 'Update failed');
		}

		return json(result.schedule);
	} catch (error) {
		console.error('Error updating week:', error);
		return apiInternalError();
	}
};

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;
		const action = event.url.searchParams.get('action');

		if (action === 'clone') {
			const result = await cloneWeekToDraft(id);

			if (!result.success) {
				return apiBadRequest(result.error || 'Clone failed');
			}

			return json(result.schedule, { status: 201 });
		}

		return apiBadRequest('Invalid action. Use ?action=clone');
	} catch (error) {
		console.error('Error cloning week:', error);
		return apiInternalError();
	}
};

export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;
		const result = await deleteWeek(id);

		if (!result.success) {
			return apiBadRequest(result.error || 'Delete failed');
		}

		return json({ success: true });
	} catch (error) {
		console.error('Error deleting week:', error);
		return apiInternalError();
	}
};
