import type { ObjectId } from 'mongodb';

// ─── MongoDB Document ───────────────────────────────────────────────

export interface AnnouncementDoc {
	_id: ObjectId;
	title: string;
	body: string;
	ctaLabel?: string;
	ctaUrl?: string;
	enabled: boolean;
	startUtc: Date;
	endUtc: Date;
	createdAt: Date;
	updatedAt: Date;
}

// ─── Public / API shape ─────────────────────────────────────────────

export interface Announcement {
	id: string;
	title: string;
	body: string;
	ctaLabel?: string;
	ctaUrl?: string;
	enabled: boolean;
	startUtc: string; // ISO 8601
	endUtc: string;
	createdAt: string;
	updatedAt: string;
}

// ─── Converter ──────────────────────────────────────────────────────

export function docToAnnouncement(doc: AnnouncementDoc): Announcement {
	return {
		id: doc._id.toString(),
		title: doc.title,
		body: doc.body,
		ctaLabel: doc.ctaLabel,
		ctaUrl: doc.ctaUrl,
		enabled: doc.enabled,
		startUtc: doc.startUtc.toISOString(),
		endUtc: doc.endUtc.toISOString(),
		createdAt: doc.createdAt.toISOString(),
		updatedAt: doc.updatedAt.toISOString()
	};
}

// ─── Validation ─────────────────────────────────────────────────────

export interface AnnouncementValidationError {
	field: string;
	message: string;
}

export interface AnnouncementValidationResult {
	valid: boolean;
	errors: AnnouncementValidationError[];
}

export function validateAnnouncementInput(input: unknown): AnnouncementValidationResult {
	const errors: AnnouncementValidationError[] = [];

	if (!input || typeof input !== 'object') {
		return { valid: false, errors: [{ field: 'root', message: 'Input must be an object' }] };
	}

	const data = input as Record<string, unknown>;

	// Title: required, non-empty string
	if (typeof data.title !== 'string' || data.title.trim().length === 0) {
		errors.push({ field: 'title', message: 'Title is required and must be non-empty' });
	} else if (data.title.trim().length > 200) {
		errors.push({ field: 'title', message: 'Title must be 200 characters or fewer' });
	}

	// Body: required string
	if (typeof data.body !== 'string') {
		errors.push({ field: 'body', message: 'Body is required' });
	} else if (data.body.trim().length > 2000) {
		errors.push({ field: 'body', message: 'Body must be 2000 characters or fewer' });
	}

	// CTA label: optional string
	if (data.ctaLabel !== undefined && data.ctaLabel !== null && data.ctaLabel !== '') {
		if (typeof data.ctaLabel !== 'string') {
			errors.push({ field: 'ctaLabel', message: 'CTA label must be a string' });
		} else if (data.ctaLabel.trim().length > 100) {
			errors.push({ field: 'ctaLabel', message: 'CTA label must be 100 characters or fewer' });
		}
	}

	// CTA URL: optional, must be valid URL if provided
	if (data.ctaUrl !== undefined && data.ctaUrl !== null && data.ctaUrl !== '') {
		if (typeof data.ctaUrl !== 'string') {
			errors.push({ field: 'ctaUrl', message: 'CTA URL must be a string' });
		} else {
			try {
				new URL(data.ctaUrl);
			} catch {
				errors.push({ field: 'ctaUrl', message: 'CTA URL must be a valid URL' });
			}
		}
	}

	// Enabled: boolean
	if (typeof data.enabled !== 'boolean') {
		errors.push({ field: 'enabled', message: 'Enabled must be a boolean' });
	}

	// Start/End datetimes
	const startUtc = typeof data.startUtc === 'string' ? new Date(data.startUtc) : null;
	const endUtc = typeof data.endUtc === 'string' ? new Date(data.endUtc) : null;

	if (!startUtc || isNaN(startUtc.getTime())) {
		errors.push({ field: 'startUtc', message: 'Start datetime is required and must be valid' });
	}
	if (!endUtc || isNaN(endUtc.getTime())) {
		errors.push({ field: 'endUtc', message: 'End datetime is required and must be valid' });
	}

	if (startUtc && endUtc && !isNaN(startUtc.getTime()) && !isNaN(endUtc.getTime())) {
		if (endUtc <= startUtc) {
			errors.push({ field: 'endUtc', message: 'End datetime must be after start datetime' });
		}
	}

	return { valid: errors.length === 0, errors };
}
