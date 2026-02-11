import { getPref, setPref, PREF_KEYS } from '$lib/utils/prefs';

export const uiState = $state({
	isQuickNavVisible: false,
	brushCursorEnabled: false
});

export function setBrushCursorEnabled(enabled: boolean): void {
	uiState.brushCursorEnabled = enabled;
	setPref(PREF_KEYS.brushCursorEnabled, enabled);
}

export function hydrateBrushCursorPref(): void {
	uiState.brushCursorEnabled = getPref(PREF_KEYS.brushCursorEnabled);
}
