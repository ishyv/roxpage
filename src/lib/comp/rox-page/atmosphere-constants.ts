import { ATMOSPHERE_DEFAULTS } from '$lib/atmosphere/registry';

export const ATMOSPHERE_CONFIG = {
	// Shared defaults (admin-controllable via atmosphere registry)
	...ATMOSPHERE_DEFAULTS,

	// Component-only constants (not admin-controllable)

	// Feature: Margin Notes
	ENABLE_MARGIN_NOTES: true,
	MARGIN_NOTE_OPACITY: 0.26,

	// Feature: Bookmark Sway
	ENABLE_BOOKMARK_SWAY: true,
	BOOKMARK_SWAY_IDLE: 6, // degrees
	BOOKMARK_SWAY_HOVER: 14, // degrees

	// Feature: Nav Spine Hover
	ENABLE_NAV_SPINE_HOVER: true,

	// Layer 6: Chapter Ornament Stamps
	ENABLE_ORNAMENT_STAMPS: true,
	ORNAMENT_OPACITY_DEFAULT: 0.06,
	ORNAMENT_SCALE_MIN: 0.85,
	ORNAMENT_SCALE_MAX: 1.2,
	ORNAMENT_DRIFT_AMPLITUDE: 3, // px
	ORNAMENT_BREATH_DURATION: 30, // seconds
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
