<script lang="ts">
	import { browser } from '$app/environment';
	import { normalizedLerpFactor, isDocumentVisible } from '$lib/utils/performance';

	let { enabled = false }: { enabled?: boolean } = $props();

	// State
	let isActive = $state(false);
	let isVisible = $state(false);
	let isPressed = $state(false);
	let reducedMotion = $state(false);
	let isOverInteractive = $state(false);
	let isOverInput = $state(false);
	let isPaused = $state(false);

	// Position tracking
	let mouseX = $state(0);
	let mouseY = $state(0);
	let displayedX = $state(0);
	let displayedY = $state(0);
	let displayedRotation = $state(-30);

	// Movement tracking - now with last frame time for delta-time calculation
	let prevX = 0;
	let prevY = 0;
	let prevTime = 0;
	let lastFrameTime = 0;
	let velocity = $state(0);
	let angle = $state(0);

	// Derived styles
	let tipColor = $derived.by(() => {
		if (reducedMotion) {
			return 'hsl(220 40% 45%)';
		}
		if (isOverInteractive) {
			return 'hsl(30 90% 60%)'; // Gold-ish when hovering
		}
		// Map angle to hue (0-360)
		const hue = ((angle * 180) / Math.PI + 360) % 360;
		// Map speed to saturation and lightness
		const sat = Math.min(90, Math.max(30, 30 + velocity * 0.08));
		const light = Math.min(65, Math.max(40, 40 + velocity * 0.03));
		return `hsl(${hue} ${sat}% ${light}%)`;
	});

	let brushScale = $derived.by(() => {
		let scale = 1;
		if (isOverInteractive) scale = 1.25;
		if (isPressed) scale *= 0.85;
		if (reducedMotion) return scale;
		
		return scale * Math.min(1.08, 1 + velocity * 0.0003);
	});

	let brushTranslateY = $derived.by(() => {
		if (isPressed) return 6; // "Dip" feel on click
		return 0;
	});

	let glowOpacity = $derived.by(() => {
		if (reducedMotion) return 0;
		if (isOverInteractive) return 0.8;
		return Math.min(0.4, velocity * 0.002);
	});

	// SVG offset so tip is at cursor (brush tip at bottom-left area)
	const tipOffsetX = 6;
	const tipOffsetY = 28;

	// Base lerp factors at 60fps - will be normalized for actual frame time
	const BASE_POSITION_LERP = 0.25;
	const BASE_ROTATION_LERP = 0.12;
	const BASE_VELOCITY_DECAY = 0.1;

	function lerp(a: number, b: number, t: number): number {
		return a + (b - a) * t;
	}

	function checkSupport(): boolean {
		if (!browser) return false;
		// Check for fine pointer and hover support
		const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
		return hoverQuery.matches;
	}

	function checkReducedMotion(): boolean {
		if (!browser) return false;
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function checkInteractive(target: EventTarget | null) {
		if (!target || !(target instanceof Element)) {
			isOverInteractive = false;
			isOverInput = false;
			return;
		}
		
		const interactiveSelectors = 'button, a, [role="button"]';
		const inputSelectors = 'input, textarea, select, [contenteditable="true"]';
		
		isOverInteractive = target.matches(interactiveSelectors) || target.closest(interactiveSelectors) !== null;
		isOverInput = target.matches(inputSelectors) || target.closest(inputSelectors) !== null;
	}

	$effect(() => {
		// Read enabled so it's always tracked as a dependency
		const isEnabled = enabled;

		if (!browser || !isEnabled || !checkSupport()) {
			isActive = false;
			isVisible = false;
			return;
		}

		isActive = true;
		reducedMotion = checkReducedMotion();

		// Inject cursor hiding styles dynamically
		const styleEl = document.createElement('style');
		styleEl.id = 'brush-cursor-styles';
		styleEl.textContent = `
			@media (hover: hover) and (pointer: fine) {
				body, body * {
					cursor: none !important;
				}
				/* Keep native cursor for text inputs for accessibility/usability */
				input, textarea, select, [contenteditable="true"] {
					cursor: text !important;
				}
			}
		`;
		document.head.appendChild(styleEl);

		// Listen for reduced motion changes
		const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		const handleMotionChange = (e: MediaQueryListEvent) => {
			reducedMotion = e.matches;
		};
		motionQuery.addEventListener('change', handleMotionChange);

		// Listen for pointer capability changes
		const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
		const handleHoverChange = (e: MediaQueryListEvent) => {
			isActive = e.matches;
			if (!isActive) {
				isVisible = false;
				styleEl.remove();
			} else if (!document.getElementById('brush-cursor-styles')) {
				document.head.appendChild(styleEl);
			}
		};
		hoverQuery.addEventListener('change', handleHoverChange);

		let animationId: number;

		// Handle visibility changes to pause animation
		function handleVisibilityChange() {
			isPaused = document.visibilityState === 'hidden';
			if (!isPaused) {
				// Reset frame time to avoid huge delta on resume
				lastFrameTime = performance.now();
			}
		}
		document.addEventListener('visibilitychange', handleVisibilityChange);

		function animate(currentTime: number) {
			if (!isActive) {
				animationId = requestAnimationFrame(animate);
				return;
			}

			// Skip animation when tab is hidden
			if (isPaused) {
				lastFrameTime = currentTime;
				animationId = requestAnimationFrame(animate);
				return;
			}

			// Calculate delta time for frame-rate independent animation
			const deltaMs = lastFrameTime > 0 ? currentTime - lastFrameTime : 16.67;
			lastFrameTime = currentTime;

			// Use delta-time normalized lerp factors for consistent feel across refresh rates
			const lerpFactor = reducedMotion ? 1 : normalizedLerpFactor(BASE_POSITION_LERP, deltaMs);
			const rotationLerpFactor = reducedMotion ? 1 : normalizedLerpFactor(BASE_ROTATION_LERP, deltaMs);
			const velocityDecay = normalizedLerpFactor(BASE_VELOCITY_DECAY, deltaMs);

			displayedX = lerp(displayedX, mouseX, lerpFactor);
			displayedY = lerp(displayedY, mouseY, lerpFactor);

			// Calculate target rotation
			let targetRotation = -30; // Default resting angle
			if (isOverInteractive) {
				targetRotation = 0; // Stand upright on hover
			} else if (velocity > 5) {
				const angleDeg = (angle * 180) / Math.PI;
				targetRotation = Math.max(-60, Math.min(30, angleDeg - 45));
			}
			displayedRotation = lerp(displayedRotation, targetRotation, rotationLerpFactor);

			// Decay velocity when not moving (also delta-time normalized)
			velocity = lerp(velocity, 0, velocityDecay);

			animationId = requestAnimationFrame(animate);
		}

		function handlePointerMove(e: PointerEvent) {
			if (!isActive) return;

			const now = performance.now();
			const dt = now - prevTime;

			if (dt > 0 && prevTime > 0) {
				const dx = e.clientX - prevX;
				const dy = e.clientY - prevY;
				const distance = Math.sqrt(dx * dx + dy * dy);
				velocity = (distance / dt) * 1000; // px/s

				if (distance > 2) {
					angle = Math.atan2(dy, dx);
				}
			}

			mouseX = e.clientX;
			mouseY = e.clientY;
			prevX = e.clientX;
			prevY = e.clientY;
			prevTime = now;

			// Update link/input hover states
			checkInteractive(e.target);

			if (!isVisible) {
				displayedX = mouseX;
				displayedY = mouseY;
				isVisible = true;
			}
		}

		function handlePointerDown() {
			if (!isActive) return;
			isPressed = true;
		}

		function handlePointerUp() {
			isPressed = false;
		}

		function handlePointerLeave() {
			isVisible = false;
		}

		function handlePointerEnter(e: PointerEvent) {
			if (!isActive) return;
			mouseX = e.clientX;
			mouseY = e.clientY;
			displayedX = mouseX;
			displayedY = mouseY;
			isVisible = true;
		}

		// Attach listeners
		window.addEventListener('pointermove', handlePointerMove, { passive: true });
		window.addEventListener('pointerdown', handlePointerDown, { passive: true });
		window.addEventListener('pointerup', handlePointerUp, { passive: true });
		document.documentElement.addEventListener('pointerleave', handlePointerLeave);
		document.documentElement.addEventListener('pointerenter', handlePointerEnter);

		// Start animation loop
		animationId = requestAnimationFrame(animate);

		// Cleanup: runs when `enabled` changes or component unmounts
		return () => {
			cancelAnimationFrame(animationId);
			window.removeEventListener('pointermove', handlePointerMove);
			window.removeEventListener('pointerdown', handlePointerDown);
			window.removeEventListener('pointerup', handlePointerUp);
			document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
			document.documentElement.removeEventListener('pointerenter', handlePointerEnter);
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			motionQuery.removeEventListener('change', handleMotionChange);
			hoverQuery.removeEventListener('change', handleHoverChange);
			styleEl.remove();
			isActive = false;
			isVisible = false;
		};
	});
</script>

{#if isActive}
	<!-- Cursor overlay -->
	<div
		class="brush-cursor-overlay"
		class:visible={isVisible && !isOverInput}
		class:interactive={isOverInteractive}
		style:--x="{displayedX - tipOffsetX}px"
		style:--y="{displayedY - tipOffsetY + brushTranslateY}px"
		style:--rotation="{displayedRotation}deg"
		style:--scale={brushScale}
		style:--tip-color={tipColor}
		style:--glow-opacity={glowOpacity}
	>
		<svg
			class="brush-svg"
			width="32"
			height="32"
			viewBox="0 0 32 32"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden="true"
		>
			<!-- Handle (wood) - angled from top-right to bottom-left -->
			<rect
				x="16"
				y="2"
				width="4"
				height="14"
				rx="1"
				fill="url(#woodGrain)"
				transform="rotate(35 18 9)"
			/>
			
			<!-- Ferrule (metal band) -->
			<ellipse
				cx="10.5"
				cy="19"
				rx="3.5"
				ry="2.2"
				fill="#888"
				transform="rotate(35 10.5 19)"
			/>
			<rect
				x="8"
				y="17"
				width="5"
				height="4"
				rx="0.5"
				fill="url(#metalShine)"
				transform="rotate(35 10.5 19)"
			/>
			
			<!-- Bristles body -->
			<path
				d="M8 22 
				   Q6 23 5 25
				   L3 29
				   Q2.5 30.5 4 31
				   L6 31.5
				   Q8 31 9 29
				   L11 24
				   Q11.5 22.5 10 22
				   Z"
				fill="#3d3225"
			/>
			
			<!-- Bristle strands (texture) -->
			<path
				d="M7.5 23 L4.5 29 M8.5 23.5 L6 30 M9.5 24 L7.5 29.5"
				stroke="#2a231a"
				stroke-width="0.4"
				stroke-linecap="round"
			/>
			
			<!-- Tip with dynamic color -->
			<path
				class="brush-tip"
				d="M4 28
				   Q3 29.5 4 31
				   L6 31.5
				   Q7 31 6.5 29.5
				   L5 28
				   Z"
				fill="var(--tip-color, #4a6a9a)"
			/>
			
			<!-- Wet paint highlight -->
			<ellipse
				cx="5"
				cy="30"
				rx="1.2"
				ry="0.7"
				fill="white"
				opacity="0.35"
			/>
			
			<!-- Gradient definitions -->
			<defs>
				<linearGradient id="woodGrain" x1="0%" y1="0%" x2="100%" y2="0%">
					<stop offset="0%" stop-color="#8B5A2B" />
					<stop offset="30%" stop-color="#D2A679" />
					<stop offset="70%" stop-color="#C4956A" />
					<stop offset="100%" stop-color="#8B5A2B" />
				</linearGradient>
				<linearGradient id="metalShine" x1="0%" y1="0%" x2="0%" y2="100%">
					<stop offset="0%" stop-color="#B8B8B8" />
					<stop offset="50%" stop-color="#6E6E6E" />
					<stop offset="100%" stop-color="#9A9A9A" />
				</linearGradient>
			</defs>
		</svg>
	</div>
{/if}

<style>
	.brush-cursor-overlay {
		position: fixed;
		left: 0;
		top: 0;
		width: 100vw;
		height: 100vh;
		pointer-events: none;
		z-index: 9999;
		overflow: hidden;
		opacity: 0;
		transition: opacity 0.15s ease-out;
	}

	.brush-cursor-overlay.visible {
		opacity: 1;
	}

	.brush-svg {
		position: absolute;
		left: 0;
		top: 0;
		transform: translate3d(var(--x), var(--y), 0) rotate(var(--rotation)) scale(var(--scale));
		will-change: transform;
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))
			drop-shadow(0 0 8px color-mix(in srgb, var(--tip-color) calc(var(--glow-opacity) * 100%), transparent));
	}

	.brush-tip {
		transition: fill 0.1s ease-out;
	}

	/* Disable all effects in reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.brush-svg {
			filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
			transition: none;
		}

		.brush-tip {
			transition: none;
		}
	}

	/* Only show on desktop */
	@media not all and (hover: hover) and (pointer: fine) {
		.brush-cursor-overlay {
			display: none !important;
		}
	}
</style>
