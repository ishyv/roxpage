/**
 * Migration script to remove any existing schedule weeks that don't start on Monday.
 * This ensures data consistency with the new Monday-only validation.
 * 
 * Run with: node scripts/cleanup-non-monday-weeks.mjs
 */

import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.DB_URI;

if (!MONGODB_URI) {
    console.error('❌ DB_URI not found in environment variables');
    console.error('   Make sure you have a .env file with DB_URI set');
    process.exit(1);
}

/**
 * Check if a YYYY-MM-DD date string is a Monday (UTC-safe).
 */
function isMondayUTC(isoString) {
    const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    return date.getUTCDay() === 1; // 1 = Monday
}

/**
 * Get day name from UTC day number
 */
function getDayName(dayNum) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNum];
}

async function cleanupNonMondayWeeks() {
    const client = new MongoClient(MONGODB_URI);
    
    try {
        console.log('🔌 Connecting to MongoDB...');
        await client.connect();
        console.log('✅ Connected to MongoDB\n');
        
        const db = client.db();
        const collection = db.collection('weekly_schedules');
        
        // Find all weeks
        const allWeeks = await collection.find({}).toArray();
        console.log(`📊 Found ${allWeeks.length} total schedule weeks\n`);
        
        if (allWeeks.length === 0) {
            console.log('✅ No weeks found. Nothing to clean up.');
            return;
        }
        
        // Identify non-Monday weeks
        const nonMondayWeeks = [];
        
        for (const week of allWeeks) {
            const weekStartISO = week.weekStartISO;
            
            if (!weekStartISO || typeof weekStartISO !== 'string') {
                console.log(`⚠️  Week ${week._id} has invalid weekStartISO: ${weekStartISO}`);
                nonMondayWeeks.push({
                    _id: week._id,
                    weekStartISO,
                    status: week.status,
                    reason: 'Invalid format'
                });
                continue;
            }
            
            if (!isMondayUTC(weekStartISO)) {
                const match = weekStartISO.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                let dayName = 'Unknown';
                if (match) {
                    const [, year, month, day] = match;
                    const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
                    dayName = getDayName(date.getUTCDay());
                }
                
                console.log(`❌ Week ${week._id}: ${weekStartISO} is a ${dayName} (status: ${week.status})`);
                nonMondayWeeks.push({
                    _id: week._id,
                    weekStartISO,
                    status: week.status,
                    dayName
                });
            }
        }
        
        if (nonMondayWeeks.length === 0) {
            console.log('\n✅ All weeks start on Monday. No cleanup needed!');
            return;
        }
        
        console.log(`\n⚠️  Found ${nonMondayWeeks.length} week(s) that don't start on Monday:\n`);
        
        for (const week of nonMondayWeeks) {
            console.log(`   - ID: ${week._id}`);
            console.log(`     Date: ${week.weekStartISO} (${week.dayName || week.reason})`);
            console.log(`     Status: ${week.status}`);
            console.log('');
        }
        
        // Check if any are published
        const publishedNonMonday = nonMondayWeeks.filter(w => w.status === 'published');
        
        if (publishedNonMonday.length > 0) {
            console.log(`⚠️  WARNING: ${publishedNonMonday.length} published week(s) will be deleted!`);
            console.log('   This will affect the live site.\n');
        }
        
        // Prompt for confirmation (in a real scenario, you'd use readline or similar)
        console.log('🗑️  Deleting non-Monday weeks...\n');
        
        const idsToDelete = nonMondayWeeks.map(w => w._id);
        const result = await collection.deleteMany({ _id: { $in: idsToDelete } });
        
        console.log(`✅ Deleted ${result.deletedCount} week(s)\n`);
        
        // Verify
        const remainingWeeks = await collection.find({}).toArray();
        const stillInvalid = remainingWeeks.filter(w => !isMondayUTC(w.weekStartISO));
        
        if (stillInvalid.length > 0) {
            console.log(`⚠️  Warning: ${stillInvalid.length} invalid week(s) still remain`);
        } else {
            console.log('✅ All remaining weeks start on Monday');
        }
        
        console.log(`\n📊 Final count: ${remainingWeeks.length} week(s) in database`);
        
    } catch (error) {
        console.error('❌ Error during cleanup:', error);
        process.exit(1);
    } finally {
        await client.close();
        console.log('\n🔌 Disconnected from MongoDB');
    }
}

// Run the cleanup
cleanupNonMondayWeeks()
    .then(() => {
        console.log('\n✅ Cleanup complete!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('❌ Fatal error:', error);
        process.exit(1);
    });
