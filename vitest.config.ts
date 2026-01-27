import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}'],
		globals: true,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'json', 'html'],
			exclude: [
				'node_modules/',
				'vitest.setup.ts',
				'src/**/*.d.ts',
				'src/lib/generated/**',
				'src/routes/**'
			]
		},
		alias: {
			$lib: path.resolve(__dirname, './src/lib')
		}
	},
	resolve: {
		alias: {
			$lib: path.resolve(__dirname, './src/lib')
		}
	}
});
