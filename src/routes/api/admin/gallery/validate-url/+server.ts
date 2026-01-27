import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { validateImageUrl, toErrorResponse } from '$lib/server/gallery';
import { RateLimitError } from '$lib/server/gallery-errors';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
	const now = Date.now();
	const entry = rateLimitStore.get(key);

	if (!entry || entry.resetAt <= now) {
		rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
		return { allowed: true };
	}

	if (entry.count >= RATE_LIMIT_MAX) {
		const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
		return { allowed: false, retryAfterSeconds };
	}

	entry.count += 1;
	return { allowed: true };
}

/**
 * POST /api/admin/gallery/validate-url
 * Validate a remote image URL
 */
export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const ip = event.getClientAddress ? event.getClientAddress() : 'unknown';
		const rateResult = checkRateLimit(ip);
		if (!rateResult.allowed) {
			const errorResponse = toErrorResponse(new RateLimitError(rateResult.retryAfterSeconds ?? 60));
			return json(errorResponse, {
				status: errorResponse.error.statusCode,
				headers: {
					'Retry-After': String(rateResult.retryAfterSeconds ?? 60)
				}
			});
		}

		let body: { url?: string };
		
		try {
			body = await event.request.json();
		} catch {
			return json(
				{
					ok: false,
					error: {
						code: 'INVALID_JSON',
						message: 'Invalid JSON in request body',
						userMessage: 'The request data is malformed.',
						statusCode: 400
					}
				},
				{ status: 400 }
			);
		}

		const { url } = body;

		if (!url || typeof url !== 'string') {
			return json(
				{
					ok: false,
					error: {
						code: 'MISSING_URL',
						message: 'url is required',
						userMessage: 'Please provide a URL to validate.',
						statusCode: 400
					}
				},
				{ status: 400 }
			);
		}

		// URL length check
		if (url.length > 2000) {
			return json({
				valid: false,
				url,
				error: 'URL is too long (max 2000 characters)'
			});
		}

		const result = await validateImageUrl(url);
		return json(result);
	} catch (error) {
		console.error('URL validation error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};
