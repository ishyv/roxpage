import { MongoClient, ObjectId } from 'mongodb';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.DB_URI;
const DB_NAME = "RoxPageMonoDB";

if (!MONGODB_URI) {
    console.error('❌ DB_URI not found in environment variables');
    process.exit(1);
}

const SHOWCASE_DAYS = [
    {
        dow: 0,
        dayLabel: 'Monday',
        slots: [{ title: 'Monday Morning Meltdown (Ranked)', time: '10:00 AM', type: 'yap-ranked' }]
    },
    {
        dow: 1,
        dayLabel: 'Tuesday',
        slots: [{ title: 'Drawing my FBI Agent from memory', time: '2:00 PM', type: 'art' }]
    },
    {
        dow: 2,
        dayLabel: 'Wednesday',
        slots: [{ title: 'Gaming: Titles that only exist in my dreams', time: '6:00 PM', type: 'gaming' }]
    },
    {
        dow: 3,
        dayLabel: 'Thursday',
        slots: [{ title: 'Mandatory Grass Touching Procedure', type: 'off' }]
    },
    {
        dow: 4,
        dayLabel: 'Friday',
        slots: [{ title: 'Meowing at strangers in VR', time: '3:00 PM', type: 'meowing' }]
    },
    {
        dow: 5,
        dayLabel: 'Saturday',
        slots: [{ title: 'Brainrot Marathon: 10 hours of nothing', time: '8:00 PM', type: 'brainrot' }]
    },
    {
        dow: 6,
        dayLabel: 'Sunday',
        slots: [
            { title: 'Asking ChatGPT to write my lore', time: '12:00 PM', type: 'chaos' },
            { title: 'Late night horror therapy', time: '11:00 PM', type: 'horror' }
        ]
    }
];

const EXTRA_CATEGORIES = [
    { key: 'gaming', name: 'Gaming', color: '#1E90FF', order: 5 },
    { key: 'horror', name: 'Horror', color: '#8B0000', order: 6 },
    { key: 'collab', name: 'Collab', color: '#FF8C00', order: 7 }
];

async function updateShowcase() {
    const client = new MongoClient(MONGODB_URI);
    
    try {
        console.log('🔌 Connecting to MongoDB...');
        await client.connect();
        const db = client.db(DB_NAME);
        
        // Ensure extra categories exist
        console.log('Categories: Ensuring extra categories exist...');
        const catCol = db.collection('schedule_categories');
        for (const cat of EXTRA_CATEGORIES) {
            await catCol.updateOne(
                { key: cat.key },
                { 
                    $setOnInsert: { 
                        ...cat, 
                        createdAt: new Date(),
                        updatedAt: new Date()
                    } 
                },
                { upsert: true }
            );
        }

        const col = db.collection('weekly_schedules');

        // Find the latest published schedule
        console.log('🔍 Finding latest published schedule...');
        const latest = await col.findOne(
            { status: 'published' },
            { sort: { weekStartISO: -1 } }
        );

        if (!latest) {
            console.error('❌ No published schedule found to update.');
            // If no schedule found, maybe we should create one? 
            // The user asked to "update the current schedule", so let's try to find ANY schedule first.
            const anyResult = await col.findOne({}, { sort: { weekStartISO: -1 } });
            if (!anyResult) {
                console.error('❌ No schedules found at all. Please create one first or I can create a new one.');
                process.exit(1);
            }
            console.log(`⚠️ No published schedule found, but found a ${anyResult.status} one for ${anyResult.weekStartISO}. Updating that.`);
            await performUpdate(col, anyResult._id, anyResult.weekStartISO);
        } else {
            console.log(`✅ Found latest published schedule for ${latest.weekStartISO} (ID: ${latest._id})`);
            await performUpdate(col, latest._id, latest.weekStartISO);
        }

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await client.close();
        console.log('🔌 Connection closed.');
    }
}

async function performUpdate(col, id, weekStartISO) {
    // Generate date labels based on weekStartISO
    const start = new Date(weekStartISO + 'T00:00:00Z');
    const days = SHOWCASE_DAYS.map((day, i) => {
        const d = new Date(start);
        d.setUTCDate(start.getUTCDate() + i);
        const dateLabel = d.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
        return {
            ...day,
            dateLabel
        };
    });

    const update = {
        $set: {
            days,
            accuracyRate: 0.69,
            approxSpawnText: "Usually around mid-afternoon, unless the cat decides otherwise.",
            updatedAt: new Date(),
            timezone: "America/New_York"
        }
    };

    const result = await col.updateOne({ _id: id }, update);
    if (result.modifiedCount > 0) {
        console.log(`✨ Successfully updated schedule ${id} with showcase data!`);
    } else {
        console.log(`ℹ️ Schedule ${id} already has this data or update failed.`);
    }
}

updateShowcase();
