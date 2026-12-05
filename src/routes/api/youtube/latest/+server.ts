import { json } from '@sveltejs/kit';
import { pickLatestUpload, uploadPlaylistIds } from '$lib/server/latest-upload';
import type { RequestHandler } from './$types';

type Upload = NonNullable<ReturnType<typeof pickLatestUpload>>;
const TTL_MS = 15 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
let memoryCache: { channelId: string; data: Upload; fetchedAt: number } | null = null;
const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' };
const RETRY_HEADERS = { 'Cache-Control': 'public, s-maxage=60' };
const ERROR_RESPONSE = {
	videoId: null, title: null, url: null, publishedAt: null, thumbnail: null, channelTitle: null, error: true
};

const DEFAULT_YOUTUBE_CHANNEL_ID = 'UCbej4nNRQcPg-UmVSsIBZVw';

export const GET: RequestHandler = async () => {
	const configured = process.env.YOUTUBE_CHANNEL_ID?.trim();
	const channelId =
		configured === 'disabled' || configured === 'none'
			? ''
			: configured || DEFAULT_YOUTUBE_CHANNEL_ID;
	const playlists = uploadPlaylistIds(channelId);
	if (!playlists) return json(ERROR_RESPONSE, { headers: RETRY_HEADERS });

	const now = Date.now();
	const cached = memoryCache?.channelId === channelId ? memoryCache : null;
	if (cached && now - cached.fetchedAt < TTL_MS) return json(cached.data, { headers: CACHE_HEADERS });

	try {
		// The channel-wide feed mixes uploads and livestreams. Do not fall back to it.
		const feeds = await Promise.all(playlists.map(async (playlistId) => {
			const url = new URL('https://www.youtube.com/feeds/videos.xml');
			url.searchParams.set('playlist_id', playlistId);
			const response = await fetch(url, {
				headers: { Accept: 'application/xml' },
				signal: AbortSignal.timeout(7000)
			});
			if (response.status === 404) return '';
			if (!response.ok) throw new Error('YouTube upload collection returned ' + response.status);
			const xml = await response.text();
			// A consent/interstitial document is not an empty feed.
			if (!/<feed(?:\s|>)/i.test(xml)) throw new Error('YouTube did not return an Atom feed');
			return xml;
		}));
		const data = pickLatestUpload(feeds);
		if (!data) return json(ERROR_RESPONSE, { headers: RETRY_HEADERS });
		memoryCache = { channelId, data, fetchedAt: now };
		return json(data, { headers: CACHE_HEADERS });
	} catch (err) {
		console.warn('Could not refresh YouTube upload collections:', err);
		if (cached && now - cached.fetchedAt < MAX_STALE_MS) {
			return json(cached.data, { headers: RETRY_HEADERS });
		}
		return json(ERROR_RESPONSE, { headers: RETRY_HEADERS });
	}
};
