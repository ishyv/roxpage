/**
 * Visibility pause utility
 * - Pauses expensive animations when tab is not visible
 * - Resumes when tab becomes visible again
 * - Uses Page Visibility API
 */

export interface VisibilityPauseOptions {
	// Callback when page becomes visible
	onResume?: () => void;
	// Callback when page is hidden
	onPause?: () => void;
	// Also pause when window loses focus (optional)
	pauseOnBlur?: boolean;
}

export interface VisibilityPauseController {
	isVisible: () => boolean;
	destroy: () => void;
}

export function createVisibilityPause(options: VisibilityPauseOptions = {}): VisibilityPauseController {
	const { onResume, onPause, pauseOnBlur = false } = options;
	let isVisible = true;

	function handleVisibilityChange() {
		const wasVisible = isVisible;
		isVisible = !document.hidden;

		if (!wasVisible && isVisible && onResume) {
			onResume();
		} else if (wasVisible && !isVisible && onPause) {
			onPause();
		}
	}

	function handleFocus() {
		if (!isVisible) {
			isVisible = true;
			onResume?.();
		}
	}

	function handleBlur() {
		if (pauseOnBlur && isVisible) {
			isVisible = false;
			onPause?.();
		}
	}

	document.addEventListener('visibilitychange', handleVisibilityChange);
	
	if (pauseOnBlur) {
		window.addEventListener('focus', handleFocus);
		window.addEventListener('blur', handleBlur);
	}

	return {
		isVisible: () => isVisible,
		destroy() {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			if (pauseOnBlur) {
				window.removeEventListener('focus', handleFocus);
				window.removeEventListener('blur', handleBlur);
			}
		}
	};
}

/**
 * Svelte action to pause CSS animations when tab is hidden
 * Usage: <div use:pauseWhenHidden>
 */
export function pauseWhenHidden(node: HTMLElement) {
	const controller = createVisibilityPause({
		onPause: () => {
			node.style.animationPlayState = 'paused';
			// Also pause any child animations
			node.querySelectorAll('[style*="animation"]').forEach((el) => {
				(el as HTMLElement).style.animationPlayState = 'paused';
			});
		},
		onResume: () => {
			node.style.animationPlayState = 'running';
			node.querySelectorAll('[style*="animation"]').forEach((el) => {
				(el as HTMLElement).style.animationPlayState = 'running';
			});
		}
	});

	return {
		destroy() {
			controller.destroy();
		}
	};
}
