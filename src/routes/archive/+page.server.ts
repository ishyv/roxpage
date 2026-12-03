import { getGalleryItems } from '$lib/server/gallery';
import { getLatestPublished } from '$lib/server/schedules';
import { getAllCards } from '$lib/server/lore';
import { listCategories } from '$lib/server/categories';
import type { WeeklySchedule } from '$lib/server/schedules-types';
import type { LoreCard } from '$lib/server/lore-types';
import type { ScheduleCategory } from '$lib/server/categories-types';
import type { PublicGalleryItem } from '$lib/server/gallery-types';

const DEFAULT_SCHEDULE: Omit<
	WeeklySchedule,
	'id' | 'createdAtISO' | 'updatedAtISO' | 'publishedAtISO'
> = {
	weekStartISO: '',
	timezone: 'GMT+8',
	accuracyRate: 0.69,
	approxSpawnText: 'Around 9PM GMT+8 (unless distracted by a shiny object)',
	status: 'published',
	days: [
		{
			dow: 0,
			dayLabel: 'Monday',
			dateLabel: '—',
			slots: [{ title: "IT'S A SECRET 🙂↕️🔥", time: '9:00 PM', type: 'classified' }]
		},
		{
			dow: 1,
			dayLabel: 'Tuesday',
			dateLabel: '—',
			slots: [{ title: 'Recharging brain cells 📵', time: '', type: 'off' }]
		},
		{
			dow: 2,
			dayLabel: 'Wednesday',
			dateLabel: '—',
			slots: [{ title: 'Draw🎨 or Persona 4🥸', time: '9:00 PM', type: 'creative-chaos' }]
		},
		{
			dow: 3,
			dayLabel: 'Thursday',
			dateLabel: '—',
			slots: [{ title: 'Draw🎨 or Persona 4🥸', time: '9:00 PM', type: 'creative-chaos' }]
		},
		{
			dow: 4,
			dayLabel: 'Friday',
			dateLabel: '—',
			slots: [{ title: 'Touching Grass Procedure 📵', time: '', type: 'off' }]
		},
		{
			dow: 5,
			dayLabel: 'Saturday',
			dateLabel: '—',
			slots: [{ title: 'Probably eepy 📵', time: '', type: 'off' }]
		},
		{
			dow: 6,
			dayLabel: 'Sunday',
			dateLabel: '—',
			slots: [{ title: 'Contemplating the void 📵', time: '', type: 'off' }]
		}
	]
};

export const load = async () => {
	let schedule: WeeklySchedule | typeof DEFAULT_SCHEDULE = DEFAULT_SCHEDULE;
	let loreCards: LoreCard[] = [];
	let categories: ScheduleCategory[] = [];
	let galleryItems: PublicGalleryItem[] = [];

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

	try {
		// Fetch from new gallery registry
		galleryItems = await getGalleryItems({ published: true }, 'order');
	} catch (error) {
		console.error('Failed to fetch gallery:', error);
		galleryItems = [];
	}

	return {
		galleryItems,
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
//         // e.g. mdh_rox_draw.webp -> rox draw -> Rox Draw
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
