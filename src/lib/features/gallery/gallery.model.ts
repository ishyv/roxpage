export interface GalleryItem {
	id: string;
	/** Back-compat plain src (may exist for non-generated images) */
	src?: string;
	/** Responsive fallback (largest generated) */
	fallbackSrc?: string;
	/** srcset strings (e.g. "/path 480w, /path 768w") */
	sources?: {
		avif?: string;
		webp?: string;
	};
	/** Intrinsic size for CLS prevention */
	width?: number;
	height?: number;
	/** Base64 LQIP */
	blurDataURL?: string;
	/** Remote URL for hot-linked images */
	remoteUrl?: string;

	alt: string;
	caption?: string;
	size?: 'small' | 'medium-h' | 'medium-v' | 'large';
	tags?: string[];
	order?: number;
	published?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface GalleryPreviewProps {
	items: ReadonlyArray<GalleryItem>;
	maxItems?: number;
	class?: string;
}

export interface GalleryPageProps {
	unavailable?: boolean;
	items: ReadonlyArray<GalleryItem>;
	title?: string;
	class?: string;
}
