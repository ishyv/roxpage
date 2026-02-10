/**
 * Auto-ensure schedule weeks exist for the admin panel.
 * Creates missing draft weeks between the latest existing week and target week.
 * Integrates with the offline/outbox system for offline-resilient creation.
 */

import { isOnline } from './request';
import { generatePlaceholderId, isPlaceholderId } from './id-map';
import { upsertWeekCreate, hasCreateForWeekStart } from './outbox';
import { triggerSync } from './outbox-sync';

// ============ Configuration Constants ============

/** Number of weeks ahead of current week to ensure exist */
export const ENSURE_WEEKS_AHEAD = 1;

/** Maximum number of weeks to auto-create per run (safety cap) */
export const MAX_AUTO_CREATE = 8;

/** Fallback timezone when no existing weeks */
export const DEFAULT_TIMEZONE = 'America/New_York';

/** Storage key for tracking last ensured week */
const LAST_ENSURED_KEY = 'admin_last_ensured_week';

/** Storage key for cached timezone */
const TIMEZONE_CACHE_KEY = 'admin_schedule_timezone_cache';

/** Cache TTL for timezone (30 days) */
const TIMEZONE_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// ============ Date Utilities ============

/**
 * Get the Monday of the week containing the given date, in a specific timezone.
 * Returns YYYY-MM-DD format.
 */
export function getMondayOfWeek(date: Date, timezone: string): string {
	try {
		// Format date in the target timezone to get local date parts
		const formatter = new Intl.DateTimeFormat('en-CA', {
			timeZone: timezone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			weekday: 'short'
		});

		const parts = formatter.formatToParts(date);
		const year = parts.find((p) => p.type === 'year')?.value;
		const month = parts.find((p) => p.type === 'month')?.value;
		const day = parts.find((p) => p.type === 'day')?.value;
		const weekday = parts.find((p) => p.type === 'weekday')?.value;

		if (!year || !month || !day || !weekday) {
			// Fallback to UTC calculation
			return getMondayOfWeekUTC(date);
		}

		// Map weekday to offset from Monday (Mon=0, Tue=1, ..., Sun=6)
		const weekdayOffsets: Record<string, number> = {
			Mon: 0,
			Tue: 1,
			Wed: 2,
			Thu: 3,
			Fri: 4,
			Sat: 5,
			Sun: 6
		};

		const offset = weekdayOffsets[weekday] ?? 0;

		// Create date in UTC and subtract offset days
		const localDate = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
		localDate.setUTCDate(localDate.getUTCDate() - offset);

		return localDate.toISOString().slice(0, 10);
	} catch (error) {
		// If timezone is invalid (e.g. "GMT+8"), fall back to UTC calculation
		console.warn(`[EnsureWeeks] Invalid timezone "${timezone}", falling back to UTC:`, error);
		return getMondayOfWeekUTC(date);
	}
}


/**
 * Get the Monday of the week containing the given date (UTC-based fallback).
 */
function getMondayOfWeekUTC(date: Date): string {
	const d = new Date(date);
	const day = d.getUTCDay();
	// Sunday = 0, Monday = 1, ..., Saturday = 6
	// Convert to Monday = 0, Tuesday = 1, ..., Sunday = 6
	const offset = day === 0 ? 6 : day - 1;
	d.setUTCDate(d.getUTCDate() - offset);
	return d.toISOString().slice(0, 10);
}

/**
 * Add weeks to a YYYY-MM-DD date string.
 */
export function addWeeksToISO(isoDate: string, weeks: number): string {
	const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return isoDate;

	const [, year, month, day] = match;
	const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
	date.setUTCDate(date.getUTCDate() + weeks * 7);
	return date.toISOString().slice(0, 10);
}

/**
 * Compare two YYYY-MM-DD date strings.
 * Returns negative if a < b, positive if a > b, 0 if equal.
 */
export function compareISODates(a: string, b: string): number {
	return a.localeCompare(b);
}

/**
 * Generate all Monday dates from startISO to endISO (inclusive).
 */
export function generateMondayRange(startISO: string, endISO: string): string[] {
	const result: string[] = [];
	let current = startISO;

	while (compareISODates(current, endISO) <= 0) {
		result.push(current);
		current = addWeeksToISO(current, 1);
	}

	return result;
}

// ============ Empty Week Template ============

interface ScheduleDay {
	dow: number;
	dayLabel: string;
	slots: Array<{
		title: string;
		time?: string;
		type: string;
	}>;
}

/**
 * Create empty days structure for a new week.
 * Uses dow 0-6 (0=Monday, 6=Sunday) to match server validation.
 * Initializes slots with "To Be Announced" for user-friendly display.
 */
