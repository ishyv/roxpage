
export const MOTION_PRESETS = {
    // Durations
    DUR_INSTANT: 0.18,
    DUR_FAST: 0.26,
    DUR_BASE: 0.4,
    DUR_PREMIUM: 0.6,
    DUR_LONG: 1.2,

    // Easing
    EASE_PREMIUM: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    EASE_BOUNCE: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    EASE_INK: 'cubic-bezier(0.4, 0, 0.2, 1)',

    // Effects
    FADE_UP: { y: 10, opacity: 0, duration: 600 },
    PAPER_SLIDE: { x: 20, opacity: 0, duration: 800 },
    STAMP: { scale: 1.02, opacity: 0, duration: 250 },
    INK_WRITE: { maskSize: '0% 100%', duration: 1200 }
};

export const MOTION_DEFAULTS = {
    once: true,
    threshold: 0.15,
    rootMargin: '0px 0px -10% 0px'
};
