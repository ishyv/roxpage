import { json } from '@sveltejs/kit';
import { getDb } from '$lib/server/db';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';

/**
 * GET /api/admin/gallery/health
 * Health check endpoint for gallery system
 * Returns status of database connection, indexes, and item counts
 */
export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const startTime = Date.now();
	const checks: Record<string, { status: 'ok' | 'error' | 'warning'; message?: string; details?: unknown }> = {};
	
	try {
		// Check database connection
		try {
			const db = await getDb();
			await db.command({ ping: 1 });
			checks.database = { status: 'ok', message: 'Connected' };
		} catch (error) {
			checks.database = { 
				status: 'error', 
				message: error instanceof Error ? error.message : 'Connection failed' 
			};
			return json({
				status: 'unhealthy',
				checks,
				responseTime: Date.now() - startTime
			}, { status: 503 });
		}

		const db = await getDb();
		const collection = db.collection('gallery_items');

		// Check indexes
		try {
			const indexes = await collection.indexes();
			const requiredIndexes = ['id', 'published_1_order_1', 'kind_1'];
			const missingIndexes = requiredIndexes.filter(req => 
				!indexes.some(idx => idx.key && Object.keys(idx.key).includes(req.replace('_1', '')))
			);
			
			if (missingIndexes.length === 0) {
				checks.indexes = { status: 'ok', message: `${indexes.length} indexes present` };
			} else {
				checks.indexes = { 
					status: 'warning', 
					message: `Missing indexes: ${missingIndexes.join(', ')}` 
				};
			}
		} catch (error) {
			checks.indexes = { 
				status: 'error', 
				message: error instanceof Error ? error.message : 'Failed to check indexes' 
			};
		}

		// Check item counts
		try {
			const total = await collection.countDocuments();
			const published = await collection.countDocuments({ published: true });
			const local = await collection.countDocuments({ kind: 'local' });
			const remote = await collection.countDocuments({ kind: 'remote' });
			
			checks.items = { 
				status: 'ok', 
				message: `${total} total (${published} published, ${local} local, ${remote} remote)` 
			};
		} catch (error) {
			checks.items = { 
				status: 'error', 
				message: error instanceof Error ? error.message : 'Failed to count items' 
			};
		}

		// Determine overall status
		const hasErrors = Object.values(checks).some(c => c.status === 'error');
		const hasWarnings = Object.values(checks).some(c => c.status === 'warning');
		const overallStatus = hasErrors ? 'unhealthy' : hasWarnings ? 'degraded' : 'healthy';

		const response = {
			status: overallStatus,
			checks,
			responseTime: Date.now() - startTime
		};

		const statusCode = hasErrors ? 503 : hasWarnings ? 200 : 200;
		return json(response, { status: statusCode });

	} catch (error) {
		console.error('Health check failed:', error);
		
		return json({
			status: 'unhealthy',
			checks: {
				database: { status: 'error', message: 'Health check failed' }
			},
			error: error instanceof Error ? error.message : 'Unknown error',
			responseTime: Date.now() - startTime
		}, { status: 503 });
	}
};

/**
 * POST /api/admin/gallery/health
 * Validates gallery configuration and tests URL fetching
 */
export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const startTime = Date.now();
	
	try {
		const { testUrl } = await event.request.json().catch(() => ({}));
		
		// If test URL provided, validate it
		if (testUrl) {
			const { validateImageUrl } = await import('$lib/server/gallery');
			const result = await validateImageUrl(testUrl);
			
			return json({
				status: result.valid ? 'ok' : 'invalid',
				url: testUrl,
				result,
				responseTime: Date.now() - startTime
			}, { status: result.valid ? 200 : 400 });
		}
		
		// Otherwise run a basic connectivity test
		const db = await getDb();
		await db.command({ ping: 1 });
		
		return json({
			status: 'ok',
			message: 'Gallery system operational',
			responseTime: Date.now() - startTime
		});
		
	} catch (error) {
		return json({
			status: 'error',
			message: error instanceof Error ? error.message : 'Health check failed',
			responseTime: Date.now() - startTime
		}, { status: 500 });
	}
};
