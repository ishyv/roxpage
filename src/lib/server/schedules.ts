import { ObjectId } from 'mongodb';
import { collections, getDb } from './db';
import {
	type StreamType,
	type StreamSlot,
	type ScheduleDay,
	type WeeklySchedule,
	type WeeklyScheduleDoc,
	toWeeklySchedule
} from './schedules-types';

const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Check if a YYYY-MM-DD date string is a Monday (UTC-safe).
 * Returns true if the date is a Monday, false otherwise.
 */
function isMondayUTC(isoString: string): boolean {
	const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return false;
	const [, year, month, day] = match;
	const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
	return date.getUTCDay() === 1; // 1 = Monday
}

async function getValidCategoryKeys(): Promise<Set<string>> {
	const db = await getDb();
	const col = db.collection('schedule_categories');
	const categories = await col.find({}, { projection: { key: 1 } }).toArray();
	return new Set(categories.map((c) => c.key as string));
}

// ============ Validation ============

export interface ValidationError {
	field: string;
	message: string;
}

export interface ValidationResult {
	valid: boolean;
	errors: ValidationError[];
	normalized?: Partial<WeeklyScheduleDoc>;
}

function normalizeStreamType(type: string, allowedKeys: Set<string>): string | null {
	const lower = type.toLowerCase().trim();
	if (allowedKeys.has(lower)) {
		return lower;
	}
	return null;
}

