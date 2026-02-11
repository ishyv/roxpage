import { getActiveAnnouncement } from '$lib/server/announcements';
import type { Announcement } from '$lib/server/announcements-types';

export const load = async () => {
	let activeAnnouncement: Announcement | null = null;

	try {
		activeAnnouncement = await getActiveAnnouncement();
	} catch (error) {
		console.error('Failed to fetch active announcement:', error);
	}

	return {
		activeAnnouncement
	};
};
