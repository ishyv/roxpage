/**
 * Server load function for /schedule page.
 *
 * Supports week navigation via ?week=<id> query param.
 * Loads adjacent published weeks for prev/next navigation.
 */
import type { PageServerLoad } from './$types';
import {
    getLatestPublished,
    getWeekById,
    getAdjacentPublishedWeeks
} from '$lib/server/schedules';
import { listCategories } from '$lib/server/categories';
import type { WeeklySchedule } from '$lib/server/schedules-types';
import type { ScheduleCategory } from '$lib/server/categories-types';

export const load: PageServerLoad = async ({ url }) => {
    const weekId = url.searchParams.get('week');

    let schedule: WeeklySchedule | null = null;
    let categories: ScheduleCategory[] = [];
    let prevWeek: { id: string; weekStartISO: string } | null = null;
    let nextWeek: { id: string; weekStartISO: string } | null = null;

    try {
        if (weekId) {
            schedule = await getWeekById(weekId);
            // Only show published schedules publicly
            if (schedule && schedule.status !== 'published') {
                schedule = null;
            }
        }
        // Fall back to latest published
        if (!schedule) {
            schedule = await getLatestPublished();
        }
    } catch (e) {
        console.error('Failed to load schedule:', e);
    }

    try {
        categories = await listCategories();
    } catch (e) {
        console.error('Failed to load categories:', e);
    }

    // Load adjacent weeks for navigation
    if (schedule) {
        try {
            const adjacent = await getAdjacentPublishedWeeks(schedule.weekStartISO);
            prevWeek = adjacent.prev;
            nextWeek = adjacent.next;
        } catch (e) {
            console.error('Failed to load adjacent weeks:', e);
        }
    }

    return { schedule, categories, prevWeek, nextWeek };
};
