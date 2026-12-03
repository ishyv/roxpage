import { describe, expect, it } from 'vitest';
import { featured, makeWorks, parseSaved } from './workroom';
import type { PublicGalleryItem } from '$lib/server/gallery-types';
const item=(fields:Partial<PublicGalleryItem>={}):PublicGalleryItem=>({id:'sample',kind:'local',caption:'Unassigned',alt:'A drawing',order:0,tags:[],size:'small',createdAt:'2026-01-01',published:true,...fields});

describe('workroom',()=>{
 it('constructs stable slug and original file location for known published pieces',()=>{
  const w=makeWorks([item({fallbackSrc:'/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp'})],false)[0];
  expect(w.slug).toBe('lunch-study');
  expect(w.original).toBe('/rox_page_assets/gallery/lg_rox_eat.webp');
  expect(w.source).toBeUndefined();
 });
 it('never fills missing or hidden registry art with unregistered files',()=>{
  const hidden=item({published:false,fallbackSrc:'/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp'});
  expect(makeWorks([hidden,item()],false)).toEqual([]);
 });
 it('gives process recordings their own explicit sources, never a guessed pair',()=>{
  const works=makeWorks([item({fallbackSrc:'/rox_page_assets/gallery/generated/lg_rox_eat-1024.webp'})]);
  expect(featured(works)?.slug).toBe('lunch-study');
  expect(works.find(w=>w.slug==='oc-speedpaint')?.source?.url).toBe('https://www.youtube.com/shorts/b7XiIjwA2pU');
  expect(works.find(w=>w.slug==='lunch-study')?.source).toBeUndefined();
 });
 it('deduplicates a stable slug and rejects an empty identifier',()=>{
  expect(makeWorks([item({fallbackSrc:'/asset.webp'}),item({fallbackSrc:'/other.webp'})],false)).toHaveLength(1);
  expect(makeWorks([item({id:'!',fallbackSrc:'/asset.webp'})],false)).toEqual([]);
 });
 it('normalizes malformed or redundant local saved data',()=>{
  expect(parseSaved('bad')).toEqual([]);
  expect(parseSaved('["lunch-study","lunch-study",0,"<svg>","paper-comic"]')).toEqual(['lunch-study','paper-comic']);
  expect(parseSaved(JSON.stringify(Array.from({length:100},(_,n)=>'work-'+n)))).toHaveLength(80);
 });
});