import { collections } from './db';
import { sanitizeThemeTokens, type ThemeTokens } from '$lib/theme/token-registry';
import type { ThemeDoc } from './theme-types';

const ACTIVE_THEME_ID = 'active';

export async function getActiveThemeTokens(): Promise<ThemeTokens> {
	const record = await getActiveThemeRecord();
	return record.tokens;
}

export async function getActiveThemeRecord(): Promise<{
	tokens: ThemeTokens;
	displayTokens: ThemeTokens;
	updatedAt: string | null;
}> {
	const col = await collections.siteTheme();
	const doc = await col.findOne({ _id: ACTIVE_THEME_ID } as Pick<ThemeDoc, '_id'>);
	if (!doc) {
		return { tokens: {}, displayTokens: {}, updatedAt: null };
	}
	return {
		tokens: sanitizeThemeTokens(doc.tokens),
		displayTokens: doc.displayTokens ?? {},
		updatedAt: doc.updatedAt ?? null
	};
}

/**
 * Persist theme tokens to the database.
 * @returns The ISO-8601 `updatedAt` timestamp written to the record.
 */
export async function setActiveThemeTokens(
	tokens: ThemeTokens,
	displayTokens?: ThemeTokens
): Promise<string> {
	const sanitized = sanitizeThemeTokens(tokens);
	const updatedAt = new Date().toISOString();
	const col = await collections.siteTheme();
	await col.updateOne(
		{ _id: ACTIVE_THEME_ID } as Pick<ThemeDoc, '_id'>,
		{
			$set: {
				tokens: sanitized,
				displayTokens: displayTokens ?? sanitized,
				updatedAt
			}
		},
		{ upsert: true }
	);
	return updatedAt;
}
