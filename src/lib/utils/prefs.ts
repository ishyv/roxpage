import { browser } from '$app/environment';

type PrefDefinition<T> = {
	defaultValue: T;
	validate: (value: unknown) => value is T;
};

const PREF_DEFINITIONS = {
	'ui.cursor.brushEnabled': {
		defaultValue: false as boolean,
		validate: (value: unknown): value is boolean => typeof value === 'boolean'
	}
} as const satisfies Record<string, PrefDefinition<unknown>>;

export type PrefKey = keyof typeof PREF_DEFINITIONS;
export type PrefValue<K extends PrefKey> = (typeof PREF_DEFINITIONS)[K]['defaultValue'];

export const PREF_KEYS = {
	brushCursorEnabled: 'ui.cursor.brushEnabled'
} as const;

function hasStorage(): boolean {
	return browser && typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getPref<K extends PrefKey>(key: K): PrefValue<K> {
	const definition = PREF_DEFINITIONS[key];
	if (!hasStorage()) {
		return definition.defaultValue as PrefValue<K>;
	}

	try {
		const raw = window.localStorage.getItem(key);
		if (raw === null) {
			return definition.defaultValue as PrefValue<K>;
		}

		const parsed: unknown = JSON.parse(raw);
		if (definition.validate(parsed)) {
			return parsed as PrefValue<K>;
		}
	} catch (error) {
		console.warn(`Failed to read preference "${key}"`, error);
	}

	return definition.defaultValue as PrefValue<K>;
}

export function setPref<K extends PrefKey>(key: K, value: PrefValue<K>): void {
	if (!hasStorage()) return;

	try {
		window.localStorage.setItem(key, JSON.stringify(value));
	} catch (error) {
		console.warn(`Failed to write preference "${key}"`, error);
	}
}

export function resetPref(key: PrefKey): void {
	if (!hasStorage()) return;
	window.localStorage.removeItem(key);
}
