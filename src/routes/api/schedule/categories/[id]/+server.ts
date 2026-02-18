import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAdminAuth } from '$lib/server/auth';
import {
	getCategoryById,
	updateCategory,
	deleteCategory,
	validateCategoryInput
} from '$lib/server/categories';
import { apiBadRequest, apiNotFound, apiInternalError, apiInvalidJson, apiValidationFailed } from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;
		if (!id) return apiBadRequest('Category ID is required');
		const category = await getCategoryById(id);

		if (!category) {
			return apiNotFound('Category not found');
		}

		return json(category);
	} catch (error) {
		console.error('Error getting category:', error);
		return apiInternalError();
	}
};

export const PUT: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;

		let body: unknown;
		try {
			body = await event.request.json();
		} catch {
			return apiInvalidJson();
		}

		const validation = validateCategoryInput(body, { isUpdate: true });
		if (!validation.valid) {
			return apiValidationFailed(validation.errors);
		}

		const updateData: { name?: string; color?: string; order?: number } = {};
		if (validation.normalized!.name) updateData.name = validation.normalized!.name;
		if (validation.normalized!.color) updateData.color = validation.normalized!.color;
		if (validation.normalized!.order !== undefined) updateData.order = validation.normalized!.order;

		if (!id) return apiBadRequest('Category ID is required');
		const result = await updateCategory(id, updateData);

		if (!result.success) {
			return apiBadRequest(result.error || 'Update failed');
		}

		return json(result.category);
	} catch (error) {
		console.error('Error updating category:', error);
		return apiInternalError();
	}
};

export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const { id } = event.params;
		if (!id) return apiBadRequest('Category ID is required');
		const result = await deleteCategory(id);

		if (!result.success) {
			return apiBadRequest(result.error || 'Delete failed');
		}

		return json({ success: true });
	} catch (error) {
		console.error('Error deleting category:', error);
		return apiInternalError();
	}
};