export function createEmptyDays(): ScheduleDay[] {
	const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

	return dayLabels.map((label, i) => ({
		dow: i, // 0-6 (matching server-side convention)
		dayLabel: label,
		slots: [{ title: 'To Be Announced', type: 'off' }]
	}));
}

// ============ Idempotency Guards ============

interface LastEnsuredState {
	weekStartISO: string;
	timestamp: number;
}

/**
 * Get the last ensured week from session/localStorage.
 */
function getLastEnsured(): LastEnsuredState | null {
	if (typeof window === 'undefined') return null;

	try {
		const raw = sessionStorage.getItem(LAST_ENSURED_KEY);
		if (!raw) return null;
		return JSON.parse(raw) as LastEnsuredState;
	} catch {
		return null;
	}
}

/**
 * Set the last ensured week to session storage.
 */
function setLastEnsured(weekStartISO: string): void {
	if (typeof window === 'undefined') return;

	try {
		const state: LastEnsuredState = {
			weekStartISO,
			timestamp: Date.now()
		};
		sessionStorage.setItem(LAST_ENSURED_KEY, JSON.stringify(state));
	} catch {
		// Ignore errors
	}
}

/**
 * Check if we should skip ensure for this target week.
 * Returns true if we already ensured for this target recently.
 */
function shouldSkipEnsure(targetWeekISO: string): boolean {
	const last = getLastEnsured();
	if (!last) return false;

	// Skip if same target week and within last 5 minutes
	const SKIP_WINDOW_MS = 5 * 60 * 1000;
	if (last.weekStartISO === targetWeekISO && Date.now() - last.timestamp < SKIP_WINDOW_MS) {
		return true;
	}

	return false;
}

// ============ Core Ensure Logic ============

export interface WeekSummary {
	id: string;
	weekStartISO: string;
	status: 'draft' | 'published';
	updatedAtISO: string;
}

export interface EnsureWeeksResult {
	created: WeekSummary[];
	skipped: boolean;
	error?: string;
	/** True if ensure could not run due to missing timezone */
	needsTimezone?: boolean;
}

export interface EnsureWeeksCallbacks {
	onWeekCreated?: (week: WeekSummary, isLocal: boolean) => void;
	onAllCreated?: (weeks: WeekSummary[], localCount: number) => void;
	createWeekOnServer?: (weekStartISO: string, timezone: string, autoPublish?: boolean) => Promise<Response>;
}

export interface EnsureWeeksOptions {
	/** Explicit timezone to use (required, no silent defaults) */
	timezone: string;
	/** Callbacks for UI integration */
	callbacks?: EnsureWeeksCallbacks;
	/** When true, auto-publish weeks whose date range includes today */
	autoPublish?: boolean;
}

/**
 * Ensure schedule weeks exist up to the target week.
 * Creates missing draft weeks as needed.
 *
 * @param existingWeeks - Current list of weeks from the server/local
 * @param options - Configuration including explicit timezone (required)
 * @returns Result with created weeks or error
 */
