/**
 * SVG template builder for schedule OG image.
 * Renders the planner spread as a 1200×630 SVG string.
 */
import type { WeeklySchedule, ScheduleDay, StreamSlot } from '$lib/server/schedules-types';
import type { ScheduleCategory } from '$lib/server/categories-types';
import { getFontCSS } from './fonts';
import { brushStrokePath, washiTape, paperclip, sparkleDoodle, colorSwatches } from './accents';

import { SITE_URL } from '$lib/seo/meta';

const SITE_HOST = new URL(SITE_URL).host;
const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 40;
const CONTENT_W = WIDTH - MARGIN * 2;
const CONTENT_H = HEIGHT - MARGIN * 2;

// Layout
const SPINE_X = WIDTH / 2;
const SPINE_W = 20;
const LEFT_X = MARGIN;
const LEFT_W = SPINE_X - SPINE_W / 2 - MARGIN;
const RIGHT_X = SPINE_X + SPINE_W / 2;
const RIGHT_W = WIDTH - MARGIN - RIGHT_X;

// Colors
const PAPER_BG = '#fdfcfa';
const PAPER_WARM = '#faf8f5';
const RULE_BLUE = 'rgba(184, 212, 232, 0.3)';
const MARGIN_RED = 'rgba(240, 196, 196, 0.3)';
const INK = '#1f2937';
const INK_MUTED = '#6b7280';
const INK_FAINT = '#9ca3af';
const BORDER = '#e5e7eb';
const NOTE_BG = '#faf0c6';

const FALLBACK_COLORS = ['#E07B67', '#9B8BB8', '#6B9BD2', '#81C784', '#FFB74D'];

interface RenderOptions {
	schedule: WeeklySchedule | null;
	categories: ScheduleCategory[];
}

function escSvg(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function truncate(str: string, maxLen: number): string {
	if (str.length <= maxLen) return str;
	return str.slice(0, maxLen - 1) + '…';
}

/** Strip emoji and non-latin characters that can't render in embedded fonts */
function stripEmoji(str: string): string {
	// Remove emoji, symbols, and other non-renderable characters
	const cleaned = str.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}\u{FE00}-\u{FEFF}\u{E000}-\u{F8FF}]/gu, '').trim();
	return cleaned || 'Day off';
}

function getCategoryColor(type: string | undefined, catMap: Record<string, string>): string {
	if (!type) return INK_FAINT;
	return catMap[type] ?? INK_FAINT;
}

function getStrokeColors(categories: ScheduleCategory[]): string[] {
	const colors = categories
		.filter((c) => c.key !== 'off')
		.sort((a, b) => a.order - b.order)
		.map((c) => c.color)
		.slice(0, 5);
	return colors.length >= 2 ? colors : FALLBACK_COLORS;
}

function formatWeekLabel(weekStartISO: string): string {
	if (!weekStartISO) return 'Weekly Planner';
	const [y, m, d] = weekStartISO.split('-').map(Number);
	const start = new Date(Date.UTC(y, m - 1, d));
	const end = new Date(Date.UTC(y, m - 1, d + 6));
	const fmt = (dt: Date) =>
		dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
	return `${fmt(start)} — ${fmt(end)}`;
}

function renderRuledLines(x: number, y: number, w: number, h: number): string {
	const lines: string[] = [];
	const spacing = 28;
	for (let ly = y + spacing; ly < y + h; ly += spacing) {
		lines.push(
			`<line x1="${x}" y1="${ly}" x2="${x + w}" y2="${ly}" stroke="${RULE_BLUE}" stroke-width="0.8" />`
		);
	}
	return lines.join('\n');
}

function renderMarginLine(x: number, y: number, h: number): string {
	return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}" stroke="${MARGIN_RED}" stroke-width="0.8" />`;
}

