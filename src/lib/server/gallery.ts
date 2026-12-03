/**
 * Gallery server functions with comprehensive error handling
 * 
 * Hybrid architecture:
 * - Primary: MongoDB registry (supports local + remote images, metadata editing)
 * - Local development can opt in to static preview fixtures.
 */
import { getDb } from './db';
import { isIP } from 'node:net';
import type { Collection } from 'mongodb';
import type {
	GalleryItemDoc,
	CreateGalleryItemDTO,
	UpdateGalleryItemDTO,
	PublicGalleryItem,
	UrlValidationResult,
	GalleryFilter
} from './gallery-types';
import {
	GalleryError,
	ValidationError,
	NotFoundError,
	DuplicateError,
	ConflictError,
	UrlValidationError,
	DatabaseError,
	NetworkError,
	logError,
	toErrorResponse,
	withRetry
} from './gallery-errors';

// Static preview fixtures are never used for the production registry.
let fileBasedGallery: PublicGalleryItem[] | null = null;

async function loadFileBasedGallery(): Promise<PublicGalleryItem[]> {
	if (fileBasedGallery) return fileBasedGallery;
	
	try {
		// Dynamic import to avoid issues if file doesn't exist during build
		const { galleryItems } = await import('$lib/generated/gallery.generated.js');
		fileBasedGallery = galleryItems.map((item: unknown, index: number) => {
			const genItem = item as Record<string, unknown>;
			return {
				id: `file-${index}`,
				kind: 'local' as const,
				caption: (genItem.caption as string) || '',
				alt: (genItem.alt as string) || '',
				size: (genItem.size as PublicGalleryItem['size']) || 'small',
				tags: [],
				order: index,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
				published: true,  // File-based items are always published
				fallbackSrc: genItem.fallbackSrc as string | undefined,
				sources: genItem.sources as PublicGalleryItem['sources'],
				width: genItem.width as number | undefined,
				height: genItem.height as number | undefined
			};
		});
		return fileBasedGallery;
	} catch {
		return [];
	}
}

const VALIDATION_LIMITS = {
	captionMax: 200,
	altMax: 500,
	tagsMax: 20,
	tagMax: 50,
	filenameMax: 200,
	urlMax: 2000
};

const SIZE_OPTIONS = new Set<PublicGalleryItem['size']>(['small', 'medium-h', 'medium-v', 'large']);
const LOCAL_FILENAME_PATTERN = /^[a-zA-Z0-9._-]+$/;
const IMAGE_EXT_PATTERN = /\.(jpg|jpeg|png|gif|webp|avif|bmp)$/i;
const ALLOWED_URL_SCHEMES = new Set(['http:', 'https:']);

/**
 * Normalize tags to trimmed, lowercase, unique values.
 */
export function normalizeTagsInput(tags?: string[]): string[] {
	if (!Array.isArray(tags)) return [];
	return Array.from(
		new Set(tags.map(tag => tag.trim().toLowerCase()).filter(Boolean))
	);
}

function validateTagsInput(tags: unknown): string | null {
	if (tags === undefined) return null;
	if (!Array.isArray(tags)) return 'Tags must be an array';
	if (tags.length > VALIDATION_LIMITS.tagsMax) {
		return `Maximum ${VALIDATION_LIMITS.tagsMax} tags allowed`;
	}
	const invalidTag = tags.find(tag => typeof tag !== 'string' || tag.length > VALIDATION_LIMITS.tagMax);
	if (invalidTag) {
		return `Each tag must be ${VALIDATION_LIMITS.tagMax} characters or less`;
	}
	return null;
}

/**
 * Validate a local filename reference (no paths, safe characters, valid extension).
 */
export function validateLocalFilenameInput(filename: string): { valid: boolean; error?: string } {
	const trimmed = filename.trim();
	if (!trimmed) {
		return { valid: false, error: 'Filename is required for local images' };
	}
	if (trimmed.length > VALIDATION_LIMITS.filenameMax) {
		return { valid: false, error: `Filename must be ${VALIDATION_LIMITS.filenameMax} characters or less` };
	}
	if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
		return { valid: false, error: 'Filename must not include path separators or traversal' };
	}
	if (!LOCAL_FILENAME_PATTERN.test(trimmed)) {
		return { valid: false, error: 'Filename contains invalid characters' };
	}
	if (!IMAGE_EXT_PATTERN.test(trimmed)) {
		return { valid: false, error: 'Filename must have a valid image extension (.jpg, .png, .webp, etc.)' };
	}
	return { valid: true };
}

