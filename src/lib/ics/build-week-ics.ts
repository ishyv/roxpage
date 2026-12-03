/**
 * ICS file generator for schedule weeks
 * Generates valid .ics files for calendar import (Google, Apple, Outlook)
 */

import { SITE_URL } from '$lib/seo/meta';

interface StreamSlot {
    title: string;
    time?: string;
    type?: string;
}

interface ScheduleDay {
    dow?: number;
    dayLabel: string;
    dateLabel?: string;
    slots: StreamSlot[];
}

export interface WeekScheduleData {
    weekStartISO: string;
    timezone: string;
    approxSpawnText?: string;
    days: ScheduleDay[];
}

/** Parse a timezone like "GMT+8" into offset minutes */
function parseTimezoneOffsetMinutes(tz: string): number {
    // Handle GMT+X, GMT-X, UTC+X, UTC-X formats
    const match = tz.match(/^(?:GMT|UTC)([+-])(\d{1,2})(?::(\d{2}))?$/i);
    if (match) {
        const sign = match[1] === '+' ? 1 : -1;
        const hours = parseInt(match[2], 10);
        const minutes = parseInt(match[3] || '0', 10);
        return sign * (hours * 60 + minutes);
    }
    // Default to GMT+8 if parsing fails
    return 8 * 60;
}

/** Parse time string like "9:00 PM-ish", "9PM", "21:00" into hours/minutes */
function parseTimeString(timeStr: string): { hours: number; minutes: number } | null {
    if (!timeStr) return null;

    const cleaned = timeStr.toLowerCase().replace(/[^0-9:apm]/g, '').trim();
    if (!cleaned) return null;

    // Handle 12-hour format: "9pm", "9:00pm", "9:30pm"
    const match12 = cleaned.match(/^(\d{1,2})(?::(\d{2}))?([ap]m)$/);
    if (match12) {
        let hours = parseInt(match12[1], 10);
        const minutes = parseInt(match12[2] || '0', 10);
        const isPM = match12[3] === 'pm';

        if (isPM && hours < 12) hours += 12;
        if (!isPM && hours === 12) hours = 0;

        return { hours, minutes };
    }

    // Handle 24-hour format: "21:00", "9:00"
    const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
        return {
            hours: parseInt(match24[1], 10),
            minutes: parseInt(match24[2], 10)
        };
    }

    // Handle bare number: "9" (assume PM for schedule times)
    const matchBare = cleaned.match(/^(\d{1,2})$/);
    if (matchBare) {
        const h = parseInt(matchBare[1], 10);
        // If ≤12, assume PM (typical for stream schedules)
        return { hours: h < 12 ? h + 12 : h, minutes: 0 };
    }

    return null;
}

/** Extract default time from approxSpawnText like "Mon / Wed / Thu · Around 9PM GMT+8" */
function extractDefaultTime(approxSpawnText: string): { hours: number; minutes: number } | null {
    if (!approxSpawnText) return null;

    // Look for time patterns like "9PM", "9:00 PM", "around 9PM"
    const timeMatch = approxSpawnText.match(/(?:around\s+)?(\d{1,2}(?::\d{2})?\s*[AaPp][Mm])/i);
    if (timeMatch) {
        return parseTimeString(timeMatch[1]);
    }

    return null;
}

/** Extract streaming days from approxSpawnText like "Mon / Wed / Thu" */
function extractStreamDays(approxSpawnText: string): Set<string> {
    if (!approxSpawnText) return new Set();

    const dayMap: Record<string, string[]> = {
        'mon': ['monday', 'mon'],
        'tue': ['tuesday', 'tue', 'tues'],
        'wed': ['wednesday', 'wed'],
        'thu': ['thursday', 'thu', 'thur', 'thurs'],
        'fri': ['friday', 'fri'],
        'sat': ['saturday', 'sat'],
        'sun': ['sunday', 'sun']
    };

    const normalized = approxSpawnText.toLowerCase();
    const matchedDays = new Set<string>();

    for (const [canonical, variants] of Object.entries(dayMap)) {
        if (variants.some(v => normalized.includes(v))) {
            matchedDays.add(canonical);
        }
    }

    return matchedDays;
}

