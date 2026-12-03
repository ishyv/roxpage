import { describe, expect, it } from 'vitest';
import { parseLatestUpload } from './latest-upload';

const feed = (...entries: string[]) => '<feed><title>RoxxanneXP</title>' + entries.join('') + '</feed>';
const upload = (id: string, date: string, title = 'Upload') =>
	'<entry><yt:videoId>' + id + '</yt:videoId><title>' + title + '</title><published>' + date +
	'</published><link href="https://example.invalid/not-the-canonical-url"/></entry>';

describe('latest YouTube upload', () => {
	it('uses published time, not feed order or updated time', () => {
		const result = parseLatestUpload(feed(
			upload('olderVideo1', '2026-11-29T10:00:00+00:00').replace('</entry>', '<updated>2026-12-05T10:00:00+00:00</updated></entry>'),
			upload('newerVideo1', '2026-12-02T19:00:00+08:00', 'Art &amp; chat')
		));
		expect(result).toMatchObject({
			videoId: 'newerVideo1', title: 'Art & chat', url: 'https://www.youtube.com/watch?v=newerVideo1',
			publishedAt: '2026-12-02T11:00:00.000Z', channelTitle: 'RoxxanneXP'
		});
	});

	it('skips unusable dates and video IDs', () => {
		expect(parseLatestUpload(feed(upload('bad', '2026-12-04T10:00:00Z'),
			upload('wrongDate01', 'no date'), upload('goodVideo01', '2026-12-01T10:00:00Z')))?.videoId).toBe('goodVideo01');
		expect(parseLatestUpload(feed(upload('bad', 'not a date')))).toBeNull();
	});
});