export async function validateWeeklyScheduleInput(input: unknown): Promise<ValidationResult> {
	const errors: ValidationError[] = [];

	if (!input || typeof input !== 'object') {
		return { valid: false, errors: [{ field: 'root', message: 'Input must be an object' }] };
	}

	const data = input as Record<string, unknown>;

	const allowedKeys = await getValidCategoryKeys();
	if (allowedKeys.size === 0) {
		return {
			valid: false,
			errors: [
				{
					field: 'root',
					message: 'No categories found. Please ensure default categories are initialized.'
				}
			]
		};
	}

	// weekStartISO validation: YYYY-MM-DD and must be a Monday
	if (typeof data.weekStartISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.weekStartISO)) {
		errors.push({ field: 'weekStartISO', message: 'Must be a valid date string (YYYY-MM-DD)' });
	} else if (!isMondayUTC(data.weekStartISO)) {
		errors.push({
			field: 'weekStartISO',
			message: `weekStartISO must be a Monday (${data.weekStartISO})`
		});
	}

	// timezone validation
	if (typeof data.timezone !== 'string' || data.timezone.trim() === '') {
		errors.push({ field: 'timezone', message: 'Timezone is required' });
	}

	// accuracyRate optional, must be number 0-1 if provided
	if (data.accuracyRate !== undefined && data.accuracyRate !== null) {
		if (typeof data.accuracyRate !== 'number' || data.accuracyRate < 0 || data.accuracyRate > 1) {
			errors.push({ field: 'accuracyRate', message: 'Must be a number between 0 and 1' });
		}
	}

	// approxSpawnText optional string
	if (data.approxSpawnText !== undefined && data.approxSpawnText !== null) {
		if (typeof data.approxSpawnText !== 'string') {
			errors.push({ field: 'approxSpawnText', message: 'Must be a string' });
		}
	}

	// days validation
	if (!Array.isArray(data.days)) {
		errors.push({ field: 'days', message: 'Days must be an array' });
	} else if (data.days.length !== 7) {
		errors.push({ field: 'days', message: 'Days must have exactly 7 items' });
	} else {
		const seenDows = new Set<number>();
		const normalizedDays: ScheduleDay[] = [];

		for (let i = 0; i < data.days.length; i++) {
			const day = data.days[i] as Record<string, unknown>;

			if (!day || typeof day !== 'object') {
				errors.push({ field: `days[${i}]`, message: 'Each day must be an object' });
				continue;
			}

			// dow validation
			const dow = day.dow;
			if (typeof dow !== 'number' || dow < 0 || dow > 6 || !Number.isInteger(dow)) {
				errors.push({ field: `days[${i}].dow`, message: 'dow must be an integer 0-6' });
			} else if (seenDows.has(dow)) {
				errors.push({ field: `days[${i}].dow`, message: `Duplicate dow value: ${dow}` });
			} else {
				seenDows.add(dow);
			}

			// dayLabel validation
			if (typeof day.dayLabel !== 'string' || day.dayLabel.trim() === '') {
				errors.push({ field: `days[${i}].dayLabel`, message: 'dayLabel is required' });
			}

			// slots validation
			if (!Array.isArray(day.slots)) {
				errors.push({ field: `days[${i}].slots`, message: 'slots must be an array' });
			} else {
				const normalizedSlots: StreamSlot[] = [];

				for (let j = 0; j < day.slots.length; j++) {
					const slot = day.slots[j] as Record<string, unknown>;

					if (!slot || typeof slot !== 'object') {
						errors.push({
							field: `days[${i}].slots[${j}]`,
							message: 'Each slot must be an object'
						});
						continue;
					}

					// title validation
					if (typeof slot.title !== 'string' || slot.title.trim() === '') {
						errors.push({ field: `days[${i}].slots[${j}].title`, message: 'title is required' });
					}

					// time optional string
					if (slot.time !== undefined && slot.time !== null && slot.time !== '') {
						if (typeof slot.time !== 'string') {
							errors.push({
								field: `days[${i}].slots[${j}].time`,
								message: 'time must be a string'
							});
						}
					}

					// type validation and normalization
					if (typeof slot.type !== 'string') {
						errors.push({ field: `days[${i}].slots[${j}].type`, message: 'type is required' });
					} else {
						const normalizedType = normalizeStreamType(slot.type, allowedKeys);
						if (!normalizedType) {
							const allowedList = Array.from(allowedKeys).sort().join(', ');
							errors.push({
								field: `days[${i}].slots[${j}].type`,
								message: `Unknown category key "${slot.type}". Create it first or select an existing category. Available: ${allowedList}`
							});
						} else {
							normalizedSlots.push({
								title: (slot.title as string).trim(),
								time: slot.time ? (slot.time as string).trim() : undefined,
								type: normalizedType as StreamType
							});
						}
					}
				}

				if (errors.length === 0) {
					normalizedDays.push({
						dow: dow as 0 | 1 | 2 | 3 | 4 | 5 | 6,
						dayLabel: (day.dayLabel as string).trim(),
						dateLabel: day.dateLabel ? (day.dateLabel as string).trim() : undefined,
						slots: normalizedSlots
					});
				}
			}
		}

		if (errors.length === 0) {
			// Sort by dow
			normalizedDays.sort((a, b) => a.dow - b.dow);

			return {
				valid: true,
				errors: [],
				normalized: {
					weekStartISO: (data.weekStartISO as string).trim(),
					timezone: (data.timezone as string).trim(),
					accuracyRate: data.accuracyRate as number | undefined,
					approxSpawnText: data.approxSpawnText
						? (data.approxSpawnText as string).trim()
						: undefined,
					days: normalizedDays
				}
			};
		}
	}

	return { valid: false, errors };
}

// ============ Service Functions ============

export async function getLatestPublished(): Promise<WeeklySchedule | null> {
	const col = await collections.weeklySchedules();
	const doc = await col.findOne({ status: 'published' }, { sort: { publishedAt: -1 } });
	return doc ? toWeeklySchedule(doc) : null;
}

export async function listWeeks(): Promise<
	Array<{
		id: string;
		weekStartISO: string;
		status: 'draft' | 'published';
		updatedAtISO: string;
	}>
> {
	const col = await collections.weeklySchedules();
	const docs = await col
		.find(
			{},
			{
				projection: { weekStartISO: 1, status: 1, updatedAt: 1 },
				sort: { weekStartISO: -1 }
			}
		)
		.toArray();

	return docs.map((doc) => ({
		id: doc._id.toHexString(),
		weekStartISO: doc.weekStartISO,
		status: doc.status,
		updatedAtISO: doc.updatedAt.toISOString()
	}));
}

export async function getWeekById(id: string): Promise<WeeklySchedule | null> {
	if (!ObjectId.isValid(id)) return null;

	const col = await collections.weeklySchedules();
	const doc = await col.findOne({ _id: new ObjectId(id) });
	return doc ? toWeeklySchedule(doc) : null;
}

