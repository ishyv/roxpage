/**
 * Ornate SVG motifs for background section stamps.
 * Optimized for faint atmospheric display.
 */

export const ORNAMENT_MOTIFS = {
    fleuron: `<path d="M12 2C9.5 2 7 4.5 7 7c0 .5.1 1 .3 1.5C3.3 8.3 0 11.6 0 15.7 0 19.2 2.8 22 6.3 22c1.7 0 3.2-.7 4.3-1.8.4-.4 1-.4 1.4 0 1.1 1.1 2.6 1.8 4.3 1.8 3.5 0 6.3-2.8 6.3-6.3 0-4.1-3.3-7.4-7.3-7.2.2-.5.3-1 .3-1.5 0-2.5-2.5-5-5-5z" fill="currentColor"/>`,
    laurel: `<path d="M12 21c-2.5-1-4.5-5-4.5-10S9.5 2 12 2M12 21c2.5-1 4.5-5 4.5-10S14.5 2 12 2M6 8c-1-1-3-1-3 2s2 5 3 5M18 8c1-1 3-1 3 2s-2 5-3 5" fill="none" stroke="currentColor" stroke-width="1.2"/>`,
    filigree: `<path d="M3 12c0-4 4-7 9-7s9 3 9 7-4 7-9 7-9-3-9-7zm0 0c0 2 1 4 3 5M21 12c0-2-1-4-3-5" fill="none" stroke="currentColor" stroke-width="1"/>`,
    divider: `<path d="M2 12h8l2-2 2 2h8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
    asterism: `<path d="M12 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM6 16l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5zM18 16l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z" fill="currentColor"/>`,
    inkRule: `<path d="M4 12c4-1 8-1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.5"/>`,
    flourish: `<path d="M2 12c4-4 8 4 12 0s8 4 8 0" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/>`,
    cornerFiligree: `<path d="M2 12V2h10M4 10V4h6" fill="none" stroke="currentColor" stroke-width="1.2"/>`,
    vintageSeal: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1 2"/>
                <path d="M12 6l1 5h5l-4 3 1 5-4-3-4 3 1-5-4-3h5z" fill="currentColor" opacity="0.6"/>`,
    quillCross: `<path d="M6 18L18 6M6 6l12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`
};

export type OrnamentKey = keyof typeof ORNAMENT_MOTIFS;
