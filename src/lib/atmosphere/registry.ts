/**
 * Atmosphere Registry
 * 
 * Central source of truth for all atmosphere configuration keys,
 * their default values, validation rules, and metadata.
 */

export type AtmosphereKey = keyof typeof ATMOSPHERE_DEFAULTS;

export const ATMOSPHERE_DEFAULTS = {
    // Global toggles
    ENABLE_DUST: true,
    ENABLE_GRAIN_DRIFT: true,
    ENABLE_QUOTE_PARALLAX: true,
    ENABLE_INK_WASH: true,
    ENABLE_PAGE_SHADOW: true,
    ENABLE_PAGE_TURN: true,
    ENABLE_EPHEMERA: true,
    ENABLE_INK_DRIPS: true,

    // Layer 1: Paper Grain Drift
    GRAIN_OPACITY: 0.25,
    GRAIN_DRIFT_SPEED: '40s',
    GRAIN_DRIFT_DISTANCE: '40px',

    // Layer 2: Quote Parallax
    QUOTE_OPACITY: 0.15,
    QUOTE_PARALLAX_STRENGTH: 0.1,
    QUOTE_DRIFT_SPEED: 0.5,
    QUOTE_FONT_SIZE: '2.2rem',

    // Layer 3: Dust Motes
    DUST_COUNT: 100,
    DUST_MIN_SIZE: 2,
    DUST_MAX_SIZE: 6,
    DUST_MIN_OPACITY: 0.2,
    DUST_MAX_OPACITY: 0.8,
    DUST_DRIFT_SPEED_MIN: 30,
    DUST_DRIFT_SPEED_MAX: 60,

    // Layer 4: Ink Wash Breathing
    INK_WASH_OPACITY_MIN: 0.02,
    INK_WASH_OPACITY_MAX: 0.1,
    INK_WASH_DURATION: 20,

    // Feature: Scroll-Responsive Page Shadow
    PAGE_SHADOW_INTENSITY: 0.15,

    // Feature: Page Turn
    PAGE_TURN_OPACITY: 0.25,
    PAGE_TURN_DURATION: 0.45,

    // Layer 5: Floating Ephemera
    EPHEMERA_COUNT: 24,
    EPHEMERA_SIZE_MIN: 12,
    EPHEMERA_SIZE_MAX: 32,
    EPHEMERA_OPACITY_MIN: 0.03,
    EPHEMERA_OPACITY_MAX: 0.12,
    EPHEMERA_DRIFT_SPEED_MIN: 20,
    EPHEMERA_DRIFT_SPEED_MAX: 50,
    EPHEMERA_BLUR_MAX: 0.8,
    EPHEMERA_WOBBLE_MAX: 1.5,

    // Layer 6: Ink Drips
    INK_DRIP_COUNT: 24,
    INK_DRIP_OPACITY_MIN: 0.1,
    INK_DRIP_OPACITY_MAX: 0.36,
    INK_DRIP_DURATION_MIN: 16,
    INK_DRIP_DURATION_MAX: 32,
    INK_DRIP_DELAY_MAX: 60,
    INK_DRIP_DISTANCE_MIN: 100,
    INK_DRIP_DISTANCE_MAX: 500,
} as const;

// Mutable version of the config type (removes readonly)
export type AtmosphereConfig = {
    -readonly [K in keyof typeof ATMOSPHERE_DEFAULTS]: (typeof ATMOSPHERE_DEFAULTS)[K];
};

/**
 * Validation rules for each config key.
 * Returns error message if invalid, null if valid.
 */
