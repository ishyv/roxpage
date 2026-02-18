import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { listWeeks, createWeek } from '$lib/server/schedules';
import { apiBadRequest, apiConflict, apiInternalError, apiInvalidJson } from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const weeks = await listWeeks();
		return json(weeks);
	} catch (error) {
		console.error('Error listing weeks:', error);
		return apiInternalError();
	}
};

/**
 * Check if a YYYY-MM-DD date string is a Monday (UTC-safe).
 */
function isMondayUTC(isoString: string): boolean {
	const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return false;
	const [, year, month, day] = match;
	const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
	return date.getUTCDay() === 1; // 1 = Monday
}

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

		const { weekStartISO, timezone, cloneFromLatest, autoPublish } = body;

		if (
			!weekStartISO ||
			typeof weekStartISO !== 'string' ||
			!/^\d{4}-\d{2}-\d{2}$/.test(weekStartISO)
		) {
			return apiBadRequest('weekStartISO is required (YYYY-MM-DD)');
		}

		if (!isMondayUTC(weekStartISO)) {
			return apiBadRequest(`weekStartISO must be a Monday (${weekStartISO})`);
		}

		if (!timezone || typeof timezone !== 'string') {
			return apiBadRequest('timezone is required');
		}

		const schedule = await createWeek({
			weekStartISO,
			timezone,
			cloneFromLatest: !!cloneFromLatest,
			autoPublish: !!autoPublish
		});

		return json(schedule, { status: 201 });
	} catch (error: unknown) {
		if (error instanceof Error && 'code' in error && (error as { code: unknown }).code === 11000) {
			return apiConflict('A schedule for this week already exists');
		}
		console.error('Error creating week:', error);
		return apiInternalError();
	}
};
