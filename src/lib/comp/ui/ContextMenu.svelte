<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { scale } from 'svelte/transition';
	import {
		clampMenuPosition,
		closeContextMenu,
		contextMenuState,
		executeContextMenuItem,
		isContextMenuInteractiveItem,
		type ContextMenuState,
		type ResolvedContextMenuItem
	} from '$lib/utils/context-menu';

	const initialState: ContextMenuState = {
		open: false,
		x: 0,
		y: 0,
		items: [],
		context: {}
	};

	let state: ContextMenuState = initialState;
	let reducedMotion = false;
	let menuX = 0;
	let menuY = 0;
	let activeIndex = -1;
	let menuElement: HTMLDivElement | null = null;
	let releaseOpenListeners: (() => void) | null = null;
	let wasOpen = false;
	let lastOpenSignature = '';

	const unsubscribe = contextMenuState.subscribe((next) => {
		state = next;
		if (!next.open) {
			activeIndex = -1;
		}
	});

	onMount(() => {
		const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = motionQuery.matches;

		const handleMotionChange = (event: MediaQueryListEvent) => {
			reducedMotion = event.matches;
		};

		motionQuery.addEventListener('change', handleMotionChange);
		return () => {
			motionQuery.removeEventListener('change', handleMotionChange);
		};
	});

	onDestroy(() => {
		releaseOpenListeners?.();
		unsubscribe();
	});

	$: {
		if (state.open) {
			const signature = `${state.open}|${state.x}|${state.y}|${state.items
				.map((item) => `${item.id}:${item.type}`)
				.join(',')}`;

			if (signature !== lastOpenSignature) {
				menuX = state.x;
				menuY = state.y;
				activeIndex = findFirstInteractiveIndex(state.items);
				void positionAndFocusMenu();
				lastOpenSignature = signature;
			}
		} else {
			lastOpenSignature = '';
		}
	}

	$: {
		if (state.open && !wasOpen) {
			releaseOpenListeners = attachOpenListeners();
		} else if (!state.open && wasOpen) {
			releaseOpenListeners?.();
			releaseOpenListeners = null;
		}
		wasOpen = state.open;
	}

	function attachOpenListeners(): () => void {
		const handleWindowPointerDown = (event: PointerEvent) => {
			if (!menuElement) return;
			const target = event.target;
			if (target instanceof Node && menuElement.contains(target)) return;
			closeContextMenu();
		};

		const handleWindowKeydown = (event: KeyboardEvent) => {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			closeContextMenu();
		};

		const handleWindowScroll = () => {
			closeContextMenu();
		};

		window.addEventListener('pointerdown', handleWindowPointerDown, true);
		window.addEventListener('keydown', handleWindowKeydown);
		window.addEventListener('scroll', handleWindowScroll, true);
		window.addEventListener('resize', handleWindowScroll);

		return () => {
			window.removeEventListener('pointerdown', handleWindowPointerDown, true);
			window.removeEventListener('keydown', handleWindowKeydown);
			window.removeEventListener('scroll', handleWindowScroll, true);
			window.removeEventListener('resize', handleWindowScroll);
		};
	}

	async function positionAndFocusMenu(): Promise<void> {
		await tick();
		if (!menuElement || !state.open) return;

		const { width, height } = menuElement.getBoundingClientRect();
		const { x, y } = clampMenuPosition({
			x: state.x,
			y: state.y,
			menuWidth: width,
			menuHeight: height,
			viewportWidth: window.innerWidth,
			viewportHeight: window.innerHeight,
			padding: 10
		});
		menuX = x;
		menuY = y;

		// Focus container first for consistent keyboard handling, then active item if available.
		menuElement.focus();
		focusActiveItem();
	}

	function findFirstInteractiveIndex(items: ResolvedContextMenuItem[]): number {
		for (let i = 0; i < items.length; i += 1) {
			if (isContextMenuInteractiveItem(items[i])) {
				return i;
			}
		}
		return -1;
	}

	function getInteractiveIndices(items: ResolvedContextMenuItem[]): number[] {
		return items
			.map((item: ResolvedContextMenuItem, index: number) =>
				isContextMenuInteractiveItem(item) ? index : -1
			)
			.filter((index: number) => index !== -1);
	}

	function moveActiveBy(step: number): void {
		const interactiveIndices = getInteractiveIndices(state.items);
		if (interactiveIndices.length === 0) return;

		const activeListIndex = interactiveIndices.indexOf(activeIndex);
		const start = activeListIndex === -1 ? 0 : activeListIndex;
		const nextListIndex = (start + step + interactiveIndices.length) % interactiveIndices.length;
		activeIndex = interactiveIndices[nextListIndex];
		focusActiveItem();
	}

	function moveActiveToBoundary(edge: 'start' | 'end'): void {
		const interactiveIndices = getInteractiveIndices(state.items);
		if (interactiveIndices.length === 0) return;
		activeIndex = edge === 'start' ? interactiveIndices[0] : interactiveIndices[interactiveIndices.length - 1];
		focusActiveItem();
	}

	function focusActiveItem(): void {
		if (!menuElement || activeIndex < 0) return;
		const node = menuElement.querySelector<HTMLButtonElement>(`[data-menu-index="${activeIndex}"]`);
		node?.focus();
	}

	function handleMenuKeydown(event: KeyboardEvent): void {
		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				moveActiveBy(1);
				return;
			case 'ArrowUp':
				event.preventDefault();
				moveActiveBy(-1);
				return;
			case 'Home':
				event.preventDefault();
				moveActiveToBoundary('start');
				return;
			case 'End':
				event.preventDefault();
				moveActiveToBoundary('end');
				return;
			case 'Enter':
			case ' ':
				event.preventDefault();
				activateItemByIndex(activeIndex);
				return;
			case 'Escape':
				event.preventDefault();
				closeContextMenu();
				return;
		}
	}

	function activateItemByIndex(index: number): void {
		if (index < 0 || index >= state.items.length) return;
		activateItem(state.items[index]);
	}

	function activateItem(item: ResolvedContextMenuItem): void {
		if (!isContextMenuInteractiveItem(item)) return;
		executeContextMenuItem(item, state.context);
		closeContextMenu();
	}

	function handleItemMouseEnter(index: number, item: ResolvedContextMenuItem): void {
		if (!isContextMenuInteractiveItem(item)) return;
		activeIndex = index;
	}