function generateEmptyDays(): ScheduleDay[] {
	return DAY_LABELS.map((label, i) => ({
		dow: i as 0 | 1 | 2 | 3 | 4 | 5 | 6,
		dayLabel: label,
		dateLabel: '—',
		slots: [{ title: 'To Be Announced', type: 'off' as StreamType }]
	}));
}

export async function createWeek(input: {
	weekStartISO: string;
	timezone: string;
	cloneFromLatest?: boolean;
	autoPublish?: boolean;
}): Promise<WeeklySchedule> {
	const col = await collections.weeklySchedules();
	const now = new Date();

	let days: ScheduleDay[];

	if (input.cloneFromLatest) {
		const latest = await getLatestPublished();
		days = latest ? structuredClone(latest.days) : generateEmptyDays();
	} else {
		days = generateEmptyDays();
	}

	const status = input.autoPublish ? 'published' : 'draft';

	const doc: Omit<WeeklyScheduleDoc, '_id'> = {
		weekStartISO: input.weekStartISO,
		timezone: input.timezone,
		days,
		status,
		createdAt: now,
		updatedAt: now,
		...(input.autoPublish && { publishedAt: now })
	};

	const result = await col.insertOne(doc as WeeklyScheduleDoc);

	// If auto-publishing, demote other published schedules after inserting the new one
	if (input.autoPublish) {
		await col.updateMany(
			{ status: 'published', _id: { $ne: result.insertedId } },
			{
				$set: { status: 'draft', updatedAt: now },
				$unset: { publishedAt: '' }
			}
		);
	}

	return toWeeklySchedule({
		_id: result.insertedId,
		...doc
	} as WeeklyScheduleDoc);
}

export async function updateWeek(
	id: string,
	updates: Partial<WeeklyScheduleDoc>,
	options?: { allowPublished?: boolean }
): Promise<{ success: boolean; error?: string; schedule?: WeeklySchedule }> {
	if (!ObjectId.isValid(id)) {
		return { success: false, error: 'Invalid ID' };
	}

	const col = await collections.weeklySchedules();
	const existing = await col.findOne({ _id: new ObjectId(id) });

	if (!existing) {
		return { success: false, error: 'Schedule not found' };
	}

	if (existing.status === 'published' && !options?.allowPublished) {
		return {
			success: false,
			error:
				'Cannot edit a published schedule without allowPublished flag. Use clone or enable live edit mode.'
		};
	}

	// Strip protected fields - never allow status/publishedAt/createdAt to be changed via update
	const safeUpdates: Partial<WeeklyScheduleDoc> = {
		weekStartISO: updates.weekStartISO,
		timezone: updates.timezone,
		accuracyRate: updates.accuracyRate,
		approxSpawnText: updates.approxSpawnText,
		days: updates.days,
		updatedAt: new Date()
	};

	// Remove undefined keys
	Object.keys(safeUpdates).forEach((key) => {
		if (safeUpdates[key as keyof typeof safeUpdates] === undefined) {
			delete safeUpdates[key as keyof typeof safeUpdates];
		}
	});

	const result = await col.findOneAndUpdate(
		{ _id: new ObjectId(id) },
		{ $set: safeUpdates },
		{ returnDocument: 'after' }
	);

	if (!result) {
		return { success: false, error: 'Update failed' };
	}

	return { success: true, schedule: toWeeklySchedule(result) };
}

