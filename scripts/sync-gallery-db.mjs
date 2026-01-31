#!/usr/bin/env node
/**
 * Sync script: Automatically import new local gallery images to MongoDB
 * Runs after gen-gallery.mjs as part of prebuild
 * 
 * This ensures the workflow:
 * 1. Add image to static/rox_page_assets/gallery/
 * 2. Run build (which runs prebuild)
 * 3. Images are generated AND synced to DB automatically
 */

import { MongoClient, ServerApiVersion } from 'mongodb';
import { galleryItems } from '../src/lib/generated/gallery.generated.js';
import dotenv from 'dotenv';

dotenv.config();

const DB_URI = process.env.DB_URI;
const DB_NAME = 'RoxPageMonoDB';
const COLLECTION_NAME = 'gallery_items';

if (!DB_URI) {
	console.log('⚠️  DB_URI not set, skipping gallery DB sync (using file-based fallback)');
	process.exit(0);
}

function sizeFromFilename(filename) {
	const lower = filename.toLowerCase();
	if (lower.startsWith('lg_')) return 'large';
	if (lower.startsWith('mdh_')) return 'medium-h';
	if (lower.startsWith('mdv_')) return 'medium-v';
	return 'small';
}

function extractOriginalFilename(src) {
	// Extract the generated filename and remove size suffix
	const generatedName = src?.split('/').pop() || '';
	return generatedName.replace(/-\d+\.(webp|avif|jpg|png)$/i, '.$1');
}

function parseWidthsFromSrcset(srcset) {
	if (!srcset || typeof srcset !== 'string') return [];
	const widths = srcset
		.split(',')
		.map(entry => entry.trim().split(' ')[1])
		.filter(Boolean)
		.map(token => Number.parseInt(token.replace('w', ''), 10))
		.filter(width => Number.isFinite(width));
	return Array.from(new Set(widths)).sort((a, b) => a - b);
}

async function sync() {
	const client = new MongoClient(DB_URI, {
		serverApi: {
			version: ServerApiVersion.v1,
			strict: true,
			deprecationErrors: true
		},
		connectTimeoutMS: 5000,
		socketTimeoutMS: 5000
	});

	try {
		await client.connect();
		const db = client.db(DB_NAME);
		const collection = db.collection(COLLECTION_NAME);

		// Get all currently registered local filenames
		const registered = await collection
			.find({ kind: 'local' }, { projection: { 'local.filename': 1, 'local.generated': 1, 'local.generatedPath': 1, 'local.generatedWidths': 1 } })
			.toArray();
		const registeredByName = new Map(
			registered
				.map(doc => [doc.local?.filename, doc])
				.filter(([filename]) => Boolean(filename))
		);

		// Find items in gallery.generated.ts that aren't in DB
		const toSync = [];
		const toUpdate = [];
		for (let i = 0; i < galleryItems.length; i++) {
			const item = galleryItems[i];
			const originalFilename = extractOriginalFilename(item.fallbackSrc);
			const generatedWidthsFromAvif = parseWidthsFromSrcset(item?.sources?.avif);
			const generatedWidths =
				generatedWidthsFromAvif.length > 0
					? generatedWidthsFromAvif
					: parseWidthsFromSrcset(item?.sources?.webp);
			const generatedPath = item.fallbackSrc?.replace('/rox_page_assets/gallery/', '');
			const existing = registeredByName.get(originalFilename);
			
			if (!existing) {
				const id = Math.random().toString(36).substring(2, 15) + 
				           Math.random().toString(36).substring(2, 15);
				
				toSync.push({
					id,
					kind: 'local',
					local: {
						filename: originalFilename,
						generated: true,
						generatedPath,
						generatedWidths
					},
					caption: item.caption || item.alt || originalFilename,
					alt: item.alt || item.caption || originalFilename,
					tags: [],
					size: item.size || sizeFromFilename(originalFilename),
					published: true,
					order: i,
					createdAt: new Date(),
					updatedAt: new Date(),
					createdBy: 'sync-script'
				});
			} else if (existing.local?.generated) {
				const updates = {};
				if (!existing.local.generatedPath && generatedPath) {
					updates['local.generatedPath'] = generatedPath;
				}
				if (
					(!Array.isArray(existing.local.generatedWidths) ||
						existing.local.generatedWidths.length === 0) &&
					generatedWidths.length > 0
				) {
					updates['local.generatedWidths'] = generatedWidths;
				}
				if (Object.keys(updates).length > 0) {
					toUpdate.push({ filename: originalFilename, updates });
				}
			}
		}

		if (toSync.length === 0 && toUpdate.length === 0) {
			console.log(`✅ Gallery DB sync: ${registeredByName.size} items, no new images to sync`);
			return;
		}

		// Insert new items
		let inserted = 0;
		let errors = 0;
		for (const item of toSync) {
			try {
				await collection.insertOne(item);
				inserted++;
			} catch (err) {
				// Duplicate key error is fine - item already exists
				if (err.code === 11000) {
					// Already exists, skip
				} else {
					console.error(`  ✗ Failed to sync ${item.local.filename}: ${err.message}`);
					errors++;
				}
			}
		}

		let updated = 0;
		for (const entry of toUpdate) {
			const result = await collection.updateOne(
				{ kind: 'local', 'local.filename': entry.filename },
				{ $set: entry.updates }
			);
			if (result.modifiedCount > 0) {
				updated++;
			}
		}

		console.log(
			`✅ Gallery DB sync: ${inserted} new images synced, ${updated} updated${errors > 0 ? `, ${errors} errors` : ''}`
		);
		
	} catch (err) {
		console.error('⚠️  Gallery DB sync failed:', err.message);
		console.log('   (This is non-fatal - gallery will use file-based fallback)');
	} finally {
		await client.close();
	}
}

sync();
