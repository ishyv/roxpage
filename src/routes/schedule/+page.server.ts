/**
 * Server load function for /schedule page
 * Fetches schedule and category data
 */
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
    try {
        const [scheduleRes, categoriesRes] = await Promise.all([
            fetch('/api/schedule/latest'),
            fetch('/api/schedule/categories')
        ]);

        const schedule = scheduleRes.ok ? await scheduleRes.json() : null;
        const categoriesData = categoriesRes.ok ? await categoriesRes.json() : { categories: [] };

        return {
            schedule,
            categories: categoriesData.categories ?? []
        };
    } catch (e) {
        console.error('Failed to load schedule data:', e);
        return { schedule: null, categories: [] };
    }
};
