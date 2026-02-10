import { writable } from 'svelte/store';

export type ContextMenuContext = Record<string, unknown>;

export type ContextMenuPredicate<TContext extends ContextMenuContext = ContextMenuContext> =
	| boolean
	| ((context: TContext) => boolean);

interface ContextMenuItemBase<TContext extends ContextMenuContext = ContextMenuContext> {
	id: string;
	label?: string;
	hint?: string;
	icon?: string;
	visible?: ContextMenuPredicate<TContext>;
	enabled?: ContextMenuPredicate<TContext>;
}

export interface ContextMenuActionItem<
	TContext extends ContextMenuContext = ContextMenuContext
> extends ContextMenuItemBase<TContext> {
	type: 'action';
	label: string;
	onSelect: (context: TContext) => void;
}

export interface ContextMenuToggleItem<
	TContext extends ContextMenuContext = ContextMenuContext
> extends ContextMenuItemBase<TContext> {
	type: 'toggle';
	label: string;
	get: (context: TContext) => boolean;
	set: (value: boolean, context: TContext) => void;
}

export interface ContextMenuSubmenuItem<
	TContext extends ContextMenuContext = ContextMenuContext
> extends ContextMenuItemBase<TContext> {
	type: 'submenu';
	label: string;
	items: ContextMenuItem<TContext>[];
}

export interface ContextMenuSeparatorItem<
	TContext extends ContextMenuContext = ContextMenuContext
> {
	type: 'separator';
	id: string;
	visible?: ContextMenuPredicate<TContext>;
}

export interface ContextMenuLabelItem<TContext extends ContextMenuContext = ContextMenuContext> {
	type: 'label';
	id: string;
	label: string;
	visible?: ContextMenuPredicate<TContext>;
}

export type ContextMenuItem<TContext extends ContextMenuContext = ContextMenuContext> =
	| ContextMenuActionItem<TContext>
	| ContextMenuToggleItem<TContext>
	| ContextMenuSubmenuItem<TContext>
	| ContextMenuSeparatorItem<TContext>
	| ContextMenuLabelItem<TContext>;

export interface ResolvedContextMenuActionItem {
	type: 'action';
	id: string;
	label: string;
	hint?: string;
	icon?: string;
	enabled: boolean;
	onSelect: (context: ContextMenuContext) => void;
}

export interface ResolvedContextMenuToggleItem {
	type: 'toggle';
	id: string;
	label: string;
	hint?: string;
	icon?: string;
	enabled: boolean;
	checked: boolean;
	set: (value: boolean, context: ContextMenuContext) => void;
}

export interface ResolvedContextMenuSubmenuItem {
	type: 'submenu';
	id: string;
	label: string;
	hint?: string;
	icon?: string;
	enabled: boolean;
	items: ContextMenuItem<ContextMenuContext>[];
}

export interface ResolvedContextMenuSeparatorItem {
	type: 'separator';
	id: string;
}

export interface ResolvedContextMenuLabelItem {
	type: 'label';
	id: string;
	label: string;
}

export type ResolvedContextMenuItem =
	| ResolvedContextMenuActionItem
	| ResolvedContextMenuToggleItem
	| ResolvedContextMenuSubmenuItem
	| ResolvedContextMenuSeparatorItem
	| ResolvedContextMenuLabelItem;

export interface ContextMenuState {
	open: boolean;
	x: number;
	y: number;
	items: ResolvedContextMenuItem[];
	context: ContextMenuContext;
}

export interface OpenContextMenuOptions<TContext extends ContextMenuContext = ContextMenuContext> {
	x: number;
	y: number;
	items: ContextMenuItem<TContext>[];
	context?: TContext;
}

const DEFAULT_CONTEXT: ContextMenuContext = {};

const INITIAL_CONTEXT_MENU_STATE: ContextMenuState = {
	open: false,
	x: 0,
	y: 0,
	items: [],
	context: DEFAULT_CONTEXT
};

export const contextMenuState = writable<ContextMenuState>(INITIAL_CONTEXT_MENU_STATE);

export interface ClampMenuPositionOptions {
	x: number;
	y: number;
	menuWidth: number;
	menuHeight: number;
	viewportWidth: number;
	viewportHeight: number;
	padding?: number;
}

export function clampMenuPosition({
	x,
	y,
	menuWidth,
	menuHeight,
	viewportWidth,
	viewportHeight,
	padding = 8
}: ClampMenuPositionOptions): { x: number; y: number } {
	const maxX = Math.max(padding, viewportWidth - menuWidth - padding);
	const maxY = Math.max(padding, viewportHeight - menuHeight - padding);

	return {
		x: clamp(x, padding, maxX),
		y: clamp(y, padding, maxY)
	};
}

/**
 * Opens the shared context menu. Add and reorder root-level menu entries in the caller.
 */
