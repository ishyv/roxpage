import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import type { GalleryItemDoc } from '../gallery-types';
import { getDb } from '../db';
import { createGalleryItem, deleteGalleryItem, getGalleryItems, updateGalleryItem } from '../gallery';
import { GET as publicGallery } from '../../../routes/api/gallery/+server';

vi.mock('../db', () => ({ getDb: vi.fn() }));

type Filter = Record<string, unknown>;
const db = vi.mocked(getDb);
let rows: GalleryItemDoc[];
let beforeUpdate: (() => void) | undefined;

function field(doc: GalleryItemDoc, name: string) {
  if (name === 'local.filename') return doc.local?.filename;
  if (name === 'remote.url') return doc.remote?.url;
  return doc[name as keyof GalleryItemDoc];
}

function matches(doc: GalleryItemDoc, filter: Filter) {
  return Object.entries(filter).every(([k, v]) => {
    const stored = field(doc, k);
    if (stored instanceof Date && v instanceof Date) return +stored === +v;
    if (Array.isArray(stored) && v && typeof v === 'object' && '$in' in v) {
      return (v.$in as unknown[]).some((item) => (stored as unknown[]).includes(item));
    }
    return stored === v;
  });
}

const collection = {
  find: (query: Filter) => ({
    sort: () => ({ toArray: async () => rows.filter((r) => matches(r, query)).sort((a, b) => a.order - b.order) })
  }),
  findOne: async (query: Filter, options?: { sort: { order: number } }) => {
    const list = rows.filter((r) => matches(r, query));
    if (options?.sort.order === -1) list.sort((a, b) => b.order - a.order);
    return list[0] ? structuredCloneDates(list[0]) : null;
  },
  insertOne: async (doc: GalleryItemDoc) => {
    const _id = new ObjectId();
    rows.push({ ...doc, _id });
    return { insertedId: _id };
  },
  updateOne: async (query: Filter, changes: { $set: Partial<GalleryItemDoc> }) => {
    const row = rows.find((r) => matches(r, query));
    if (row) Object.assign(row, changes.$set);
    return { modifiedCount: row ? 1 : 0 };
  },
  findOneAndUpdate: async (query: Filter, changes: { $set: Partial<GalleryItemDoc> }) => {
    beforeUpdate?.();
    const row = rows.find((r) => matches(r, query));
    return row ? structuredCloneDates(Object.assign(row, changes.$set)) : null;
  }
};

function structuredCloneDates(row: GalleryItemDoc) {
  return { ...row, createdAt: new Date(row.createdAt), updatedAt: new Date(row.updatedAt) };
}

async function localPrint() {
  return createGalleryItem({
    kind: 'local', local: { filename: 'lg_Comic.jpg' }, caption: 'Comic', alt: 'Wide comic artwork',
    tags: ['illustration'], size: 'large'
  }, 'fixture');
}

describe('public gallery visibility against the registry', () => {
  beforeEach(() => {
    rows = [];
    beforeUpdate = undefined;
    db.mockReset();
    db.mockResolvedValue({ collection: () => collection } as unknown as Awaited<ReturnType<typeof getDb>>);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('treats an empty successful registry as authoritative', async () => {
    // An accidentally present dev fixture setting has no effect in a production build.
    vi.stubEnv('ROX_GALLERY_PREVIEW_FIXTURE', '1');
    expect(await getGalleryItems({ published: true })).toEqual([]);
  });

  it('imports local and remote entries, keeps sizes and order, and obeys filters', async () => {
    const local = await localPrint();
    const remote = await createGalleryItem({
      kind: 'remote', remote: { url: 'https://images.example.com/portrait.webp', width: 480, height: 640 },
      caption: 'Portrait', alt: 'Test portrait', size: 'medium-v', order: 8
    }, 'fixture');
    expect(local.fallbackSrc).toBe('/rox_page_assets/gallery/lg_Comic.jpg');
    expect(remote).toMatchObject({ size: 'medium-v', width: 480, height: 640 });
    expect(await getGalleryItems({ published: true })).toMatchObject([{ id: local.id }, { id: remote.id }]);
    expect(await getGalleryItems({ published: true, kind: 'local', tags: ['illustration'] }))
      .toMatchObject([{ id: local.id }]);
    expect(await getGalleryItems({ published: true, tags: ['absent'] })).toEqual([]);
  });

  it('does not re-publish the final local print after hiding or deleting it', async () => {
    const item = await localPrint();
    const hidden = await updateGalleryItem(item.id, { published: false, ifMatchUpdatedAt: item.updatedAt });
    expect(hidden?.published).toBe(false);
    expect(await getGalleryItems({ published: true })).toEqual([]);
    expect(await getGalleryItems({ published: false })).toMatchObject([{ id: item.id }]);
    await updateGalleryItem(item.id, { published: true, ifMatchUpdatedAt: hidden?.updatedAt });
    expect(await deleteGalleryItem(item.id)).toBe(true);
    const res = await publicGallery({ url: new URL('http://localhost/api/gallery') } as Parameters<typeof publicGallery>[0]);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ items: [], count: 0 });
  });

  it('preserves a competing write that arrives between validation and update', async () => {
    const item = await localPrint();
    beforeUpdate = () => {
      rows[0].updatedAt = new Date(+rows[0].updatedAt + 1);
      rows[0].caption = 'Competing edit';
    };
    await expect(updateGalleryItem(item.id, { caption: 'Stale edit', ifMatchUpdatedAt: item.updatedAt }))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    expect(rows[0].caption).toBe('Competing edit');
  });

  it('does not return a stale file list during a database outage', async () => {
    db.mockRejectedValueOnce(new Error('Fixture database offline'));
    await expect(getGalleryItems({ published: true })).rejects.toMatchObject({ code: 'DATABASE_ERROR' });
  });
});
