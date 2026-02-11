import { collections } from './db';
import type { SiteSettingsDoc } from './site-settings-types';

const ACTIVE_SITE_SETTINGS_ID: SiteSettingsDoc['_id'] = 'active';

function isValidIanaTimezone(value: unknown): value is string {
	if (typeof value !== 'string' || value.trim() === '') return false;
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

function getRuntimeTimezoneFallback(): string {
	const runtimeTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
	return isValidIanaTimezone(runtimeTz) ? runtimeTz : 'UTC';
}

export async function getAdminTimezoneSetting(): Promise<string> {
	const col = await collections.siteSettings();
	const doc = await col.findOne({ _id: ACTIVE_SITE_SETTINGS_ID } as Pick<SiteSettingsDoc, '_id'>);
	return isValidIanaTimezone(doc?.adminTimezone)
		? doc.adminTimezone
		: getRuntimeTimezoneFallback();
}

export async function setAdminTimezoneSetting(timezone: string): Promise<string | null> {
	if (!isValidIanaTimezone(timezone)) return null;
	const normalizedTimezone = timezone.trim();
	const updatedAt = new Date().toISOString();
	const col = await collections.siteSettings();

	await col.updateOne(
		{ _id: ACTIVE_SITE_SETTINGS_ID } as Pick<SiteSettingsDoc, '_id'>,
		{
			$set: {
				adminTimezone: normalizedTimezone,
				updatedAt
			}
		},
		{ upsert: true }
	);

	return normalizedTimezone;
}
