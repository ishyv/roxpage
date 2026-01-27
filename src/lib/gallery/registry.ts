/**
 * Gallery registry client-side utilities
 * Handles fetching and caching gallery data
 */
import type { 
  PublicGalleryItem, 
  CreateGalleryItemDTO, 
  UpdateGalleryItemDTO, 
  UrlValidationResult
} from '$lib/server/gallery-types';

export interface GalleryApiResponse<T> {
	data?: T;
	error?: string;
}

export interface ApiError {
	code: string;
	message: string;
	userMessage?: string;
	details?: unknown;
	statusCode: number;
}

/**
 * Custom error class for gallery API errors with structured error data
 */
export class GalleryApiError extends Error {
	code: string;
	userMessage: string;
	details?: unknown;
	statusCode: number;

	constructor(error: ApiError) {
		super(error.message);
		this.name = 'GalleryApiError';
		this.code = error.code;
		this.userMessage = error.userMessage || error.message;
		this.details = error.details;
		this.statusCode = error.statusCode;
	}
}

async function handleApiResponse<T>(response: Response): Promise<T> {
	let data: unknown = null;
	try {
		data = await response.json();
	} catch {
		data = null;
	}

	const isStructuredError =
		data &&
		typeof data === 'object' &&
		'error' in data &&
		(data as { error?: unknown }).error &&
		typeof (data as { error?: unknown }).error === 'object';

	if (!response.ok || (data && typeof data === 'object' && (data as { ok?: boolean }).ok === false)) {
		if (isStructuredError) {
			const errorData = (data as { error: ApiError }).error;
			throw new GalleryApiError({
				code: errorData.code || 'UNKNOWN_ERROR',
				message: errorData.message || 'An error occurred',
				userMessage: errorData.userMessage,
				details: errorData.details,
				statusCode: errorData.statusCode || response.status
			});
		}

		throw new Error(`Request failed with status ${response.status}`);
	}

	return data as T;
}

/**
 * Fetch public gallery items
 */
export async function fetchGalleryItems(
	filter: { kind?: 'local' | 'remote'; tags?: string[] } = {}
): Promise<PublicGalleryItem[]> {
	const params = new URLSearchParams();
	if (filter.kind) params.set('kind', filter.kind);
	if (filter.tags?.length) params.set('tags', filter.tags.join(','));

	const response = await fetch(`/api/gallery?${params}`);
	const data = await handleApiResponse<{ items: PublicGalleryItem[] }>(response);
	return data.items;
}

/**
 * Admin: Fetch all gallery items
 * Optionally includes unregistered local files
 */
export async function fetchAdminGalleryItems(
	filter: { kind?: 'local' | 'remote'; published?: boolean; includeUnregistered?: boolean } = {}
): Promise<{ items: PublicGalleryItem[]; unregistered?: PublicGalleryItem[] }> {
	const params = new URLSearchParams();
	if (filter.kind) params.set('kind', filter.kind);
	if (filter.published !== undefined) params.set('published', String(filter.published));
	if (filter.includeUnregistered) params.set('includeUnregistered', 'true');
	params.set('_ts', Date.now().toString());

	const response = await fetch(`/api/admin/gallery?${params}`, {
		credentials: 'include',
		cache: 'no-store'
	});
	const data = await handleApiResponse<{ items: PublicGalleryItem[]; unregistered?: PublicGalleryItem[] }>(response);
	return data;
}

/**
 * Admin: Create a new gallery item
 */
export async function createGalleryItem(
	dto: CreateGalleryItemDTO
): Promise<PublicGalleryItem> {
	const response = await fetch('/api/admin/gallery', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include',
		body: JSON.stringify(dto)
	});

	const data = await handleApiResponse<{ item: PublicGalleryItem }>(response);
	return data.item;
}

/**
 * Admin: Update a gallery item
 */
export async function updateGalleryItem(
	id: string,
	dto: UpdateGalleryItemDTO
): Promise<PublicGalleryItem> {
	const response = await fetch(`/api/admin/gallery?id=${encodeURIComponent(id)}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include',
		body: JSON.stringify(dto)
	});

	const data = await handleApiResponse<{ item: PublicGalleryItem }>(response);
	return data.item;
}

/**
 * Admin: Delete (soft) a gallery item
 */
export async function deleteGalleryItem(id: string): Promise<void> {
	const response = await fetch(`/api/admin/gallery?id=${encodeURIComponent(id)}`, {
		method: 'DELETE',
		credentials: 'include'
	});

	await handleApiResponse<unknown>(response);
}

/**
 * Admin: Validate a remote image URL
 */
export async function validateImageUrl(url: string): Promise<UrlValidationResult> {
	const response = await fetch('/api/admin/gallery/validate-url', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		credentials: 'include',
		body: JSON.stringify({ url })
	});

	return handleApiResponse<UrlValidationResult>(response);
}

/**
 * Get size options for dropdowns
 */
export const SIZE_OPTIONS = [
	{ value: 'small', label: 'Small (1×1)', description: 'Standard grid cell' },
	{ value: 'medium-h', label: 'Medium Horizontal (2×1)', description: 'Spans 2 columns' },
	{ value: 'medium-v', label: 'Medium Vertical (1×2)', description: 'Spans 2 rows' },
	{ value: 'large', label: 'Large (2×2)', description: 'Featured size, spans 4 cells' }
] as const;

/**
 * Infer size from filename
 */
export function sizeFromFilename(filename: string): typeof SIZE_OPTIONS[number]['value'] {
	const lower = filename.toLowerCase();
	if (lower.startsWith('lg_')) return 'large';
	if (lower.startsWith('mdh_')) return 'medium-h';
	if (lower.startsWith('mdv_')) return 'medium-v';
	return 'small';
}

/**
 * Generate caption from filename
 */
export function captionFromFilename(filename: string): string {
	let caption = filename
		.replace(/^(lg_|mdh_|mdv_|sm_)/i, '')
		.replace(/\.[^/.]+$/, '')
		.replace(/_/g, ' ');

	caption = caption.replace(/\b\w/g, (c) => c.toUpperCase());
	return caption;
}

/**
 * Check if a URL is from a known image host
 */
export function getImageHostInfo(url: string): { name: string; color: string } | null {
	try {
		const urlObj = new URL(url);
		const host = urlObj.hostname.toLowerCase();

		if (host.includes('discordapp.com') || host.includes('discord.com') || host.includes('cdn.discord')) {
			return { name: 'Discord', color: '#5865F2' };
		}
		if (host.includes('twitter.com') || host.includes('twimg.com') || host.includes('x.com')) {
			return { name: 'Twitter/X', color: '#000000' };
		}
		if (host.includes('bsky.app') || host.includes('bsky.social') || host.includes('cdn.bsky')) {
			return { name: 'Bluesky', color: '#0085FF' };
		}
		if (host.includes('pixiv.net') || host.includes('pximg.net')) {
			return { name: 'Pixiv', color: '#0096FA' };
		}
		if (host.includes('imgur.com')) {
			return { name: 'Imgur', color: '#1BB76E' };
		}
		if (host.includes('catbox.moe')) {
			return { name: 'Catbox', color: '#FF6B6B' };
		}

		return null;
	} catch {
		return null;
	}
}
