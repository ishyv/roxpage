import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const inDir = join(root, 'static', 'rox_page_assets', 'gallery');
const outDir = join(root, 'src', 'lib', 'generated');
const outFile = join(outDir, 'gallery.generated.ts');

const dirents = await readdir(inDir, { withFileTypes: true });
const files = dirents
	.filter((d) => d.isFile() && /\.(jpe?g|png|webp)$/i.test(d.name))
	.map((d) => d.name)
	.sort((a, b) => a.localeCompare(b));

const items = files.map((filename, index) => {
	const lower = filename.toLowerCase();
	let size = 'small';
	if (lower.startsWith('lg_')) size = 'large';
	else if (lower.startsWith('mdh_')) size = 'medium-h';
	else if (lower.startsWith('mdv_')) size = 'medium-v';
	else if (lower.startsWith('sm_')) size = 'small';

	let caption = filename
		.replace(/^(lg_|mdh_|mdv_|sm_)/i, '')
		.replace(/\.[^/.]+$/, '')
		.replace(/_/g, ' ');

	caption = caption.replace(/\b\w/g, (c) => c.toUpperCase());

	return {
		id: index,
		src: `/rox_page_assets/gallery/${filename}`,
		alt: caption,
		caption,
		size
	};
});

await mkdir(outDir, { recursive: true });

const ts = `// AUTO-GENERATED. DO NOT EDIT.
// Generated from: ${inDir.replace(root + '/', '')}

export const galleryItems = ${JSON.stringify(items, null, 2)} as const;
`;

await writeFile(outFile, ts, 'utf8');
console.log(`Generated ${items.length} gallery items -> ${outFile}`);
