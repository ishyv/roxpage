import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { SESSION_COOKIE_NAME } from '$lib/server/auth-constants';
import {
	getGalleryItems,
	createGalleryItem,
	updateGalleryItem,
	deleteGalleryItem,
	getUnregisteredLocalFiles,
	toErrorResponse
} from '$lib/server/gallery';
import { galleryItems as generatedGalleryItems } from '$lib/generated/gallery.generated.js';
import type { CreateGalleryItemDTO, UpdateGalleryItemDTO, PublicGalleryItem } from '$lib/server/gallery-types';

/**
 * GET /api/admin/gallery
 * List all gallery items (including unpublished)
 * Also returns unregistered local files that exist but aren't in DB yet
 */
export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { url } = event;
		const kind = url.searchParams.get('kind') as 'local' | 'remote' | null;
		const published = url.searchParams.get('published');
		const includeUnregistered = url.searchParams.get('includeUnregistered') === 'true';

		const filter: Record<string, unknown> = {};
		if (kind) filter.kind = kind;
		if (published !== null) filter.published = published === 'true';

		const items = await getGalleryItems(filter, 'order');
		
		// Get unregistered local files (for "add to gallery" suggestions)
		let unregistered: PublicGalleryItem[] = [];
		if (includeUnregistered) {
			const unregisteredFiles = await getUnregisteredLocalFiles(
				generatedGalleryItems.map(i => i.fallbackSrc?.split('/').pop()?.replace(/-\d+\.(webp|avif|jpg|png)$/i, '.$1') || '')
			);
			
			// Convert to PublicGalleryItem format
			unregistered = unregisteredFiles.map((filename, index) => {
				const genItems = generatedGalleryItems as ReadonlyArray<{ alt: string; caption: string; size: string; fallbackSrc: string; sources: { avif: string; webp: string } }>;
				const genItem = genItems.find((g) => {
					const genName = g.fallbackSrc?.split('/').pop()?.replace(/-\d+\.(webp|avif|jpg|png)$/i, '.$1');
					return genName === filename;
				});
				
				return {
					id: `unregistered-${index}`,
					kind: 'local' as const,
					caption: genItem?.caption || filename.replace(/\.[^/.]+$/, '').replace(/_/g, ' '),
					alt: genItem?.alt || genItem?.caption || filename,
					size: genItem?.size || 'small',
					tags: [],
					order: items.length + index,
					createdAt: new Date().toISOString(),
					fallbackSrc: genItem?.fallbackSrc,
					sources: genItem?.sources,
					// Mark as unregistered so UI can show "Add to DB" button
					_unregistered: true,
					_localFilename: filename
				} as unknown as PublicGalleryItem;
			});
		}

		return json(
			{
				items,
				count: items.length,
				unregistered,
				unregisteredCount: unregistered.length
			},
			{
				headers: {
					'Cache-Control': 'no-store'
				}
			}
		);
	} catch (error) {
		console.error('Admin gallery GET error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};

/**
 * POST /api/admin/gallery
 * Create a new gallery item
 */
export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		let body: CreateGalleryItemDTO;
		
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

		const sessionCookie = event.cookies.get(SESSION_COOKIE_NAME);
		const sessionToken = sessionCookie?.split('.', 1)[0];
		const adminUser = sessionToken ? `session:${sessionToken.slice(0, 12)}` : 'admin';

		const item = await createGalleryItem(body, adminUser);
		return json({ item, success: true }, { status: 201 });
	} catch (error) {
		console.error('Admin gallery POST error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};

/**
 * PATCH /api/admin/gallery?id=<id>
 * Update a gallery item
 */
export const PATCH: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const id = event.url.searchParams.get('id');
		if (!id) {
			return json(
				{
					ok: false,
					error: {
						code: 'MISSING_ID',
						message: 'id query parameter is required',
						userMessage: 'Gallery item ID is required.',
						statusCode: 400
					}
				},
				{ status: 400 }
			);
		}

		let body: UpdateGalleryItemDTO;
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

		const item = await updateGalleryItem(id, body);

		if (!item) {
			return json(
				{
					ok: false,
					error: {
						code: 'NOT_FOUND',
						message: `Gallery item not found: ${id}`,
						userMessage: 'The gallery item you are trying to update could not be found.',
						statusCode: 404
					}
				},
				{ status: 404 }
			);
		}

		return json({ item, success: true });
	} catch (error) {
		console.error('Admin gallery PATCH error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};

/**
 * DELETE /api/admin/gallery?id=<id>
 * Soft delete a gallery item
 */
export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const id = event.url.searchParams.get('id');
		if (!id) {
			return json(
				{
					ok: false,
					error: {
						code: 'MISSING_ID',
						message: 'id query parameter is required',
						userMessage: 'Gallery item ID is required.',
						statusCode: 400
					}
				},
				{ status: 400 }
			);
		}

		const success = await deleteGalleryItem(id);

		if (!success) {
			return json(
				{
					ok: false,
					error: {
						code: 'NOT_FOUND',
						message: `Gallery item not found: ${id}`,
						userMessage: 'The gallery item you are trying to delete could not be found.',
						statusCode: 404
					}
				},
				{ status: 404 }
			);
		}

		return json({ success: true, message: 'Gallery item hidden successfully' });
	} catch (error) {
		console.error('Admin gallery DELETE error:', error);
		const errorResponse = toErrorResponse(error);
		return json(errorResponse, { status: errorResponse.error.statusCode });
	}
};