export async function cloneWeekToDraft(
	id: string
): Promise<{ success: boolean; error?: string; schedule?: WeeklySchedule }> {
	if (!ObjectId.isValid(id)) {
		return { success: false, error: 'Invalid ID' };
	}

	const col = await collections.weeklySchedules();
	const source = await col.findOne({ _id: new ObjectId(id) });

	if (!source) {
		return { success: false, error: 'Source schedule not found' };
	}

	const now = new Date();

	// Advance to the next Monday to avoid unique index collision on weekStartISO
	const sourceDate = new Date(source.weekStartISO + 'T00:00:00Z');
	sourceDate.setUTCDate(sourceDate.getUTCDate() + 7);
	const nextMondayISO = sourceDate.toISOString().slice(0, 10);

	const clonedDoc: Omit<WeeklyScheduleDoc, '_id'> = {
		weekStartISO: nextMondayISO,
		timezone: source.timezone,
		accuracyRate: source.accuracyRate,
		approxSpawnText: source.approxSpawnText,
		days: structuredClone(source.days),
		status: 'draft',
		createdAt: now,
		updatedAt: now
	};

	try {
		const result = await col.insertOne(clonedDoc as WeeklyScheduleDoc);

		return {
			success: true,
			schedule: toWeeklySchedule({
				_id: result.insertedId,
				...clonedDoc
			} as WeeklyScheduleDoc)
		};
	} catch (error: unknown) {
		if (error instanceof Error && 'code' in error && (error as { code: unknown }).code === 11000) {
			return { success: false, error: 'A schedule for the target week already exists' };
		}
		throw error;
	}
}

export async function publishWeek(id: string): Promise<{ success: boolean; error?: string }> {
	if (!ObjectId.isValid(id)) {
		return { success: false, error: 'Invalid ID' };
	}

	const col = await collections.weeklySchedules();
	const existing = await col.findOne({ _id: new ObjectId(id) });

	if (!existing) {
		return { success: false, error: 'Schedule not found' };
	}

	// If already published, return OK (idempotent)
	if (existing.status === 'published') {
		return { success: true };
	}

	const now = new Date();

	// Publish the target schedule first (brief double-publish is safer than zero-publish)
	await col.updateOne(
		{ _id: new ObjectId(id) },
		{
			$set: {
				status: 'published',
				publishedAt: now,
				updatedAt: now
			}
		}
	);

	// Then demote all other published schedules
	await col.updateMany(
		{ status: 'published', _id: { $ne: new ObjectId(id) } },
		{
			$set: { status: 'draft', updatedAt: now },
			$unset: { publishedAt: '' }
		}
	);

	return { success: true };
}

export async function listPublishedWeeks(): Promise<
	Array<{
		id: string;
		weekStartISO: string;
		updatedAtISO: string;
	}>
> {
	const col = await collections.weeklySchedules();
	const docs = await col
		.find(
			{ status: 'published' },
			{
				projection: { weekStartISO: 1, updatedAt: 1 },
				sort: { weekStartISO: -1 }
			}
		)
		.toArray();

	return docs.map((doc) => ({
		id: doc._id.toHexString(),
		weekStartISO: doc.weekStartISO,
		updatedAtISO: doc.updatedAt.toISOString()
	}));
}

export async function getAdjacentPublishedWeeks(
	currentWeekStartISO: string
): Promise<{
	prev: { id: string; weekStartISO: string } | null;
	next: { id: string; weekStartISO: string } | null;
}> {
	const col = await collections.weeklySchedules();

	const [prevDoc, nextDoc] = await Promise.all([
		col.findOne(
			{ status: 'published', weekStartISO: { $lt: currentWeekStartISO } },
			{ sort: { weekStartISO: -1 }, projection: { weekStartISO: 1 } }
		),
		col.findOne(
			{ status: 'published', weekStartISO: { $gt: currentWeekStartISO } },
			{ sort: { weekStartISO: 1 }, projection: { weekStartISO: 1 } }
		)
	]);

	return {
		prev: prevDoc
			? { id: prevDoc._id.toHexString(), weekStartISO: prevDoc.weekStartISO }
			: null,
		next: nextDoc
			? { id: nextDoc._id.toHexString(), weekStartISO: nextDoc.weekStartISO }
			: null
	};
}

export async function deleteWeek(id: string): Promise<{ success: boolean; error?: string }> {
	if (!ObjectId.isValid(id)) {
		return { success: false, error: 'Invalid ID' };
	}

	const col = await collections.weeklySchedules();
	const existing = await col.findOne({ _id: new ObjectId(id) });

	if (!existing) {
		return { success: false, error: 'Schedule not found' };
	}

	if (existing.status === 'published') {
		return { success: false, error: 'Cannot delete a published schedule' };
	}

	await col.deleteOne({ _id: new ObjectId(id) });
	return { success: true };
}
