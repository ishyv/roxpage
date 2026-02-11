import { ObjectId } from 'mongodb';
import { collections } from './db';
import {
	type AnnouncementDoc,
	type Announcement,
	docToAnnouncement,
	validateAnnouncementInput,
	type AnnouncementValidationResult
} from './announcements-types';

// ========== Indexes ==========

export async function ensureAnnouncementIndexes(): Promise<void> {
	const col = await collections.announcements();
	await col.createIndex({ enabled: 1, startUtc: 1, endUtc: 1 });
	await col.createIndex({ startUtc: 1 });
	await col.createIndex({ createdAt: -1 });
}

// ========== Active Announcement Resolution ==========

/**
 * Returns the currently active announcement, or null if none.
 *
 * Resolution rules when multiple announcements overlap:
 * 1. Only enabled announcements within their [startUtc, endUtc) window qualify.
 * 2. The one with the earliest `startUtc` wins.
 * 3. If tied on `startUtc`, the most recently created (`createdAt` desc) wins.
 * 4. A warning is logged when overlap is detected (non-crashing).
 */
export async function getActiveAnnouncement(): Promise<Announcement | null> {
	const col = await collections.announcements();
	const now = new Date();

	const activeDocs = await col
		.find({
			enabled: true,
			startUtc: { $lte: now },
			endUtc: { $gt: now }
		})
		.sort({ startUtc: 1, createdAt: -1 })
		.toArray();

	if (activeDocs.length === 0) return null;

	if (activeDocs.length > 1) {
		console.warn(
			`[Announcements] ${activeDocs.length} overlapping active announcements detected. ` +
				`Showing "${activeDocs[0].title}" (startUtc: ${activeDocs[0].startUtc.toISOString()}). ` +
				`Others: ${activeDocs
					.slice(1)
					.map((d: AnnouncementDoc) => `"${d.title}"`)
					.join(', ')}`
		);
	}

	return docToAnnouncement(activeDocs[0]);
}

// ========== CRUD ==========

export async function getAllAnnouncements(): Promise<Announcement[]> {
	const col = await collections.announcements();
	const docs = await col.find({}).sort({ createdAt: -1 }).toArray();
	return docs.map(docToAnnouncement);
}

export async function getAnnouncementById(id: string): Promise<Announcement | null> {
	if (!ObjectId.isValid(id)) return null;
	const col = await collections.announcements();
	const doc = await col.findOne({ _id: new ObjectId(id) });
	return doc ? docToAnnouncement(doc) : null;
}

export interface CreateAnnouncementInput {
	title: string;
	body: string;
	ctaLabel?: string;
	ctaUrl?: string;
	enabled: boolean;
	startUtc: string; // ISO string
	endUtc: string;
}

export async function createAnnouncement(
	input: CreateAnnouncementInput
): Promise<{ announcement?: Announcement; validation?: AnnouncementValidationResult }> {
	const validation = validateAnnouncementInput(input);
	if (!validation.valid) {
		return { validation };
	}

	const col = await collections.announcements();
	const now = new Date();

	const doc: Omit<AnnouncementDoc, '_id'> = {
		title: input.title.trim(),
		body: input.body.trim(),
		ctaLabel: input.ctaLabel?.trim() || undefined,
		ctaUrl: input.ctaUrl?.trim() || undefined,
		enabled: input.enabled,
		startUtc: new Date(input.startUtc),
		endUtc: new Date(input.endUtc),
		createdAt: now,
		updatedAt: now
	};

	const result = await col.insertOne(doc as AnnouncementDoc);
	const created = await col.findOne({ _id: result.insertedId });
	return { announcement: created ? docToAnnouncement(created) : undefined };
}

export interface UpdateAnnouncementInput {
	title?: string;
	body?: string;
	ctaLabel?: string | null;
	ctaUrl?: string | null;
	enabled?: boolean;
	startUtc?: string;
	endUtc?: string;
}

export async function updateAnnouncement(
	id: string,
	input: UpdateAnnouncementInput
): Promise<{ announcement?: Announcement; validation?: AnnouncementValidationResult; notFound?: boolean }> {
	if (!ObjectId.isValid(id)) return { notFound: true };

	const col = await collections.announcements();
	const existing = await col.findOne({ _id: new ObjectId(id) });
	if (!existing) return { notFound: true };

	// Merge with existing for full validation
	const merged = {
		title: input.title !== undefined ? input.title : existing.title,
		body: input.body !== undefined ? input.body : existing.body,
		ctaLabel: input.ctaLabel !== undefined ? (input.ctaLabel ?? '') : (existing.ctaLabel || ''),
		ctaUrl: input.ctaUrl !== undefined ? (input.ctaUrl ?? '') : (existing.ctaUrl || ''),
		enabled: input.enabled !== undefined ? input.enabled : existing.enabled,
		startUtc: input.startUtc !== undefined ? input.startUtc : existing.startUtc.toISOString(),
		endUtc: input.endUtc !== undefined ? input.endUtc : existing.endUtc.toISOString()
	};

	const validation = validateAnnouncementInput(merged);
	if (!validation.valid) {
		return { validation };
	}

	const $set: Record<string, unknown> = { updatedAt: new Date() };
	if (input.title !== undefined) $set.title = input.title.trim();
	if (input.body !== undefined) $set.body = input.body.trim();
	if (input.ctaLabel !== undefined) $set.ctaLabel = input.ctaLabel?.trim() || undefined;
	if (input.ctaUrl !== undefined) $set.ctaUrl = input.ctaUrl?.trim() || undefined;
	if (input.enabled !== undefined) $set.enabled = input.enabled;
	if (input.startUtc !== undefined) $set.startUtc = new Date(input.startUtc);
	if (input.endUtc !== undefined) $set.endUtc = new Date(input.endUtc);

	const result = await col.findOneAndUpdate(
		{ _id: new ObjectId(id) },
		{ $set },
		{ returnDocument: 'after' }
	);

	return { announcement: result ? docToAnnouncement(result) : undefined };
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
	if (!ObjectId.isValid(id)) return false;
	const col = await collections.announcements();
	const result = await col.deleteOne({ _id: new ObjectId(id) });
	return result.deletedCount === 1;
}
