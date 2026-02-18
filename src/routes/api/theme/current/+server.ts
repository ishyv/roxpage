import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import crypto from 'crypto';
import { getActiveThemeRecord } from '$lib/server/theme';
import { apiInternalError } from '$lib/server/api-response';

function buildEtag(version: string | null, theme: Record<string, string>) {
	const source = `${version ?? 'none'}:${JSON.stringify(theme)}`;
	const hash = crypto.createHash('sha1').update(source).digest('hex');
	return `"${hash}"`;
}

export const GET: RequestHandler = async ({ request }) => {
	try {
		const record = await getActiveThemeRecord();
		const version = record.updatedAt ?? 'none';
		const theme = record.tokens ?? {};
		const etag = buildEtag(version, theme);

		const ifNoneMatch = request.headers.get('if-none-match');
		if (ifNoneMatch && ifNoneMatch === etag) {
			return new Response(null, {
				status: 304,
				headers: {
					ETag: etag,
					'Cache-Control': 'no-cache'
				}
			});
		}

		return json(
			{ theme, version },
			{
				headers: {
					ETag: etag,
					'Cache-Control': 'no-cache'
				}
			}
		);
	} catch (error) {
		console.error('Theme current GET error:', error);
		return apiInternalError();
	}
};
