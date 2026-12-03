import type { PublicGalleryItem } from '$lib/server/gallery-types';

export type Kind = 'drawings' | 'comics' | 'stream-art' | 'process';
export type Source = { url: string; label: string; date?: string };
export type Work = {
  slug: string; title: string; alt: string; kind: Kind; description?: string;
  image: string; original: string; width?: number; height?: number;
  sources?: { webp?: string; avif?: string }; source?: Source;
};

export const kinds = [
  { id: 'drawings', label: 'Drawings' }, { id: 'comics', label: 'Comics' },
  { id: 'stream-art', label: 'Stream art' }, { id: 'process', label: 'Process' }
] as const satisfies ReadonlyArray<{ id: Kind; label: string }>;

const art = '/rox_page_assets/gallery/';
const localRoot = '/rox_page_assets/workroom/';
const notes: Record<string,{ slug: string; title: string; kind: Kind; description?: string; alt?: string }> = {
  lg_rox_eat: { slug:'lunch-study', title:'Lunch study', kind:'drawings', description:'Blue construction lines stay visible around the hair and face. The food and the blue eyes do most of the work in an otherwise spare drawing.', alt:'Seated figure holding food, drawn in light lines with bright blue eyes' },
  lg_rox: { slug:'roxxanne-sheet', title:'Roxxanne character sheet', kind:'drawings', description:'Several versions of Rox share one sheet: a large color portrait, smaller sketches, and a dark figure at the edge.', alt:'Collage with a large illustration of Rox in an orange jacket alongside sketches and a blue-gray figure' },
  mdh_rox_draw: { slug:'drawing-and-bad-advice', title:'Drawing & Bad Advice', kind:'stream-art', alt:'Orange show art with a hand-lettered title and Rox holding a pencil' },
  mdh_rox_newell: { slug:'live-doodle', title:'Live doodle', kind:'stream-art' },
  mdh_rox_weird: { slug:'pencil-and-color', title:'Pencil and color', kind:'drawings' },
  mdv_comic: { slug:'paper-comic', title:'Paper comic', kind:'comics', description:'Three stacked panels. Open the art at its original size if you want to read the lettering without scaling.', alt:'Three stacked comic panels featuring Rox' },
  sm_hny: { slug:'new-year-2026', title:'Happy New Year 2026', kind:'drawings' },
  sm_pimple: { slug:'close-up', title:'Close-up', kind:'drawings' },
  sm_rox_eat: { slug:'green-snack', title:'Green snack', kind:'drawings' },
  sm_rox_list: { slug:'to-do-list', title:'To-do list', kind:'drawings', alt:'A front-facing drawing of Rox holding a handwritten yellow to-do list' },
  sm_rox_maid: { slug:'maid-study', title:'Maid study', kind:'drawings' }
};

// These are independent video entries from Rox’s official feed, not claimed as recordings of another piece.
const process: ReadonlyArray<Work> = [
  { slug:'oc-speedpaint', title:'Sacrificing OC for the greater bad', kind:'process', description:'A speedpaint posted by Rox. This entry is the recording itself, not a match to another illustration in the collection.', alt:'Still from Rox’s speedpaint', image:localRoot+'oc-speedpaint.jpg', original:localRoot+'oc-speedpaint.jpg', width:480, height:360, source:{url:'https://www.youtube.com/shorts/b7XiIjwA2pU',label:'Watch the speedpaint',date:'2026-11-22'} },
  { slug:'padoru-animation', title:'Happy Padoru Day!', kind:'process', description:'A short animation from Rox’s channel.', alt:'Still from Rox’s Padoru animation', image:localRoot+'padoru.jpg', original:localRoot+'padoru.jpg', width:480, height:360, source:{url:'https://www.youtube.com/shorts/sXVxJQLRIW4',label:'Watch the animation',date:'2026-11-30'} }
];

export function makeWorks(items: ReadonlyArray<PublicGalleryItem>, includeProcess = true): Work[] {
  const seen = new Set<string>();
  const works: Work[] = [];
  for (const item of items) {
    if (item.published === false) continue;
    const originalSrc = item.fallbackSrc ?? item.remoteUrl;
    if (!originalSrc) continue;
    const base = item.fallbackSrc?.match(/\/gallery\/generated\/([a-z0-9_]+)-\d+\.webp$/i)?.[1]?.toLowerCase();
    const note = base ? notes[base] : undefined;
    const slug = note?.slug || 'piece-' + item.id.replace(/[^a-z0-9_-]/gi, '');
    if (slug === 'piece-' || seen.has(slug)) continue;
    seen.add(slug);
    works.push({slug, title:note?.title ?? item.caption ?? 'Untitled', alt:note?.alt ?? item.alt,
      kind:note?.kind ?? 'drawings', description:note?.description, image:originalSrc,
      original:base ? art+base+'.webp' : originalSrc, width:item.width,height:item.height,sources:item.sources});
  }
  return includeProcess ? [...works, ...process] : works;
}

export function featured(works: ReadonlyArray<Work>): Work | undefined {
  return works.find(w=>w.slug==='lunch-study') ?? works.find(w=>w.kind==='drawings') ?? works[0];
}

export function parseSaved(raw:string|null):string[] {
  if (!raw) return [];
  try {
    const value:unknown=JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((entry):entry is string => typeof entry==='string' && /^[a-z0-9_-]{1,150}$/i.test(entry)))].slice(0,80) : [];
  } catch { return []; }
}

export const typeLabel = (kind:Kind):string => kinds.find(type=>type.id===kind)?.label ?? 'Artwork';
