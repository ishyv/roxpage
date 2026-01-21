import { ObjectId } from "mongodb";
import { getDb } from "./db";
import { 
    type ScheduleCategoryDoc, 
    type ScheduleCategory, 
    toScheduleCategory,
    DEFAULT_CATEGORIES 
} from "./categories-types";

const COLLECTION_NAME = "schedule_categories";

async function getCollection() {
    const db = await getDb();
    return db.collection<ScheduleCategoryDoc>(COLLECTION_NAME);
}

// ============ VALIDATION ============

const KEY_REGEX = /^[a-z0-9_-]{1,24}$/;
const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function slugify(str: string): string {
    return str
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24);
}

function normalizeHexColor(color: string): string | null {
    const match = color.match(HEX_COLOR_REGEX);
    if (!match) return null;
    
    let hex = match[1];
    if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    return '#' + hex.toUpperCase();
}

export interface CategoryValidation {
    valid: boolean;
    errors: string[];
    normalized?: {
        key: string;
        name: string;
        color: string;
        order: number;
    };
}

export function validateCategoryInput(
    input: unknown, 
    options: { requireKey?: boolean; isUpdate?: boolean } = {}
): CategoryValidation {
    const errors: string[] = [];
    
    if (typeof input !== 'object' || input === null) {
        return { valid: false, errors: ['Input must be an object'] };
    }
    
    const data = input as Record<string, unknown>;
    
    // Name validation
    let name: string | undefined;
    if (options.isUpdate && data.name === undefined) {
        // name is optional on update
    } else if (!options.isUpdate || data.name !== undefined) {
        if (typeof data.name !== 'string' || data.name.trim().length === 0) {
            errors.push('Name is required');
        } else if (data.name.trim().length > 32) {
            errors.push('Name must be 32 characters or less');
        } else {
            name = data.name.trim();
        }
    }
    
    // Key validation (only for create)
    let key: string | undefined;
    if (!options.isUpdate) {
        if (data.key !== undefined) {
            if (typeof data.key !== 'string' || !KEY_REGEX.test(data.key)) {
                errors.push('Key must be 1-24 lowercase alphanumeric characters, dashes, or underscores');
            } else {
                key = data.key;
            }
        } else if (name) {
            key = slugify(name);
            if (!key || !KEY_REGEX.test(key)) {
                errors.push('Could not generate valid key from name');
            }
        }
    }
    
    // Color validation
    let color: string | undefined;
    if (options.isUpdate && data.color === undefined) {
        // color is optional on update
    } else if (!options.isUpdate || data.color !== undefined) {
        if (typeof data.color !== 'string') {
            errors.push('Color is required');
        } else {
            const normalized = normalizeHexColor(data.color);
            if (!normalized) {
                errors.push('Color must be a valid hex color (#RGB or #RRGGBB)');
            } else {
                color = normalized;
            }
        }
    }
    
    // Order validation
    let order = 0;
    if (data.order !== undefined) {
        if (typeof data.order !== 'number' || !Number.isInteger(data.order) || data.order < 0) {
            errors.push('Order must be a non-negative integer');
        } else {
            order = data.order;
        }
    }
    
    if (errors.length > 0) {
        return { valid: false, errors };
    }
    
    return {
        valid: true,
        errors: [],
        normalized: {
            key: key || '',
            name: name || '',
            color: color || '',
            order,
        },
    };
}

// ============ CRUD OPERATIONS ============

export async function listCategories(): Promise<ScheduleCategory[]> {
    const col = await getCollection();
    const docs = await col.find({}).sort({ order: 1, name: 1 }).toArray();
    return docs.map(toScheduleCategory);
}

export async function getCategoryById(id: string): Promise<ScheduleCategory | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const doc = await col.findOne({ _id: new ObjectId(id) });
    return doc ? toScheduleCategory(doc) : null;
}

export async function getCategoryByKey(key: string): Promise<ScheduleCategory | null> {
    const col = await getCollection();
    const doc = await col.findOne({ key });
    return doc ? toScheduleCategory(doc) : null;
}

export interface CreateCategoryResult {
    success: boolean;
    category?: ScheduleCategory;
    error?: string;
}

