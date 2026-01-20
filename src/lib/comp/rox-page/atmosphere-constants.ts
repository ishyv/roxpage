export const ATMOSPHERE_CONFIG = {
    // Global toggles
    ENABLE_DUST: true,
    ENABLE_GRAIN_DRIFT: true,
    ENABLE_QUOTE_PARALLAX: true,

    // Layer 1: Paper Grain Drift
    GRAIN_OPACITY: 0.25,
    GRAIN_DRIFT_SPEED: '60s',
    GRAIN_DRIFT_DISTANCE: '40px',

    // Layer 2: Quote Parallax
    QUOTE_OPACITY: 0.15,
    QUOTE_PARALLAX_STRENGTH: 0.1, // Multiplier for scroll
    QUOTE_FONT_SIZE: '1.2rem',

    // Layer 3: Dust Motes
    DUST_COUNT: 64,
    DUST_MIN_SIZE: 2,
    DUST_MAX_SIZE: 6,
    DUST_MIN_OPACITY: 0.2,
    DUST_MAX_OPACITY: 0.6,
    DUST_DRIFT_SPEED_MIN: 30, // seconds
    DUST_DRIFT_SPEED_MAX: 60, // seconds

    // Layer 4: Ink Wash Breathing
    ENABLE_INK_WASH: true,
    INK_WASH_OPACITY_MIN: 0.03,
    INK_WASH_OPACITY_MAX: 0.08,
    INK_WASH_DURATION: 30, // seconds

    // Feature: Scroll-Responsive Page Shadow
    ENABLE_PAGE_SHADOW: true,
    PAGE_SHADOW_INTENSITY: 0.1,

    // Feature: Margin Notes
    ENABLE_MARGIN_NOTES: true,
    MARGIN_NOTE_OPACITY: 0.22,

    // Feature: Bookmark Sway
    ENABLE_BOOKMARK_SWAY: true,
    BOOKMARK_SWAY_IDLE: 6, // degrees
    BOOKMARK_SWAY_HOVER: 12, // degrees

    // Feature: Page Turn
    ENABLE_PAGE_TURN: true,
    PAGE_TURN_OPACITY: 0.25,
    PAGE_TURN_DURATION: 0.45,

    // Feature: Nav Spine Hover
    ENABLE_NAV_SPINE_HOVER: true,
};

export const PARALLAX_QUOTES_LEFT = [
    "If the protagonist is 6'2 and the love interest is 6'1, that's basically a height difference trope.",
    "I'm not yapping, I'm just narrating the 4th dimension of the conversation.",
    "The ink wells are filled with the tears of those who missed the 9PM GMT+8 stream.",
    "There is no 'I' in 'Cult', but there is a 'U' and a 'L' which stands for 'Ultra Lore'.",
    "Why buy a bookshelf when you can just pile books until they reach critical mass?",
    "The feet metrics don't lie, but the socks certainly try to hide the truth.",
    "If I stop talking for more than 5 seconds, the universe might actually start making sense."
];

export const PARALLAX_QUOTES_RIGHT = [
    "Characters with glasses are 40% more likely to have a tragic backstory involving a wet library.",
    "This isn't a stream, it's a collective hallucination with a schedule.",
    "If you read between the lines, you'll find more lines. It's lines all the way down.",
    "The BL tropes are the only thing holding the fabric of reality together.",
    "I speak at a frequency only understandable by people who have never touched grass.",
    "75% accuracy? That's better odds than most weather forecasts.",
    "Is a sandwich still a sandwich if you eat it while staring at a drawing of two guys holding hands?"
];
