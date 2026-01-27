import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const SESSION_COOKIE_NAME = 'rox_admin_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'fallback-dev-secret-change-in-prod';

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

// Verify signed session token
function verifySession(signedSession: string): boolean {
	const parts = signedSession.split('.');
	if (parts.length !== 2) return false;

	const [sessionToken, signature] = parts;
	const hmac = crypto.createHmac('sha256', SESSION_SECRET);
	hmac.update(sessionToken);
	const expectedSignature = hmac.digest('hex');

	try {
		return crypto.timingSafeEqual(
			Buffer.from(signature, 'hex'),
			Buffer.from(expectedSignature, 'hex')
		);
	} catch {
		return false;
	}
}

/**
 * Validates admin authentication via session cookie (preferred) or Authorization header.
 * Cookie-based auth is used by the browser admin UI.
 * Header-based auth is for API clients/scripts.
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
