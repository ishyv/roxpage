export interface TwitchStatus {
	isLive: boolean;
	channel: string;
	title?: string;
	game?: string;
	viewerCount?: number;
	startedAt?: string;
	thumbnailUrl?: string;
}

export const twitchStatusStore = $state({
	status: null as TwitchStatus | null,
	loading: false,
	error: null as string | null,
	lastUpdated: null as string | null
});

const DEFAULT_POLL_INTERVAL_MS = 60_000;

function buildStatusUrl(force: boolean): string {
	return force ? '/api/twitch/status?force=1' : '/api/twitch/status';
}

export async function getTwitchStatus(force = false): Promise<TwitchStatus> {
	const response = await fetch(buildStatusUrl(force), { cache: 'no-store' });

	if (!response.ok) {
		throw new Error(`Twitch status request failed (${response.status})`);
	}

	return (await response.json()) as TwitchStatus;
}

export function setupTwitchStatusPolling(options: { force?: boolean; intervalMs?: number } = {}): () => void {
	if (typeof window === 'undefined') return () => {};

	const forceFromQuery = new URLSearchParams(window.location.search).get('force') === '1';
	const force = options.force ?? forceFromQuery;
	const intervalMs = options.intervalMs ?? DEFAULT_POLL_INTERVAL_MS;

	let pollTimer: number | null = null;
	let disposed = false;

	const refresh = async () => {
		if (disposed) return;
		if (!navigator.onLine) {
			twitchStatusStore.loading = false;
			twitchStatusStore.error = 'offline';
			return;
		}

		const firstLoad = twitchStatusStore.status === null;
		if (firstLoad) {
			twitchStatusStore.loading = true;
		}

		try {
			const status = await getTwitchStatus(force);
			twitchStatusStore.status = status;
			twitchStatusStore.error = null;
			twitchStatusStore.lastUpdated = new Date().toISOString();
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Failed to load Twitch status';
			twitchStatusStore.error = message;
		} finally {
			twitchStatusStore.loading = false;
		}
	};

	const startInterval = () => {
		if (pollTimer || document.hidden || !navigator.onLine) return;
		pollTimer = window.setInterval(() => {
			if (!document.hidden && navigator.onLine) {
				void refresh();
			}
		}, intervalMs);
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

	void refresh();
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
