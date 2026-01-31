import type { ObjectId } from 'mongodb';

/**
 * Gallery item stored in MongoDB
 * Hybrid local/remote architecture
 */
export interface GalleryItemDoc {
	_id: ObjectId;
	/** Unique string ID (nanoid) */
	id: string;
	/** Source type - local (processed) or remote (hot-linked) */
	kind: 'local' | 'remote';

	/** For local images that go through build-time processing */
	local?: {
		/** Original filename e.g., "lg_rox_eat.webp" */
		filename: string;
		/** Whether responsive variants have been generated */
		generated: boolean;
		/** Path to generated variants (relative to static) */
		generatedPath?: string;
		/** Available generated widths (derived from srcset) */
		generatedWidths?: number[];
	};

	/** For remote images (Discord, Twitter, Bluesky, etc.) */
	remote?: {
		/** Original URL */
		url: string;
		/** Content-Type header value */
		contentType?: string;
		/** File size in bytes */
		size?: number;
		/** Width if known */
		width?: number;
		/** Height if known */
		height?: number;
	};

	/** Display caption/title */
	caption: string;
	/** Alt text for accessibility */
	alt: string;
	/** Tags for filtering (future) */
	tags: string[];
	/** Grid size variant */
	size: 'small' | 'medium-h' | 'medium-v' | 'large';
	/** Published state (soft delete) */
	published: boolean;
	/** Sort order (lower = first) */
	order: number;

	/** Creation timestamp */
	createdAt: Date;
	/** Last update timestamp */
	updatedAt: Date;
	/** Admin who created this */
	createdBy: string;
}

/**
 * Client-facing gallery item (from public API)
 */
export interface PublicGalleryItem {
	id: string;
	kind: 'local' | 'remote';
	caption: string;
	alt: string;
	size: 'small' | 'medium-h' | 'medium-v' | 'large';
	tags: string[];
	order: number;
	/** ISO timestamp when created (server time) */
	createdAt: string;
	/** ISO timestamp when last updated (server time) */
	updatedAt?: string;
	/** Published status (for admin use; public API omits unpublished) */
	published?: boolean;

	// Local-specific
	fallbackSrc?: string;
	sources?: {
		avif?: string;
		webp?: string;
	};
	blurDataURL?: string;
	width?: number;
	height?: number;

	// Remote-specific
	remoteUrl?: string;
}

/**
 * DTO for creating a gallery item
 */
export interface CreateGalleryItemDTO {
	kind: 'local' | 'remote';

	// For local items
	local?: {
		filename: string;
	};

	// For remote items
	remote?: {
		url: string;
		contentType?: string;
		size?: number;
		width?: number;
		height?: number;
	};

	caption: string;
	alt: string;
	tags?: string[];
	size?: 'small' | 'medium-h' | 'medium-v' | 'large';
	published?: boolean;
	order?: number;
}

/**
 * DTO for updating a gallery item
 */
export interface UpdateGalleryItemDTO {
	caption?: string;
	alt?: string;
	tags?: string[];
	size?: 'small' | 'medium-h' | 'medium-v' | 'large';
	published?: boolean;
	order?: number;
	/** Optional optimistic concurrency check (ISO updatedAt from last fetch) */
	ifMatchUpdatedAt?: string;

	// For remote items only
	remote?: {
		url?: string;
	};
}

/**
 * URL validation result
 */
export interface UrlValidationResult {
	valid: boolean;
	url: string;
	contentType?: string;
	size?: number;
	width?: number;
	height?: number;
	error?: string;
}

/**
 * Validation error detail for field-level errors
 */
export interface ValidationError {
	message: string;
	path: string[];
}

/**
 * Gallery filter options
 */
export interface GalleryFilter {
	published?: boolean;
	kind?: 'local' | 'remote';
	tags?: string[];
}

/**
 * Gallery sort options
 */
export type GallerySort = 'order' | 'createdAt' | 'caption';
