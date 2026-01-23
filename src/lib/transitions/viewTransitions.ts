import { browser } from '$app/environment';

/**
 * Generate stable view-transition-name for a section
 */
export function vtName(sectionId: string): string {
  return `section-${sectionId}`;
}

/**
 * Check if View Transitions API is supported
 */
export function supportsViewTransitions(): boolean {
  if (!browser) return false;
  return 'startViewTransition' in document;
}
