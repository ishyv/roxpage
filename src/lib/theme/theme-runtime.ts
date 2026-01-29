import { dev } from '$app/environment';
import { ALLOWED_TOKENS, type ThemeTokens } from './token-registry';

const logWarn = (message: string, error?: unknown) => {
	if (!dev) return;
	if (error) {
		console.warn(message, error);
		return;
	}
	console.warn(message);
};

// Apply CSS variables to the provided element (defaults to :root).
export function applyThemeTokens(tokens: ThemeTokens, opts?: { target?: HTMLElement }) {
	try {
		const target = opts?.target ?? (typeof document !== 'undefined' ? document.documentElement : null);
		if (!target) return;

		for (const [key, value] of Object.entries(tokens)) {
			target.style.setProperty(key, value);
		}
	} catch (error) {
		logWarn('Theme runtime: failed to apply tokens', error);
	}
}

// Clear CSS variable overrides to fall back to stylesheet defaults.
export function clearThemeTokens(keys?: string[], opts?: { target?: HTMLElement }) {
	try {
		const target = opts?.target ?? (typeof document !== 'undefined' ? document.documentElement : null);
		if (!target) return;

		const toClear = keys && keys.length > 0 ? keys : Array.from(ALLOWED_TOKENS);
		for (const key of toClear) {
			target.style.removeProperty(key);
		}
	} catch (error) {
		logWarn('Theme runtime: failed to clear tokens', error);
	}
}

// BroadcastChannel wrapper to share live updates across tabs.
export function createThemeChannel() {
	let channel: BroadcastChannel | null = null;

	try {
		if (typeof BroadcastChannel !== 'undefined') {
			channel = new BroadcastChannel('rox-theme');
		}
	} catch (error) {
		logWarn('Theme runtime: BroadcastChannel unavailable', error);
	}

	return {
		broadcast(tokens: ThemeTokens) {
			if (!channel) return;
			try {
				channel.postMessage(tokens);
			} catch (error) {
				logWarn('Theme runtime: failed to broadcast tokens', error);
			}
		},
		subscribe(callback: (tokens: ThemeTokens) => void) {
			if (!channel) return () => undefined;
			const handler = (event: MessageEvent) => {
				if (!event?.data || typeof event.data !== 'object') return;
				callback(event.data as ThemeTokens);
			};
			channel.addEventListener('message', handler);
			return () => {
				try {
					channel?.removeEventListener('message', handler);
					channel?.close();
				} catch (error) {
					logWarn('Theme runtime: failed to close channel', error);
				}
			};
		}
	};
}
