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

if (!process.env.SESSION_SECRET && process.env.NODE_ENV === 'production') {
	throw new Error(
		'[AUTH] SESSION_SECRET is not set. This is required in production to prevent session forgery.'
	);
}

if (!process.env.SESSION_SECRET) {
	console.warn(
		'[AUTH] SESSION_SECRET is not set — using insecure fallback. ' +
			'Set it in production to prevent session forgery!'
	);
}

export const SESSION_SECRET: string = process.env.SESSION_SECRET || FALLBACK_SECRET;

// ─── Session signing / verification ──────────────────────────────────

/**
 * Sign a raw session token with HMAC-SHA256.
 * Format: `<timestamp>:<token>.<hex-signature>`
 */
export function signSession(sessionToken: string): string {
	const payload = `${Math.floor(Date.now() / 1000)}:${sessionToken}`;
	const hmac = crypto.createHmac('sha256', SESSION_SECRET);
	hmac.update(payload);
	return `${payload}.${hmac.digest('hex')}`;
}

/**
 * Verify a signed session string produced by {@link signSession}.
 * Uses timing-safe comparison to prevent timing attacks.
 * Rejects tokens older than SESSION_MAX_AGE.
 */
export function verifySession(signedSession: string): boolean {
	const dotIndex = signedSession.lastIndexOf('.');
	if (dotIndex === -1) return false;

	const payload = signedSession.slice(0, dotIndex);
	const signature = signedSession.slice(dotIndex + 1);

	const hmac = crypto.createHmac('sha256', SESSION_SECRET);
	hmac.update(payload);
	const expectedSignature = hmac.digest('hex');

	try {
		const valid = crypto.timingSafeEqual(
			Buffer.from(signature, 'hex'),
			Buffer.from(expectedSignature, 'hex')
		);
		if (!valid) return false;
	} catch {
		return false;
	}

	const colonIndex = payload.indexOf(':');
	if (colonIndex === -1) return false;

	const timestamp = Number(payload.slice(0, colonIndex));
	if (Number.isNaN(timestamp)) return false;

	const nowSeconds = Math.floor(Date.now() / 1000);
	return nowSeconds - timestamp <= SESSION_MAX_AGE;
}

/**
 * Generate a cryptographically random session token (32 bytes, hex-encoded).
 */
export function generateSessionToken(): string {
	return crypto.randomBytes(32).toString('hex');
}