export async function ensureWeeksExist(
	existingWeeks: WeekSummary[],
	options: EnsureWeeksOptions
): Promise<EnsureWeeksResult> {
	const { timezone, callbacks, autoPublish } = options;

	// Timezone is now required - no silent default
	if (!timezone || typeof timezone !== 'string') {
		return {
			created: [],
			skipped: false,
			error: 'Timezone is required to create weeks',
			needsTimezone: true
		};
	}

	// Calculate target week (current week + ENSURE_WEEKS_AHEAD)
	const now = new Date();
	const currentMonday = getMondayOfWeek(now, timezone);
	const targetWeekISO = addWeeksToISO(currentMonday, ENSURE_WEEKS_AHEAD);

	// Check idempotency guard
	if (shouldSkipEnsure(targetWeekISO)) {
		return { created: [], skipped: true };
	}

	// Find the latest existing week
	const sortedWeeks = [...existingWeeks].sort((a, b) =>
		compareISODates(b.weekStartISO, a.weekStartISO)
	);
	const latestWeek = sortedWeeks[0];

	// Determine start point for creating weeks
	let startISO: string;
	if (!latestWeek) {
		// No weeks exist - start from current week
		startISO = currentMonday;
	} else if (compareISODates(latestWeek.weekStartISO, targetWeekISO) >= 0) {
		// Latest week is already at or past target - nothing to do
		setLastEnsured(targetWeekISO);
		return { created: [], skipped: false };
	} else {
		// Start from the week after latest
		startISO = addWeeksToISO(latestWeek.weekStartISO, 1);
	}

	// Generate list of weeks to create
	const weeksToCreate = generateMondayRange(startISO, targetWeekISO);

	// Filter out weeks that already exist
	const existingDates = new Set(existingWeeks.map((w) => w.weekStartISO));
	const missingWeeks = weeksToCreate.filter((iso) => !existingDates.has(iso));

	// Also filter out weeks with pending creates
	const actualMissing = missingWeeks.filter((iso) => !hasCreateForWeekStart(iso));

	// Cap at MAX_AUTO_CREATE
	const toCreate = actualMissing.slice(0, MAX_AUTO_CREATE);

	if (toCreate.length === 0) {
		setLastEnsured(targetWeekISO);
		return { created: [], skipped: false };
	}

	// Create weeks
	const created: WeekSummary[] = [];
	let localCount = 0;
	const online = isOnline();

	for (const weekStartISO of toCreate) {
		try {
			let week: WeekSummary;

			if (online && callbacks?.createWeekOnServer) {
				// Auto-publish if enabled and week covers the current Monday
				const shouldAutoPublish = autoPublish && weekStartISO === currentMonday;
				// Try server creation
				const res = await callbacks.createWeekOnServer(weekStartISO, timezone, shouldAutoPublish || undefined);

				if (res.status === 409) {
					// Week already exists - fetch and continue
					continue;
				}

				if (res.ok) {
					const data = await res.json();
					week = {
						id: data.id || data._id,
						weekStartISO,
						status: shouldAutoPublish ? 'published' : 'draft',
						updatedAtISO: new Date().toISOString()
					};
				} else {
					// Server error - fall back to local creation
					week = createLocalPlaceholderWeek(weekStartISO, timezone);
					localCount++;
				}
			} else {
				// Offline or no server callback - create locally
				week = createLocalPlaceholderWeek(weekStartISO, timezone);
				localCount++;
			}

			created.push(week);
			callbacks?.onWeekCreated?.(week, isPlaceholderId(week.id));
		} catch (err) {
			// On error, create locally
			const week = createLocalPlaceholderWeek(weekStartISO, timezone);
			localCount++;
			created.push(week);
			callbacks?.onWeekCreated?.(week, true);
		}
	}

	// Trigger sync if we created local weeks and are online
	if (localCount > 0 && online) {
		triggerSync();
	}

	// Update idempotency guard
	setLastEnsured(targetWeekISO);

	// Notify all created
	callbacks?.onAllCreated?.(created, localCount);

	return { created, skipped: false };
}

// ============ Timezone Cache ============

interface TimezoneCache {
	timezone: string;
	weekId?: string;
	weekStartISO?: string;
	cachedAt: number;
}

/**
 * Get cached timezone from sessionStorage.
 */
export function getCachedTimezone(): string | null {
	if (typeof window === 'undefined') return null;

	try {
		const raw = sessionStorage.getItem(TIMEZONE_CACHE_KEY);
		if (!raw) return null;

		const cached = JSON.parse(raw) as TimezoneCache;
		const age = Date.now() - cached.cachedAt;

		// Return cached timezone if not expired
		if (age < TIMEZONE_CACHE_TTL_MS && cached.timezone) {
			return cached.timezone;
		}
	} catch {
		// Ignore errors
	}
	return null;
}

/**
 * Cache timezone for future use.
 */
export function cacheTimezone(timezone: string, weekId?: string, weekStartISO?: string): void {
	if (typeof window === 'undefined') return;

	try {
		const cache: TimezoneCache = {
			timezone,
			weekId,
			weekStartISO,
			cachedAt: Date.now()
		};
		sessionStorage.setItem(TIMEZONE_CACHE_KEY, JSON.stringify(cache));
	} catch {
		// Ignore errors
	}
}

/**
 * Clear the timezone cache.
 */
export function clearTimezoneCache(): void {
	if (typeof window === 'undefined') return;
	sessionStorage.removeItem(TIMEZONE_CACHE_KEY);
}

/**
 * Create a local placeholder week and queue it in the outbox.
 */
function createLocalPlaceholderWeek(weekStartISO: string, timezone: string): WeekSummary {
	const placeholderId = generatePlaceholderId();
	const days = createEmptyDays();

	// Queue the create operation
	upsertWeekCreate(placeholderId, weekStartISO, timezone, { days });

	return {
		id: placeholderId,
		weekStartISO,
		status: 'draft',
		updatedAtISO: new Date().toISOString()
	};
}

/**
 * Clear the idempotency guard (for testing or forced refresh).
 */
export function clearEnsureGuard(): void {
	if (typeof window === 'undefined') return;
	sessionStorage.removeItem(LAST_ENSURED_KEY);
}
