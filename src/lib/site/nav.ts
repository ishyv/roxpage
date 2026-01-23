/**
 * Central navigation configuration
 * 
 * Defines all navigable sections with their anchors and routes.
 * Used by Nav component to determine link behavior based on current page.
 */

export interface NavItem {
    /** Unique identifier for the section */
    id: string;
    /** Display label */
    label: string;
    /** Route path for dedicated page (e.g., '/about') */
    route: string;
    /** Anchor ID on index page (e.g., '#about') */
    anchor: string;
    /** View transition name for shared element transitions */
    viewTransitionName: string;
}

export const NAV_ITEMS: NavItem[] = [
    {
        id: 'about',
        label: 'About',
        route: '/about',
        anchor: '#about',
        viewTransitionName: 'section-about',
    },
    {
        id: 'lore',
        label: 'Lore',
        route: '/lore',
        anchor: '#lore',
        viewTransitionName: 'section-lore',
    },
    {
        id: 'schedule',
        label: 'Schedule',
        route: '/schedule',
        anchor: '#schedule',
        viewTransitionName: 'section-schedule',
    },
    {
        id: 'gallery',
        label: 'Gallery',
        route: '/gallery',
        anchor: '#gallery',
        viewTransitionName: 'section-gallery',
    },
    {
        id: 'links',
        label: 'Links',
        route: '/links',
        anchor: '#links',
        viewTransitionName: 'section-links',
    },
];

/**
 * Get navigation href based on current path
 * @param item - The nav item
 * @param currentPath - Current page pathname (e.g., '/', '/gallery')
 * @returns The appropriate href (anchor on index, route elsewhere)
 */
export function getNavHref(item: NavItem, currentPath: string): string {
    // On index page, use anchor navigation
    if (currentPath === '/') {
        return item.anchor;
    }
    // On dedicated pages, use route navigation
    return item.route;
}

/**
 * Check if a nav item represents the current page
 * @param item - The nav item
 * @param currentPath - Current page pathname
 * @returns Whether this item is the current page
 */
export function isCurrentPage(item: NavItem, currentPath: string): boolean {
    return currentPath === item.route;
}

/**
 * Get the home link configuration
 */
export const HOME_LINK = {
    id: 'home',
    label: 'Rox',
    route: '/',
    anchor: '#hero',
};