function isPrivateIp(ip: string): boolean {
	const version = isIP(ip);
	if (version === 4) {
		const [a, b] = ip.split('.').map(Number);
		if (a === 10) return true;
		if (a === 127) return true;
		if (a === 0) return true;
		if (a === 169 && b === 254) return true;
		if (a === 192 && b === 168) return true;
		if (a === 172 && b >= 16 && b <= 31) return true;
		if (a === 100 && b >= 64 && b <= 127) return true;
		return false;
	}
	if (version === 6) {
		const normalized = ip.toLowerCase();
		return (
			normalized === '::' ||
			normalized === '::1' ||
			normalized.startsWith('fc') ||
			normalized.startsWith('fd') ||
			normalized.startsWith('fe80')
		);
	}
	return false;
}

function isBlockedHostname(hostname: string): boolean {
	const host = hostname.toLowerCase();
	if (host === 'localhost' || host === '0.0.0.0' || host === '::1') return true;
	if (host.endsWith('.local') || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.lan')) {
		return true;
	}
	if (isPrivateIp(host)) return true;
	return false;
}

/**
 * Validate and sanitize a remote URL input (scheme + hostname checks).
 */
export function validateRemoteUrlInput(url: string): { valid: boolean; error?: string } {
	const trimmed = url.trim();
	if (!trimmed) {
		return { valid: false, error: 'URL is required for remote images' };
	}
	if (trimmed.length > VALIDATION_LIMITS.urlMax) {
		return { valid: false, error: `URL is too long (max ${VALIDATION_LIMITS.urlMax} characters)` };
	}

	let parsed: URL;
	try {
		parsed = new URL(trimmed);
	} catch {
		return { valid: false, error: 'Invalid URL format' };
	}

	if (!ALLOWED_URL_SCHEMES.has(parsed.protocol)) {
		return { valid: false, error: 'Only http and https URLs are allowed' };
	}

	if (parsed.username || parsed.password) {
		return { valid: false, error: 'URLs with credentials are not allowed' };
	}

	if (!parsed.hostname || isBlockedHostname(parsed.hostname)) {
		return { valid: false, error: 'URL must not point to localhost or private networks' };
	}

	return { valid: true };
}

function validateSizeInput(size: unknown): string | null {
	if (size === undefined) return null;
	if (typeof size !== 'string' || !SIZE_OPTIONS.has(size as PublicGalleryItem['size'])) {
		return 'Size must be one of: small, medium-h, medium-v, large';
	}
	return null;
}

/**
 * Validate create DTO input and return field-level errors.
 */
export function validateCreateInput(data: CreateGalleryItemDTO): {
	valid: boolean;
	fieldErrors?: Record<string, string>;
} {
	const errors: Record<string, string> = {};

	if (!data || typeof data !== 'object') {
		return { valid: false, fieldErrors: { general: 'Invalid payload' } };
	}

	if (!data.kind || (data.kind !== 'local' && data.kind !== 'remote')) {
		errors.kind = 'Image type is required (local or remote)';
	}

	if (data.kind === 'local') {
		const filename = data.local?.filename ?? '';
		const result = validateLocalFilenameInput(filename);
		if (!result.valid && result.error) {
			errors.filename = result.error;
		}
	}

	if (data.kind === 'remote') {
		if (typeof data.remote?.url !== 'string') {
			errors.url = 'URL is required for remote images';
		} else {
			const result = validateRemoteUrlInput(data.remote.url);
			if (!result.valid && result.error) {
				errors.url = result.error;
			}
		}
	}

	if (typeof data.caption !== 'string' || !data.caption.trim()) {
		errors.caption = 'Caption is required';
	} else if (data.caption.trim().length > VALIDATION_LIMITS.captionMax) {
		errors.caption = `Caption must be ${VALIDATION_LIMITS.captionMax} characters or less`;
	}

	if (data.alt !== undefined && typeof data.alt !== 'string') {
		errors.alt = 'Alt text must be a string';
	} else if (data.alt && data.alt.length > VALIDATION_LIMITS.altMax) {
		errors.alt = `Alt text must be ${VALIDATION_LIMITS.altMax} characters or less`;
	}

	const tagsError = validateTagsInput(data.tags);
	if (tagsError) {
		errors.tags = tagsError;
	}

	const sizeError = validateSizeInput(data.size);
	if (sizeError) {
		errors.size = sizeError;
	}

	if (Object.keys(errors).length > 0) {
		return { valid: false, fieldErrors: errors };
	}

	return { valid: true };
}

