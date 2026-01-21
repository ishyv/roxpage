import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const API_BASE = 'http://localhost:5173/api';

if (!ADMIN_TOKEN) {
    console.error('❌ ADMIN_TOKEN not found in environment variables');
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

async function updateViaApi() {
    try {
        // First ensure categories exist via DB if we can, 
        // but this script is API focused. 
        // If the API allows category creation we could use it, 
        // but for now we'll assume the categories are there or will be handled by the other script.

        console.log('🔍 Fetching latest schedule...');
        const latestRes = await fetch(`${API_BASE}/schedule/latest`);
        
        if (!latestRes.ok) {
            throw new Error(`Failed to fetch latest schedule: ${latestRes.statusText}`);
        }
        
        const latest = await latestRes.json();
        const id = latest.id;
        const weekStartISO = latest.weekStartISO;
        console.log(`✅ Found latest schedule for ${weekStartISO} (ID: ${id})`);

        // Generate date labels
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

        const payload = {
            ...latest,
            days,
            accuracyRate: 0.69,
            approxSpawnText: "Usually around mid-afternoon, unless the cat decides otherwise.",
            timezone: "America/New_York",
            status: "published"
        };

        console.log(`🚀 Sending update to ${API_BASE}/schedule/week/${id}?allowPublished=1 ...`);
        const updateRes = await fetch(`${API_BASE}/schedule/week/${id}?allowPublished=1`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ADMIN_TOKEN}`
            },
            body: JSON.stringify(payload)
        });

        if (!updateRes.ok) {
            const errorData = await updateRes.json();
            throw new Error(`Update failed: ${JSON.stringify(errorData)}`);
        }

        console.log('✨ Successfully updated schedule via API!');
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

updateViaApi();
