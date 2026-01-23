/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const CACHE_NAME = `cache-${version}`;
const ASSETS = [...build, ...files];

// Separate cache for images with size limit
const IMAGE_CACHE_NAME = `images-${version}`;
const IMAGE_CACHE_LIMIT = 150;

// Patterns to NEVER cache
const NEVER_CACHE_PATTERNS = [
	/\/api\//,
	/\/admin\//,
	/\/_app\/immutable\/.*\.js$/, // handled by ASSETS cache
];

// Install: precache app shell
self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => self.skipWaiting())
	);
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME && key !== IMAGE_CACHE_NAME)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => self.clients.claim())
	);
});

// Fetch handler with strategies
self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);

	// Skip non-GET requests
	if (request.method !== 'GET') return;

	// Skip never-cache patterns (API, admin)
	if (NEVER_CACHE_PATTERNS.some((pattern) => pattern.test(url.pathname))) return;

	// Skip requests with Authorization header
	if (request.headers.has('Authorization')) return;

	// Strategy: Navigation = network-first
	if (request.mode === 'navigate') {
		event.respondWith(networkFirst(request, CACHE_NAME));
		return;
	}

	// Strategy: Build assets = cache-first (versioned/hashed)
	if (ASSETS.includes(url.pathname)) {
		event.respondWith(cacheFirst(request, CACHE_NAME));
		return;
	}

	// Strategy: Same-origin images = cache-first with limit
	if (url.origin === self.location.origin && isImage(url.pathname)) {
		event.respondWith(cacheFirstWithLimit(request, IMAGE_CACHE_NAME, IMAGE_CACHE_LIMIT));
		return;
	}

	// Default: network-first
	event.respondWith(networkFirst(request, CACHE_NAME));
});

// Helper functions
function isImage(pathname: string): boolean {
	return /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(pathname);
}

async function cacheFirst(request: Request, cacheName: string): Promise<Response> {
	const cached = await caches.match(request);
	if (cached) return cached;

	const response = await fetch(request);
	if (response.ok) {
		const cache = await caches.open(cacheName);
		cache.put(request, response.clone());
	}
	return response;
}

async function networkFirst(request: Request, cacheName: string): Promise<Response> {
	try {
		const response = await fetch(request);
		if (response.ok) {
			const cache = await caches.open(cacheName);
			cache.put(request, response.clone());
		}
		return response;
	} catch {
		const cached = await caches.match(request);
		if (cached) return cached;
		throw new Error('Network failed and no cache available');
	}
}

async function cacheFirstWithLimit(
	request: Request,
	cacheName: string,
	limit: number
): Promise<Response> {
	const cache = await caches.open(cacheName);
	const cached = await cache.match(request);
	if (cached) return cached;

	const response = await fetch(request);
	if (response.ok) {
		// Check cache size and evict oldest if needed
		const keys = await cache.keys();
		if (keys.length >= limit) {
			await cache.delete(keys[0]); // Delete oldest entry
		}
		cache.put(request, response.clone());
	}
	return response;
}

// TypeScript declarations for service worker
declare const self: ServiceWorkerGlobalScope;