</script>

{#if state.open}
	<div class="context-menu-host" style={`left: ${menuX}px; top: ${menuY}px;`}>
		<div
			bind:this={menuElement}
			class="context-menu panel-surface"
			role="menu"
			tabindex="-1"
			aria-label="Context menu"
			onkeydown={handleMenuKeydown}
			oncontextmenu={(event) => event.preventDefault()}
			transition:scale={{ duration: reducedMotion ? 0 : 110, start: 0.96, opacity: 0 }}
		>
			{#each state.items as item, index (item.id)}
				{#if item.type === 'separator'}
					<div class="menu-separator" role="separator"></div>
				{:else if item.type === 'label'}
					<div class="menu-label" role="presentation">{item.label}</div>
				{:else}
					<button
						type="button"
						class="menu-item"
						class:is-active={index === activeIndex}
						class:is-disabled={!item.enabled}
						data-menu-index={index}
						role={item.type === 'toggle' ? 'menuitemcheckbox' : 'menuitem'}
						aria-checked={item.type === 'toggle' ? item.checked : undefined}
						aria-haspopup={item.type === 'submenu' ? 'menu' : undefined}
						aria-disabled={!item.enabled}
						disabled={!item.enabled}
						tabindex={index === activeIndex ? 0 : -1}
						onmouseenter={() => handleItemMouseEnter(index, item)}
						onclick={() => activateItem(item)}
					>
						<span class="menu-leading" aria-hidden="true">
							{#if item.type === 'toggle'}
								<span class="menu-checkmark">{item.checked ? '✓' : ''}</span>
							{:else if item.icon}
								<span class="menu-icon">{item.icon}</span>
							{:else}
								<span class="menu-icon-placeholder"></span>
							{/if}
						</span>

						<span class="menu-item-label">{item.label}</span>

						{#if item.hint}
							<span class="menu-hint">{item.hint}</span>
						{/if}

						{#if item.type === 'submenu'}
							<span class="menu-submenu-arrow" aria-hidden="true">›</span>
						{/if}
					</button>
				{/if}
			{/each}
		</div>
	</div>
{/if}

<style>
	.context-menu-host {
		position: fixed;
		z-index: 12000;
		pointer-events: none;
	}

	.context-menu {
		--menu-highlight: color-mix(in oklab, var(--color-accent-lavender) 14%, transparent);
		--menu-highlight-strong: color-mix(in oklab, var(--color-accent-coral) 22%, transparent);
		--menu-text-soft: color-mix(in oklab, var(--color-ink) 72%, white);
		min-width: 224px;
		max-width: min(340px, calc(100vw - 20px));
		padding: 0.4rem;
		pointer-events: auto;
		outline: none;
		border-radius: 6px;
		background:
			radial-gradient(circle at top right, color-mix(in oklab, var(--color-accent-coral) 8%, transparent), transparent 52%),
			repeating-linear-gradient(
				to bottom,
				transparent 0px,
				transparent 19px,
				color-mix(in oklab, var(--color-rule-blue) 28%, transparent) 19px,
				color-mix(in oklab, var(--color-rule-blue) 28%, transparent) 20px
			),
			var(--color-paper);
		border: 1px solid color-mix(in oklab, var(--color-border) 92%, var(--color-ink) 8%);
		box-shadow:
			0 2px 8px color-mix(in oklab, var(--color-ink) 14%, transparent),
			0 16px 32px color-mix(in oklab, var(--color-ink) 16%, transparent),
			inset 0 1px 0 color-mix(in oklab, white 70%, transparent);
	}

	.context-menu::after {
		content: '';
		position: absolute;
		top: 10px;
		right: 10px;
		width: 7px;
		height: 7px;
		border-radius: 999px;
		border: 1px solid color-mix(in oklab, var(--color-border) 85%, transparent);
		background: color-mix(in oklab, var(--color-paper-dark) 70%, transparent);
		opacity: 0.7;
		pointer-events: none;
	}

	.menu-item {
		position: relative;
		width: 100%;
		display: grid;
		grid-template-columns: 1rem minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.55rem;
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--color-ink);
		font-size: 0.92rem;
		line-height: 1.2;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 140ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)),
			color 140ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)),
			transform 140ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
	}

	.menu-item::before {
		content: '';
		position: absolute;
		inset: 4px 6px;
		border-radius: 3px;
		background: transparent;
		transition: background-color 140ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
		z-index: 0;
	}

	.menu-item > * {
		position: relative;
		z-index: 1;
	}

	.menu-item:hover::before,
	.menu-item.is-active::before {
		background: var(--menu-highlight);
	}

	.menu-item:hover,
	.menu-item.is-active {
		color: color-mix(in oklab, var(--color-ink) 92%, var(--color-accent-coral) 8%);
	}

	.menu-item:focus-visible {
		outline: 2px solid var(--color-accent-lavender);
		outline-offset: 1px;
	}

	.menu-item.is-disabled {
		opacity: 0.46;
		cursor: not-allowed;
	}

	.menu-item.is-disabled::before {
		background: transparent;
	}

	.menu-leading {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 1rem;
		width: 1rem;
		color: var(--menu-text-soft);
		font-size: 0.8rem;
	}

	.menu-checkmark {
		font-size: 0.86rem;
		color: color-mix(in oklab, var(--color-ink) 76%, var(--color-accent-coral) 24%);
	}

	.menu-icon-placeholder {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 999px;
		background: color-mix(in oklab, var(--color-border) 72%, transparent);
	}

	.menu-item-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.menu-hint {
		color: var(--menu-text-soft);
		font-size: 0.77rem;
		letter-spacing: 0.02em;
		padding-left: 0.35rem;
	}

	.menu-submenu-arrow {
		color: var(--menu-text-soft);
		font-size: 1rem;
		padding-left: 0.25rem;
	}

	.menu-label {
		padding: 0.32rem 0.6rem 0.42rem;
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--menu-text-soft);
		user-select: none;
	}

	.menu-separator {
		height: 1px;
		margin: 0.34rem 0.4rem;
		background: linear-gradient(
			to right,
			transparent,
			color-mix(in oklab, var(--color-border) 85%, transparent),
			transparent
		);
	}

	@media (prefers-reduced-motion: reduce) {
		.menu-item,
		.menu-item::before {
			transition: none;
		}
	}
</style>
