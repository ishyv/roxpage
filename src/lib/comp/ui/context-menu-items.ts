import { isPointerDesktop, type ContextMenuItem } from '$lib/utils/context-menu';
import { uiState, setBrushCursorEnabled } from '$lib/comp/rox-page/ui-state.svelte';
import { toast } from '$lib/comp/ui/Toast.svelte';

/**
 * Returns the default set of context-menu items shown on the main page.
 *
 * To add a new entry, push an item into the returned array.
 * Items can use `visible` / `enabled` predicates to show conditionally.
 */
export function getDefaultMenuItems(): ContextMenuItem[] {
	return [
		{
			type: 'toggle',
			id: 'brush-cursor',
			label: 'Brush cursor',
			icon: '🖌',
			visible: () => isPointerDesktop(),
			get: () => uiState.brushCursorEnabled,
			set: (value: boolean) => {
				setBrushCursorEnabled(value);
				toast.show(value ? 'Brush cursor enabled' : 'Brush cursor disabled', {
					type: 'neutral',
					duration: 2500
				});
			}
		}
	];
}