/** Format date to ICS date-time format (UTC) */
function formatICSDateTime(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const h = String(date.getUTCHours()).padStart(2, '0');
    const min = String(date.getUTCMinutes()).padStart(2, '0');
    const s = String(date.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${h}${min}${s}Z`;
}

/** Format date to ICS date format */
function formatICSDate(date: Date): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}${m}${d}`;
}

/** Escape text for ICS (fold lines, escape special chars) */
function escapeICS(text: string): string {
    return text
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n');
}

/** Fold long lines per ICS spec (max 75 chars) */
function foldLine(line: string): string {
    const maxLen = 75;
    if (line.length <= maxLen) return line;

    const lines: string[] = [];
    let remaining = line;
    let isFirst = true;

    while (remaining.length > 0) {
        const chunkLen = isFirst ? maxLen : maxLen - 1; // Account for leading space on continuation
        const chunk = remaining.slice(0, chunkLen);
        remaining = remaining.slice(chunkLen);
        lines.push(isFirst ? chunk : ' ' + chunk);
        isFirst = false;
    }

    return lines.join('\r\n');
}

/** Generate a stable UID for an event */
function generateUID(weekStartISO: string, dow: number, slotIndex: number, domain: string): string {
    return `${weekStartISO}-d${dow}-s${slotIndex}@${domain}`;
}

const DEFAULT_DURATION_HOURS = 2;
const SITE_DOMAIN = new URL(SITE_URL).host;
// Keep the previous domain as the UID namespace so existing calendar entries still match.
const LEGACY_UID_DOMAIN = 'rox.hyvnt.dev';
const SCHEDULE_URL = new URL('/schedule', SITE_URL).href;

export interface ICSEvent {
    uid: string;
    summary: string;
    description: string;
    dtstart: Date;
    dtend: Date;
    url?: string;
}

export function buildEventsForWeek(data: WeekScheduleData): ICSEvent[] {
    const events: ICSEvent[] = [];
    const { weekStartISO, timezone, approxSpawnText = '', days } = data;

    // Parse week start date
    const [year, month, day] = weekStartISO.split('-').map(Number);
    if (!year || !month || !day) return events;

    const offsetMinutes = parseTimezoneOffsetMinutes(timezone);
    const defaultTime = extractDefaultTime(approxSpawnText);
    const defaultStreamDays = extractStreamDays(approxSpawnText);

    // Map day labels to short forms for default stream day matching
    const dayLabelToShort: Record<string, string> = {
        'monday': 'mon',
        'tuesday': 'tue',
        'wednesday': 'wed',
        'thursday': 'thu',
        'friday': 'fri',
        'saturday': 'sat',
        'sunday': 'sun'
    };

    for (const dayData of days) {
        const dow = dayData.dow ?? 0;
        const dayLabel = dayData.dayLabel.toLowerCase();
        const dayShort = dayLabelToShort[dayLabel] || dayLabel.slice(0, 3);

        for (let slotIdx = 0; slotIdx < dayData.slots.length; slotIdx++) {
            const slot = dayData.slots[slotIdx];

            // Skip OFF slots
            if (slot.type === 'off' || slot.title.toLowerCase().includes('off')) continue;

            // Skip TBD/empty slots
            const titleLower = slot.title.toLowerCase();
            if (titleLower === 'tbd' || titleLower === 'to be determined' || !slot.title.trim()) continue;

            // Parse time
            let eventTime = parseTimeString(slot.time || '');

            // Fallback to default time if this is a default stream day
            if (!eventTime && defaultTime && defaultStreamDays.has(dayShort)) {
                eventTime = defaultTime;
            }

            // Skip if still no time
            if (!eventTime) continue;

            // Calculate the date for this day of week
            const eventDate = new Date(Date.UTC(year, month - 1, day + dow));

            // Set time in schedule timezone, then convert to UTC
            // The offset is added because we want to go from local to UTC
            const localMinutes = eventTime.hours * 60 + eventTime.minutes;
            const utcMinutes = localMinutes - offsetMinutes;

            eventDate.setUTCHours(0, 0, 0, 0);
            eventDate.setUTCMinutes(utcMinutes);

            // Create end time (default 2 hours)
            const endDate = new Date(eventDate.getTime() + DEFAULT_DURATION_HOURS * 60 * 60 * 1000);

            // Build summary
            let summary = slot.title;
            if (slot.type && slot.type !== 'off') {
                summary += ` [${slot.type}]`;
            }

            const uid = generateUID(weekStartISO, dow, slotIdx, LEGACY_UID_DOMAIN);

            events.push({
                uid,
                summary,
                description: `Stream schedule from ${SITE_DOMAIN}\n\nTimes are approximate.\n\n${SCHEDULE_URL}`,
                dtstart: eventDate,
                dtend: endDate,
                url: SCHEDULE_URL
            });
        }
    }

    return events;
}

export function buildIcsForWeek(data: WeekScheduleData): string {
    const events = buildEventsForWeek(data);
    const now = new Date();
    const dtstamp = formatICSDateTime(now);

    const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        `PRODID:-//${SITE_DOMAIN}//Schedule//EN`,
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        `X-WR-CALNAME:Rox Stream Schedule`
    ];

    for (const event of events) {
        lines.push('BEGIN:VEVENT');
        lines.push(foldLine(`UID:${event.uid}`));
        lines.push(`DTSTAMP:${dtstamp}`);
        lines.push(`DTSTART:${formatICSDateTime(event.dtstart)}`);
        lines.push(`DTEND:${formatICSDateTime(event.dtend)}`);
        lines.push(foldLine(`SUMMARY:${escapeICS(event.summary)}`));
        lines.push(foldLine(`DESCRIPTION:${escapeICS(event.description)}`));
        if (event.url) {
            lines.push(foldLine(`URL:${event.url}`));
        }
        lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return lines.join('\r\n');
}

export function downloadIcs(data: WeekScheduleData): void {
    const icsContent = buildIcsForWeek(data);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const filename = `rox-schedule-${data.weekStartISO}.ics`;

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Revoke the URL after a short delay
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
