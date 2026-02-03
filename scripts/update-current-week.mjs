import 'dotenv/config';

const BASE_URL = process.env.UPDATE_BASE_URL || 'http://localhost:5173';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

if (!ADMIN_TOKEN) {
	console.error('Missing ADMIN_TOKEN in environment.');
	process.exit(1);
}

// ==== Edit these fields ====
const UPDATE = {
	// Optional overrides: comment out to keep current values
	// weekStartISO: '2026-02-03',
	// timezone: 'America/New_York',
	// accuracyRate: 0.75,
	// approxSpawnText: 'Targeted spawn windows; times are flexible.',

	// Days array (0=Monday ... 6=Sunday). Customize freely.
	days: [
		{ dow: 0, dayLabel: 'Monday', slots: [{ title: 'I WANNA YAP', type: 'yap' }] },
		{ dow: 1, dayLabel: 'Tuesday', slots: [{ title: '🎨', type: 'art' }] },
		{ dow: 2, dayLabel: 'Wednesday', slots: [{ title: 'Demo Games?', type: 'chaos' }] },
		{ dow: 3, dayLabel: 'Thursday', slots: [{ title: "I DON'T KNOW", type: 'classified' }] },
		{ dow: 4, dayLabel: 'Friday', slots: [{ title: '💬', type: 'yap' }] },
		{ dow: 5, dayLabel: 'Saturday', slots: [{ title: '💤', type: 'off' }] },
		{ dow: 6, dayLabel: 'Sunday', slots: [{ title: '💤', type: 'off' }] }
	]
};

async function main() {
	const latestRes = await fetch(`${BASE_URL}/api/schedule/latest`, {
		headers: { Authorization: `Bearer ${ADMIN_TOKEN}` }
	});

	if (!latestRes.ok) {
		const text = await latestRes.text();
		throw new Error(`Failed to fetch latest schedule: ${latestRes.status} ${text}`);
	}

	const latest = await latestRes.json();

	const payload = {
		weekStartISO: UPDATE.weekStartISO ?? latest.weekStartISO,
		timezone: UPDATE.timezone ?? latest.timezone,
		accuracyRate: UPDATE.accuracyRate ?? latest.accuracyRate,
		approxSpawnText: UPDATE.approxSpawnText ?? latest.approxSpawnText,
		days: UPDATE.days ?? latest.days
	};

	const updateRes = await fetch(
		`${BASE_URL}/api/schedule/week/${encodeURIComponent(latest.id)}?allowPublished=1`,
		{
			method: 'PUT',
			headers: {
				Authorization: `Bearer ${ADMIN_TOKEN}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(payload)
		}
	);

	const updateBody = await updateRes.text();
	if (!updateRes.ok) {
		throw new Error(`Update failed: ${updateRes.status} ${updateBody}`);
	}

	console.log('Updated schedule:', updateBody);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
