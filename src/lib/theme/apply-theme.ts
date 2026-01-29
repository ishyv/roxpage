import { browser, dev } from '$app/environment';
import { applyThemeTokens, clearThemeTokens } from './theme-runtime';
import { sanitizeThemeTokens, type ThemeTokens } from './token-registry';

const THEME_CACHE_KEY = 'rox-theme-cache';

interface ThemeCache {
	theme: ThemeTokens;
	version: string | null;
	etag?: string | null;
}

const logDebug = (message: string, error?: unknown) => {
	if (!dev) return;
	if (error) {
		console.debug(message, error);
		return;
	}
	console.debug(message);
};

export function applyTheme(theme: ThemeTokens): ThemeTokens {
	const sanitized = sanitizeThemeTokens(theme);
	if (Object.keys(sanitized).length === 0) {
		clearThemeTokens();
		return {};
	}
	applyThemeTokens(sanitized);
	return sanitized;
}

export function readThemeCache(): ThemeCache | null {
	if (!browser) return null;
	try {
		const raw = window.localStorage.getItem(THEME_CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as ThemeCache;
		if (!parsed || typeof parsed !== 'object') return null;
		const theme = sanitizeThemeTokens(parsed.theme ?? {});
		return {
			theme,
			version: typeof parsed.version === 'string' ? parsed.version : null,
			etag: typeof parsed.etag === 'string' ? parsed.etag : null
		};
	} catch (error) {
		logDebug('Theme cache read failed', error);
		return null;
	}
}

export function writeThemeCache(theme: ThemeTokens, version: string | null, etag?: string | null) {
	if (!browser) return;
	const sanitized = sanitizeThemeTokens(theme);
	const payload: ThemeCache = {
		theme: sanitized,
		version,
		etag: etag ?? null
	};
	try {
		window.localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(payload));
	} catch (error) {
		logDebug('Theme cache write failed', error);
	}
}

export function hydrateThemeFromCache(): ThemeCache | null {
	if (!browser) return null;
	const cached = readThemeCache();
	if (!cached) return null;
	applyTheme(cached.theme);
	return cached;
}

interface ThemePollingOptions {
	url?: string;
	baseIntervalMs?: number;
	maxIntervalMs?: number;
}

export function startThemePolling(options: ThemePollingOptions = {}) {
	if (!browser) return () => undefined;

	const url = options.url ?? '/api/theme/current';
	const baseIntervalMs = options.baseIntervalMs ?? 5000;
	const maxIntervalMs = options.maxIntervalMs ?? 30000;

	let timer: ReturnType<typeof setTimeout> | null = null;
	let stopped = false;
	let unchangedCount = 0;

	const cached = readThemeCache();
	let currentEtag: string | null = cached?.etag ?? null;

	const schedule = (delay: number) => {
		if (stopped) return;
		if (timer) {
			clearTimeout(timer);
		}
		timer = setTimeout(poll, delay);
	};

	const nextDelay = () => {
		const step = Math.min(unchangedCount, 5);
		return Math.min(baseIntervalMs * (step + 1), maxIntervalMs);
	};

	const shouldPoll = () => {
		if (document.visibilityState !== 'visible') return false;
		if (!navigator.onLine) return false;
		return true;
	};

	const poll = async () => {
		if (stopped) return;
		if (!shouldPoll()) {
			schedule(baseIntervalMs);
			return;
		}

		try {
			const headers = currentEtag ? { 'If-None-Match': currentEtag } : undefined;
			const res = await fetch(url, { headers });

			if (res.status === 304) {
				unchangedCount += 1;
				schedule(nextDelay());
				return;
			}

			if (!res.ok) {
				throw new Error(`Theme poll failed: ${res.status}`);
			}

			const nextEtag = res.headers.get('ETag');
			const data = await res.json();
			const theme = sanitizeThemeTokens(data?.theme ?? {});
			applyTheme(theme);
			writeThemeCache(theme, typeof data?.version === 'string' ? data.version : null, nextEtag);

			currentEtag = nextEtag ?? currentEtag;
			unchangedCount = 0;
			schedule(baseIntervalMs);
		} catch (error) {
			logDebug('Theme polling failed', error);
			schedule(baseIntervalMs);
		}
	};

	const handleVisibility = () => {
		if (!shouldPoll()) return;
		poll();
	};

	const handleOnline = () => {
		if (!stopped) poll();
	};

	const handleStorage = (event: StorageEvent) => {
		if (event.key !== THEME_CACHE_KEY) return;
		const cachedUpdate = readThemeCache();
		if (!cachedUpdate) return;
		applyTheme(cachedUpdate.theme);
		currentEtag = cachedUpdate.etag ?? currentEtag;
		unchangedCount = 0;
	};

	window.addEventListener('visibilitychange', handleVisibility);
	window.addEventListener('online', handleOnline);
	window.addEventListener('storage', handleStorage);

	poll();

	return () => {
		stopped = true;
		if (timer) {
			clearTimeout(timer);
		}
		window.removeEventListener('visibilitychange', handleVisibility);
		window.removeEventListener('online', handleOnline);
		window.removeEventListener('storage', handleStorage);
	};
}
