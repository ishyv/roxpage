/**
 * Canonical navigation section definitions
 * 
 * Single source of truth for all navigation items.
 * Used by Nav Rail, scroll-spy, and any navigation components.
 */

export interface NavSection {
    /** Unique identifier */
    id: string;
    /** Display label */
    label: string;
    /** Icon/emoji for compact display */
    icon: string;
    /** Anchor ID on index page (e.g., '#about') */
    anchor: string;
    /** Route path for dedicated page (e.g., '/about'), null if no dedicated page */
    route: string | null;
    /** View transition name for shared element transitions */
    viewTransitionName?: string;
}

/**
 * All navigable sections - the single source of truth
 */
export const NAV_SECTIONS: NavSection[] = [
    {
        id: 'hero',
        label: 'Home',
        icon: '🏠',
        anchor: '#hero',
        route: null, // Hero is always index-only
        viewTransitionName: 'section-hero',
    },
    {
        id: 'about',
        label: 'About',
        icon: '📋',
        anchor: '#about',
        route: '/about',
        viewTransitionName: 'section-about',
    },
    {
        id: 'lore',
        label: 'Lore',
        icon: '📖',
        anchor: '#lore',
        route: '/lore',
        viewTransitionName: 'section-lore',
    },
    {
        id: 'schedule',
        label: 'Schedule',
        icon: '📅',
        anchor: '#schedule',
        route: '/schedule',
        viewTransitionName: 'section-schedule',
    },
    {
        id: 'gallery',
        label: 'Gallery',
        icon: '🖼️',
        anchor: '#gallery',
        route: '/gallery',
        viewTransitionName: 'section-gallery',
    },
    {
        id: 'links',
        label: 'Links',
        icon: '🔗',
        anchor: '#links',
        route: '/links',
        viewTransitionName: 'section-links',
    },
];

/**
 * Get the anchor element ID (without #)
 */
export function getAnchorId(section: NavSection): string {
    return section.anchor.replace('#', '');
}
