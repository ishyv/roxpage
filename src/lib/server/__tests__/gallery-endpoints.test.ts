import { describe, it, expect, vi } from 'vitest';
import { ValidationError, ConflictError } from '../gallery-errors';

vi.mock('$lib/server/auth', () => ({
	requireAdminAuth: () => null
}));

vi.mock('$lib/server/gallery', async () => {
	const actual = await vi.importActual<typeof import('$lib/server/gallery')>('$lib/server/gallery');
	return {
		...actual,
		getGalleryItems: vi.fn(),
		updateGalleryItem: vi.fn()
	};
});

import { getGalleryItems, updateGalleryItem } from '$lib/server/gallery';
import { GET as getGallery } from '../../../routes/api/gallery/+server';
import { PATCH as patchGallery } from '../../../routes/api/admin/gallery/+server';

const mockedGetGalleryItems = vi.mocked(getGalleryItems);
const mockedUpdateGalleryItem = vi.mocked(updateGalleryItem);

describe('Gallery API endpoints', () => {
	it('GET /api/gallery returns stable shape', async () => {
		mockedGetGalleryItems.mockResolvedValueOnce([
			{
				id: '1',
				kind: 'local',
				caption: 'Test',
				alt: 'Test',
				size: 'small',
				tags: [],
				order: 0,
				createdAt: new Date().toISOString()
			}
		]);

		const response = await getGallery({
			url: new URL('http://localhost/api/gallery')
		} as any);

		expect(response.status).toBe(200);
		const data = await response.json();
		expect(Array.isArray(data.items)).toBe(true);
		expect(data.count).toBe(1);
	});

	it('PATCH /api/admin/gallery returns structured validation error', async () => {
		mockedUpdateGalleryItem.mockRejectedValueOnce(
			new ValidationError('Validation failed', 'Please fix the errors below.', {
				fieldErrors: { caption: 'Caption is required' }
			})
		);

		const url = new URL('http://localhost/api/admin/gallery?id=item-1');
		const response = await patchGallery({
			url,
			request: new Request(url, {
				method: 'PATCH',
				body: JSON.stringify({ caption: '' }),
				headers: { 'Content-Type': 'application/json' }
			})
		} as any);

		expect(response.status).toBe(400);
		const data = await response.json();
		expect(data.ok).toBe(false);
		expect(data.error.code).toBe('VALIDATION_ERROR');
	});

	it('PATCH /api/admin/gallery returns 409 on conflict', async () => {
		mockedUpdateGalleryItem.mockRejectedValueOnce(
			new ConflictError('Gallery item update conflict', {
				current: { id: '1' }
			})
		);

		const url = new URL('http://localhost/api/admin/gallery?id=item-1');
		const response = await patchGallery({
			url,
			request: new Request(url, {
				method: 'PATCH',
				body: JSON.stringify({ caption: 'New' }),
				headers: { 'Content-Type': 'application/json' }
			})
		} as any);

		expect(response.status).toBe(409);
		const data = await response.json();
		expect(data.ok).toBe(false);
		expect(data.error.code).toBe('CONFLICT');
	});
});
