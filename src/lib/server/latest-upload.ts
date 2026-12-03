const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const ISO_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/;
const ENTITIES: Record<string, string> = {
	amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"
};

function tagText(xml: string, tag: string): string | null {
	const match = xml.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([^<]*))\\s*</' + tag + '>', 'i'));
	if (!match) return null;
	if (match[1] !== undefined) return match[1].trim();
	return match[2].trim().replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (entity, key: string) => {
		if (key[0] !== '#') return ENTITIES[key] ?? entity;
		const point = key[1] === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
		return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
			? String.fromCodePoint(point)
			: entity;
	});
}

export function parseLatestUpload(xml: string) {
	const channelTitle = tagText(xml.split(/<entry(?:\s|>)/i, 1)[0], 'title');
	let latest: { videoId: string; title: string | null; timestamp: number } | null = null;
	for (const [, entry] of xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)) {
		const videoId = tagText(entry, 'yt:videoId');
		const rawPublished = tagText(entry, 'published');
		if (!videoId || !VIDEO_ID.test(videoId) || !rawPublished || !ISO_TIME.test(rawPublished)) continue;
		const timestamp = Date.parse(rawPublished);
		if (!Number.isFinite(timestamp) || (latest && timestamp <= latest.timestamp)) continue;
		latest = { videoId, title: tagText(entry, 'title'), timestamp };
	}
	if (!latest) return null;
	const { videoId, title, timestamp } = latest;
	return {
		videoId, title, channelTitle,
		publishedAt: new Date(timestamp).toISOString(),
		url: 'https://www.youtube.com/watch?v=' + videoId,
		thumbnail: 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg'
	};
}
