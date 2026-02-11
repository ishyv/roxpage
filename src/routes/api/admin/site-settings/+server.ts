import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAdminTimezoneSetting, setAdminTimezoneSetting } from '$lib/server/site-settings';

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
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	let body: { timezone?: unknown };
	try {
		body = await event.request.json();
	} catch {
		return json({ error: 'Invalid JSON in request body' }, { status: 400 });
	}

	if (typeof body.timezone !== 'string') {
		return json({ error: 'timezone is required' }, { status: 400 });
	}

	try {
		const timezone = await setAdminTimezoneSetting(body.timezone);
		if (!timezone) {
			return json({ error: 'Invalid IANA timezone' }, { status: 400 });
		}

		return json({ timezone });
	} catch (error) {
		console.error('Admin site-settings PUT error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
