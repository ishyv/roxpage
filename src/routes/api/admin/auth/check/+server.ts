import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { SESSION_COOKIE_NAME, verifySession } from '$lib/server/auth-constants';

export const GET: RequestHandler = async ({ cookies }) => {
	const session = cookies.get(SESSION_COOKIE_NAME);

	if (!session) {
		return json({ authenticated: false }, { status: 401 });
	}

	if (!verifySession(session)) {
		cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
		return json({ authenticated: false, error: 'Invalid session' }, { status: 401 });
	}

	return json({ authenticated: true });
};