function renderDayEntry(
	day: ScheduleDay,
	x: number,
	y: number,
	maxWidth: number,
	strokeColor: string,
	seedBase: number,
	catMap: Record<string, string>
): { svg: string; height: number } {
	const parts: string[] = [];
	let curY = y;

	const isOff = day.slots.every((s) => s.type === 'off');
	const textOpacity = isOff ? 0.45 : 1;

	// Day label
	parts.push(
		`<text x="${x}" y="${curY}" font-family="'ET Book', Georgia, serif" font-size="16" font-weight="700" fill="${INK}" opacity="${textOpacity}">${escSvg(day.dayLabel)}</text>`
	);

	// Date label
	if (day.dateLabel && day.dateLabel !== '—') {
		parts.push(
			`<text x="${x + 90}" y="${curY}" font-family="Inter, system-ui, sans-serif" font-size="10" fill="${INK_MUTED}" opacity="${textOpacity}">${escSvg(day.dateLabel)}</text>`
		);
	}

	// Brush stroke underline
	curY += 4;
	parts.push(
		brushStrokePath(x, curY, Math.min(maxWidth * 0.5, 100), strokeColor, seedBase, isOff ? 0.2 : 0.45)
	);
	curY += 10;

	// Slots — max 2 for OG image, then "+N more"
	const visibleSlots = day.slots.slice(0, 2);
	const overflow = day.slots.length - 2;

	for (const slot of visibleSlots) {
		if (slot.type === 'off') {
			const offText = stripEmoji(slot.title);
			parts.push(
				`<text x="${x + 8}" y="${curY}" font-family="Inter, system-ui, sans-serif" font-size="11" fill="${INK_FAINT}" font-style="italic" opacity="${textOpacity}">${escSvg(truncate(offText, 35))}</text>`
			);
			curY += 18;
		} else {
			// Color marker dot
			const color = getCategoryColor(slot.type, catMap);
			parts.push(`<circle cx="${x + 4}" cy="${curY - 3}" r="2.5" fill="${color}" opacity="0.7" />`);

			// Title
			const titleText = stripEmoji(slot.title);
			parts.push(
				`<text x="${x + 12}" y="${curY}" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="${INK}">${escSvg(truncate(titleText, 30))}</text>`
			);
			curY += 15;

			// Time pill
			if (slot.time) {
				parts.push(
					`<rect x="${x + 12}" y="${curY - 9}" width="${slot.time.length * 5.5 + 8}" height="13" rx="6" fill="${PAPER_WARM}" stroke="${BORDER}" stroke-width="0.5" />`
				);
				parts.push(
					`<text x="${x + 16}" y="${curY}" font-family="Inter, system-ui, sans-serif" font-size="8.5" font-weight="600" fill="${INK_MUTED}">${escSvg(slot.time)}</text>`
				);
				curY += 14;
			} else {
				curY += 4;
			}
		}
	}

	if (overflow > 0) {
		parts.push(
			`<text x="${x + 8}" y="${curY}" font-family="Inter, system-ui, sans-serif" font-size="9" fill="${INK_FAINT}">+${overflow} more</text>`
		);
		curY += 14;
	}

	return { svg: parts.join('\n'), height: curY - y };
}

