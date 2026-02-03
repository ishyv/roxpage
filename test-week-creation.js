// Test script to verify week auto-creation logic
// Run in browser console on admin schedule page

const now = new Date('2026-02-02T18:11:29-05:00');
const timezone = 'America/New_York';

console.log('Current time:', now.toISOString());
console.log('Timezone:', timezone);

// Simulate getMondayOfWeek
const formatter = new Intl.DateTimeFormat('en-CA', {
	timeZone: timezone,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	weekday: 'short'
});

const parts = formatter.formatToParts(now);
const year = parts.find((p) => p.type === 'year')?.value;
const month = parts.find((p) => p.type === 'month')?.value;
const day = parts.find((p) => p.type === 'day')?.value;
const weekday = parts.find((p) => p.type === 'weekday')?.value;

console.log('Formatted date parts:', { year, month, day, weekday });

// Get offset from Monday
const weekdayOffsets = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const offset = weekdayOffsets[weekday] ?? 0;

console.log('Offset from Monday:', offset);

// Calculate Monday of current week
const localDate = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
localDate.setUTCDate(localDate.getUTCDate() - offset);
const currentMonday = localDate.toISOString().slice(0, 10);

console.log('Current Monday:', currentMonday);

// Calculate target week (current + 1 week ahead)
const targetDate = new Date(localDate);
targetDate.setUTCDate(targetDate.getUTCDate() + 7);
const targetWeekISO = targetDate.toISOString().slice(0, 10);

console.log('Target week (current + 1):', targetWeekISO);

// Simulate latest week
const latestWeekStartISO = '2026-01-26';
console.log('Latest existing week:', latestWeekStartISO);

// Calculate weeks to create
const startDate = new Date(
	Date.UTC(
		parseInt(latestWeekStartISO.substring(0, 4)),
		parseInt(latestWeekStartISO.substring(5, 7)) - 1,
		parseInt(latestWeekStartISO.substring(8, 10))
	)
);
startDate.setUTCDate(startDate.getUTCDate() + 7); // Week after latest
const startISO = startDate.toISOString().slice(0, 10);

console.log('Start creating from:', startISO);

// Generate range
const weeksToCreate = [];
let current = startISO;
while (current <= targetWeekISO) {
	weeksToCreate.push(current);
	const d = new Date(
		Date.UTC(
			parseInt(current.substring(0, 4)),
			parseInt(current.substring(5, 7)) - 1,
			parseInt(current.substring(8, 10))
		)
	);
	d.setUTCDate(d.getUTCDate() + 7);
	current = d.toISOString().slice(0, 10);
}

console.log('Weeks to create:', weeksToCreate);
console.log('Expected: ["2026-02-02", "2026-02-09"]');
