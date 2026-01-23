/**
 * Server load function for /lore page
 * Fetches lore cards data
 */
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
    try {
        const res = await fetch('/api/lore');
        if (res.ok) {
            const { cards } = await res.json();
            return { loreCards: cards ?? [] };
        }
    } catch (e) {
        console.error('Failed to load lore cards:', e);
    }
    return { loreCards: [] };
};
