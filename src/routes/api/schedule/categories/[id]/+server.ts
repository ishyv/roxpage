import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAdminAuth } from '$lib/server/auth';
import { 
    getCategoryById, 
    updateCategory, 
    deleteCategory,
    validateCategoryInput 
} from '$lib/server/categories';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const category = await getCategoryById(id!);
        
        if (!category) {
            return json({ error: 'Category not found' }, { status: 404 });
        }

        return json(category);
    } catch (error) {
        console.error('Error getting category:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const PUT: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const body = await event.request.json();
        
        const validation = validateCategoryInput(body, { isUpdate: true });
        if (!validation.valid) {
            return json({ error: 'Validation failed', details: validation.errors }, { status: 400 });
        }

        const updateData: { name?: string; color?: string; order?: number } = {};
        if (validation.normalized!.name) updateData.name = validation.normalized!.name;
        if (validation.normalized!.color) updateData.color = validation.normalized!.color;
        if (body.order !== undefined) updateData.order = validation.normalized!.order;

        const result = await updateCategory(id!, updateData);
        
        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json(result.category);
    } catch (error) {
        console.error('Error updating category:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const DELETE: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const result = await deleteCategory(id!);
        
        if (!result.success) {
            return json({ 
                error: result.error,
                usageCount: result.usageCount 
            }, { status: 400 });
        }

        return json({ success: true });
    } catch (error) {
        console.error('Error deleting category:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
