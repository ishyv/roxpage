/**
 * SVG accent snippets for OG image generation.
 * Brush strokes, doodles, washi tape — all deterministic, no randomness.
 */

/**
 * Generate a brush-stroke SVG path for a day header underline.
 * Returns an SVG <path> element string.
 */
export function brushStrokePath(
	x: number,
	y: number,
	width: number,
	color: string,
	seed: number,
	opacity = 0.5
): string {
	// Simple seeded deterministic wobble
	const s = ((seed * 16807 + 7) % 2147483647) / 2147483646;
	const h = 4;
	const midY = y + h / 2;
	const w1 = (s - 0.5) * 2;
	const w2 = ((s * 3.7) % 1 - 0.5) * 2;

	const thick1 = 1.5 + s * 1.5;
	const thick2 = 2 + ((s * 2.3) % 1) * 1.5;
	const thick3 = 1 + ((s * 5.1) % 1) * 1;

	const topY1 = midY + w1 - thick1 / 2;
	const topY2 = midY + w2 - thick2 / 2;
	const topY3 = midY - thick3 / 2;

	const botY1 = midY + w1 + thick1 / 2;
	const botY2 = midY + w2 + thick2 / 2;
	const botY3 = midY + thick3 / 2;

	const d = [
		`M ${x} ${topY1}`,
		`Q ${x + width * 0.5} ${topY2} ${x + width} ${topY3}`,
		`L ${x + width} ${botY3}`,
		`Q ${x + width * 0.5} ${botY2} ${x} ${botY1}`,
		`Z`
	].join(' ');

	return `<path d="${d}" fill="${color}" opacity="${opacity}" />`;
}

/**
 * Washi tape accent (top-left corner).
 */
export function washiTape(x: number, y: number): string {
	return `
		<g transform="translate(${x}, ${y}) rotate(-8)">
			<rect width="50" height="14" rx="1"
				fill="rgba(248, 187, 217, 0.3)"
				stroke="rgba(200, 130, 170, 0.15)"
				stroke-width="0.5"
				stroke-dasharray="3 2" />
		</g>
	`;
}

/**
 * Paperclip SVG accent.
 */
export function paperclip(x: number, y: number): string {
	return `
		<g transform="translate(${x}, ${y}) scale(0.7)">
			<path d="M8 2 C4 2 2 5 2 8 L2 38 C2 43 6 46 10 46 L14 46 C18 46 22 43 22 38 L22 12 C22 8 19 5 16 5 L12 5 C9 5 6 8 6 12 L6 34"
				fill="none" stroke="#9ca3af" stroke-width="1.2" stroke-linecap="round" opacity="0.35" />
		</g>
	`;
}

/**
 * Tiny sparkle doodle.
 */
export function sparkleDoodle(x: number, y: number): string {
	return `
		<g transform="translate(${x}, ${y})" opacity="0.2">
			<line x1="6" y1="0" x2="6" y2="4" stroke="#9ca3af" stroke-width="0.7" stroke-linecap="round" />
			<line x1="6" y1="8" x2="6" y2="12" stroke="#9ca3af" stroke-width="0.7" stroke-linecap="round" />
			<line x1="0" y1="6" x2="4" y2="6" stroke="#9ca3af" stroke-width="0.7" stroke-linecap="round" />
			<line x1="8" y1="6" x2="12" y2="6" stroke="#9ca3af" stroke-width="0.7" stroke-linecap="round" />
		</g>
	`;
}

/**
 * Color swatch scribbles for margin decoration.
 */
export function colorSwatches(x: number, y: number, colors: string[]): string {
	const swatches = colors.slice(0, 3).map((color, i) => {
		return `<rect x="${i * 14}" y="0" width="10" height="4" rx="1" fill="${color}" opacity="0.15" />`;
	});

	return `<g transform="translate(${x}, ${y}) rotate(-3)">${swatches.join('')}</g>`;
}
