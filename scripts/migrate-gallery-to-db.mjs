#!/usr/bin/env node
/**
 * Migration script: Import existing gallery items from gallery.generated.ts into MongoDB
 * 
 * Usage:
 *   bun run scripts/migrate-gallery-to-db.mjs [--dry-run] [--force]
 * 
 * Options:
 *   --dry-run    Preview changes without writing to database
 *   --force      Skip confirmation prompts
 * 
 * This will:
 * 1. Read the generated gallery items
 * 2. Validate each item
 * 3. Insert them into MongoDB if they don't already exist
 * 4. Mark them as 'local' kind with published=true
 */

import { MongoClient, ServerApiVersion } from 'mongodb';
import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const DB_URI = process.env.DB_URI;
const DB_NAME = 'RoxPageMonoDB';
const COLLECTION_NAME = 'gallery_items';

// Parse command line arguments
const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const FORCE = args.includes('--force');

// Color codes for terminal output
const COLORS = {
	reset: '\x1b[0m',
	red: '\x1b[31m',
	green: '\x1b[32m',
	yellow: '\x1b[33m',
	blue: '\x1b[34m',
	magenta: '\x1b[35m',
	cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
	console.log(`${COLORS[color]}${message}${COLORS.reset}`);
}

function validateEnvironment() {
	const errors = [];

	if (!DB_URI) {
		errors.push('DB_URI environment variable is not set');
	}

	// Check if gallery.generated.ts exists
	const galleryPath = join(__dirname, '../src/lib/generated/gallery.generated.ts');
	if (!existsSync(galleryPath)) {
		errors.push(`Gallery generated file not found: ${galleryPath}`);
		errors.push('Run "bun run prebuild" first to generate gallery data');
	}

	if (errors.length > 0) {
		log('Environment validation failed:', 'red');
		errors.forEach(e => log(`  ✗ ${e}`, 'red'));
		process.exit(1);
	}
}

async function loadGalleryItems() {
	try {
		const { galleryItems } = await import('../src/lib/generated/gallery.generated.ts');
		
		if (!Array.isArray(galleryItems)) {
			throw new Error('galleryItems is not an array');
		}
		
		if (galleryItems.length === 0) {
			throw new Error('No gallery items found in generated file');
		}
		
		return galleryItems;
	} catch (err) {
		log(`Failed to load gallery items: ${err.message}`, 'red');
		process.exit(1);
	}
}

function sizeFromFilename(src) {
	const filename = src?.split('/').pop() || '';
	const lower = filename.toLowerCase();
	if (lower.startsWith('lg_')) return 'large';
	if (lower.startsWith('mdh_')) return 'medium-h';
	if (lower.startsWith('mdv_')) return 'medium-v';
	return 'small';
}

function extractFilename(src) {
	// Extract the generated filename (e.g., "lg_rox_eat-1024.webp")
	const generatedName = src?.split('/').pop() || '';
	// Remove the size suffix to get original filename (e.g., "lg_rox_eat.webp")
	// Generated files are named: {name}-{width}.{ext}
	return generatedName.replace(/-\d+\.(webp|avif|jpg|png)$/i, '.$1');
}

function validateGalleryItem(item, index) {
	const errors = [];
	
	if (!item || typeof item !== 'object') {
		errors.push(`Item ${index}: Not a valid object`);
		return { valid: false, errors };
	}
	
	if (!item.fallbackSrc) {
		errors.push(`Item ${index}: Missing fallbackSrc`);
	}
	
	if (!item.caption && !item.alt) {
		errors.push(`Item ${index}: Missing both caption and alt`);
	}
	
	const filename = extractFilename(item.fallbackSrc);
	if (!filename) {
		errors.push(`Item ${index}: Could not extract filename`);
	}
	
	return { valid: errors.length === 0, errors, filename };
}

async function confirmMigration(count) {
	if (FORCE || DRY_RUN) return true;
	
	log(`\nThis will migrate ${count} gallery items to MongoDB.`, 'yellow');
	log('Continue? (yes/no): ', 'yellow');
	
	const response = await new Promise(resolve => {
		process.stdin.once('data', data => {
			resolve(data.toString().trim().toLowerCase());
		});
	});
	
	return response === 'yes' || response === 'y';
}

