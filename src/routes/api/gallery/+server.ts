import { json } from '@sveltejs/kit';
import { getGalleryItems, toErrorResponse } from '$lib/server/gallery';
import type { RequestHandler } from './$types';

/**
 * GET /api/gallery
 * Public endpoint to list published gallery items
 */
export const GET: RequestHandler = async ({ url }) => {
	try {
		const kind = url.searchParams.get('kind') as 'local' | 'remote' | null;
		const tags = url.searchParams.get('tags')?.split(',').filter(Boolean);

		// Validate kind parameter
		if (kind && !['local', 'remote'].includes(kind)) {
			return json(
				{
					ok: false,
					error: {
						code: 'INVALID_KIND',
						message: 'Invalid kind parameter',
						userMessage: 'Kind must be "local" or "remote".',
						statusCode: 400
					}
				},
				{ status: 400 }
			);
		}

		const filter = {
			published: true,
			...(kind && { kind }),
			...(tags && tags.length > 0 && { tags })
		};

		const items = await getGalleryItems(filter, 'order');

		// Add cache headers for CDN optimization
		return json(
			{ items, count: items.length },
			{
				headers: {
					'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
				}
			}
		);
	} catch (error) {
		console.error('Gallery API error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};