/**
 * Validate update DTO input and return field-level errors.
 */
export function validateUpdateInput(
	kind: GalleryItemDoc['kind'],
	data: UpdateGalleryItemDTO
): { valid: boolean; fieldErrors?: Record<string, string> } {
	const errors: Record<string, string> = {};

	if (!data || typeof data !== 'object') {
		return { valid: false, fieldErrors: { general: 'Invalid payload' } };
	}

	if (data.caption !== undefined) {
		if (typeof data.caption !== 'string' || !data.caption.trim()) {
			errors.caption = 'Caption cannot be empty';
		} else if (data.caption.trim().length > VALIDATION_LIMITS.captionMax) {
			errors.caption = `Caption must be ${VALIDATION_LIMITS.captionMax} characters or less`;
		}
	}

	if (data.alt !== undefined) {
		if (typeof data.alt !== 'string') {
			errors.alt = 'Alt text must be a string';
		} else if (data.alt.length > VALIDATION_LIMITS.altMax) {
			errors.alt = `Alt text must be ${VALIDATION_LIMITS.altMax} characters or less`;
		}
	}

	const tagsError = validateTagsInput(data.tags);
	if (tagsError) {
		errors.tags = tagsError;
	}

	const sizeError = validateSizeInput(data.size);
	if (sizeError) {
		errors.size = sizeError;
	}

	if (data.order !== undefined && typeof data.order !== 'number') {
		errors.order = 'Order must be a number';
	}

	if (data.published !== undefined && typeof data.published !== 'boolean') {
		errors.published = 'Published must be a boolean';
	}

	if (data.ifMatchUpdatedAt !== undefined && typeof data.ifMatchUpdatedAt !== 'string') {
		errors.ifMatchUpdatedAt = 'ifMatchUpdatedAt must be a string';
	}

	if (data.remote?.url !== undefined) {
		if (kind !== 'remote') {
			errors.url = 'Remote URL updates are only allowed for remote items';
		} else if (typeof data.remote.url !== 'string') {
			errors.url = 'URL must be a string';
		} else {
			const result = validateRemoteUrlInput(data.remote.url);
			if (!result.valid && result.error) {
				errors.url = result.error;
			}
		}
	}

	if (Object.keys(errors).length > 0) {
		return { valid: false, fieldErrors: errors };
	}

	return { valid: true };
}

/**
 * Compare expected updatedAt ISO string with stored Date for optimistic concurrency.
 */
export function isUpdatedAtMatch(expectedIso: string, actual: Date): boolean {
	const expected = new Date(expectedIso);
	if (Number.isNaN(expected.getTime())) return false;
	if (!(actual instanceof Date) || Number.isNaN(actual.getTime())) return false;
	return actual.toISOString() === expected.toISOString();
}

const COLLECTION_NAME = 'gallery_items';

// Cryptographically secure ID generator
function generateId(): string {
	return crypto.randomUUID();
}

async function getCollection(): Promise<Collection<GalleryItemDoc>> {
	try {
		const db = await getDb();
		return db.collection<GalleryItemDoc>(COLLECTION_NAME);
	} catch (error) {
		throw new DatabaseError('connect to collection', error);
	}
}

/**
 * Convert DB doc to public-facing item
 */
