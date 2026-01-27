import { vi } from 'vitest';

// Mock $app/environment
vi.mock('$app/environment', () => ({
	browser: true,
	dev: true,
	building: false,
	version: 'test'
}));

// Mock $app/navigation
vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	invalidate: vi.fn(),
	invalidateAll: vi.fn(),
	preload: vi.fn(),
	preloadData: vi.fn()
}));

// Mock $app/stores
vi.mock('$app/stores', () => ({
	page: {
		subscribe: vi.fn((fn: (v: unknown) => void) => {
			fn({ url: new URL('http://localhost'), params: {}, route: { id: '' } });
			return () => {};
		})
	},
	navigating: {
		subscribe: vi.fn((fn: (v: unknown) => void) => {
			fn(null);
			return () => {};
		})
	},
	updated: {
		subscribe: vi.fn((fn: (v: unknown) => void) => {
			fn(false);
			return () => {};
		})
	}
}));
