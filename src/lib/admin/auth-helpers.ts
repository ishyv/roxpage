import type AdminAuth from '$lib/comp/admin/AdminAuth.svelte';

/**
 * Standard headers for admin API requests.
 * Content-Type is set to JSON; the session cookie is sent automatically.
 */
export function authHeaders(): Record<string, string> {
	return { 'Content-Type': 'application/json' };
}

/**
 * Extract a human-readable error message from an API response body.
 * Handles both the legacy { error: 'string' } and the unified { error: { code, message } } shapes.
 */
export function parseApiError(data: unknown, fallback = 'Request failed'): string {
	if (!data || typeof data !== 'object') return fallback;
	const d = data as Record<string, unknown>;
	const err = d.error;
	if (err && typeof err === 'object' && 'message' in (err as Record<string, unknown>)) {
		return String((err as Record<string, unknown>).message) || fallback;
	}
	if (typeof err === 'string' && err) return err;
	if (typeof d.message === 'string' && d.message) return d.message;
	return fallback;
}

/**
 * Check a fetch Response for 401/403 and trigger the AdminAuth
 * re-login prompt if the session has expired.
 *
 * @returns `true` if the response was an auth failure (caller should abort).
 */
export async function handleAuthFailure(
	res: Response,
	adminAuth: AdminAuth | null | undefined
): Promise<boolean> {
	if (res.status !== 401 && res.status !== 403) return false;
	adminAuth?.handleAuthFailure();
	return true;
}