export async function buildScheduleSVG(options: RenderOptions): Promise<string> {
	const { schedule, categories } = options;
	const fontCSS = await getFontCSS();

	const catMap: Record<string, string> = {};
	for (const cat of categories) {
		catMap[cat.key] = cat.color;
	}

	const strokeColors = getStrokeColors(categories);
	const days = schedule?.days ?? [];
	const leftDays = days.slice(0, 3);
	const rightDays = days.slice(3, 7);

	const weekLabel = schedule ? formatWeekLabel(schedule.weekStartISO) : 'Weekly Planner';
	const tz = schedule?.timezone ?? 'GMT+8';
	const spawnText = schedule?.approxSpawnText ?? '';

	// Build SVG
	const parts: string[] = [];

	// SVG header
	parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`);

	// Styles
	parts.push(`<style>${fontCSS}</style>`);

	// Definitions
	parts.push(`<defs>`);
	// Page shadow gradient for spine
	parts.push(`<linearGradient id="spine-shadow-l" x1="1" y1="0" x2="0" y2="0"><stop offset="0%" stop-color="rgba(0,0,0,0.05)"/><stop offset="100%" stop-color="rgba(0,0,0,0)"/></linearGradient>`);
	parts.push(`<linearGradient id="spine-shadow-r" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgba(0,0,0,0.05)"/><stop offset="100%" stop-color="rgba(0,0,0,0)"/></linearGradient>`);
	parts.push(`</defs>`);

	// Background
	parts.push(`<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER_BG}" />`);

	// Outer frame / shadow
	parts.push(`<rect x="${MARGIN - 2}" y="${MARGIN - 2}" width="${CONTENT_W + 4}" height="${CONTENT_H + 4}" rx="4" fill="none" stroke="${BORDER}" stroke-width="1" />`);

	// Paper fill
	parts.push(`<rect x="${MARGIN}" y="${MARGIN}" width="${CONTENT_W}" height="${CONTENT_H}" rx="3" fill="white" />`);

	// Ruled lines — left page
	parts.push(renderRuledLines(LEFT_X, MARGIN, LEFT_W, CONTENT_H));
	// Ruled lines — right page
	parts.push(renderRuledLines(RIGHT_X, MARGIN, RIGHT_W, CONTENT_H));

	// Margin lines
	parts.push(renderMarginLine(LEFT_X + 38, MARGIN, CONTENT_H));
	parts.push(renderMarginLine(RIGHT_X + 30, MARGIN, CONTENT_H));

	// Spine
	parts.push(`<rect x="${SPINE_X - SPINE_W / 2}" y="${MARGIN}" width="${SPINE_W}" height="${CONTENT_H}" fill="${PAPER_WARM}" />`);
	parts.push(`<line x1="${SPINE_X}" y1="${MARGIN}" x2="${SPINE_X}" y2="${MARGIN + CONTENT_H}" stroke="${BORDER}" stroke-width="0.5" opacity="0.6" />`);
	// Spine shadows
	parts.push(`<rect x="${SPINE_X - SPINE_W / 2 - 10}" y="${MARGIN}" width="10" height="${CONTENT_H}" fill="url(#spine-shadow-l)" />`);
	parts.push(`<rect x="${SPINE_X + SPINE_W / 2}" y="${MARGIN}" width="10" height="${CONTENT_H}" fill="url(#spine-shadow-r)" />`);

	// Header — title
	const headerY = MARGIN + 28;
	parts.push(
		`<text x="${LEFT_X + 10}" y="${headerY}" font-family="'ET Book', Georgia, serif" font-size="22" font-weight="700" fill="${INK}">Weekly Planner</text>`
	);

	// Title highlight
	parts.push(
		`<rect x="${LEFT_X + 8}" y="${headerY + 2}" width="155" height="6" rx="2" fill="#fff59d" opacity="0.35" />`
	);

	// Week label
	parts.push(
		`<text x="${LEFT_X + 10}" y="${headerY + 18}" font-family="Inter, system-ui, sans-serif" font-size="11" fill="${INK_MUTED}">${escSvg(weekLabel)}</text>`
	);

	// Spawn text on right side
	if (spawnText) {
		parts.push(
			`<text x="${WIDTH - MARGIN - 10}" y="${headerY}" font-family="Inter, system-ui, sans-serif" font-size="9" fill="${INK_FAINT}" text-anchor="end">${escSvg(truncate(spawnText, 50))}</text>`
		);
	}

	// Timezone badge
	parts.push(
		`<text x="${WIDTH - MARGIN - 10}" y="${headerY + 14}" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" fill="${INK_MUTED}" text-anchor="end">${escSvg(tz)}</text>`
	);

	// Accents — sparse
	parts.push(washiTape(LEFT_X + 5, MARGIN - 2));
	parts.push(sparkleDoodle(WIDTH - MARGIN - 22, MARGIN + CONTENT_H / 2));
	parts.push(colorSwatches(WIDTH - MARGIN - 45, MARGIN + CONTENT_H - 22, strokeColors));

	// Left page days (Mon-Wed)
	let leftY = headerY + 42;
	const daySpacing = (CONTENT_H - 90) / 3;

	for (let i = 0; i < leftDays.length; i++) {
		const day = leftDays[i];
		const { svg, height } = renderDayEntry(
			day,
			LEFT_X + 14,
			leftY,
			LEFT_W - 30,
			strokeColors[i % strokeColors.length],
			i * 31,
			catMap
		);
		parts.push(svg);
		leftY += Math.max(height + 12, daySpacing);
	}

	// Right page days (Thu-Sun)
	let rightY = headerY + 42;
	const rightDaySpacing = (CONTENT_H - 90) / 4;

	for (let i = 0; i < rightDays.length; i++) {
		const day = rightDays[i];
		const dayIndex = i + 3;
		const { svg, height } = renderDayEntry(
			day,
			RIGHT_X + 14,
			rightY,
			RIGHT_W - 30,
			strokeColors[dayIndex % strokeColors.length],
			dayIndex * 31,
			catMap
		);
		parts.push(svg);
		rightY += Math.max(height + 8, rightDaySpacing);
	}

	// Handwritten note
	parts.push(
		`<text x="${WIDTH - MARGIN - 14}" y="${MARGIN + CONTENT_H - 10}" font-family="'ET Book', Georgia, serif" font-size="10" font-style="italic" fill="${INK_MUTED}" text-anchor="end" opacity="0.5" transform="rotate(-2, ${WIDTH - MARGIN - 14}, ${MARGIN + CONTENT_H - 10})">* times approximate</text>`
	);

	// Branding
	parts.push(
		`<text x="${SPINE_X}" y="${HEIGHT - 12}" font-family="Inter, system-ui, sans-serif" font-size="8" fill="${INK_FAINT}" text-anchor="middle" opacity="0.4">${SITE_HOST}</text>`
	);

	parts.push(`</svg>`);

	return parts.join('\n');
}

/**
 * Build a fallback "no schedule" SVG for when no schedule data is available.
 */
export async function buildNoScheduleSVG(): Promise<string> {
	const fontCSS = await getFontCSS();

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
		<style>${fontCSS}</style>
		<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER_BG}" />
		<rect x="${MARGIN}" y="${MARGIN}" width="${CONTENT_W}" height="${CONTENT_H}" rx="4" fill="white" stroke="${BORDER}" stroke-width="1" />
		<text x="${WIDTH / 2}" y="${HEIGHT / 2 - 20}" font-family="'ET Book', Georgia, serif" font-size="28" font-weight="700" fill="${INK}" text-anchor="middle">Weekly Planner</text>
		<text x="${WIDTH / 2}" y="${HEIGHT / 2 + 15}" font-family="Inter, system-ui, sans-serif" font-size="14" fill="${INK_MUTED}" text-anchor="middle">No schedule published yet</text>
		<text x="${WIDTH / 2}" y="${HEIGHT / 2 + 35}" font-family="Inter, system-ui, sans-serif" font-size="11" fill="${INK_FAINT}" text-anchor="middle">Check back soon!</text>
		<text x="${WIDTH / 2}" y="${HEIGHT - 12}" font-family="Inter, system-ui, sans-serif" font-size="8" fill="${INK_FAINT}" text-anchor="middle" opacity="0.4">${SITE_HOST}</text>
	</svg>`;
}
