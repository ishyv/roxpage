/**
 * Shared authentication constants and utilities.
 *
 * Centralised here so that login, logout, check, and the requireAdminAuth
 * middleware all reference the same cookie name, secret, and verification
 * logic.  Changing a value in one place is enough.
 */

import crypto from 'crypto';

// ─── Cookie ──────────────────────────────────────────────────────────
export const SESSION_COOKIE_NAME = 'rox_admin_session';

/** Cookie options shared by login (set) and logout (delete). */
export const SESSION_COOKIE_OPTIONS = {
	path: '/',
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const
};

/** Max-age for the session cookie (24 hours, in seconds). */
export const SESSION_MAX_AGE = 60 * 60 * 24;

// ─── Secret ──────────────────────────────────────────────────────────

const FALLBACK_SECRET = 'fallback-dev-secret-change-in-prod';

export const SESSION_SECRET: string = process.env.SESSION_SECRET || FALLBACK_SECRET;

if (!process.env.SESSION_SECRET) {
	console.warn(
		'[AUTH] SESSION_SECRET is not set — using insecure fallback. ' +
			'Set it in production to prevent session forgery!'
	);
}

// ─── Session signing / verification ──────────────────────────────────

/**
 * Sign a raw session token with HMAC-SHA256.
 * Format: `<token>.<hex-signature>`
 */
export function signSession(sessionToken: string): string {
	const hmac = crypto.createHmac('sha256', SESSION_SECRET);
	hmac.update(sessionToken);
	return `${sessionToken}.${hmac.digest('hex')}`;
}

/**
 * Verify a signed session string produced by {@link signSession}.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifySession(signedSession: string): boolean {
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
 * Generate a cryptographically random session token (32 bytes, hex-encoded).
 */
export function generateSessionToken(): string {
	return crypto.randomBytes(32).toString('hex');
}