function toPublicItem(doc: GalleryItemDoc): PublicGalleryItem {
	try {
		const createdAtISO = doc.createdAt instanceof Date ? doc.createdAt.toISOString() : new Date().toISOString();
		const updatedAtISO = doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : createdAtISO;
		const base: PublicGalleryItem = {
			id: doc.id,
			kind: doc.kind,
			caption: doc.caption || 'Untitled',
			alt: doc.alt || doc.caption || '',
			size: doc.size || 'small',
			tags: Array.isArray(doc.tags) ? doc.tags : [],
			order: typeof doc.order === 'number' ? doc.order : 0,
			createdAt: createdAtISO,
			updatedAt: updatedAtISO,
			published: doc.published ?? true
		};

		if (doc.kind === 'local' && doc.local) {
			const name = doc.local.filename.replace(/\.[^/.]+$/, '');
			
			// If generated, use generated paths
			if (doc.local.generated) {
				// Use stored generatedPath if available, otherwise construct from name
				if (doc.local.generatedPath) {
					base.fallbackSrc = `/rox_page_assets/gallery/${doc.local.generatedPath}`;
				} else {
					const fallbackWidth = Array.isArray(doc.local.generatedWidths) && doc.local.generatedWidths.length > 0
						? Math.max(...doc.local.generatedWidths)
						: 1024;
					base.fallbackSrc = `/rox_page_assets/gallery/generated/${name}-${fallbackWidth}.webp`;
				}
				
				// Build srcset from available sizes (320, 480, 768, 1024, 1280, 1600)
				// Not all images have all sizes, so we check what's typically available
				const widths = Array.isArray(doc.local.generatedWidths) && doc.local.generatedWidths.length > 0
					? doc.local.generatedWidths
					: [320, 480, 768, 1024, 1280, 1600];
				const avifSrcset = widths
					.map(w => `/rox_page_assets/gallery/generated/${name}-${w}.avif ${w}w`)
					.join(', ');
				const webpSrcset = widths
					.map(w => `/rox_page_assets/gallery/generated/${name}-${w}.webp ${w}w`)
					.join(', ');
				
				base.sources = {
					avif: avifSrcset,
					webp: webpSrcset
				};
			} else {
				// Use original file
				base.fallbackSrc = `/rox_page_assets/gallery/${doc.local.filename}`;
			}
		} else if (doc.kind === 'remote' && doc.remote) {
			base.remoteUrl = doc.remote.url;
			base.width = doc.remote.width;
			base.height = doc.remote.height;
		}

		return base;
	} catch (error) {
		console.error('Error converting document to public item:', error, { docId: doc.id });
		// Return minimal item to prevent complete failure
		return {
			id: doc.id,
			kind: doc.kind,
			caption: doc.caption || 'Untitled',
			alt: doc.alt || '',
			size: doc.size || 'small',
			tags: doc.tags || [],
			order: doc.order || 0,
			published: doc.published ?? true,
			createdAt: doc.createdAt?.toISOString() || new Date().toISOString(),
			updatedAt: doc.updatedAt?.toISOString() || doc.createdAt?.toISOString() || new Date().toISOString()
		};
	}
}

/**
 * Validate create DTO
 */
function validateCreateDTO(data: CreateGalleryItemDTO): void {
	const result = validateCreateInput(data);
	if (!result.valid) {
		throw new ValidationError('Validation failed', 'Please fix the errors below.', {
			fieldErrors: result.fieldErrors || {}
		});
	}
}

/**
 * Get all gallery items with filtering
 * The admin registry is the only source of public visibility in production.
 */
export async function getGalleryItems(
	filter: GalleryFilter = {},
	sortBy: 'order' | 'createdAt' | 'caption' = 'order'
): Promise<PublicGalleryItem[]> {
	if (import.meta.env.MODE === 'development' && process.env.ROX_GALLERY_PREVIEW_FIXTURE === '1' && filter.published === true) {
		const files = await loadFileBasedGallery();
		return files.filter((item) =>
			(!filter.kind || item.kind === filter.kind) &&
			(!filter.tags?.length || filter.tags.some((tag) => item.tags.includes(tag)))
		);
	}

	try {
		const col = await getCollection();

		const query: Record<string, unknown> = {};
		if (filter.published !== undefined) {
			query.published = filter.published;
		}
		if (filter.kind) {
			query.kind = filter.kind;
		}
		if (filter.tags && filter.tags.length > 0) {
			query.tags = { $in: filter.tags };
		}

		const sort: Record<string, 1 | -1> = {};
		if (sortBy === 'order') {
			sort.order = 1;
			sort.createdAt = -1;
		} else if (sortBy === 'createdAt') {
			sort.createdAt = -1;
		} else {
			sort.caption = 1;
		}

		// The registry is authoritative, including a deliberately empty result.
		const docs = await col.find(query).sort(sort).toArray();
		return docs.map(toPublicItem);
	} catch (error) {
		// A DB outage must not re-publish hidden works from the old file manifest.
		throw error instanceof GalleryError ? error : new DatabaseError('list gallery items', error);
	}
}

