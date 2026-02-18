import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAdminAuth } from '$lib/server/auth';
import {
	listCategories,
	createCategory,
	validateCategoryInput,
	ensureDefaultCategories
} from '$lib/server/categories';
import { apiBadRequest, apiInternalError, apiInvalidJson, apiValidationFailed } from '$lib/server/api-response';

/** Guard so we only seed defaults once per server lifetime. */
let defaultsEnsured = false;

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		if (!defaultsEnsured) {
			await ensureDefaultCategories();
			defaultsEnsured = true;
		}

		const categories = await listCategories();
		return json(categories);
	} catch (error) {
		console.error('Error listing categories:', error);
		return apiInternalError();
	}
};

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		let body: unknown;
		try {
			body = await event.request.json();
		} catch {
			return apiInvalidJson();
		}

		const validation = validateCategoryInput(body, { requireKey: false });
		if (!validation.valid) {
			return apiValidationFailed(validation.errors);
		}

		const result = await createCategory(validation.normalized!);

		if (!result.success) {
			return apiBadRequest(result.error || 'Failed to create category');
		}

		return json(result.category, { status: 201 });
	} catch (error) {
		console.error('Error creating category:', error);
		return apiInternalError();
	}
};