export async function createCategory(
    data: { key: string; name: string; color: string; order: number }
): Promise<CreateCategoryResult> {
    const col = await getCollection();
    
    // Check key uniqueness
    const existing = await col.findOne({ key: data.key });
    if (existing) {
        return { success: false, error: `Category with key "${data.key}" already exists` };
    }
    
    const now = new Date();
    const doc: Omit<ScheduleCategoryDoc, '_id'> = {
        key: data.key,
        name: data.name,
        color: data.color,
        order: data.order,
        createdAt: now,
        updatedAt: now,
    };
    
    const result = await col.insertOne(doc as ScheduleCategoryDoc);
    const inserted = await col.findOne({ _id: result.insertedId });
    
    if (!inserted) {
        return { success: false, error: 'Failed to create category' };
    }
    
    return { success: true, category: toScheduleCategory(inserted) };
}

export interface UpdateCategoryResult {
    success: boolean;
    category?: ScheduleCategory;
    error?: string;
}

export async function updateCategory(
    id: string,
    data: { name?: string; color?: string; order?: number }
): Promise<UpdateCategoryResult> {
    if (!ObjectId.isValid(id)) {
        return { success: false, error: 'Invalid category ID' };
    }
    
    const col = await getCollection();
    const existing = await col.findOne({ _id: new ObjectId(id) });
    
    if (!existing) {
        return { success: false, error: 'Category not found' };
    }
    
    const updateFields: Partial<ScheduleCategoryDoc> = {
        updatedAt: new Date(),
    };
    
    if (data.name !== undefined) updateFields.name = data.name;
    if (data.color !== undefined) updateFields.color = data.color;
    if (data.order !== undefined) updateFields.order = data.order;
    
    await col.updateOne(
        { _id: new ObjectId(id) },
        { $set: updateFields }
    );
    
    const updated = await col.findOne({ _id: new ObjectId(id) });
    return { success: true, category: toScheduleCategory(updated!) };
}

export interface DeleteCategoryResult {
    success: boolean;
    error?: string;
    usageCount?: number;
}

export async function deleteCategory(id: string): Promise<DeleteCategoryResult> {
    if (!ObjectId.isValid(id)) {
        return { success: false, error: 'Invalid category ID' };
    }
    
    const col = await getCollection();
    const category = await col.findOne({ _id: new ObjectId(id) });
    
    if (!category) {
        return { success: false, error: 'Category not found' };
    }
    
    if (category.isSystem) {
        return { success: false, error: 'Cannot delete system category' };
    }
    
    // Check if category is in use by any schedule
    const usageCount = await getCategoryUsageCount(category.key);
    if (usageCount > 0) {
        return { 
            success: false, 
            error: `Category is used by ${usageCount} slot(s). Reassign them first.`,
            usageCount,
        };
    }
    
    await col.deleteOne({ _id: new ObjectId(id) });
    return { success: true };
}

export async function getCategoryUsageCount(key: string): Promise<number> {
    const db = await getDb();
    const schedulesCol = db.collection("weekly_schedules");
    
    // Count schedules that have any slot with this type
    const schedules = await schedulesCol.find({
        "days.slots.type": key
    }).toArray();
    
    // Count total slots using this category
    let count = 0;
    for (const schedule of schedules) {
        for (const day of (schedule.days || [])) {
            for (const slot of (day.slots || [])) {
                if (slot.type === key) count++;
            }
        }
    }
    
    return count;
}

// ============ INITIALIZATION ============

export async function ensureDefaultCategories(): Promise<void> {
    const col = await getCollection();
    
    // Create unique index on key
    await col.createIndex({ key: 1 }, { unique: true });
    await col.createIndex({ order: 1 });
    
    const now = new Date();
    
    for (const cat of DEFAULT_CATEGORIES) {
        const existing = await col.findOne({ key: cat.key });
        if (!existing) {
            await col.insertOne({
                ...cat,
                createdAt: now,
                updatedAt: now,
            } as ScheduleCategoryDoc);
        }
    }
}

// ============ CATEGORY MAP FOR SCHEDULE RENDERING ============

export async function getCategoryColorMap(): Promise<Record<string, string>> {
    const categories = await listCategories();
    const map: Record<string, string> = {};
    for (const cat of categories) {
        map[cat.key] = cat.color;
    }
    // Fallback for unknown types
    if (!map['off']) {
        map['off'] = '#95A5A6';
    }
    return map;
}