/**
 * Get a single gallery item
 */
export async function getGalleryItem(id: string): Promise<PublicGalleryItem | null> {
	try {
		const col = await getCollection();
		const doc = await col.findOne({ id });
		if (!doc) return null;
		return toPublicItem(doc);
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'getGalleryItem', id });
		throw new DatabaseError('fetch gallery item', error);
	}
}

/**
 * Get raw document for admin editing
 */
export async function getGalleryItemDoc(id: string): Promise<GalleryItemDoc | null> {
	try {
		const col = await getCollection();
		return col.findOne({ id });
	} catch (error) {
		logError(error, { operation: 'getGalleryItemDoc', id });
		throw new DatabaseError('fetch gallery document', error);
	}
}

/**
 * Create a new gallery item
 */
export async function createGalleryItem(
	data: CreateGalleryItemDTO,
	createdBy: string
): Promise<PublicGalleryItem> {
	try {
		// Validate input
		validateCreateDTO(data);

		const col = await getCollection();

		// Check for duplicate local filename
		if (data.kind === 'local' && data.local?.filename) {
			const existing = await col.findOne({ 'local.filename': data.local.filename });
			if (existing) {
				throw new DuplicateError('filename', data.local.filename);
			}
		}

		// Check for duplicate remote URL
		if (data.kind === 'remote' && data.remote?.url) {
			const existing = await col.findOne({ 'remote.url': data.remote.url });
			if (existing) {
				throw new DuplicateError('URL', data.remote.url);
			}
		}

		// Get next order if not provided
		let order = data.order;
		if (order === undefined) {
			try {
				const lastItem = await col.findOne({}, { sort: { order: -1 } });
				order = (lastItem?.order ?? -1) + 1;
			} catch {
				order = 0;
			}
		}

		// Infer size from local filename if not provided
		let size = data.size ?? 'small';
		if (data.kind === 'local' && data.local?.filename && !data.size) {
			size = sizeFromFilename(data.local.filename);
		}

		const caption = data.caption.trim();
		const alt = (data.alt?.trim() || caption).trim();
		const tags = normalizeTagsInput(data.tags);

		const now = new Date();
		const doc: Omit<GalleryItemDoc, '_id'> = {
			id: generateId(),
			kind: data.kind,
			local: data.local
				? {
						filename: data.local.filename.trim(),
						generated: false
					}
				: undefined,
			remote: data.remote
				? {
						url: data.remote.url.trim(),
						contentType: data.remote.contentType,
						size: data.remote.size,
						width: data.remote.width,
						height: data.remote.height
					}
				: undefined,
			caption,
			alt,
			tags,
			size,
			published: data.published ?? true,
			order,
			createdAt: now,
			updatedAt: now,
			createdBy
		};

		const result = await withRetry(async () => {
			return col.insertOne(doc as GalleryItemDoc);
		});

		const inserted = await col.findOne({ _id: result.insertedId });
		if (!inserted) {
			throw new DatabaseError('retrieve inserted document');
		}

		return toPublicItem(inserted);
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'createGalleryItem', data });
		throw new DatabaseError('create gallery item', error);
	}
}

/**
 * Update a gallery item
 */
