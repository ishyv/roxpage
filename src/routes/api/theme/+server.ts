import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveThemeTokens } from '$lib/server/theme';
import { apiInternalError } from '$lib/server/api-response';

export const GET: RequestHandler = async () => {
	try {
		const tokens = await getActiveThemeTokens();
		return json(
			{ tokens },
			{
				headers: {
					'Cache-Control': 'no-store'
				}
			}
		);
	} catch (error) {
		console.error('Theme GET error:', error);
		return apiInternalError();
	}
};
