import type { PublicGalleryItem } from '$lib/server/gallery-types';

export type Kind = 'drawings' | 'comics' | 'stream-art' | 'process';
export type Aspect = 'portrait' | 'landscape' | 'tall-strip' | 'square';
export type Source = { url: string; label: string; date?: string };
export type Credit = { name: string; url?: string };

export type Work = {
	slug: string;
	title: string;
	alt: string;
	kind: Kind;
	aspect: Aspect;
	blendOnPaper?: boolean;
	description?: string;
	image: string;
	original: string;
	width?: number;
	height?: number;
	sources?: { webp?: string; avif?: string };
	source?: Source;
	credit?: Credit;
};

export type StudioSequence = {
	lead?: Work;
	studies: Work[];
	comic?: Work;
	process: Work[];
	ledger: Work[];
	previousOf: (slug: string) => Work | undefined;
	nextOf: (slug: string) => Work | undefined;
};

export const kinds = [
	{ id: 'drawings', label: 'Drawings' },
	{ id: 'comics', label: 'Comics' },
	{ id: 'stream-art', label: 'Stream art' },
	{ id: 'process', label: 'Process' }
] as const satisfies ReadonlyArray<{ id: Kind; label: string }>;

const art = '/rox_page_assets/gallery/';
const localRoot = '/rox_page_assets/workroom/';

type NoteEntry = {
	slug: string;
	title: string;
	kind: Kind;
	aspect: Aspect;
	blendOnPaper?: boolean;
	description?: string;
	alt?: string;
	source?: Source;
	credit?: Credit;
};

