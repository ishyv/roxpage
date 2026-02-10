/**
 * OG image generation endpoint for schedule.
 * Returns a 1200×630 PNG of the current schedule in planner aesthetic.
 *
 * GET /api/og/schedule.png?v={timestamp}
 *
 * Cache strategy:
 * - CDN (s-maxage): 24 hours
 * - Browser (max-age): 1 hour
 * - Cache busted via ?v= query param when schedule updates
 */
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import sharp from 'sharp';
import { getLatestPublished } from '$lib/server/schedules';
import { listCategories } from '$lib/server/categories';
import { buildScheduleSVG, buildNoScheduleSVG } from '$lib/server/og/schedule-svg';

export const GET: RequestHandler = async () => {
	try {
		const [schedule, categories] = await Promise.all([
			getLatestPublished(),
			listCategories()
		]);

		let svg: string;

		if (schedule) {
			svg = await buildScheduleSVG({ schedule, categories });
		} else {
			svg = await buildNoScheduleSVG();
		}

		const pngBuffer = await sharp(Buffer.from(svg))
			.resize(1200, 630)
			.png({ quality: 90, compressionLevel: 6 })
			.toBuffer();

		return new Response(new Uint8Array(pngBuffer), {
			status: 200,
			headers: {
				'Content-Type': 'image/png',
				'Cache-Control': 'public, max-age=3600, s-maxage=86400',
				'Content-Length': pngBuffer.length.toString()
			}
		});
	} catch (e) {
		console.error('OG schedule image generation failed:', e);
		throw error(500, 'Failed to generate schedule image');
	}
};
