import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	SESSION_COOKIE_NAME,
	SESSION_COOKIE_OPTIONS,
	SESSION_MAX_AGE,
	generateSessionToken,
	signSession
} from '$lib/server/auth-constants';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

export const POST: RequestHandler = async ({ request, cookies }) => {
	if (!ADMIN_TOKEN) {
		console.error('ADMIN_TOKEN environment variable is not set');
		return json({ error: 'Server misconfiguration' }, { status: 500 });
	}

	try {
		const body = await request.json();
		const { token } = body;

		if (!token || typeof token !== 'string') {
			return json({ error: 'Token is required' }, { status: 400 });
		}

		if (token !== ADMIN_TOKEN) {
			return json({ error: 'Invalid token' }, { status: 401 });
		}

		// Generate and sign session token
		const sessionToken = generateSessionToken();
		const signedSession = signSession(sessionToken);

		// Set httpOnly cookie (valid for 24 hours)
		cookies.set(SESSION_COOKIE_NAME, signedSession, {
			...SESSION_COOKIE_OPTIONS,
			maxAge: SESSION_MAX_AGE
		});

		return json({ success: true });
	} catch (error) {
		console.error('Login error:', error);
		return json({ error: 'Invalid request' }, { status: 400 });
	}
};
