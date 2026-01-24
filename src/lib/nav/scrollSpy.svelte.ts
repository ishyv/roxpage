/**
 * Shared scroll-spy state and logic
 * 
 * Provides reactive active section tracking using IntersectionObserver.
 * Single observer shared across all navigation components.
 */
import { NAV_SECTIONS, type NavSection } from './sections';

// Shared reactive state
export const scrollSpyState = $state({
    /** Currently active section anchor (e.g., '#about') */
    activeSection: '',
    /** Whether the observer is initialized */
    initialized: false,
});

let observer: IntersectionObserver | null = null;
let observedElements: Element[] = [];

/**
 * Initialize the scroll-spy observer
 * Call once on app mount (e.g., in layout or main page component)
 */
export function initScrollSpy(): void {
    if (typeof window === 'undefined') return;
    if (scrollSpyState.initialized) return;

    observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    scrollSpyState.activeSection = `#${entry.target.id}`;
                }
            });
        },
        {
            // Trigger when section enters the "active zone" (top 20-50% of viewport)
            rootMargin: '-20% 0px -50% 0px',
            threshold: 0.1,
        }
    );

    // Observe all nav section elements
    NAV_SECTIONS.forEach((section) => {
        const el = document.querySelector(section.anchor);
        if (el) {
            observer!.observe(el);
            observedElements.push(el);
        }
    });

    scrollSpyState.initialized = true;
}

/**
 * Clean up the scroll-spy observer
 * Call on unmount or when navigating away
 */
export function destroyScrollSpy(): void {
    if (observer) {
        observedElements.forEach((el) => observer!.unobserve(el));
        observer.disconnect();
        observer = null;
        observedElements = [];
        scrollSpyState.initialized = false;
        scrollSpyState.activeSection = '';
    }
}

/**
 * Check if a section is currently active
 */
export function isActiveSection(section: NavSection): boolean {
    return scrollSpyState.activeSection === section.anchor;
}

/**
 * Manually set active section (useful for navigation events)
 */
export function setActiveSection(anchor: string): void {
    scrollSpyState.activeSection = anchor;
}
