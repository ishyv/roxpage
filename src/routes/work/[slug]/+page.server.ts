import { error } from '@sveltejs/kit';
import { getGalleryItems } from '$lib/server/gallery';
import { buildStudioSequence, makeWorks } from '$lib/features/workroom/workroom';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	let unavailable = false;
	const registry = await getGalleryItems({ published: true }, 'order').catch(() => {
		unavailable = true;
		return [];
	});
	const works = makeWorks(registry);
	const work = works.find((w) => w.slug === params.slug);
	if (!work) {
		error(
			unavailable ? 503 : 404,
			unavailable ? 'The artwork registry is temporarily unavailable.' : 'This work is no longer on display.'
		);
	}

	const sequence = buildStudioSequence(works);
	const related = [
		...works.filter((w) => w.slug !== work.slug && w.kind === work.kind),
		...works.filter((w) => w.kind !== work.kind)
	].slice(0, 3);

	return {
		work,
		prevWork: sequence.previousOf(work.slug) ?? null,
		nextWork: sequence.nextOf(work.slug) ?? null,
		related,
		meta: {
			title: work.title + ' | RoxxanneXP',
			description: work.description ?? work.alt,
			ogImage: work.image,
			ogUrl: '/work/' + work.slug
		}
	};
};
