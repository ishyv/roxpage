/**
 * Script to publish a schedule
 * Usage: node scripts/publish-schedule.mjs <schedule-id>
 */
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '..', '.env') });

const DB_URI = process.env.DB_URI;

if (!DB_URI) {
	console.error('Error: DB_URI not found in environment variables');
	process.exit(1);
}

const SCHEDULE_ID = process.argv[2];

if (!SCHEDULE_ID) {
	console.error('Error: Please provide a schedule ID');
	console.error('Usage: node scripts/publish-schedule.mjs <schedule-id>');
	process.exit(1);
}

async function publishSchedule() {
	const client = new MongoClient(DB_URI);

	try {
		await client.connect();
		console.log('Connected to MongoDB');

		const db = client.db();
		const schedulesCol = db.collection('weekly_schedules');

		// Validate ID
		if (!ObjectId.isValid(SCHEDULE_ID)) {
			console.error('Error: Invalid schedule ID');
			process.exit(1);
		}

		const existing = await schedulesCol.findOne({ _id: new ObjectId(SCHEDULE_ID) });

		if (!existing) {
			console.error('Error: Schedule not found');
			process.exit(1);
		}

		if (existing.status === 'published') {
			console.log('Schedule is already published');
			return;
		}

		const now = new Date();

		// Unpublish all currently published schedules
		const unpublishResult = await schedulesCol.updateMany(
			{ status: 'published' },
			{
				$set: { status: 'draft', updatedAt: now },
				$unset: { publishedAt: '' }
			}
		);
		console.log(`Unpublished ${unpublishResult.modifiedCount} existing schedule(s)`);

		// Publish the target schedule
		await schedulesCol.updateOne(
			{ _id: new ObjectId(SCHEDULE_ID) },
			{
				$set: {
					status: 'published',
					publishedAt: now,
					updatedAt: now
				}
			}
		);

		console.log('Schedule published successfully!');
		console.log('Schedule ID:', SCHEDULE_ID);
		console.log('Week Start:', existing.weekStartISO);
		console.log('Published At:', now.toISOString());

	} catch (error) {
		console.error('Error:', error);
		process.exit(1);
	} finally {
		await client.close();
		console.log('Database connection closed');
	}
}

publishSchedule();
