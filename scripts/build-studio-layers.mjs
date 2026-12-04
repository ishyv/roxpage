import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const srcPath = join(root, 'static', 'rox_page_assets', 'gallery', 'lg_rox_eat.webp');
const outDir = join(root, 'static', 'rox_page_assets', 'workroom');
const backdropSource = process.env.ROX_CHIAROSCURO_SRC;

await mkdir(outDir, { recursive: true });

const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const out = Buffer.alloc(width * height * 4);

const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
const smoothstep = (edge0, edge1, x) => {
	const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
	return t * t * (3 - 2 * t);
};

for (let y = 0; y < height; y++) {
	// Feather out the stray top-edge canvas border stroke (y < 34px) and soften bottom edge
	const topFeather = smoothstep(26, 52, y);
	const bottomFeather = smoothstep(height - 2, height - 38, y);
	const edgeMask = topFeather * bottomFeather;

	for (let x = 0; x < width; x++) {
		const i = y * width + x;
		const idx = i * channels;
		if (edgeMask <= 0.002) {
			out[idx + 3] = 0;
			continue;
		}

		const r = data[idx];
		const g = data[idx + 1];
		const b = data[idx + 2];

		const maxC = Math.max(r, g, b);
		const minC = Math.min(r, g, b);
		const chroma = maxC - minC;
		const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;

		const darkness = 255 - luma;
		const inkPresence = smoothstep(7, 52, darkness);
		const colorPresence = smoothstep(14, 58, chroma);
		const presence = Math.max(inkPresence, colorPresence) * edgeMask;

		if (presence <= 0.004) {
			out[idx + 3] = 0;
			continue;
		}

		const blueBias = b - Math.max(r, g * 0.82);
		const redBias = r - Math.max(b, g * 0.88);

		let nr, ng, nb, na;

		if (blueBias > 22 && chroma > 26) {
			// Electric cerulean eyes & cyan ruled hairlines
			const boost = smoothstep(22, 110, blueBias);
			nr = clampByte(64 + (1 - boost) * 76);
			ng = clampByte(178 + boost * 44);
			nb = 255;
			na = clampByte(Math.min(1, presence * 1.38 + boost * 0.36) * 255);
		} else if (redBias > 18 && chroma > 18) {
			// Vermilion margin rule & construction lines vs. soft cheek blush
			const isSoftBlush = luma > 205 && darkness < 48;
			if (isSoftBlush) {
				nr = 244;
				ng = 122;
				nb = 132;
				na = clampByte(colorPresence * edgeMask * 0.32 * 255);
			} else {
				nr = 252;
				ng = 84;
				nb = 92;
				na = clampByte(Math.min(1, presence * 1.3) * 255);
			}
		} else {
			// Sumi-black & graphite strokes -> moonlight silver-blue trace
			const strokeStrength = smoothstep(10, 175, darkness);
			nr = 206;
			ng = 220;
			nb = 244;
			na = clampByte((0.18 + strokeStrength * 0.68) * presence * 255);
		}

		out[idx] = nr;
		out[idx + 1] = ng;
		out[idx + 2] = nb;
		out[idx + 3] = na;
	}
}

const baseImg = sharp(out, { raw: { width, height, channels: 4 } });

await baseImg
	.clone()
	.resize({ width: 1024, withoutEnlargement: true })
	.webp({ quality: 85, alphaQuality: 88 })
	.toFile(join(outDir, 'lunch-study-trace-1024.webp'));

await baseImg
	.clone()
	.resize({ width: 640, withoutEnlargement: true })
	.webp({ quality: 80, alphaQuality: 86 })
	.toFile(join(outDir, 'lunch-study-trace-640.webp'));

await baseImg
	.clone()
	.resize({ width: 1024, withoutEnlargement: true })
	.avif({ quality: 56 })
	.toFile(join(outDir, 'lunch-study-trace-1024.avif'));

if (backdropSource) {
	try {
		await stat(backdropSource);
		const plate = sharp(backdropSource);
		await plate
			.clone()
			.resize({ width: 1600, withoutEnlargement: true })
			.webp({ quality: 78 })
			.toFile(join(outDir, 'studio-chiaroscuro-1600.webp'));
		await plate
			.clone()
			.resize({ width: 960, withoutEnlargement: true })
			.webp({ quality: 74 })
			.toFile(join(outDir, 'studio-chiaroscuro-960.webp'));
		await plate
			.clone()
			.resize({ width: 1600, withoutEnlargement: true })
			.avif({ quality: 48 })
			.toFile(join(outDir, 'studio-chiaroscuro-1600.avif'));
		console.log('Generated studio chiaroscuro paper backdrop variants');
	} catch {
		// Keep existing backdrop variants if source path is absent
	}
}

console.log('Generated pixel-registered nocturnal trace layers in', outDir);