export const VALIDATION_RULES: Record<AtmosphereKey, (value: any) => string | null> = {
    // Toggles: must be boolean
    ENABLE_DUST: validateBoolean,
    ENABLE_GRAIN_DRIFT: validateBoolean,
    ENABLE_QUOTE_PARALLAX: validateBoolean,
    ENABLE_INK_WASH: validateBoolean,
    ENABLE_PAGE_SHADOW: validateBoolean,
    ENABLE_PAGE_TURN: validateBoolean,
    ENABLE_EPHEMERA: validateBoolean,
    ENABLE_INK_DRIPS: validateBoolean,

    // Opacities: 0..1
    GRAIN_OPACITY: (v) => validateRange(v, 0, 1),
    QUOTE_OPACITY: (v) => validateRange(v, 0, 1),
    DUST_MIN_OPACITY: (v) => validateRange(v, 0, 1),
    DUST_MAX_OPACITY: (v) => validateRange(v, 0, 1),
    INK_WASH_OPACITY_MIN: (v) => validateRange(v, 0, 1),
    INK_WASH_OPACITY_MAX: (v) => validateRange(v, 0, 1),
    PAGE_SHADOW_INTENSITY: (v) => validateRange(v, 0, 1),
    PAGE_TURN_OPACITY: (v) => validateRange(v, 0, 1),
    EPHEMERA_OPACITY_MIN: (v) => validateRange(v, 0, 1),
    EPHEMERA_OPACITY_MAX: (v) => validateRange(v, 0, 1),
    INK_DRIP_OPACITY_MIN: (v) => validateRange(v, 0, 1),
    INK_DRIP_OPACITY_MAX: (v) => validateRange(v, 0, 1),

    // CSS duration strings (e.g. "40s", "2.5s")
    GRAIN_DRIFT_SPEED: validateCssDuration,
    // CSS distance strings (e.g. "40px", "2rem")
    GRAIN_DRIFT_DISTANCE: validateCssDistance,
    QUOTE_FONT_SIZE: validateCssDistance,

    // Positive numbers
    QUOTE_PARALLAX_STRENGTH: validatePositiveNumber,
    QUOTE_DRIFT_SPEED: validatePositiveNumber,
    DUST_COUNT: validatePositiveInteger,
    DUST_MIN_SIZE: validatePositiveNumber,
    DUST_MAX_SIZE: validatePositiveNumber,
    DUST_DRIFT_SPEED_MIN: validatePositiveNumber,
    DUST_DRIFT_SPEED_MAX: validatePositiveNumber,
    INK_WASH_DURATION: validatePositiveNumber,
    PAGE_TURN_DURATION: validatePositiveNumber,
    EPHEMERA_COUNT: validatePositiveInteger,
    EPHEMERA_SIZE_MIN: validatePositiveNumber,
    EPHEMERA_SIZE_MAX: validatePositiveNumber,
    EPHEMERA_DRIFT_SPEED_MIN: validatePositiveNumber,
    EPHEMERA_DRIFT_SPEED_MAX: validatePositiveNumber,
    EPHEMERA_BLUR_MAX: validatePositiveNumber,
    EPHEMERA_WOBBLE_MAX: validatePositiveNumber,
    INK_DRIP_COUNT: validatePositiveInteger,
    INK_DRIP_DURATION_MIN: validatePositiveNumber,
    INK_DRIP_DURATION_MAX: validatePositiveNumber,
    INK_DRIP_DELAY_MAX: validatePositiveNumber,
    INK_DRIP_DISTANCE_MIN: validatePositiveNumber,
    INK_DRIP_DISTANCE_MAX: validatePositiveNumber,
};

// Validation helper functions
function validateBoolean(value: any): string | null {
    if (typeof value !== 'boolean') {
        return 'Must be true or false';
    }
    return null;
}

function validateRange(value: any, min: number, max: number): string | null {
    const num = Number(value);
    if (isNaN(num)) {
        return 'Must be a number';
    }
    if (num < min || num > max) {
        return `Must be between ${min} and ${max}`;
    }
    return null;
}

function validatePositiveNumber(value: any): string | null {
    const num = Number(value);
    if (isNaN(num)) {
        return 'Must be a number';
    }
    if (num < 0) {
        return 'Must be positive';
    }
    return null;
}

function validatePositiveInteger(value: any): string | null {
    const num = Number(value);
    if (isNaN(num)) {
        return 'Must be a number';
    }
    if (num < 0 || !Number.isInteger(num)) {
        return 'Must be a positive integer';
    }
    return null;
}

