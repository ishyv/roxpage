/**
 * Tracks the single artwork card most recently activated by the visitor so
 * `view-transition-name: active-work-plate` is bound to at most one element on `/`
 * (avoiding duplicate transition names when a work appears in both the curated
 * Studio Sequence and the complete #works ledger).
 */
class ActivePlateState {
	slug = $state<string | null>(null);
	zone = $state<string>('ledger');

	arm(slug: string, zone: string) {
		this.slug = slug;
		this.zone = zone;
	}

	matches(slug: string, zone: string): boolean {
		return this.slug === slug && this.zone === zone;
	}
}

export const activePlate = new ActivePlateState();
