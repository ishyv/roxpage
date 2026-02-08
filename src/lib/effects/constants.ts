// Effects tuning constants
export const EFFECTS_CONFIG = {
	// SketchLine
	sketchLine: {
		strokeWidth: 2.5,
		strokeOpacity: 0.35,
		underlineDuration: 600,
		dividerDuration: 400,
		cornerDuration: 500,
		wobbleAmount: 2
	},

	// BrushSwipe
	brushSwipe: {
		opacity: 0.15,
		duration: 800,
		colors: {
			coral: '#E07B67',
			lavender: '#B8A9C9',
			blue: '#6B9BD2',
			pink: '#F8BBD9'
		}
	},

	// PaintDrops
	paintDrops: {
		count: 10,
		minSize: 40,
		maxSize: 100,
		opacity: 0.08,
		driftSpeed: 0.15,
		jitterAmount: 0.3,
		mergeDistance: 50,
		mergedMaxSize: 140,
		fps: 30,
		colors: [
			'#E07B67', // coral
			'#B8A9C9', // lavender
			'#6B9BD2', // blue
			'#F8BBD9', // pink
			'#A8D5BA', // mint
			'#F5D89A' // gold
		]
	},

	// CursorTool
	cursorTool: {
		trailLength: 3,
		trailFadeDuration: 150,
		strokeWidth: 2,
		opacity: 0.4
	}
} as const;