const notes: Record<string, NoteEntry> = {
	lg_rox_eat: {
		slug: 'lunch-study',
		title: 'Lunch study',
		kind: 'drawings',
		aspect: 'portrait',
		blendOnPaper: true,
		description:
			'Red and blue construction lines stay visible around the hair and collar while vivid cerulean eyes anchor an otherwise spare noodle sketch.',
		alt: 'Seated figure holding noodles with chopsticks, drawn in spare ink and construction lines with bright blue eyes'
	},
	lg_rox: {
		slug: 'roxxanne-sheet',
		title: 'Roxxanne character sheet',
		kind: 'drawings',
		aspect: 'landscape',
		description:
			'Several sides of Rox share one sheet: ruled-paper bangs with a single red margin line, an ochre cardigan portrait, a crouched pencil-wielding maid study, and a palm-sized sticky-note chibi.',
		alt: 'Character sheet collage showing Rox in an ochre cardigan holding a chibi sticky-note version of herself alongside sketches and a blue-slate maid illustration'
	},
	mdh_rox_disco_kim: {
		slug: 'mysterious-kim',
		title: 'Mysterious Kim',
		kind: 'stream-art',
		aspect: 'landscape',
		description:
			'Hand-drawn Disco Elysium stream thumbnail pairing chibi ruled-paper Rox with Harry and Lieutenant Kitsuragi.',
		alt: 'Hand-drawn Disco Elysium thumbnail with chibi Rox pointing enthusiastically beside Harry Du Bois and Kim Kitsuragi',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mauwro5ynk2e',
			label: 'View post on Bluesky',
			date: '2025-12-26'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	mdh_rox_draw: {
		slug: 'drawing-and-bad-advice',
		title: 'Drawing & Bad Advice',
		kind: 'stream-art',
		aspect: 'landscape',
		description: 'Stream title card pairing a giant wooden pencil, a spiral notepad doodle, and a mug.',
		alt: 'Warm amber stream card titled Drawing and Bad Advice with Rox holding an oversized pencil and mug'
	},
	mdh_rox_newell: {
		slug: 'live-doodle',
		title: 'Live doodle',
		kind: 'stream-art',
		aspect: 'landscape',
		blendOnPaper: true,
		description: 'Quick ballpoint-blue stream overlay sketch with a handheld controller.',
		alt: 'Ballpoint-blue chibi sketch of Rox holding up a game controller under a red LIVE scribble'
	},
	mdh_rox_weird: {
		slug: 'pencil-and-color',
		title: 'Pencil and color',
		kind: 'drawings',
		aspect: 'landscape',
		description:
			'An angled cut divides loose graphite figure sketching on white stock from a flat-color chibi clutching a giant cyan pencil.',
		alt: 'Diagonal split illustration contrasting a monochrome pencil sketch on the left with a colorful chibi Rox holding an oversized pencil on the right'
	},
	mdv_comic: {
		slug: 'paper-comic',
		title: 'Paper comic',
		kind: 'comics',
		aspect: 'tall-strip',
		description:
			'Three vertical panels in crisp ink—only the blue ruling and single red margin line in Rox’s hair carry color.',
		alt: 'Three-panel vertical comic strip where Rox brings a seven-year-old when asked for a parent or guardian signature'
	},
	mdv_rox_balloons: {
		slug: 'february-balloons',
		title: 'February balloons',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Sky-blue ribbon corset, folded notebook-paper hair tails, and a cluster of pale balloons perched along a giant spiral binding.',
		alt: 'Rox in a sky-blue laced ribbon dress sitting on the edge of a giant spiral notebook while holding pale blue balloons',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mftqkblp322g',
			label: 'View post on Bluesky',
			date: '2026-02-27'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	mdv_rox_chuseok: {
		slug: 'happy-chuseok',
		title: 'Happy Chuseok!',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Harvest Moon Festival illustration in warm twilight tones—Rox in hanbok savoring songpyeon rice cakes by the window.',
		alt: 'Rox wearing a traditional hanbok with ruled-paper hair, smiling with full cheeks while holding songpyeon rice cakes for Chuseok',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mwd7vidtzc2b',
			label: 'View post on Bluesky',
			date: '2026-09-25'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	mdv_rox_golden_week: {
		slug: 'golden-week',
		title: 'Happy Golden Week!',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Overhead shoreline painting in sunlit yellows, orange floaties, and painted surf.',
		alt: 'Overhead beach illustration of Rox saluting in a yellow swimsuit and orange arm floaties at the water’s edge',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mkwmx7r7ok2d',
			label: 'View post on Bluesky',
			date: '2026-05-03'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_hny: {
		slug: 'new-year-2026',
		title: 'Happy New Year 2026',
		kind: 'drawings',
		aspect: 'square',
		blendOnPaper: true,
		alt: 'Chibi Rox in a sky-blue 2026 jacket chasing a carrot dangling from a stick'
	},
	sm_pimple: {
		slug: 'close-up',
		title: 'Close-up',
		kind: 'drawings',
		aspect: 'square',
		alt: 'Tight cropped doodle of Rox with ruled-paper hair against a bright orange ground'
	},
	sm_rox_eat: {
		slug: 'green-snack',
		title: 'Green snack',
		kind: 'drawings',
		aspect: 'portrait',
		blendOnPaper: true,
		alt: 'Close portrait of Rox with green-painted nails about to bite a layered sandwich topped with broccoli'
	},
	sm_rox_list: {
		slug: 'to-do-list',
		title: 'To-do list',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Chibi turnaround wearing a taped yellow sticky-note dress lined with neon index flags and a Bad Job star.',
		alt: 'Front-facing chibi drawing of Rox wearing a yellow handwritten to-do list and colorful page flags'
	},
	sm_rox_maid: {
		slug: 'maid-study',
		title: 'Maid study',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Low crouched pose rendered in cool slate-indigo values, bracing an oversized wooden pencil behind her back.',
		alt: 'Foreshortened slate-toned illustration of Rox in maid attire crouching with a giant pencil'
	},
	sm_rox_balloon_doodle: {
		slug: 'balloon-drift',
		title: 'Balloon drift',
		kind: 'drawings',
		aspect: 'portrait',
		blendOnPaper: true,
		description:
			'Ballpoint-blue bonus sketch lifting chibi Rox straight off the spiral pad by her ribboned hair tails.',
		alt: 'Ballpoint-blue chibi doodle of Rox floating upward from a spiral notebook with two balloons tied to her pigtails',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mftqkfhd4s2g',
			label: 'View post on Bluesky',
			date: '2026-02-27'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_rox_scarf: {
		slug: 'blue-scarf-study',
		title: 'Blue scarf study',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Stream portrait against deep midnight slate with a cobalt scarf, Bad Job star, and yellow smiley pin.',
		alt: 'Close portrait of Rox grinning brightly in a cobalt scarf pinned with a yellow Bad Job star',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mcyfptx5ck2m',
			label: 'View post on Bluesky',
			date: '2026-01-22'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_rox_study_blade: {
		slug: 'blade-pose-study',
		title: 'Blade pose study',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Dynamic lunging gesture study drawn in loose black ink on neutral studio grey.',
		alt: 'Dynamic ink lineart pose study of a figure in boots lunging forward with a long blade',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mbwbtfbyos26',
			label: 'View post on Bluesky',
			date: '2026-01-08'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_rox_study_color: {
		slug: 'spider-lily-lighting',
		title: 'Spider lily lighting study',
		kind: 'drawings',
		aspect: 'portrait',
		description:
			'Backlit crimson and warm ochre color study of Rox holding a red spider lily against neutral grey.',
		alt: 'Color and lighting study of Rox holding up a red spider lily in crimson and gold drapery',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mbwbtaym7c26',
			label: 'View post on Bluesky',
			date: '2026-01-08'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_rox_study_sua: {
		slug: 'sua-study',
		title: 'Sua study',
		kind: 'drawings',
		aspect: 'portrait',
		blendOnPaper: true,
		description:
			'Crouching figure and cool-shadow fabric study of Sua from Alien Stage.',
		alt: 'Illustrated study of Sua from Alien Stage crouching in a white dress and gloves',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3maxwjbvrac27',
			label: 'View post on Bluesky',
			date: '2025-12-27'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	},
	sm_rox_study_suitcase: {
		slug: 'suitcase-pose-study',
		title: 'Suitcase pose study',
		kind: 'drawings',
		aspect: 'portrait',
		blendOnPaper: true,
		description:
			'Full-body pose study of Rox in a powder-blue collared dress and knee boots with a folded-paper braid.',
		alt: 'Full-body pose study of Rox in a powder-blue dress and black boots holding a small grey suitcase',
		source: {
			url: 'https://bsky.app/profile/roxxannexp.bsky.social/post/3mb26vhdvy22g',
			label: 'View post on Bluesky',
			date: '2025-12-28'
		},
		credit: {
			name: 'RoxxanneXP on Bluesky',
			url: 'https://bsky.app/profile/roxxannexp.bsky.social'
		}
	}
};

export function inferAspect(
	width?: number,
	height?: number,
	kind?: Kind,
	fallback: Aspect = 'portrait'
): Aspect {
	if (kind === 'comics') return 'tall-strip';
	if (!width || !height) return fallback;
	const ratio = width / height;
	if (ratio <= 0.58) return 'tall-strip';
	if (ratio >= 1.2) return 'landscape';
	if (ratio >= 0.9 && ratio <= 1.15) return 'square';
	return 'portrait';
}

// Standalone verified recordings from Rox's official YouTube channel—never paired as unverified making-of footage for archive art.
const process: ReadonlyArray<Work> = [
	{
		slug: 'oc-speedpaint',
		title: 'Sacrificing OC for the greater bad',
		kind: 'process',
		aspect: 'landscape',
		description:
			'Standalone speedpaint recording from Rox’s official YouTube channel—shown as its own work rather than paired with an unrelated archive image.',
		alt: 'Still frame from Rox’s OC speedpaint recording',
		image: localRoot + 'oc-speedpaint.jpg',
		original: localRoot + 'oc-speedpaint.jpg',
		width: 480,
		height: 360,
		source: {
			url: 'https://www.youtube.com/shorts/b7XiIjwA2pU',
			label: 'Watch the speedpaint',
			date: '2026-11-22'
		},
		credit: {
			name: 'RoxxanneXP on YouTube',
			url: 'https://www.youtube.com/@RoxxanneXP'
		}
	},
	{
		slug: 'padoru-animation',
		title: 'Happy Padoru Day!',
		kind: 'process',
		aspect: 'landscape',
		description: 'Short hand-drawn loop posted on Rox’s official channel.',
		alt: 'Still frame from Rox’s Padoru animation short',
		image: localRoot + 'padoru.jpg',
		original: localRoot + 'padoru.jpg',
		width: 480,
		height: 360,
		source: {
			url: 'https://www.youtube.com/shorts/sXVxJQLRIW4',
			label: 'Watch the animation',
			date: '2026-11-30'
		},
		credit: {
			name: 'RoxxanneXP on YouTube',
			url: 'https://www.youtube.com/@RoxxanneXP'
		}
	}
];

export function makeWorks(items: ReadonlyArray<PublicGalleryItem>, includeProcess = true): Work[] {
	const seen = new Set<string>();
	const works: Work[] = [];
	for (const item of items) {
		if (item.published === false) continue;
		const originalSrc = item.fallbackSrc ?? item.remoteUrl;
		if (!originalSrc) continue;
		const base = item.fallbackSrc
			?.match(/\/gallery\/generated\/([a-z0-9_]+)-\d+\.webp$/i)?.[1]
			?.toLowerCase();
		const note = base ? notes[base] : undefined;
		const slug = note?.slug || 'piece-' + item.id.replace(/[^a-z0-9_-]/gi, '');
		if (slug === 'piece-' || seen.has(slug)) continue;
		seen.add(slug);
		const kind = note?.kind ?? 'drawings';
		works.push({
			slug,
			title: note?.title ?? item.caption ?? 'Untitled',
			alt: note?.alt ?? item.alt,
			kind,
			aspect: note?.aspect ?? inferAspect(item.width, item.height, kind),
			blendOnPaper: note?.blendOnPaper ?? false,
			description: note?.description,
			image: originalSrc,
			original: base ? art + base + '.webp' : originalSrc,
			width: item.width,
			height: item.height,
			sources: item.sources,
			source: note?.source,
			credit: note?.credit
		});
	}
	return includeProcess ? [...works, ...process] : works;
}

export function featured(works: ReadonlyArray<Work>): Work | undefined {
	return (
		works.find((w) => w.slug === 'lunch-study') ??
		works.find((w) => w.kind === 'drawings') ??
		works[0]
	);
}

export function buildStudioSequence(works: ReadonlyArray<Work>): StudioSequence {
	const nonProcess = works.filter((w) => w.kind !== 'process');
	const processWorks = works.filter((w) => w.kind === 'process');

	// Act I Split Exposure prefers lunch-study (1:1 registered unbound nocturnal trace), falling back to any published work
	const lead =
		nonProcess.find((w) => w.slug === 'lunch-study') ??
		nonProcess.find((w) => w.slug === 'roxxanne-sheet') ??
		nonProcess.find((w) => w.kind === 'drawings') ??
		nonProcess[0];

	const comic = nonProcess.find((w) => w.kind === 'comics');

	// Act II Blade Spread anchors on the full character sheet + slate maid study + diagonal sketch/color split
	const preferredStudySlugs = [
		'roxxanne-sheet',
		'february-balloons',
		'maid-study',
		'pencil-and-color',
		'happy-chuseok',
		'green-snack',
		'to-do-list'
	];
	const excluded = new Set([lead?.slug, comic?.slug].filter(Boolean));
	const studies: Work[] = [];

	for (const slug of preferredStudySlugs) {
		if (studies.length >= 3) break;
		const match = nonProcess.find((w) => w.slug === slug && !excluded.has(w.slug));
		if (match) {
			studies.push(match);
			excluded.add(match.slug);
		}
	}

	for (const candidate of nonProcess) {
		if (studies.length >= 3) break;
		if (!excluded.has(candidate.slug)) {
			studies.push(candidate);
			excluded.add(candidate.slug);
		}
	}

	const indexOfSlug = (slug: string) => works.findIndex((w) => w.slug === slug);

	return {
		lead,
		studies,
		comic,
		process: processWorks,
		ledger: [...works],
		previousOf(slug: string) {
			if (works.length < 2) return undefined;
			const idx = indexOfSlug(slug);
			if (idx === -1) return undefined;
			return works[(idx - 1 + works.length) % works.length];
		},
		nextOf(slug: string) {
			if (works.length < 2) return undefined;
			const idx = indexOfSlug(slug);
			if (idx === -1) return undefined;
			return works[(idx + 1) % works.length];
		}
	};
}

export function parseSaved(raw: string | null): string[] {
	if (!raw) return [];
	try {
		const value: unknown = JSON.parse(raw);
		return Array.isArray(value)
			? [
					...new Set(
						value.filter(
							(entry): entry is string =>
								typeof entry === 'string' && /^[a-z0-9_-]{1,150}$/i.test(entry)
						)
					)
				].slice(0, 80)
			: [];
	} catch {
		return [];
	}
}

export const typeLabel = (kind: Kind): string =>
	kinds.find((type) => type.id === kind)?.label ?? 'Artwork';
