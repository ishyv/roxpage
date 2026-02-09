/**
 * Server load function for /schedule page.
 *
 * Uses direct server imports (not fetch) so the data layer is accessed
 * without needing an authenticated HTTP round-trip.  This matches the
 * pattern used by the home page (+page.server.ts).
 */
import type { PageServerLoad } from './$types';
import { getLatestPublished } from '$lib/server/schedules';
import { listCategories } from '$lib/server/categories';
import type { WeeklySchedule } from '$lib/server/schedules-types';
import type { ScheduleCategory } from '$lib/server/categories-types';

export const load: PageServerLoad = async () => {
    let schedule: WeeklySchedule | null = null;
    let categories: ScheduleCategory[] = [];

    try {
        schedule = await getLatestPublished();
    } catch (e) {
        console.error('Failed to load schedule:', e);
    }

    try {
        categories = await listCategories();
    } catch (e) {
        console.error('Failed to load categories:', e);
    }

    return { schedule, categories };
};
