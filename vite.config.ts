import devtoolsJson from 'vite-plugin-devtools-json';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit(), devtoolsJson()],
	publicDir: 'static',
	server: {
		watch: {
			ignored: ['**/.vercel/**', '**/.output/**', '**/.netlify/**', '**/.wrangler/**']
		}
	}
});
