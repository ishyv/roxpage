export const ATMOSPHERE_CONFIG = {
	// Global toggles
	ENABLE_DUST: true,
	ENABLE_GRAIN_DRIFT: true,
	ENABLE_QUOTE_PARALLAX: true,

	// Layer 1: Paper Grain Drift
	GRAIN_OPACITY: 0.25,
	GRAIN_DRIFT_SPEED: '40s',
	GRAIN_DRIFT_DISTANCE: '40px',

	// Layer 2: Quote Parallax
	QUOTE_OPACITY: 0.15,
	QUOTE_PARALLAX_STRENGTH: 0.1, // Multiplier for scroll
	QUOTE_DRIFT_SPEED: 0.5, // Constant drift pixels per frame
	QUOTE_FONT_SIZE: '2.2rem',

	// Layer 3: Dust Motes
	DUST_COUNT: 100,
	DUST_MIN_SIZE: 2,
	DUST_MAX_SIZE: 6,
	DUST_MIN_OPACITY: 0.2,
	DUST_MAX_OPACITY: 0.8,
	DUST_DRIFT_SPEED_MIN: 30, // seconds
	DUST_DRIFT_SPEED_MAX: 60, // seconds

	// Layer 4: Ink Wash Breathing
	ENABLE_INK_WASH: true,
	INK_WASH_OPACITY_MIN: 0.02,
	INK_WASH_OPACITY_MAX: 0.1,
	INK_WASH_DURATION: 20, // seconds

	// Feature: Scroll-Responsive Page Shadow
	ENABLE_PAGE_SHADOW: true,
	PAGE_SHADOW_INTENSITY: 0.15,

	// Feature: Margin Notes
	ENABLE_MARGIN_NOTES: true,
	MARGIN_NOTE_OPACITY: 0.26,

	// Feature: Bookmark Sway
	ENABLE_BOOKMARK_SWAY: true,
	BOOKMARK_SWAY_IDLE: 6, // degrees
	BOOKMARK_SWAY_HOVER: 14, // degrees

	// Feature: Page Turn
	ENABLE_PAGE_TURN: true,
	PAGE_TURN_OPACITY: 0.25,
	PAGE_TURN_DURATION: 0.45,

	// Feature: Nav Spine Hover
	ENABLE_NAV_SPINE_HOVER: true,

	// Layer 5: Floating Ephemera
	ENABLE_EPHEMERA: true,
	EPHEMERA_COUNT: 24,
	EPHEMERA_SIZE_MIN: 12, // px
	EPHEMERA_SIZE_MAX: 32, // px
	EPHEMERA_OPACITY_MIN: 0.03,
	EPHEMERA_OPACITY_MAX: 0.12,
	EPHEMERA_DRIFT_SPEED_MIN: 20, // seconds
	EPHEMERA_DRIFT_SPEED_MAX: 50, // seconds
	EPHEMERA_BLUR_MAX: 0.8, // px
	EPHEMERA_WOBBLE_MAX: 1.5, // degrees

	// Layer 6: Chapter Ornament Stamps
	ENABLE_ORNAMENT_STAMPS: true,
	ORNAMENT_OPACITY_DEFAULT: 0.06,
	ORNAMENT_SCALE_MIN: 0.85,
	ORNAMENT_SCALE_MAX: 1.2,
	ORNAMENT_DRIFT_AMPLITUDE: 3, // px
	ORNAMENT_BREATH_DURATION: 30, // seconds

	// Layer 7: Ink Drips
	ENABLE_INK_DRIPS: true,
	INK_DRIP_COUNT: 24,
	INK_DRIP_OPACITY_MIN: 0.1,
	INK_DRIP_OPACITY_MAX: 0.36,
	INK_DRIP_DURATION_MIN: 16, // seconds
	INK_DRIP_DURATION_MAX: 32, // seconds
	INK_DRIP_DELAY_MAX: 60, // seconds
	INK_DRIP_DISTANCE_MIN: 100, // px
	INK_DRIP_DISTANCE_MAX: 500 // px
};

export const PARALLAX_QUOTES_LEFT = [
	"There is no 'I' in 'Cult', but there is a 'U' and a 'L' which stands for U're a Loser.",
	'Are you fucking drunk ?',
	"Being nice it's not optional",
	"Does someone actually read this?",
	"The scariest part about searching for a job it's that you might actually find one.",
	"Born to be geeked; Forced to lock the fuck in.",
	"Please do NOT let her talk about reddit it will seriously be our, yes ME and YOU, downfall.",
	"Hello Billi Eilish, I'm Tim Wu...",
	"I'm smelling candles at Target, what about you huh?",
	"Manifesting you a job, you will soon have a job twin~",
	"I honestly like Mac & Cheese a lot, it's easy and quick to make... what else do you would you want?",
];

export const PARALLAX_QUOTES_RIGHT = [
	'The BL tropes are the only thing holding the fabric of reality together.',
	'I speak at a frequency only understandable by people who have never touched grass.',
	'No you are fucking drunk!',
	'You guys are not allowed to not be nice',
	"My head hurts badly, I might die",
	"Are you aware of the rituals needed to join the cult? I'm certain you are not.",
	"She's so demure, She's so distinguished, She's so dignified, She's so elegant, She's so graceful",
	"Most of these quotes are inspired in Instagram reels, that's honestly disappointing",
	"Ask her about feet, she will talk about it all day long.",
	"\"I don't listen to mommy ASMR\" 🔁 Verifying 🔁 You're lying",
	"Where are you now? Were you only imaginary? Where are you now?"
];
