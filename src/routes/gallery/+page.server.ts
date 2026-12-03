import { getGalleryItems } from '$lib/server/gallery';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		// Fetch from MongoDB registry
		const items = await getGalleryItems({ published: true }, 'order');
		
		// If no items in registry yet, return empty array
		// (Admin can populate and the old generated items can be migrated)
		return {
			galleryItems: items, galleryUnavailable: false
		};
	} catch (error) {
		console.error('Failed to load gallery from registry:', error);
		// Return empty on error - admin can see the issue
		return {
			galleryItems: [], galleryUnavailable: true
		};
	}
};
