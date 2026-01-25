import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import dotenv from 'dotenv';

dotenv.config();

interface TwitchStatus {
	isLive: boolean;
	channel: string;
	title?: string;
	game?: string;
	viewerCount?: number;
	startedAt?: string;
	thumbnailUrl?: string;
}

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
const FORCE_TWITCH_LIVE = process.env.PUBLIC_FORCE_TWITCH_LIVE;
const TWITCH_CHANNEL = (process.env.PUBLIC_TWITCH_CHANNEL || process.env.TWITCH_CHANNEL || '').trim();

const NO_STORE_HEADERS = {
	'Cache-Control': 'no-store'
};

let tokenCache: { value: string; expiresAt: number } | null = null;

async function getAppAccessToken(): Promise<string> {
	const now = Date.now();
	if (tokenCache && now < tokenCache.expiresAt - 60_000) {
		return tokenCache.value;
	}

	if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) {
		throw new Error('Missing Twitch client credentials');
	}

	const body = new URLSearchParams({
		client_id: TWITCH_CLIENT_ID,
		client_secret: TWITCH_CLIENT_SECRET,
		grant_type: 'client_credentials'
	});

	const response = await fetch('https://id.twitch.tv/oauth2/token', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded'
		},
		body: body.toString()
	});

	if (!response.ok) {
		throw new Error(`Failed to fetch Twitch token (${response.status})`);
	}

	const data = (await response.json()) as { access_token: string; expires_in: number };
	const expiresAt = Date.now() + data.expires_in * 1000;

	tokenCache = {
		value: data.access_token,
		expiresAt
	};

	return data.access_token;
}

async function fetchLiveStream(token: string): Promise<Response> {
	const endpoint = `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(TWITCH_CHANNEL)}`;
	return fetch(endpoint, {
		headers: {
			'Client-ID': TWITCH_CLIENT_ID ?? '',
			Authorization: `Bearer ${token}`
		}
	});
}

function isForceEnabled(url: URL): boolean {
	const forcedByQuery = url.searchParams.get('force') === '1';
	const forcedByEnv = FORCE_TWITCH_LIVE === '1' || FORCE_TWITCH_LIVE === 'true';
	return forcedByQuery || forcedByEnv;
}

function buildMockStatus(channel: string): TwitchStatus {
	return {
		isLive: true,
		channel,
		title: 'Rox is live (forced preview)',
		game: 'Just Chatting',
		viewerCount: 420,
		startedAt: new Date().toISOString(),
		thumbnailUrl: '/rox_page_assets/main_banner.webp'
	};
}

export const GET: RequestHandler = async ({ url }) => {
	if (!TWITCH_CHANNEL) {
		console.error('TWITCH_CHANNEL or PUBLIC_TWITCH_CHANNEL environment variable is not set');
		return json({ isLive: false, channel: '' }, { headers: NO_STORE_HEADERS });
	}

	if (isForceEnabled(url)) {
		return json(buildMockStatus(TWITCH_CHANNEL), { headers: NO_STORE_HEADERS });
	}

	if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) {
		console.error('TWITCH_CLIENT_ID or TWITCH_CLIENT_SECRET environment variables are not set');
		return json({ isLive: false, channel: TWITCH_CHANNEL }, { headers: NO_STORE_HEADERS });
	}

	try {
		let token = await getAppAccessToken();
		let response = await fetchLiveStream(token);

		if (response.status === 401) {
			tokenCache = null;
			token = await getAppAccessToken();
			response = await fetchLiveStream(token);
		}

		if (!response.ok) {
			throw new Error(`Twitch API error (${response.status})`);
		}

		const payload = (await response.json()) as {
			data?: Array<{
				title: string;
				game_name: string;
				viewer_count: number;
				started_at: string;
				thumbnail_url: string;
			}>;
		};

		const stream = payload?.data?.[0];

		if (!stream) {
			return json({ isLive: false, channel: TWITCH_CHANNEL }, { headers: NO_STORE_HEADERS });
		}

		const thumbnailUrl = stream.thumbnail_url
			.replace('{width}', '1280')
			.replace('{height}', '720');

		const status: TwitchStatus = {
			isLive: true,
			channel: TWITCH_CHANNEL,
			title: stream.title,
			game: stream.game_name,
			viewerCount: stream.viewer_count,
			startedAt: stream.started_at,
			thumbnailUrl
		};

		return json(status, { headers: NO_STORE_HEADERS });
	} catch (error) {
		console.error('Error fetching Twitch status:', error);
		return json({ isLive: false, channel: TWITCH_CHANNEL }, { headers: NO_STORE_HEADERS });
	}
};
