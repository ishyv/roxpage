// place files you want to import through the `$lib` alias in this folder.

// UI Components
export { default as Toast, showToast, toast } from './comp/ui/Toast.svelte';
export { default as SkipLink } from './comp/ui/SkipLink.svelte';
export { default as KeyboardHelp } from './comp/ui/KeyboardHelp.svelte';
export { default as OfflineIndicator } from './comp/ui/OfflineIndicator.svelte';

// Utilities
export { copyToClipboard, copyPageUrl, copyOnClick } from './utils/clipboard';
export { createFocusTrap, focusTrap } from './utils/focus-trap';
export { createVisibilityPause, pauseWhenHidden } from './utils/visibility-pause';
export { deferUntilIdle, deferWithDelay, prefersReducedMotion } from './utils/defer';

// Gallery
export {
	fetchGalleryItems,
	fetchAdminGalleryItems,
	createGalleryItem,
	updateGalleryItem,
	deleteGalleryItem,
	validateImageUrl,
	SIZE_OPTIONS,
	sizeFromFilename,
	captionFromFilename,
	getImageHostInfo
} from './gallery/registry';
export type {
	PublicGalleryItem,
	CreateGalleryItemDTO,
	UpdateGalleryItemDTO,
	UrlValidationResult,
	GalleryFilter,
	GallerySort
} from './server/gallery-types';

// [IMPORTANT] AGENTS TICK MINOR WHEN YOU COMPLETE A TASKS
export const APP_VERSION = '2.2.5';