export function openContextMenu<TContext extends ContextMenuContext = ContextMenuContext>({
	x,
	y,
	items,
	context
}: OpenContextMenuOptions<TContext>): boolean {
	const resolvedContext = (context ?? (DEFAULT_CONTEXT as TContext)) as ContextMenuContext;
	const resolvedItems = resolveContextMenuItems(
		items as ContextMenuItem<ContextMenuContext>[],
		resolvedContext
	);

	if (resolvedItems.length === 0) {
		return false;
	}

	contextMenuState.set({
		open: true,
		x,
		y,
		items: resolvedItems,
		context: resolvedContext
	});

	return true;
}

export function closeContextMenu(): void {
	contextMenuState.set(INITIAL_CONTEXT_MENU_STATE);
}

export function isContextMenuInteractiveItem(
	item: ResolvedContextMenuItem
): item is
	| ResolvedContextMenuActionItem
	| ResolvedContextMenuToggleItem
	| ResolvedContextMenuSubmenuItem {
	return (
		(item.type === 'action' || item.type === 'toggle' || item.type === 'submenu') && item.enabled
	);
}

export function executeContextMenuItem(
	item: ResolvedContextMenuItem,
	context: ContextMenuContext
): void {
	if (!isContextMenuInteractiveItem(item)) return;

	try {
		if (item.type === 'action') {
			item.onSelect(context);
			return;
		}
		if (item.type === 'toggle') {
			item.set(!item.checked, context);
			return;
		}
		if (item.type === 'submenu') {
			// Placeholder for future nested menu handling.
			return;
		}
	} catch (error) {
		console.error(`Context menu item "${item.id}" failed`, error);
	}
}

export function isPointerDesktop(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

const NATIVE_CONTEXT_TARGET_SELECTOR =
	'input, textarea, select, [contenteditable], [data-allow-native-context-menu]';

export function shouldUseNativeContextMenu(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false;
	return target.closest(NATIVE_CONTEXT_TARGET_SELECTOR) !== null;
}

function resolveContextMenuItems(
	items: ContextMenuItem<ContextMenuContext>[],
	context: ContextMenuContext
): ResolvedContextMenuItem[] {
	const resolved: ResolvedContextMenuItem[] = [];

	for (const item of items) {
		if (!evaluatePredicate(item.visible, context, true)) continue;

		if (item.type === 'separator') {
			resolved.push({
				type: 'separator',
				id: item.id
			});
			continue;
		}

		if (item.type === 'label') {
			resolved.push({
				type: 'label',
				id: item.id,
				label: item.label
			});
			continue;
		}

		const enabled = evaluatePredicate(item.enabled, context, true);

		if (item.type === 'action') {
			resolved.push({
				type: 'action',
				id: item.id,
				label: item.label,
				hint: item.hint,
				icon: item.icon,
				enabled,
				onSelect: item.onSelect as (context: ContextMenuContext) => void
			});
			continue;
		}

		if (item.type === 'toggle') {
			resolved.push({
				type: 'toggle',
				id: item.id,
				label: item.label,
				hint: item.hint,
				icon: item.icon,
				enabled,
				checked: safelyGetToggleState(item, context),
				set: item.set as (value: boolean, context: ContextMenuContext) => void
			});
			continue;
		}

		resolved.push({
			type: 'submenu',
			id: item.id,
			label: item.label,
			hint: item.hint,
			icon: item.icon,
			enabled,
			items: item.items as ContextMenuItem<ContextMenuContext>[]
		});
	}

	return trimSeparators(resolved);
}

function safelyGetToggleState(
	item: ContextMenuToggleItem<ContextMenuContext>,
	context: ContextMenuContext
): boolean {
	try {
		return Boolean(item.get(context));
	} catch (error) {
		console.error(`Context menu toggle "${item.id}" failed to read value`, error);
		return false;
	}
}

function evaluatePredicate(
	predicate: ContextMenuPredicate<ContextMenuContext> | undefined,
	context: ContextMenuContext,
	fallback: boolean
): boolean {
	if (predicate === undefined) return fallback;
	if (typeof predicate === 'boolean') return predicate;

	try {
		return predicate(context);
	} catch (error) {
		console.error('Context menu predicate failed', error);
		return fallback;
	}
}

function trimSeparators(items: ResolvedContextMenuItem[]): ResolvedContextMenuItem[] {
	const compacted: ResolvedContextMenuItem[] = [];
	let lastWasSeparator = true;

	for (const item of items) {
		if (item.type === 'separator') {
			if (lastWasSeparator) continue;
			compacted.push(item);
			lastWasSeparator = true;
			continue;
		}

		compacted.push(item);
		lastWasSeparator = false;
	}

	while (compacted[compacted.length - 1]?.type === 'separator') {
		compacted.pop();
	}

	return compacted;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}