export async function updateGalleryItem(
	id: string,
	data: UpdateGalleryItemDTO
): Promise<PublicGalleryItem | null> {
	try {
		const col = await getCollection();

		// Check if item exists
		const existing = await col.findOne({ id });
		if (!existing) {
			throw new NotFoundError(id);
		}

		// Validate updates
		const validation = validateUpdateInput(existing.kind, data);
		if (!validation.valid) {
			throw new ValidationError('Validation failed', 'Please fix the errors below.', {
				fieldErrors: validation.fieldErrors || {}
			});
		}

		// Optimistic concurrency check
		if (data.ifMatchUpdatedAt) {
			const existingUpdatedAt =
				existing.updatedAt instanceof Date ? existing.updatedAt : new Date(existing.updatedAt);
			const expected = new Date(data.ifMatchUpdatedAt);

			if (Number.isNaN(expected.getTime())) {
				throw new ValidationError('Invalid updatedAt value for concurrency check');
			}

			if (!isUpdatedAtMatch(data.ifMatchUpdatedAt, existingUpdatedAt)) {
				throw new ConflictError('Gallery item update conflict', {
					current: toPublicItem(existing)
				});
			}
		}

		const originalTime = new Date(existing.updatedAt).getTime();
		const updates: Record<string, unknown> = {
			updatedAt: new Date(Math.max(Date.now(), Number.isFinite(originalTime) ? originalTime + 1 : 0))
		};
		const match = data.ifMatchUpdatedAt ? { id, updatedAt: existing.updatedAt } : { id };

		// Basic fields
		if (data.caption !== undefined) updates.caption = data.caption.trim();
		if (data.alt !== undefined) updates.alt = data.alt.trim();
		if (data.tags !== undefined) {
			updates.tags = normalizeTagsInput(data.tags);
		}
		if (data.size !== undefined) updates.size = data.size;
		if (data.published !== undefined) updates.published = data.published;
		if (data.order !== undefined) updates.order = data.order;

		// Remote URL update
		if (data.remote?.url !== undefined) {
			updates['remote.url'] = data.remote.url.trim();
		}

		const result = await withRetry(async () => {
			return col.findOneAndUpdate(
				match,
				{ $set: updates },
				{ returnDocument: 'after' }
			);
		});

		if (!result) {
			const current = data.ifMatchUpdatedAt ? await col.findOne({ id }) : null;
			if (current) {
				throw new ConflictError('Gallery item update conflict', { current: toPublicItem(current) });
			}
			throw new NotFoundError(id);
		}

		return toPublicItem(result);
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'updateGalleryItem', id, data });
		throw new DatabaseError('update gallery item', error);
	}
}

/**
 * Soft delete a gallery item
 */
export async function deleteGalleryItem(id: string): Promise<boolean> {
	try {
		const col = await getCollection();

		const existing = await col.findOne({ id });
		if (!existing) {
			throw new NotFoundError(id);
		}

		const result = await col.updateOne(
			{ id },
			{ $set: { published: false, updatedAt: new Date() } }
		);

		return result.modifiedCount > 0;
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'deleteGalleryItem', id });
		throw new DatabaseError('delete gallery item', error);
	}
}

/**
 * Hard delete a gallery item (use with caution)
 */
export async function hardDeleteGalleryItem(id: string): Promise<boolean> {
	try {
		const col = await getCollection();

		const existing = await col.findOne({ id });
		if (!existing) {
			throw new NotFoundError(id);
		}

		const result = await col.deleteOne({ id });
		return result.deletedCount > 0;
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'hardDeleteGalleryItem', id });
		throw new DatabaseError('hard delete gallery item', error);
	}
}

/**
 * Reorder gallery items
 */
export async function reorderGalleryItems(orderedIds: string[]): Promise<boolean> {
	if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
		throw new ValidationError('Ordered IDs array is required');
	}

	try {
		const col = await getCollection();

		// Verify all items exist
		const existing = await col.find({ id: { $in: orderedIds } }).toArray();
		const existingIds = new Set(existing.map(d => d.id));
		const missing = orderedIds.filter(id => !existingIds.has(id));
		
		if (missing.length > 0) {
			throw new NotFoundError(missing[0]);
		}

		const bulkOps = orderedIds.map((id, index) => ({
			updateOne: {
				filter: { id },
				update: { $set: { order: index, updatedAt: new Date() } }
			}
		}));

		await withRetry(async () => {
			return col.bulkWrite(bulkOps);
		});

		return true;
	} catch (error) {
		if (error instanceof GalleryError) throw error;
		logError(error, { operation: 'reorderGalleryItems', orderedIds });
		throw new DatabaseError('reorder gallery items', error);
	}
}

/**
 * Validate a remote image URL with timeout and proper error handling
 */
