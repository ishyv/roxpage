import { readdir, mkdir, writeFile, stat } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const inDir = join(root, 'static', 'rox_page_assets', 'gallery');
const outAssetsDir = join(root, 'static', 'rox_page_assets', 'gallery', 'generated');
const outDir = join(root, 'src', 'lib', 'generated');
const outFile = join(outDir, 'gallery.generated.ts');

// Tunables
const WIDTHS = [320, 480, 768, 1024, 1280, 1600];
const WEBP_QUALITY = 82;
const AVIF_QUALITY = 55;
const PLACEHOLDER_WIDTH = 24;

await mkdir(outDir, { recursive: true });
await mkdir(outAssetsDir, { recursive: true });

const dirents = await readdir(inDir, { withFileTypes: true });
const files = dirents
	.filter((d) => d.isFile() && /\.(jpe?g|png|webp)$/i.test(d.name))
	.map((d) => d.name)
	.sort((a, b) => a.localeCompare(b));

function captionFromFilename(filename) {
	let caption = filename
		.replace(/^(lg_|mdh_|mdv_|sm_)/i, '')
		.replace(/\.[^/.]+$/, '')
		.replace(/_/g, ' ');

	caption = caption.replace(/\b\w/g, (c) => c.toUpperCase());
	return caption;
}

function sizeFromFilename(filename) {
	const lower = filename.toLowerCase();
	if (lower.startsWith('lg_')) return 'large';
	if (lower.startsWith('mdh_')) return 'medium-h';
	if (lower.startsWith('mdv_')) return 'medium-v';
	return 'small';
}

async function ensureVariant({ inputPath, name, width, format }) {
	const outName = `${name}-${width}.${format}`;
	const outPath = join(outAssetsDir, outName);

	// Skip if already exists
	try {
		await stat(outPath);
		return outName;
	} catch {
		// continue
	}

	const pipeline = sharp(inputPath).resize({ width, withoutEnlargement: true });
	if (format === 'webp') {
		await pipeline.webp({ quality: WEBP_QUALITY }).toFile(outPath);
	} else if (format === 'avif') {
		await pipeline.avif({ quality: AVIF_QUALITY }).toFile(outPath);
	} else {
		throw new Error(`Unsupported format: ${format}`);
	}

	return outName;
}

async function buildItem(filename, index) {
	const inputPath = join(inDir, filename);
	const name = basename(filename, extname(filename));
	const caption = captionFromFilename(filename);
	const size = sizeFromFilename(filename);

	const img = sharp(inputPath);
	const meta = await img.metadata();
	const width = meta.width ?? 0;
	const height = meta.height ?? 0;

	// Choose sensible variant widths (<= source width)
	const variantWidths = WIDTHS.filter((w) => (width ? w <= width : true));
	if (variantWidths.length === 0) variantWidths.push(Math.min(640, width || 640));

	// Generate variants
	const avifFiles = [];
	const webpFiles = [];
	for (const w of variantWidths) {
		avifFiles.push(await ensureVariant({ inputPath, name, width: w, format: 'avif' }));
		webpFiles.push(await ensureVariant({ inputPath, name, width: w, format: 'webp' }));
	}

	const avifSrcset = avifFiles
		.map((f, i) => `/rox_page_assets/gallery/generated/${f} ${variantWidths[i]}w`)
		.join(', ');
	const webpSrcset = webpFiles
		.map((f, i) => `/rox_page_assets/gallery/generated/${f} ${variantWidths[i]}w`)
		.join(', ');

	// Fallback: largest generated webp
	const fallbackSrc = `/rox_page_assets/gallery/generated/${webpFiles[webpFiles.length - 1]}`;

	// Blur placeholder (LQIP)
	const placeholderBuf = await sharp(inputPath)
		.resize({ width: PLACEHOLDER_WIDTH, withoutEnlargement: true })
		.webp({ quality: 35 })
		.toBuffer();
	const blurDataURL = `data:image/webp;base64,${placeholderBuf.toString('base64')}`;

	return {
		id: index,
		alt: caption,
		caption,
		size,
		width,
		height,
		blurDataURL,
		fallbackSrc,
		sources: {
			avif: avifSrcset,
			webp: webpSrcset
		}
	};
}

const items = [];
for (let i = 0; i < files.length; i++) {
	items.push(await buildItem(files[i], i));
}

const ts = `// AUTO-GENERATED. DO NOT EDIT.
// Generated from: ${inDir.replace(root + '/', '')}

export const galleryItems = ${JSON.stringify(items, null, 2)} as const;
`;

await writeFile(outFile, ts, 'utf8');
console.log(`Generated ${items.length} gallery items -> ${outFile}`);
console.log(`Generated responsive variants -> ${outAssetsDir}`);