function validateCssDuration(value: any): string | null {
    if (typeof value !== 'string') {
        return 'Must be a CSS duration (e.g. "2s", "500ms")';
    }
    if (!/^\d+(\.\d+)?(s|ms)$/.test(value)) {
        return 'Invalid CSS duration format (e.g. "2s", "500ms")';
    }
    return null;
}

function validateCssDistance(value: any): string | null {
    if (typeof value !== 'string') {
        return 'Must be a CSS distance (e.g. "40px", "2rem")';
    }
    if (!/^\d+(\.\d+)?(px|rem|em|%)$/.test(value)) {
        return 'Invalid CSS distance format (e.g. "40px", "2rem")';
    }
    return null;
}

/**
 * Sanitize a partial config object by validating and clamping values.
 * Returns a new object with only valid keys and sanitized values.
 */
export function sanitizeConfig(
    patch: Partial<Record<string, any>>
): Partial<AtmosphereConfig> {
    const sanitized: Partial<AtmosphereConfig> = {};

    for (const [key, value] of Object.entries(patch)) {
        if (!(key in ATMOSPHERE_DEFAULTS)) {
            // Unknown key, ignore
            continue;
        }

        const typedKey = key as AtmosphereKey;
        const validator = VALIDATION_RULES[typedKey];
        const error = validator(value);

        if (error !== null) {
            // Invalid value, use default
            console.warn(`Invalid value for ${key}: ${error}. Using default.`);
            continue;
        }

        sanitized[typedKey] = value;
    }

    return sanitized;
}

/**
 * UI metadata for grouping and displaying controls.
 */
export interface ControlMetadata {
    label: string;
    type: 'toggle' | 'opacity' | 'duration' | 'distance' | 'number' | 'integer' | 'cssUnit';
    hint?: string;
    group: string;
    order: number;
}

