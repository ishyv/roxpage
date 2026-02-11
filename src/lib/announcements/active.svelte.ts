import type { Announcement } from '$lib/server/announcements-types';

const POLL_INTERVAL_MS = 60_000;

export const announcementStore = $state({
	announcement: null as Announcement | null,
	loading: false,
	error: null as string | null
});

/**
 * Hydrate the store from SSR data (called once on mount).
 */
export function hydrateAnnouncement(data: Announcement | null): void {
	announcementStore.announcement = data;
}

/**
 * Fetch the currently active announcement from the API.
 */
async function refresh(): Promise<void> {
	if (typeof navigator !== 'undefined' && !navigator.onLine) return;

	try {
		const res = await fetch('/api/announcements/active', { cache: 'no-store' });
		if (!res.ok) {
			announcementStore.error = `Failed (${res.status})`;
			return;
		}
		const data = await res.json();
		announcementStore.announcement = data.announcement ?? null;
		announcementStore.error = null;
	} catch (err) {
		announcementStore.error = err instanceof Error ? err.message : 'Unknown error';
	}
}

/**
 * Start polling for the active announcement.
 * Polls every 60s and re-checks on visibilitychange.
 * Returns a cleanup function.
 */
export function setupAnnouncementPolling(): () => void {
	if (typeof window === 'undefined') return () => {};

	let pollTimer: number | null = null;
	let disposed = false;

	const startInterval = () => {
		if (pollTimer || document.hidden || !navigator.onLine) return;
		pollTimer = window.setInterval(() => {
			if (!document.hidden && navigator.onLine && !disposed) {
				void refresh();
			}
		}, POLL_INTERVAL_MS);
	};

	const stopInterval = () => {
		if (pollTimer) {
			window.clearInterval(pollTimer);
			pollTimer = null;
		}
	};

	const handleVisibilityChange = () => {
		if (document.hidden) {
			stopInterval();
		} else {
			void refresh();
			startInterval();
		}
	};

	const handleOnline = () => {
		void refresh();
		startInterval();
	};

	const handleOffline = () => {
		stopInterval();
	};

	// Initial fetch (only if not hydrated from SSR)
	if (announcementStore.announcement === null && !announcementStore.loading) {
		void refresh();
	}
	startInterval();

	document.addEventListener('visibilitychange', handleVisibilityChange);
	window.addEventListener('online', handleOnline);
	window.addEventListener('offline', handleOffline);

	return () => {
		disposed = true;
		stopInterval();
		document.removeEventListener('visibilitychange', handleVisibilityChange);
		window.removeEventListener('online', handleOnline);
		window.removeEventListener('offline', handleOffline);
	};
}
