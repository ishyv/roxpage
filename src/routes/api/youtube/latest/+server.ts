import { json } from '@sveltejs/kit';
import { parseLatestUpload } from '$lib/server/latest-upload';
import type { RequestHandler } from './$types';

/**
 * GET /api/youtube/latest
 *
 * Fetches the latest upload from a YouTube channel using the public Atom feed.
 * No API key required — uses: https://www.youtube.com/feeds/videos.xml?channel_id=<ID>
 *
 * Caching strategy (Vercel edge):
 *   s-maxage=900 (15 min)  — new uploads surface within ~15 min
 *   stale-while-revalidate=3600 (1 hr) — stale content served instantly while refreshing
 *
 * In-memory cache (server process):
 *   15-min TTL as secondary layer to avoid redundant fetches on cold starts
 */

interface YouTubeLatest {
	videoId: string | null;
	title: string | null;
	url: string | null;
	publishedAt: string | null;
	thumbnail: string | null;
	channelTitle: string | null;
	error?: boolean;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
let memoryCache: { data: YouTubeLatest; fetchedAt: number } | null = null;

const CACHE_HEADERS = {
	'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600'
};

const ERROR_RESPONSE: YouTubeLatest = {
	videoId: null,
	title: null,
	url: null,
	publishedAt: null,
	thumbnail: null,
	channelTitle: null,
	error: true
};

export const GET: RequestHandler = async () => {
	const channelId = (process.env.YOUTUBE_CHANNEL_ID || '').trim();

	if (!channelId) {
		console.error('YOUTUBE_CHANNEL_ID environment variable is not set');
		return json(ERROR_RESPONSE, { headers: CACHE_HEADERS });
	}

	// Serve from memory cache if fresh
	const now = Date.now();
	if (memoryCache && now - memoryCache.fetchedAt < CACHE_TTL_MS) {
		return json(memoryCache.data, { headers: CACHE_HEADERS });
	}

	try {
		const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
		const response = await fetch(feedUrl, {
			headers: { 'Accept': 'application/xml' },
			signal: AbortSignal.timeout(8000)
		});

		if (!response.ok) {
			throw new Error(`YouTube feed returned ${response.status}`);
		}

		const xml = await response.text();
		const data = parseLatestUpload(xml) ?? ERROR_RESPONSE;

		// Update memory cache
		memoryCache = { data, fetchedAt: Date.now() };

		return json(data, { headers: CACHE_HEADERS });
	} catch (err) {
		console.error('Error fetching YouTube feed:', err);
		return json(ERROR_RESPONSE, { headers: CACHE_HEADERS });
	}
};
