import 'dotenv/config';

const BASE_URL = process.env.UPDATE_BASE_URL || 'http://localhost:5173';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

function usage() {
	console.log(`Create an announcement for debug/testing.

Usage:
  bun run scripts/create-announcement.mjs [options]

Options:
  --title "<text>"          Announcement title
  --body "<text>"           Announcement body
  --cta-label "<text>"      CTA button label (optional)
  --cta-url "<url>"         CTA URL (optional)
  --start "<iso>"           Start UTC ISO timestamp (default: now - 1 min)
  --end "<iso>"             End UTC ISO timestamp (default: now + 24 hours)
  --disabled                Create as disabled (default: enabled)
  --base-url "<url>"        API base URL (default: ${BASE_URL})
  --help                    Show this help

Examples:
  bun run scripts/create-announcement.mjs
  bun run scripts/create-announcement.mjs --title "Maintenance" --body "Short downtime."
  bun run scripts/create-announcement.mjs --cta-label "Read More" --cta-url "https://example.com"
`);
}

function getArg(flag) {
	const idx = process.argv.indexOf(flag);
	if (idx === -1) return undefined;
	return process.argv[idx + 1];
}

function hasFlag(flag) {
	return process.argv.includes(flag);
}

function buildPayload() {
	const now = Date.now();
	const defaultStart = new Date(now - 60_000).toISOString();
	const defaultEnd = new Date(now + 24 * 60 * 60 * 1000).toISOString();

	const title = getArg('--title') || `Debug Announcement ${new Date(now).toISOString()}`;
	const body = getArg('--body') || 'This is a debug/test announcement created by script.';
	const ctaLabel = getArg('--cta-label');
	const ctaUrl = getArg('--cta-url');
	const startUtc = getArg('--start') || defaultStart;
	const endUtc = getArg('--end') || defaultEnd;
	const enabled = !hasFlag('--disabled');

	const payload = {
		title,
		body,
		enabled,
		startUtc,
		endUtc
	};

	if (ctaLabel) payload.ctaLabel = ctaLabel;
	if (ctaUrl) payload.ctaUrl = ctaUrl;

	return payload;
}

async function main() {
	if (hasFlag('--help')) {
		usage();
		return;
	}

	if (!ADMIN_TOKEN) {
		console.error('Missing ADMIN_TOKEN in environment.');
		process.exit(1);
	}

	const baseUrl = getArg('--base-url') || BASE_URL;
	const payload = buildPayload();

	const res = await fetch(`${baseUrl}/api/admin/announcements`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${ADMIN_TOKEN}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(payload)
	});

	const body = await res.text();
	if (!res.ok) {
		console.error(`Create failed: ${res.status}`);
		console.error(body);
		process.exit(1);
	}

	console.log('Announcement created successfully.');
	console.log(body);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