export const CONTROL_METADATA: Record<AtmosphereKey, ControlMetadata> = {
    // Global Toggles
    ENABLE_DUST: { label: 'Dust Motes', type: 'toggle', group: 'Global Toggles', order: 10 },
    ENABLE_GRAIN_DRIFT: { label: 'Grain Drift', type: 'toggle', group: 'Global Toggles', order: 20 },
    ENABLE_QUOTE_PARALLAX: { label: 'Quote Parallax', type: 'toggle', group: 'Global Toggles', order: 30 },
    ENABLE_INK_WASH: { label: 'Ink Wash', type: 'toggle', group: 'Global Toggles', order: 40 },
    ENABLE_PAGE_SHADOW: { label: 'Page Shadow', type: 'toggle', group: 'Global Toggles', order: 50 },
    ENABLE_PAGE_TURN: { label: 'Page Turn', type: 'toggle', group: 'Global Toggles', order: 60 },
    ENABLE_EPHEMERA: { label: 'Floating Ephemera', type: 'toggle', group: 'Global Toggles', order: 70 },
    ENABLE_INK_DRIPS: { label: 'Ink Drips', type: 'toggle', group: 'Global Toggles', order: 80 },

    // Grain Drift
    GRAIN_OPACITY: { label: 'Opacity', type: 'opacity', group: 'Grain Drift', order: 10 },
    GRAIN_DRIFT_SPEED: { label: 'Speed', type: 'duration', hint: 'e.g. "40s"', group: 'Grain Drift', order: 20 },
    GRAIN_DRIFT_DISTANCE: { label: 'Distance', type: 'distance', hint: 'e.g. "40px"', group: 'Grain Drift', order: 30 },

    // Quote Parallax
    QUOTE_OPACITY: { label: 'Opacity', type: 'opacity', group: 'Quote Parallax', order: 10 },
    QUOTE_PARALLAX_STRENGTH: { label: 'Parallax Strength', type: 'number', group: 'Quote Parallax', order: 20 },
    QUOTE_DRIFT_SPEED: { label: 'Drift Speed', type: 'number', group: 'Quote Parallax', order: 30 },
    QUOTE_FONT_SIZE: { label: 'Font Size', type: 'cssUnit', hint: 'e.g. "2.2rem"', group: 'Quote Parallax', order: 40 },

    // Dust Motes
    DUST_COUNT: { label: 'Count', type: 'integer', group: 'Dust Motes', order: 10 },
    DUST_MIN_SIZE: { label: 'Min Size (px)', type: 'number', group: 'Dust Motes', order: 20 },
    DUST_MAX_SIZE: { label: 'Max Size (px)', type: 'number', group: 'Dust Motes', order: 30 },
    DUST_MIN_OPACITY: { label: 'Min Opacity', type: 'opacity', group: 'Dust Motes', order: 40 },
    DUST_MAX_OPACITY: { label: 'Max Opacity', type: 'opacity', group: 'Dust Motes', order: 50 },
    DUST_DRIFT_SPEED_MIN: { label: 'Min Drift Speed (s)', type: 'number', group: 'Dust Motes', order: 60 },
    DUST_DRIFT_SPEED_MAX: { label: 'Max Drift Speed (s)', type: 'number', group: 'Dust Motes', order: 70 },

    // Ink Wash
    INK_WASH_OPACITY_MIN: { label: 'Min Opacity', type: 'opacity', group: 'Ink Wash', order: 10 },
    INK_WASH_OPACITY_MAX: { label: 'Max Opacity', type: 'opacity', group: 'Ink Wash', order: 20 },
    INK_WASH_DURATION: { label: 'Duration (s)', type: 'number', group: 'Ink Wash', order: 30 },

    // Page Shadow
    PAGE_SHADOW_INTENSITY: { label: 'Intensity', type: 'opacity', group: 'Page Shadow', order: 10 },

    // Page Turn
    PAGE_TURN_OPACITY: { label: 'Opacity', type: 'opacity', group: 'Page Turn', order: 10 },
    PAGE_TURN_DURATION: { label: 'Duration (s)', type: 'number', group: 'Page Turn', order: 20 },

    // Ephemera
    EPHEMERA_COUNT: { label: 'Count', type: 'integer', group: 'Ephemera', order: 10 },
    EPHEMERA_SIZE_MIN: { label: 'Min Size (px)', type: 'number', group: 'Ephemera', order: 20 },
    EPHEMERA_SIZE_MAX: { label: 'Max Size (px)', type: 'number', group: 'Ephemera', order: 30 },
    EPHEMERA_OPACITY_MIN: { label: 'Min Opacity', type: 'opacity', group: 'Ephemera', order: 40 },
    EPHEMERA_OPACITY_MAX: { label: 'Max Opacity', type: 'opacity', group: 'Ephemera', order: 50 },
    EPHEMERA_DRIFT_SPEED_MIN: { label: 'Min Drift Speed (s)', type: 'number', group: 'Ephemera', order: 60 },
    EPHEMERA_DRIFT_SPEED_MAX: { label: 'Max Drift Speed (s)', type: 'number', group: 'Ephemera', order: 70 },
    EPHEMERA_BLUR_MAX: { label: 'Max Blur (px)', type: 'number', group: 'Ephemera', order: 80 },
    EPHEMERA_WOBBLE_MAX: { label: 'Max Wobble (deg)', type: 'number', group: 'Ephemera', order: 90 },

    // Ink Drips
    INK_DRIP_COUNT: { label: 'Count', type: 'integer', group: 'Ink Drips', order: 10 },
    INK_DRIP_OPACITY_MIN: { label: 'Min Opacity', type: 'opacity', group: 'Ink Drips', order: 20 },
    INK_DRIP_OPACITY_MAX: { label: 'Max Opacity', type: 'opacity', group: 'Ink Drips', order: 30 },
    INK_DRIP_DURATION_MIN: { label: 'Min Duration (s)', type: 'number', group: 'Ink Drips', order: 40 },
    INK_DRIP_DURATION_MAX: { label: 'Max Duration (s)', type: 'number', group: 'Ink Drips', order: 50 },
    INK_DRIP_DELAY_MAX: { label: 'Max Delay (s)', type: 'number', group: 'Ink Drips', order: 60 },
    INK_DRIP_DISTANCE_MIN: { label: 'Min Distance (px)', type: 'number', group: 'Ink Drips', order: 70 },
    INK_DRIP_DISTANCE_MAX: { label: 'Max Distance (px)', type: 'number', group: 'Ink Drips', order: 80 },
};
