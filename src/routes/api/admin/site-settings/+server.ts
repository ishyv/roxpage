import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAdminTimezoneSetting, setAdminTimezoneSetting } from '$lib/server/site-settings';
import { apiBadRequest, apiInternalError, apiInvalidJson } from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const timezone = await getAdminTimezoneSetting();
		return json(
			{ timezone },
			{
				headers: {
					'Cache-Control': 'no-store'
				}
			}
		);
	} catch (error) {
		console.error('Admin site-settings GET error:', error);
		return apiInternalError();
	}
};

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	let body: { timezone?: unknown };
	try {
		body = await event.request.json();
	} catch {
		return apiInvalidJson();
	}

	if (typeof body.timezone !== 'string') {
		return apiBadRequest('timezone is required');
	}

	try {
		const timezone = await setAdminTimezoneSetting(body.timezone);
		if (!timezone) {
			return apiBadRequest('Invalid IANA timezone');
		}

		return json({ timezone });
	} catch (error) {
		console.error('Admin site-settings PUT error:', error);
		return apiInternalError();
	}
};
