import { getGalleryItems } from '$lib/server/gallery';
import { getLatestPublished } from '$lib/server/schedules';
import { makeWorks } from '$lib/features/workroom/workroom';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
 const [registry, schedule] = await Promise.allSettled([
  getGalleryItems({ published: true }, 'order'),
  getLatestPublished()
 ]);
 return {
  works: makeWorks(registry.status==='fulfilled'?registry.value:[]),
  artworkUnavailable:registry.status==='rejected',
  schedule:schedule.status==='fulfilled'&&schedule.value?.weekStartISO?schedule.value:null
 };
};