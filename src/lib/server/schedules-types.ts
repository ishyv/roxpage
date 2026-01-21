import type { ObjectId } from "mongodb";


export type StreamType = "chaos" | "art" | "yap" | "off";

export interface StreamSlot {
    title: string;
    time?: string; // opcional
    type: StreamType;
}

export interface ScheduleDay {
    dow: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Mon ... 6=Sun
    dayLabel: string;
    dateLabel?: string; // "—" o "Jan 19"
    slots: StreamSlot[];
}

export interface WeeklySchedule {
    id: string;              // string (ObjectId serializado) para frontend
    weekStartISO: string;    // "YYYY-MM-DD"
    timezone: string;        // "GMT+8" o "America/New_York"
    accuracyRate?: number;   // 0..1
    approxSpawnText?: string;

    days: ScheduleDay[];     // SIEMPRE 7
    status: "draft" | "published";

    createdAtISO: string;
    updatedAtISO: string;
    publishedAtISO?: string;
}



export interface WeeklyScheduleDoc {
    _id: ObjectId;

    weekStartISO: string;
    timezone: string;
    accuracyRate?: number;
    approxSpawnText?: string;

    days: ScheduleDay[]; // los mismos tipos
    status: "draft" | "published";

    createdAt: Date;
    updatedAt: Date;
    publishedAt?: Date;
}


export function toWeeklySchedule(doc: WeeklyScheduleDoc): WeeklySchedule {
    return {
        id: doc._id.toHexString(),
        weekStartISO: doc.weekStartISO,
        timezone: doc.timezone,
        accuracyRate: doc.accuracyRate,
        approxSpawnText: doc.approxSpawnText,
        days: doc.days,
        status: doc.status,
        createdAtISO: doc.createdAt.toISOString(),
        updatedAtISO: doc.updatedAt.toISOString(),
        publishedAtISO: doc.publishedAt?.toISOString(),
    };
}
