/**
 * Font loading for OG image SVG generation.
 * Reads local ET Book font files and caches base64-encoded versions.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

let cachedFontCSS: string | null = null;

/**
 * Returns CSS @font-face declarations with embedded base64 font data
 * for use inside SVG <style> blocks.
 */
export async function getFontCSS(): Promise<string> {
	if (cachedFontCSS) return cachedFontCSS;

	try {
		const fontsDir = join(process.cwd(), 'static', 'fonts', 'et-book');

		const romanPath = join(
			fontsDir,
			'et-book-roman-line-figures',
			'et-book-roman-line-figures.woff'
		);
		const boldPath = join(
			fontsDir,
			'et-book-bold-line-figures',
			'et-book-bold-line-figures.woff'
		);

		const [romanBuf, boldBuf] = await Promise.all([
			readFile(romanPath),
			readFile(boldPath)
		]);

		const romanB64 = romanBuf.toString('base64');
		const boldB64 = boldBuf.toString('base64');

		cachedFontCSS = `
			@font-face {
				font-family: 'ET Book';
				font-weight: 400;
				src: url('data:font/woff;base64,${romanB64}') format('woff');
			}
			@font-face {
				font-family: 'ET Book';
				font-weight: 700;
				src: url('data:font/woff;base64,${boldB64}') format('woff');
			}
		`;
	} catch (e) {
		console.warn('Failed to load ET Book fonts for OG image, using fallback:', e);
		cachedFontCSS = '';
	}

	return cachedFontCSS;
}
