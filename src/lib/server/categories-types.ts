import type { ObjectId } from 'mongodb';

export interface ScheduleCategoryDoc {
	_id: ObjectId;
	key: string; // stable slug-like id, e.g. "chaos", "art"
	name: string; // display label, e.g. "Chaos"
	color: string; // CSS hex color, e.g. "#2B5CFF"
	order: number; // for UI ordering
	isSystem?: boolean; // default categories that can't be deleted
	createdAt: Date;
	updatedAt: Date;
}

export interface ScheduleCategory {
	id: string;
	key: string;
	name: string;
	color: string;
	order: number;
	isSystem?: boolean;
	createdAtISO: string;
	updatedAtISO: string;
}

export function toScheduleCategory(doc: ScheduleCategoryDoc): ScheduleCategory {
	return {
		id: doc._id.toHexString(),
		key: doc.key,
		name: doc.name,
		color: doc.color,
		order: doc.order,
		isSystem: doc.isSystem,
		createdAtISO: doc.createdAt.toISOString(),
		updatedAtISO: doc.updatedAt.toISOString()
	};
}

// Default categories matching existing StreamType values
export const DEFAULT_CATEGORIES: Omit<ScheduleCategoryDoc, '_id' | 'createdAt' | 'updatedAt'>[] = [
	{ key: 'classified', name: 'Bureau of Secrets', color: '#e57373', order: 10, isSystem: true },
	{ key: 'creative-chaos', name: 'Art & Arcana', color: '#ba68c8', order: 11, isSystem: true },
	{ key: 'chaos', name: 'Chaos', color: '#2B5CFF', order: 0, isSystem: true },
	{ key: 'art', name: 'Art', color: '#9B59B6', order: 1, isSystem: true },
	{ key: 'yap', name: 'Yap', color: '#27AE60', order: 2, isSystem: true },
	{ key: 'off', name: 'Off', color: '#95A5A6', order: 3, isSystem: true }
];
