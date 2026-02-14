import { MongoClient, ServerApiVersion, type Db, type Collection } from 'mongodb';
import type { WeeklyScheduleDoc } from './schedules-types';
import type { ScheduleCategoryDoc } from './categories-types';
import type { LoreCardDoc, LoreBlockDoc, RateLimitDoc } from './lore-types';
import type { GalleryItemDoc } from './gallery-types';
import type { ThemeDoc } from './theme-types';
import type { AtmosphereDoc } from './atmosphere-types';
import type { AnnouncementDoc } from './announcements-types';
import type { SiteSettingsDoc } from './site-settings-types';
import { config } from 'dotenv';


config();

const DB_URI = process.env.DB_URI;
const DB_NAME = 'RoxPageMonoDB';

if (!DB_URI) {
	throw new Error('DB_URI environment variable is not set');
}

// Cache MongoClient in globalThis to avoid reconnections on each request (Vercel/serverless)
const globalWithMongo = globalThis as typeof globalThis & {
	_mongoClient?: MongoClient;
	_mongoClientPromise?: Promise<MongoClient>;
};

function getClientPromise(): Promise<MongoClient> {
	if (globalWithMongo._mongoClientPromise) {
		return globalWithMongo._mongoClientPromise;
	}

	const client = new MongoClient(DB_URI!, {
		serverApi: {
			version: ServerApiVersion.v1,
			strict: true,
			deprecationErrors: true
		},
		maxPoolSize: 10
	});

	globalWithMongo._mongoClientPromise = client.connect();
	return globalWithMongo._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
	const client = await getClientPromise();
	return client.db(DB_NAME);
}

export const collections = {
	async weeklySchedules(): Promise<Collection<WeeklyScheduleDoc>> {
		const db = await getDb();
		return db.collection<WeeklyScheduleDoc>('weekly_schedules');
	},
	async scheduleCategories(): Promise<Collection<ScheduleCategoryDoc>> {
		const db = await getDb();
		return db.collection<ScheduleCategoryDoc>('schedule_categories');
	},
	async loreCards(): Promise<Collection<LoreCardDoc>> {
		const db = await getDb();
		return db.collection<LoreCardDoc>('lore_cards');
	},
	async loreBlocks(): Promise<Collection<LoreBlockDoc>> {
		const db = await getDb();
		return db.collection<LoreBlockDoc>('lore_blocks');
	},
	async rateLimits(): Promise<Collection<RateLimitDoc>> {
		const db = await getDb();
		return db.collection<RateLimitDoc>('rate_limits');
	},
	async galleryItems(): Promise<Collection<GalleryItemDoc>> {
		const db = await getDb();
		return db.collection<GalleryItemDoc>('gallery_items');
	},
	async siteTheme(): Promise<Collection<ThemeDoc>> {
		const db = await getDb();
		return db.collection<ThemeDoc>('site_theme');
	},
	async siteAtmosphere(): Promise<Collection<AtmosphereDoc>> {
		const db = await getDb();
		return db.collection<AtmosphereDoc>('site_atmosphere');
	},
	async announcements(): Promise<Collection<AnnouncementDoc>> {
		const db = await getDb();
		return db.collection<AnnouncementDoc>('announcements');
	},
	async siteSettings(): Promise<Collection<SiteSettingsDoc>> {
		const db = await getDb();
		return db.collection<SiteSettingsDoc>('site_settings');
	}
};

// Initialize indexes (call once on startup or deploy)
export async function ensureIndexes(): Promise<void> {
	const col = await collections.weeklySchedules();
	await col.createIndex({ status: 1, publishedAt: -1 });
	await col.createIndex({ weekStartISO: 1 }, { unique: true });

	const gallery = await collections.galleryItems();
	await gallery.createIndex({ published: 1, order: 1 });
	await gallery.createIndex({ kind: 1 });

	const { ensureLoreIndexes } = await import('./lore');
	await ensureLoreIndexes();

	const { ensureAnnouncementIndexes } = await import('./announcements');
	await ensureAnnouncementIndexes();
}
