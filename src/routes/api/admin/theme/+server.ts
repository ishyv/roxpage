import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getActiveThemeRecord, setActiveThemeTokens } from '$lib/server/theme';
import { sanitizeThemeTokens } from '$lib/theme/token-registry';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const record = await getActiveThemeRecord();
		return json(
			{ tokens: record.tokens, displayTokens: record.displayTokens, updatedAt: record.updatedAt },
			{
				headers: {
					'Cache-Control': 'no-store'
				}
			}
		);
	} catch (error) {
		console.error('Admin theme GET error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	let body: { tokens?: unknown; displayTokens?: unknown };
	try {
		body = await event.request.json();
	} catch {
		return json(
			{
				ok: false,
				error: {
					code: 'INVALID_JSON',
					message: 'Invalid JSON in request body',
					userMessage: 'The request data is malformed. Please try again.',
					statusCode: 400
				}
			},
			{ status: 400 }
		);
	}

	try {
		const tokens = sanitizeThemeTokens(body.tokens ?? {});
		const displayTokens =
			body.displayTokens && typeof body.displayTokens === 'object'
				? (body.displayTokens as Record<string, string>)
				: undefined;
		const updatedAt = await setActiveThemeTokens(tokens, displayTokens);
		return json({ success: true, tokens, displayTokens: displayTokens ?? tokens, updatedAt });
	} catch (error) {
		console.error('Admin theme PUT error:', error);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
