export type ThemeTokens = Record<string, string>;

// UI-friendly grouping for admin theme editor.
export const TOKEN_GROUPS = [
	{
		name: 'Surfaces',
		description: 'Paper bases and panel surfaces',
		keys: ['--color-paper', '--color-paper-warm', '--color-paper-edge', '--color-paper-dark']
	},
	{
		name: 'Ink',
		description: 'Primary and secondary text inks',
		keys: ['--color-ink', '--color-ink-soft', '--color-ink-muted']
	},
	{
		name: 'Borders',
		description: 'Frames, dividers, and outlines',
		keys: ['--color-border', '--color-border-soft']
	},
	{
		name: 'Accents',
		description: 'Primary highlight and stamp accents',
		keys: ['--color-accent-coral', '--color-accent-lavender']
	},
	{
		name: 'Functional',
		description: 'Focus and status feedback colors',
		keys: [
			'--color-focus',
			'--color-success',
			'--color-error',
			'--color-text-on-paper',
			'--color-text-on-dark'
		]
	},
	{
		name: 'Notes',
		description: 'Warm callout and bookmark accents',
		keys: [
			'--color-note-bg',
			'--color-note-bg-strong',
			'--color-note-bg-hover',
			'--color-note-bg-hover-strong',
			'--color-note-border',
			'--color-note-text',
			'--color-note-focus'
		]
	}
] as const;

// Flat allowlist used by sanitizers/runtime.
export const ALLOWED_TOKENS = new Set<string>(TOKEN_GROUPS.flatMap((group) => group.keys));

const HEX_COLOR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FUNC_COLOR = /^(rgb|rgba|hsl|hsla)\(\s*[-\d.\s%,/]+\)$/i;

export function isValidCssColor(value: string): boolean {
	const trimmed = value.trim();
	if (!trimmed) return false;
	if (HEX_COLOR.test(trimmed)) return true;
	return FUNC_COLOR.test(trimmed);
}

// Strip unknown keys and invalid values from untrusted input.
export function sanitizeThemeTokens(input: unknown): ThemeTokens {
	if (!input || typeof input !== 'object') return {};

	const tokens: ThemeTokens = {};
	const record = input as Record<string, unknown>;

	for (const [key, value] of Object.entries(record)) {
		if (!ALLOWED_TOKENS.has(key)) continue;
		if (typeof value !== 'string') continue;
		const trimmed = value.trim();
		if (!isValidCssColor(trimmed)) continue;
		tokens[key] = trimmed;
	}

	return tokens;
}

// Merge overrides while preserving allowlist guardrails.
export function mergeThemeTokens(base: ThemeTokens, next: ThemeTokens): ThemeTokens {
	const merged: ThemeTokens = { ...base };
	for (const [key, value] of Object.entries(next)) {
		if (!ALLOWED_TOKENS.has(key)) continue;
		const trimmed = value.trim();
		if (!trimmed) continue;
		merged[key] = trimmed;
	}
	return merged;
}
