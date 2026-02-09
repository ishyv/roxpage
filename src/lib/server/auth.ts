/**
 * Admin authentication middleware.
 *
 * Validates requests via session cookie (browser admin UI) or
 * Authorization: Bearer header (API clients / scripts).
 */

import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import { SESSION_COOKIE_NAME, verifySession } from './auth-constants';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

function authErrorResponse(
	code: string,
	message: string,
	status: number
): Response {
	return json(
		{
			ok: false,
			error: {
				code,
				message,
				userMessage: message,
				statusCode: status
			}
		},
		{ status }
	);
}

/**
 * Validates admin authentication via session cookie (preferred) or
 * Authorization: Bearer header (fallback for API clients/scripts).
 *
 * @returns `null` when auth passes, or a JSON error `Response` to return
 *          directly from the handler.
 */
export function requireAdminAuth(event: RequestEvent): Response | null {
	if (!ADMIN_TOKEN) {
		console.error('ADMIN_TOKEN environment variable is not set');
		return authErrorResponse('SERVER_MISCONFIG', 'Server misconfiguration', 500);
	}

	// First, check for session cookie (browser admin UI)
	const sessionCookie = event.cookies.get(SESSION_COOKIE_NAME);
	if (sessionCookie && verifySession(sessionCookie)) {
		return null; // Auth passed via cookie
	}

	// Fallback: check Authorization header (API clients)
	const authHeader = event.request.headers.get('Authorization');

	if (!authHeader) {
		return authErrorResponse('AUTH_REQUIRED', 'Authentication required', 401);
	}

	const match = authHeader.match(/^Bearer\s+(.+)$/i);
	if (!match) {
		return authErrorResponse(
			'AUTH_INVALID_FORMAT',
			'Invalid Authorization header format. Use: Bearer <token>',
			401
		);
	}

	const token = match[1];
	if (token !== ADMIN_TOKEN) {
		return authErrorResponse('AUTH_INVALID', 'Invalid token', 401);
	}

	return null; // Auth passed via header
}