async function migrate() {
	validateEnvironment();
	
	const galleryItems = await loadGalleryItems();
	log(`Loaded ${galleryItems.length} gallery items`, 'cyan');
	
	// Validate all items first
	const validationResults = galleryItems.map((item, i) => validateGalleryItem(item, i));
	const validItems = validationResults.filter(r => r.valid);
	const invalidItems = validationResults.filter(r => !r.valid);
	
	if (invalidItems.length > 0) {
		log(`\nValidation warnings (${invalidItems.length} items):`, 'yellow');
		invalidItems.forEach(r => {
			r.errors.forEach(e => log(`  ⚠ ${e}`, 'yellow'));
		});
	}
	
	log(`\nValid items: ${validItems.length}`, 'green');
	
	if (DRY_RUN) {
		log('\n=== DRY RUN MODE - No changes will be made ===', 'magenta');
		// Show what would be migrated
		galleryItems.slice(0, 5).forEach((item, i) => {
			const filename = extractFilename(item.fallbackSrc);
			log(`  ${i + 1}. ${filename}`, 'blue');
		});
		if (galleryItems.length > 5) {
			log(`  ... and ${galleryItems.length - 5} more`, 'blue');
		}
		process.exit(0);
	}
	
	const confirmed = await confirmMigration(galleryItems.length);
	if (!confirmed) {
		log('Migration cancelled', 'yellow');
		process.exit(0);
	}
	
	// Connect to database
	const client = new MongoClient(DB_URI, {
		serverApi: {
			version: ServerApiVersion.v1,
			strict: true,
			deprecationErrors: true
		},
		connectTimeoutMS: 10000,
		socketTimeoutMS: 10000
	});

	try {
		await client.connect();
		log('\nConnected to MongoDB', 'green');

		const db = client.db(DB_NAME);
		const collection = db.collection(COLLECTION_NAME);

		// Create indexes if they don't exist
		try {
			await collection.createIndex({ id: 1 }, { unique: true });
			await collection.createIndex({ published: 1, order: 1 });
			await collection.createIndex({ kind: 1 });
			await collection.createIndex({ 'local.filename': 1 }, { unique: true, sparse: true });
			log('Indexes ensured', 'green');
		} catch (err) {
			log(`Warning: Index creation had issues: ${err.message}`, 'yellow');
		}

		let inserted = 0;
		let skipped = 0;
		let errors = 0;
		const errorDetails = [];

		for (let i = 0; i < galleryItems.length; i++) {
			const item = galleryItems[i];
			const filename = extractFilename(item.fallbackSrc);
			
			// Check if already exists (by filename)
			let existing;
			try {
				existing = await collection.findOne({
					'local.filename': filename
				});
			} catch (err) {
				log(`  ✗ Error checking ${filename}: ${err.message}`, 'red');
				errors++;
				errorDetails.push({ filename, error: err.message });
				continue;
			}

			if (existing) {
				log(`  ⊘ ${filename} (already exists)`, 'yellow');
				skipped++;
				continue;
			}

			// Generate unique ID
			const id = Math.random().toString(36).substring(2, 15) + 
			           Math.random().toString(36).substring(2, 15);

			const doc = {
				id,
				kind: 'local',
				local: {
					filename,
					generated: true,
					generatedPath: item.fallbackSrc?.replace('/rox_page_assets/gallery/', '')
				},
				caption: item.caption || item.alt || filename,
				alt: item.alt || item.caption || filename,
				tags: [],
				size: item.size || sizeFromFilename(filename),
				published: true,
				order: i,
				createdAt: new Date(),
				updatedAt: new Date(),
				createdBy: 'migration'
			};

			try {
				await collection.insertOne(doc);
				log(`  ✓ ${filename}`, 'green');
				inserted++;
			} catch (err) {
				log(`  ✗ Error inserting ${filename}: ${err.message}`, 'red');
				errors++;
				errorDetails.push({ filename, error: err.message });
			}
		}

		log('\n=== Migration Complete ===', 'cyan');
		log(`Inserted: ${inserted}`, 'green');
		log(`Skipped: ${skipped}`, 'yellow');
		log(`Errors: ${errors}`, errors > 0 ? 'red' : 'green');
		log(`Total: ${galleryItems.length}`, 'cyan');
		
		if (errorDetails.length > 0) {
			log('\nError details:', 'red');
			errorDetails.forEach(({ filename, error }) => {
				log(`  ${filename}: ${error}`, 'red');
			});
		}
		
		if (errors > 0) {
			process.exit(1);
		}

	} catch (err) {
		log(`\nMigration failed: ${err.message}`, 'red');
		if (err.stack) {
			console.error(err.stack);
		}
		process.exit(1);
	} finally {
		await client.close();
		log('\nDatabase connection closed', 'cyan');
	}
}

migrate().catch(err => {
	log(`Unexpected error: ${err.message}`, 'red');
	process.exit(1);
});
