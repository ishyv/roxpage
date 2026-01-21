import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAdminAuth } from '$lib/server/auth';
import { 
    listCategories, 
    createCategory, 
    validateCategoryInput,
    ensureDefaultCategories 
} from '$lib/server/categories';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        // Ensure defaults exist on first request
        await ensureDefaultCategories();
        
        const categories = await listCategories();
        return json(categories);
    } catch (error) {
        console.error('Error listing categories:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const body = await event.request.json();
        
        const validation = validateCategoryInput(body, { requireKey: false });
        if (!validation.valid) {
            return json({ error: 'Validation failed', details: validation.errors }, { status: 400 });
        }

        const result = await createCategory(validation.normalized!);
        
        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json(result.category, { status: 201 });
    } catch (error) {
        console.error('Error creating category:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
