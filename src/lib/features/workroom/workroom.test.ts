import { describe, expect, it } from 'vitest';
import { buildStudioSequence, featured, inferAspect, makeWorks, parseSaved } from './workroom';
import type { PublicGalleryItem } from '$lib/server/gallery-types';

const item = (fields: Partial<PublicGalleryItem> = {}): PublicGalleryItem => ({
	id: 'sample',
	kind: 'local',
	caption: 'Unassigned',
	alt: 'A drawing',
	order: 0,
	tags: [],
	size: 'small',
	createdAt: '2026-01-01',
	published: true,
	...fields
});

describe('workroom', () => {
	it('constructs stable slug and original file location for known published pieces', () => {
		const w = makeWorks(
			[item({ fallbackSrc: '/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp' })],
			false
		)[0];
		expect(w.slug).toBe('lunch-study');
		expect(w.original).toBe('/rox_page_assets/gallery/lg_rox_eat.webp');
		expect(w.aspect).toBe('portrait');
		expect(w.blendOnPaper).toBe(true);
		expect(w.source).toBeUndefined();
		expect(w.credit).toBeUndefined();
	});

	it('never fills missing or hidden registry art with unregistered files', () => {
		const hidden = item({
			published: false,
			fallbackSrc: '/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp'
		});
		expect(makeWorks([hidden, item()], false)).toEqual([]);

		const emptySeq = buildStudioSequence(makeWorks([hidden], true));
		expect(emptySeq.lead).toBeUndefined();
		expect(emptySeq.studies).toEqual([]);
		expect(emptySeq.comic).toBeUndefined();
		expect(emptySeq.process).toHaveLength(2);
	});

	it('gives process recordings their own explicit sources, never a guessed pair', () => {
		const works = makeWorks([
			item({ fallbackSrc: '/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp' })
		]);
		expect(featured(works)?.slug).toBe('lunch-study');
		expect(works.find((w) => w.slug === 'oc-speedpaint')?.source?.url).toBe(
			'https://www.youtube.com/shorts/b7XiIjwA2pU'
		);
		expect(works.find((w) => w.slug === 'lunch-study')?.source).toBeUndefined();
	});

	it('curates Split Exposure lead, blade spread anchors, vertical comic, and wrap-around plate stepping', () => {
		const works = makeWorks([
			item({ id: '0', fallbackSrc: '/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp' }),
			item({ id: '1', fallbackSrc: '/rox_page_assets/gallery/generated/lg_rox-1600.webp' }),
			item({ id: '2', fallbackSrc: '/rox_page_assets/gallery/generated/mdh_rox_weird-1280.webp' }),
			item({ id: '3', fallbackSrc: '/rox_page_assets/gallery/generated/sm_rox_maid-1280.webp' }),
			item({ id: '4', fallbackSrc: '/rox_page_assets/gallery/generated/mdv_comic-768.webp' })
		]);
		const seq = buildStudioSequence(works);
		expect(seq.lead?.slug).toBe('lunch-study');
		expect(seq.comic?.slug).toBe('paper-comic');
		expect(seq.studies.map((s) => s.slug)).toEqual([
			'roxxanne-sheet',
			'maid-study',
			'pencil-and-color'
		]);
		expect(seq.nextOf('lunch-study')?.slug).toBe('roxxanne-sheet');
		expect(seq.previousOf('lunch-study')?.slug).toBe('padoru-animation');
	});

	it('classifies aspect ratios accurately across vertical strips, landscapes, squares, and portraits', () => {
		expect(inferAspect(955, 2048, 'comics')).toBe('tall-strip');
		expect(inferAspect(1920, 1080, 'stream-art')).toBe('landscape');
		expect(inferAspect(2048, 2048, 'drawings')).toBe('square');
		expect(inferAspect(1275, 1539, 'drawings')).toBe('portrait');
	});

	it('deduplicates a stable slug and rejects an empty identifier', () => {
		expect(
			makeWorks(
				[item({ fallbackSrc: '/asset.webp' }), item({ fallbackSrc: '/other.webp' })],
				false
			)
		).toHaveLength(1);
		expect(makeWorks([item({ id: '!', fallbackSrc: '/asset.webp' })], false)).toEqual([]);
	});

	it('attaches verified Bluesky provenance to newly cataloged 2026 pieces', () => {
		const [balloons] = makeWorks(
			[item({ fallbackSrc: '/rox_page_assets/gallery/generated/mdv_rox_balloons-1024.webp' })],
			false
		);
		expect(balloons.slug).toBe('february-balloons');
		expect(balloons.aspect).toBe('portrait');
		expect(balloons.source?.url).toBe(
			'https://bsky.app/profile/roxxannexp.bsky.social/post/3mftqkblp322g'
		);
		expect(balloons.credit?.name).toBe('RoxxanneXP on Bluesky');
	});

	it('normalizes malformed or redundant local saved data', () => {
		expect(parseSaved('bad')).toEqual([]);
		expect(parseSaved('["lunch-study","lunch-study",0,"<svg>","paper-comic"]')).toEqual([
			'lunch-study',
			'paper-comic'
		]);
		expect(
			parseSaved(JSON.stringify(Array.from({ length: 100 }, (_, n) => 'work-' + n)))
		).toHaveLength(80);
	});
});
