import { describe, expect, it } from 'vitest';
import { clampMenuPosition } from './context-menu';

describe('clampMenuPosition', () => {
	it('keeps the anchor when there is enough viewport space', () => {
		const result = clampMenuPosition({
			x: 120,
			y: 80,
			menuWidth: 200,
			menuHeight: 160,
			viewportWidth: 1280,
			viewportHeight: 720
		});

		expect(result).toEqual({ x: 120, y: 80 });
	});

	it('shifts left/up when the menu would overflow bottom-right', () => {
		const result = clampMenuPosition({
			x: 1240,
			y: 700,
			menuWidth: 220,
			menuHeight: 200,
			viewportWidth: 1280,
			viewportHeight: 720,
			padding: 10
		});

		expect(result).toEqual({ x: 1050, y: 510 });
	});

	it('keeps position inside padding near top-left', () => {
		const result = clampMenuPosition({
			x: -20,
			y: -10,
			menuWidth: 180,
			menuHeight: 100,
			viewportWidth: 1024,
			viewportHeight: 768,
			padding: 12
		});

		expect(result).toEqual({ x: 12, y: 12 });
	});

	it('pins to padding when menu is larger than viewport', () => {
		const result = clampMenuPosition({
			x: 300,
			y: 200,
			menuWidth: 900,
			menuHeight: 700,
			viewportWidth: 640,
			viewportHeight: 480,
			padding: 8
		});

		expect(result).toEqual({ x: 8, y: 8 });
	});
});
