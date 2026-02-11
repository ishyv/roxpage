/**
 * Site-wide constants.
 */
import { writable } from 'svelte/store';

/**
 * IANA timezone used for display in the admin UI.
 * All dates are stored as UTC in the database.
 * This value is loaded from admin-configured site settings and exposed
 * as a reactive store so all subscribers update immediately.
 */
export const SITE_SETTINGS_ENDPOINT = '/api/admin/site-settings';
export const SITE_TIMEZONE_FALLBACK = 'Asia/Manila';

export function isValidIanaTimezone(value: string): boolean {
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: value });
		return true;
	} catch {
		return false;
	}
}

export const siteTimezone = writable<string>(SITE_TIMEZONE_FALLBACK);

export async function loadSiteTimezone(fetcher: typeof fetch = fetch): Promise<string> {
	try {
		const res = await fetcher(SITE_SETTINGS_ENDPOINT, {
			headers: { 'Content-Type': 'application/json' }
		});
		if (!res.ok) return SITE_TIMEZONE_FALLBACK;

		const data = (await res.json()) as { timezone?: unknown };
		const timezone =
			typeof data.timezone === 'string' && isValidIanaTimezone(data.timezone)
				? data.timezone
				: SITE_TIMEZONE_FALLBACK;
		siteTimezone.set(timezone);
		return timezone;
	} catch {
		return SITE_TIMEZONE_FALLBACK;
	}
}

export function setSiteTimezone(timezone: string): string {
	const next = isValidIanaTimezone(timezone) ? timezone : SITE_TIMEZONE_FALLBACK;
	siteTimezone.set(next);
	return next;
}

export async function persistSiteTimezone(
	timezone: string,
	fetcher: typeof fetch = fetch
): Promise<string | null> {
	if (!isValidIanaTimezone(timezone)) return null;
	const res = await fetcher(SITE_SETTINGS_ENDPOINT, {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ timezone })
	});
	if (!res.ok) return null;
	const data = (await res.json()) as { timezone?: unknown };
	if (typeof data.timezone !== 'string' || !isValidIanaTimezone(data.timezone)) return null;
	return setSiteTimezone(data.timezone);
}