export async function validateImageUrl(url: string): Promise<UrlValidationResult> {
	const precheck = validateRemoteUrlInput(url);
	if (!precheck.valid) {
		return {
			valid: false,
			url,
			error: precheck.error || 'Invalid URL'
		};
	}

	// Check for common image extensions
	const urlObj = new URL(url);
	const hasImageExt = /\.(jpg|jpeg|png|gif|webp|avif|bmp)(\?.*)?$/i.test(urlObj.pathname);

	// Known image hosts that might block HEAD requests
	const knownHosts = [
		'discordapp.com',
		'discord.com',
		'cdn.discord',
		'twimg.com',
		'twitter.com',
		'x.com',
		'bsky.app',
		'cdn.bsky',
		'imgur.com',
		'catbox.moe'
	];
	
	const isKnownHost = knownHosts.some(host => urlObj.hostname.includes(host));

	// Try HEAD request with timeout
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 15000);

	try {
		const response = await fetch(url, {
			method: 'HEAD',
			signal: controller.signal,
			headers: {
				// Some hosts require User-Agent
				'User-Agent': 'Mozilla/5.0 (compatible; RoxPageBot/1.0)'
			}
		});
		
		clearTimeout(timeout);

		if (!response.ok) {
			// If it's a known host and we got 403/405, it might still be valid
			if (isKnownHost && (response.status === 403 || response.status === 405)) {
				return {
					valid: true,
					url,
					error: 'Host blocks validation, but URL format is valid'
				};
			}
			
			return {
				valid: false,
				url,
				error: `HTTP ${response.status}: ${response.statusText}`
			};
		}

		const contentType = response.headers.get('content-type') || '';
		const contentLength = response.headers.get('content-length');

		// Verify it's an image
		if (!contentType.startsWith('image/') && !hasImageExt) {
			return {
				valid: false,
				url,
				error: `Content-Type is "${contentType}", not an image`
			};
		}

		return {
			valid: true,
			url,
			contentType: contentType || undefined,
			size: contentLength ? parseInt(contentLength, 10) : undefined
		};
	} catch (fetchError) {
		clearTimeout(timeout);
		
		// If it's a known host and has image extension, allow it despite fetch failure
		if (isKnownHost && hasImageExt) {
			return {
				valid: true,
				url,
				error: 'Validation skipped for known image host'
			};
		}

		// Handle specific error types
		if (fetchError instanceof Error) {
			if (fetchError.name === 'AbortError') {
				return {
					valid: false,
					url,
					error: 'Request timed out (15s). The server may be slow or unreachable.'
				};
			}
			
			if (fetchError.message.includes('fetch failed') || 
			    fetchError.message.includes('getaddrinfo') ||
			    fetchError.message.includes('ENOTFOUND')) {
				return {
					valid: false,
					url,
					error: 'Could not reach the server. Check the URL and your connection.'
				};
			}
		}

		return {
			valid: false,
			url,
			error: fetchError instanceof Error ? fetchError.message : 'Network error'
		};
	}
}

/**
 * Infer size from filename prefix
 */
export function sizeFromFilename(filename: string): 'small' | 'medium-h' | 'medium-v' | 'large' {
	const lower = filename.toLowerCase();
	if (lower.startsWith('lg_')) return 'large';
	if (lower.startsWith('mdh_')) return 'medium-h';
	if (lower.startsWith('mdv_')) return 'medium-v';
	return 'small';
}

/**
 * Get list of unregistered local files
 */
export async function getUnregisteredLocalFiles(existingFiles: string[]): Promise<string[]> {
	try {
		const col = await getCollection();
		const registered = await col
			.find({ kind: 'local' }, { projection: { 'local.filename': 1 } })
			.toArray();
		
		const registeredNames = new Set(registered.map(r => r.local?.filename).filter(Boolean));
		return existingFiles.map(f => f.trim()).filter(f => f && !registeredNames.has(f));
	} catch (error) {
		logError(error, { operation: 'getUnregisteredLocalFiles' });
		// Return empty array on error to prevent blocking
		return [];
	}
}

// Re-export error types and utilities
export {
	GalleryError,
	ValidationError,
	NotFoundError,
	DuplicateError,
	ConflictError,
	UrlValidationError,
	DatabaseError,
	NetworkError,
	toErrorResponse,
	logError,
	withRetry
};
