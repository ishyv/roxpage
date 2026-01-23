import { galleryItems } from "$lib/generated/gallery.generated";
import { getLatestPublished } from "$lib/server/schedules";
import { getAllCards } from "$lib/server/lore";
import { listCategories } from "$lib/server/categories";
import type { WeeklySchedule } from "$lib/server/schedules-types";
import type { LoreCard } from "$lib/server/lore-types";
import type { ScheduleCategory } from "$lib/server/categories-types";

const DEFAULT_SCHEDULE: Omit<WeeklySchedule, 'id' | 'createdAtISO' | 'updatedAtISO' | 'publishedAtISO'> = {
    weekStartISO: '',
    timezone: 'GMT+8',
    accuracyRate: 0.75,
    approxSpawnText: 'Mon / Wed / Thu · Around 9PM GMT+8',
    status: 'published',
    days: [
        { dow: 0, dayLabel: 'Monday', dateLabel: '—', slots: [{ title: 'Chat Brainwash + Bad Games', time: '9:00 PM-ish', type: 'chaos' }] },
        { dow: 1, dayLabel: 'Tuesday', dateLabel: '—', slots: [{ title: 'Buffering IRL', time: '', type: 'off' }] },
        { dow: 2, dayLabel: 'Wednesday', dateLabel: '—', slots: [{ title: 'BL/Anime Art Crimes', time: '9:00 PM-ish', type: 'art' }] },
        { dow: 3, dayLabel: 'Thursday', dateLabel: '—', slots: [{ title: 'Lore? Maybe. Snacks? Yes.', time: '9:00 PM-ish', type: 'yap' }] },
        { dow: 4, dayLabel: 'Friday', dateLabel: '—', slots: [{ title: 'Patch Notes + Recovery', time: '', type: 'off' }] },
        { dow: 5, dayLabel: 'Saturday', dateLabel: '—', slots: [{ title: 'Side Quest Roulette', time: '', type: 'off' }] },
        { dow: 6, dayLabel: 'Sunday', dateLabel: '—', slots: [{ title: 'Cult Meeting Adjourned', time: '', type: 'off' }] },
    ]
};

export const load = async () => {
    let schedule: WeeklySchedule | typeof DEFAULT_SCHEDULE = DEFAULT_SCHEDULE;
    let loreCards: LoreCard[] = [];
    let categories: ScheduleCategory[] = [];

    try {
        const published = await getLatestPublished();
        if (published) {
            schedule = published;
        }
    } catch (error) {
        console.error('Failed to fetch schedule, using fallback:', error);
    }

    try {
        loreCards = await getAllCards();
    } catch (error) {
        console.error('Failed to fetch lore cards:', error);
    }

    try {
        categories = await listCategories();
    } catch (error) {
        console.error('Failed to fetch categories:', error);
    }

    return {
        // Spread to create mutable copies from the readonly generated array
        galleryItems: galleryItems.map(item => ({ ...item })),
        schedule,
        loreCards,
        categories
    };
};


// import { readdir } from 'node:fs/promises';
// import { join } from 'node:path';


// export const load = async () => {
//     const galleryPath = 'static/rox_page_assets/gallery';
//     let files: string[] = [];

//     try {
//         // Read directory, filter for images
//         const dirents = await readdir(galleryPath, { withFileTypes: true });
//         files = dirents
//             .filter(dirent => dirent.isFile() && /\.(jpg|jpeg|png|webp)$/i.test(dirent.name))
//             .map(dirent => dirent.name);
//     } catch (e) {
//         console.error('Failed to read gallery directory:', e);
//         return { galleryItems: [] };
//     }

//     const galleryItems = files.map((filename, index) => {
//         // Infer size from prefix
//         let size = 'small';
//         const lowerName = filename.toLowerCase();

//         if (lowerName.startsWith('lg_')) size = 'large';
//         else if (lowerName.startsWith('mdh_')) size = 'medium-h';
//         else if (lowerName.startsWith('mdv_')) size = 'medium-v';
//         else if (lowerName.startsWith('sm_')) size = 'small';

//         // Infer caption from filename (remove prefix and extension)
//         // e.g. mdh_rox_draw.jpg -> rox draw -> Rox Draw
//         let caption = filename.replace(/^(lg_|mdh_|mdv_|sm_)/i, '').replace(/\.[^/.]+$/, '').replace(/_/g, ' ');

//         // Capitalize words
//         caption = caption.replace(/\b\w/g, c => c.toUpperCase());

//         return {
//             id: index,
//             src: `/rox_page_assets/gallery/${filename}`,
//             alt: caption,
//             caption: caption,
//             size: size
//         };
//     });

//     return {
//         galleryItems
//     };
// };
