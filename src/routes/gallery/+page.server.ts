/**
 * Server load function for /gallery page
 * Fetches gallery items from generated data
 */
import type { PageServerLoad } from './$types';
import { galleryItems } from '$lib/generated/gallery.generated';

export const load: PageServerLoad = async () => {
    // Spread to create mutable copies from the readonly generated array
    return {
        galleryItems: galleryItems.map(item => ({ ...item }))
    };
};
