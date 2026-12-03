<script lang="ts">
	/**
	 * ToolRack – Lively Artist Desk with Fun Micro-Animations (30% Bigger)
	 *
	 * Each tool has a personality:
	 * - Pencil: Sketchy and energetic, likes to doodle
	 * - Pen: Elegant with flowing ink
	 * - Highlighter: Bouncy and neon-bright
	 * - Eraser: Wobbly and apologetic
	 * - Brush Pen: Dramatic painter strokes
	 * - Crayon: Waxy and resistant
	 * - Washi Tape: Flutters like a ribbon
	 * - Paperclip: Springy and metallic
	 */

	import { onMount } from 'svelte';
	import { prefersReducedMotion } from '$lib/utils/defer';
	import { createVisibilityPause } from '$lib/utils/visibility-pause';

	// =============================================================================
	// TYPES
	// =============================================================================

	interface ToolPosition {
		x: number;
		y: number;
		rot: number;
		z: number;
	}

	interface ToolAnimProfile {
		idleDuration: number;
		idleDelay: number;
		hoverClass: string;
		idleClass?: string;
	}

	type ClickEffectType =
		| 'graphite-scribble'
		| 'ink-stroke'
		| 'highlight-swipe'
		| 'eraser-dust'
		| 'ink-bleed'
		| 'chalk-smudge'
		| 'tape-crease'
		| 'paperclip-snap';

	interface ToolDef {
		id: string;
		kind: 'pencil' | 'pen' | 'marker' | 'eraser' | 'brush-pen' | 'crayon' | 'washi-tape' | 'paperclip';
		label: string;
		accent: string;
		pos: ToolPosition;
		anim: ToolAnimProfile;
		clickEffect: ClickEffectType;
		enabled: boolean;
	}

	interface ActiveEffect {
		id: string;
		toolId: string;
		type: ClickEffectType;
		x: number;
		y: number;
		startTime: number;
		accent?: string; // Store tool accent color for effects that need it
	}

	// =============================================================================
	// TOOL REGISTRY - 8 Unique Artist Tools (30% larger, repositioned)
	// =============================================================================

	const TOOL_REGISTRY: ToolDef[] = [
		{
			id: 'pencil-wood',
			kind: 'pencil',
			label: 'Graphite pencil',
			accent: '#E8C547',
			pos: { x: 40, y: 85, rot: 92, z: 3 },
			anim: {
				idleDuration: 4,
				idleDelay: 0,
				hoverClass: 'hover-pencil',
				idleClass: 'idle-pencil'
			},
			clickEffect: 'graphite-scribble',
			enabled: true
		},
		{
			id: 'pen-fountain',
			kind: 'pen',
			label: 'Fountain pen',
			accent: '#1f2937',
			pos: { x: 75, y: 195, rot: 88, z: 4 },
			anim: {
				idleDuration: 6,
				idleDelay: 1,
				hoverClass: 'hover-pen',
				idleClass: 'idle-pen'
			},
			clickEffect: 'ink-stroke',
			enabled: true
		},
		{
			id: 'marker-neon',
			kind: 'marker',
			label: 'Highlighter',
			accent: '#d4f542',
			pos: { x: 32, y: 305, rot: 94, z: 2 },
			anim: {
				idleDuration: 3,
				idleDelay: 0.5,
				hoverClass: 'hover-marker',
				idleClass: 'idle-marker'
			},
			clickEffect: 'highlight-swipe',
			enabled: true
		},
		{
			id: 'eraser-pink',
			kind: 'eraser',
			label: 'Pink eraser',
			accent: '#f8bbd9',
			pos: { x: 85, y: 415, rot: 85, z: 5 },
			anim: {
				idleDuration: 5,
				idleDelay: 2,
				hoverClass: 'hover-eraser',
				idleClass: 'idle-eraser'
			},
			clickEffect: 'eraser-dust',
			enabled: true
		},
		{
			id: 'brush-pen',
			kind: 'brush-pen',
			label: 'Brush pen',
			accent: '#8B4513',
			pos: { x: 45, y: 525, rot: 90, z: 3 },
			anim: {
				idleDuration: 7,
				idleDelay: 1.5,
				hoverClass: 'hover-brush',
				idleClass: 'idle-brush'
			},
			clickEffect: 'ink-bleed',
			enabled: true
		},
		{
			id: 'crayon-wrapped',
			kind: 'crayon',
			label: 'Wax crayon',
			accent: '#E07B67',
			pos: { x: 78, y: 640, rot: 87, z: 2 },
			anim: {
				idleDuration: 8,
				idleDelay: 0.3,
				hoverClass: 'hover-crayon',
				idleClass: 'idle-crayon'
			},
			clickEffect: 'chalk-smudge',
			enabled: true
		},
		{
			id: 'washi-tape',
			kind: 'washi-tape',
			label: 'Washi tape',
			accent: '#B8A9C9',
			pos: { x: 50, y: 745, rot: 5, z: 6 },
			anim: {
				idleDuration: 5,
				idleDelay: 3,
				hoverClass: 'hover-tape',
				idleClass: 'idle-tape'
			},
			clickEffect: 'tape-crease',
			enabled: true
		},
		{
			id: 'paperclip-metal',
			kind: 'paperclip',
			label: 'Paperclip',
			accent: '#A8A8A8',
			pos: { x: 95, y: 820, rot: 75, z: 7 },
			anim: {
				idleDuration: 4,
				idleDelay: 0.8,
				hoverClass: 'hover-clip',
				idleClass: 'idle-clip'
			},
			clickEffect: 'paperclip-snap',
			enabled: true
		}
	];

	// Dev guard for duplicates
	function checkToolUniqueness(tools: ToolDef[]): void {
		if (import.meta.env.DEV || import.meta.env.MODE === 'development') {
			const ids = tools.map((t) => t.id);
			const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
			if (duplicates.length > 0) {
				console.warn(`[ToolRack] Duplicate tool ids: ${[...new Set(duplicates)].join(', ')}`);
			}
		}
	}
	checkToolUniqueness(TOOL_REGISTRY);

	// =============================================================================
	// STATE
	// =============================================================================

	let svgEl: SVGSVGElement;
	let activeEffects = $state<ActiveEffect[]>([]);
	let hoveredToolId = $state<string | null>(null);
	let reducedMotion = $state(false);
	let isVisible = $state(true);

	const tools = TOOL_REGISTRY.filter((t) => t.enabled);

	// =============================================================================
	// LIFECYCLE
	// =============================================================================

	onMount(() => {
		reducedMotion = prefersReducedMotion();
		const visibilityController = createVisibilityPause({
			onPause: () => { isVisible = false; },
			onResume: () => { isVisible = true; }
		});
		return () => { visibilityController.destroy(); };
	});

	// Cleanup expired effects
	$effect(() => {
		if (activeEffects.length === 0) return;
		const interval = setInterval(() => {
			const now = Date.now();
			activeEffects = activeEffects.filter((e) => {
				return now - e.startTime < getEffectDuration(e.type);
			});
		}, 50);
		return () => clearInterval(interval);
	});

	// =============================================================================
	// HANDLERS
	// =============================================================================

	function handleToolClick(tool: ToolDef, event: MouseEvent): void {
		if (reducedMotion) return;
		// Convert screen coordinates to SVG coordinates
		const point = svgEl.createSVGPoint();
		point.x = event.clientX;
		point.y = event.clientY;
		const svgPoint = point.matrixTransform(svgEl.getScreenCTM()?.inverse());
		const effect: ActiveEffect = {
			id: `${tool.id}-effect-${Date.now()}`,
			toolId: tool.id,
			type: tool.clickEffect,
			x: svgPoint.x,
			y: svgPoint.y,
			startTime: Date.now(),
			accent: tool.accent // Store accent for use in effects
		};
		activeEffects = [...activeEffects, effect];
	}

	function handleToolHover(toolId: string | null): void {
		hoveredToolId = toolId;
	}

	function getEffectDuration(type: ClickEffectType): number {
		switch (type) {
			case 'graphite-scribble': return 800;
			case 'ink-stroke': return 600;
			case 'highlight-swipe': return 500;
			case 'eraser-dust': return 1000;
			case 'ink-bleed': return 900;
			case 'chalk-smudge': return 1200;
			case 'tape-crease': return 400;
			case 'paperclip-snap': return 350;
			default: return 500;
		}
	}

	function getEffectProgress(effect: ActiveEffect): number {
		return Math.min((Date.now() - effect.startTime) / getEffectDuration(effect.type), 1);
	}
</script>

<!-- ============================================================================= -->
<!-- RENDER -->
<!-- ============================================================================= -->

<aside
	class="tool-rack-container"
	class:paused={!isVisible}
	aria-hidden="true"
>
	<svg
		bind:this={svgEl}
		class="tool-svg"
		class:reduced-motion={reducedMotion}
		viewBox="0 0 180 920"
		preserveAspectRatio="xMinYMin meet"
		xmlns="http://www.w3.org/2000/svg"
	>
		<defs>
			<!-- Soft shadow -->
			<filter id="tool-shadow" x="-30%" y="-30%" width="160%" height="160%">
				<feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-color="rgba(31,41,55,0.2)" />
			</filter>

			<!-- Contact shadow -->
			<filter id="contact-shadow" x="-20%" y="-10%" width="140%" height="130%">
				<feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="rgba(31,41,55,0.15)" />
			</filter>

			<!-- Paper noise -->
			<filter id="toolrack-noise">
				<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" result="noise" />
				<feColorMatrix type="saturate" values="0" />
				<feBlend in="SourceGraphic" in2="noise" mode="multiply" opacity="0.15" />
			</filter>

			<!-- Glow for marker -->
			<filter id="neon-glow" x="-100%" y="-100%" width="300%" height="300%">
				<feGaussianBlur stdDeviation="4" result="blur" />
				<feFlood flood-color="#d4f542" flood-opacity="0.6" result="color" />
				<feComposite in="color" in2="blur" operator="in" result="glow" />
				<feMerge>
					<feMergeNode in="glow" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
		</defs>

		<!-- Paper edge divider -->
		<line
			x1="150" y1="20" x2="150" y2="900"
			stroke="var(--color-paper-edge)"
			stroke-width="2" stroke-linecap="round" opacity="0.5"
		/>

		<!-- TOOLS -->
		{#each tools as tool (tool.id)}
			{@const isHovered = hoveredToolId === tool.id}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions a11y_click_events_have_key_events -->
			<g
				class="tool-item {tool.anim.idleClass}"
				class:hovered={isHovered}
				class:reduced-motion={reducedMotion}
				style="--tx: {tool.pos.x}px; --ty: {tool.pos.y}px; --rot: {tool.pos.rot}deg; --z: {tool.pos.z}; --dur: {tool.anim.idleDuration}s; --delay: {tool.anim.idleDelay}s; --scale: 1.3;"
				data-tool-id={tool.id}
				onmouseenter={() => handleToolHover(tool.id)}
				onmouseleave={() => handleToolHover(null)}
				onclick={(e) => handleToolClick(tool, e)}
				onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }}
				role="button" tabindex="0" aria-label={tool.label}
			>
				<!-- PENCIL -->
				{#if tool.kind === 'pencil'}
					<g class="pencil-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Body with wood texture -->
						<rect x="-4" y="0" width="8" height="75" rx="1.5" fill="#E8C547" stroke="#C9A227" stroke-width="0.5"/>
						<rect x="-4" y="15" width="8" height="2" fill="#D4A84B" opacity="0.7"/>
						<rect x="-4" y="40" width="8" height="2" fill="#D4A84B" opacity="0.7"/>
						<!-- Ferrule -->
						<rect x="-4.5" y="68" width="9" height="7" rx="0.5" fill="#C4B9A3" stroke="#A09080" stroke-width="0.3"/>
						<line x1="-4" y1="70.5" x2="4" y2="70.5" stroke="#8B7D6B" stroke-width="0.4"/>
						<line x1="-4" y1="73" x2="4" y2="73" stroke="#8B7D6B" stroke-width="0.4"/>
						<!-- Sharpened wood cone -->
						<polygon points="-4,0 4,0 2,-12 -2,-12" fill="#D4A574" stroke="#B8956A" stroke-width="0.4"/>
						<!-- Graphite tip -->
						<polygon points="-2,-12 2,-12 0,-20" fill="#2D3748"/>
						<polygon points="-0.5,-15 0.5,-15 0,-18" fill="#4A5568"/>
						<!-- Shavings decoration (subtle) -->
						<g class="shavings" opacity="0.6">
							<path d="M 8,65 Q 12,60 10,55" fill="none" stroke="#D4A574" stroke-width="0.8" stroke-linecap="round"/>
							<ellipse cx="12" cy="68" rx="2" ry="1" fill="#E8C547" opacity="0.5"/>
						</g>
					</g>

				<!-- PEN -->
				{:else if tool.kind === 'pen'}
					<g class="pen-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Cap -->
						<rect x="-4" y="50" width="8" height="30" rx="1.5" fill="#1f2937"/>
						<rect x="2" y="53" width="2.5" height="22" rx="0.5" fill="#D4A84B"/>
						<circle cx="3.25" cy="77" r="1.8" fill="#D4A84B"/>
						<!-- Barrel -->
						<rect x="-3.5" y="12" width="7" height="38" rx="0.5" fill="#374151"/>
						<!-- Rings -->
						<rect x="-4" y="45" width="8" height="5" fill="#D4A84B"/>
						<rect x="-3.5" y="48" width="7" height="2" fill="#B8953F"/>
						<!-- Grip section -->
						<rect x="-3" y="5" width="6" height="7" rx="0.5" fill="#1f2937"/>
						<!-- Nib -->
						<path d="M -3,5 L 3,5 L 0,-10 Z" fill="#D4A84B" stroke="#B8953F" stroke-width="0.3"/>
						<circle cx="0" cy="-2" r="1" fill="#1f2937"/>
						<line x1="0" y1="-2" x2="0" y2="-8" stroke="#1f2937" stroke-width="0.4"/>
						<!-- Ink drop (decorative) -->
						<circle cx="5" cy="-5" r="2" fill="#1f2937" opacity="0.3" class="ink-drop"/>
					</g>

				<!-- MARKER -->
				{:else if tool.kind === 'marker'}
					<g class="marker-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Body -->
						<rect x="-6" y="5" width="12" height="65" rx="3" fill={tool.accent}/>
						<rect x="-3" y="10" width="4" height="50" rx="1" fill="rgba(255,255,255,0.25)"/>
						<!-- Cap -->
						<rect x="-6.5" y="55" width="13" height="18" rx="2" fill="#2D3748"/>
						<rect x="-1" y="58" width="7" height="4" rx="1" fill="#2D3748"/>
						<!-- Label -->
						<rect x="-5" y="18" width="10" height="28" rx="2" fill="rgba(255,255,255,0.5)"/>
						<text x="0" y="32" text-anchor="middle" font-size="4" fill="#2D3748" opacity="0.6" font-family="sans-serif">NEON</text>
						<!-- Chisel tip -->
						<polygon points="-5,5 5,5 3,-4 -3,-4" fill={tool.accent}/>
						<!-- Highlight trail (decorative) -->
						<rect x="-15" y="2" width="20" height="6" rx="1" fill="#d4f542" opacity="0.2" class="trail"/>
					</g>

				<!-- ERASER -->
				{:else if tool.kind === 'eraser'}
					<g class="eraser-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Main block -->
						<rect x="-14" y="0" width="28" height="38" rx="3" fill={tool.accent} stroke="#F48FB1" stroke-width="0.5"/>
						<!-- Wrapper -->
						<rect x="-14.5" y="20" width="29" height="14" rx="1" fill="#FCE4EC" stroke="#F48FB1" stroke-width="0.3"/>
						<line x1="-9" y1="25" x2="9" y2="25" stroke="#EC407A" stroke-width="0.6" opacity="0.4"/>
						<line x1="-9" y1="30" x2="7" y2="30" stroke="#EC407A" stroke-width="0.6" opacity="0.4"/>
						<!-- Worn corners -->
						<ellipse cx="10" cy="5" rx="3" ry="2" fill="rgba(255,255,255,0.4)"/>
						<ellipse cx="-8" cy="32" rx="2" ry="1.5" fill="rgba(0,0,0,0.08)"/>
						<!-- Crumbs (decorative) -->
						<g class="crumbs">
							<circle cx="16" cy="30" r="1.2" fill={tool.accent} opacity="0.6"/>
							<circle cx="18" cy="25" r="0.8" fill={tool.accent} opacity="0.5"/>
							<ellipse cx="17" cy="35" rx="1.5" ry="0.8" fill={tool.accent} opacity="0.4"/>
						</g>
					</g>

				<!-- BRUSH PEN -->
				{:else if tool.kind === 'brush-pen'}
					<g class="brush-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Handle -->
						<rect x="-4.5" y="22" width="9" height="50" rx="2" fill="#8B5A2B"/>
						<rect x="-2" y="28" width="2.5" height="38" rx="1" fill="rgba(255,255,255,0.15)"/>
						<!-- Ferrule -->
						<rect x="-5.5" y="10" width="11" height="14" rx="1" fill="#C0C0C0" stroke="#A0A0A0" stroke-width="0.3"/>
						<line x1="-5" y1="14" x2="5" y2="14" stroke="#888" stroke-width="0.4"/>
						<line x1="-5" y1="20" x2="5" y2="20" stroke="#888" stroke-width="0.4"/>
						<!-- Bristles -->
						<path d="M -4.5,10 Q -5.5,2 -2,-6 L 0,-18 L 2,-6 Q 5.5,2 4.5,10 Z" fill="#2D3748" stroke="#1A202C" stroke-width="0.3"/>
						<line x1="-2.5" y1="8" x2="-1.5" y2="-4" stroke="#4A5568" stroke-width="0.4" opacity="0.5"/>
						<line x1="0" y1="6" x2="0" y2="-12" stroke="#4A5568" stroke-width="0.4" opacity="0.5"/>
						<line x1="2.5" y1="8" x2="1.5" y2="-4" stroke="#4A5568" stroke-width="0.4" opacity="0.5"/>
						<!-- Paint splotch (decorative) -->
						<ellipse cx="-8" cy="5" rx="4" ry="3" fill="#8B5A2B" opacity="0.2" class="splotch"/>
					</g>

				<!-- CRAYON -->
				{:else if tool.kind === 'crayon'}
					<g class="crayon-art {tool.anim.hoverClass}" filter="url(#tool-shadow)">
						<!-- Body -->
						<rect x="-5.5" y="5" width="11" height="58" rx="4" fill={tool.accent}/>
						<!-- Wrapper -->
						<rect x="-6" y="18" width="12" height="32" rx="2" fill="#FFF3E0" stroke="#D7CCC8" stroke-width="0.3"/>
						<!-- Spiral pattern -->
						<path d="M -5,22 Q 0,25 5,22" stroke="#8D6E63" stroke-width="0.5" fill="none" opacity="0.5"/>
						<path d="M -5,28 Q 0,31 5,28" stroke="#8D6E63" stroke-width="0.5" fill="none" opacity="0.5"/>
						<path d="M -5,34 Q 0,37 5,34" stroke="#8D6E63" stroke-width="0.5" fill="none" opacity="0.5"/>
						<path d="M -5,40 Q 0,43 5,40" stroke="#8D6E63" stroke-width="0.5" fill="none" opacity="0.5"/>
						<!-- Worn tip -->
						<ellipse cx="0" cy="5" rx="4" ry="3" fill={tool.accent}/>
						<path d="M -3,5 Q -1,8 0,5 Q 1,8 3,5" fill="none" stroke="#FFF3E0" stroke-width="1.2"/>
						<ellipse cx="0" cy="3" rx="2" ry="1.5" fill="rgba(255,255,255,0.4)"/>
						<!-- Bottom -->
						<ellipse cx="0" cy="63" rx="4" ry="2" fill={tool.accent}/>
						<!-- Wax residue -->
						<g class="residue">
							<ellipse cx="8" cy="50" rx="2" ry="1.5" fill={tool.accent} opacity="0.3"/>
							<ellipse cx="10" cy="45" rx="1.5" ry="1" fill={tool.accent} opacity="0.25"/>
						</g>
					</g>

				<!-- WASHI TAPE -->
				{:else if tool.kind === 'washi-tape'}
					<g class="tape-art {tool.anim.hoverClass}" filter="url(#contact-shadow)">
						<!-- Main strip with pattern -->
						<rect x="0" y="0" width="45" height="14" rx="2" fill={tool.accent} opacity="0.9"/>
						<!-- Pattern: scattered dots -->
						<circle cx="6" cy="3.5" r="1" fill="rgba(255,255,255,0.5)"/>
						<circle cx="15" cy="10" r="0.8" fill="rgba(255,255,255,0.5)"/>
						<circle cx="24" cy="4" r="1.2" fill="rgba(255,255,255,0.5)"/>
						<circle cx="33" cy="11" r="0.9" fill="rgba(255,255,255,0.5)"/>
						<circle cx="40" cy="3" r="0.7" fill="rgba(255,255,255,0.5)"/>
						<!-- Wrinkles/creases -->
						<path d="M 10,0 Q 11,7 10,14" stroke="rgba(0,0,0,0.06)" stroke-width="0.4" fill="none"/>
						<path d="M 28,0 Q 29,7 28,14" stroke="rgba(0,0,0,0.06)" stroke-width="0.4" fill="none"/>
						<!-- Loose end curl -->
						<path d="M 42,2 Q 46,7 42,12" fill="none" stroke={tool.accent} stroke-width="2" opacity="0.6" class="curl"/>
						<ellipse cx="43" cy="2" rx="2" ry="1.5" fill="rgba(255,255,255,0.3)"/>
					</g>

				<!-- PAPERCLIP -->
				{:else if tool.kind === 'paperclip'}
					<g class="clip-art {tool.anim.hoverClass}" filter="url(#contact-shadow)">
						<!-- Outer wire -->
						<path d="M 5,0 L 5,28 Q 5,36 13,36 Q 21,36 21,28 L 21,8" fill="none" stroke={tool.accent} stroke-width="3" stroke-linecap="round"/>
						<!-- Inner wire -->
						<path d="M 10,0 L 10,24 Q 10,30 13,30 Q 16,30 16,24 L 16,8" fill="none" stroke={tool.accent} stroke-width="3" stroke-linecap="round"/>
						<!-- Metallic shine -->
						<path d="M 6,2 L 6,26 Q 6,33 13,33" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1" stroke-linecap="round"/>
						<path d="M 11,2 L 11,22" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="0.8" stroke-linecap="round"/>
					</g>
				{/if}
			</g>
		{/each}

		<!-- CLICK EFFECTS OVERLAY -->
		{#each activeEffects as effect (effect.id)}
			{@const p = getEffectProgress(effect)}
			{@const fade = 1 - p}
			<g transform="translate({effect.x}, {effect.y})" class="click-effect">
				{#if effect.type === 'graphite-scribble'}
					<!-- Animated sketch lines -->
					<path d="M -20,-15 L -15,-18 L -10,-12 L -5,-16 L 0,-10" fill="none" stroke="#4B5563" stroke-width="1.2" stroke-linecap="round" opacity={fade} style="stroke-dasharray: 40; stroke-dashoffset: {40 * p};"/>
					<path d="M -18,-5 L -8,-8 L 2,-4 L 12,-7" fill="none" stroke="#6B7280" stroke-width="0.8" stroke-linecap="round" opacity={fade * 0.7} style="stroke-dasharray: 30; stroke-dashoffset: {30 * p};"/>
					<circle cx="-22" cy="-12" r="1.5" fill="#374151" opacity={fade}/>

				{:else if effect.type === 'ink-stroke'}
					<!-- Flowing signature -->
					<path d="M -25,5 Q -15,-5 -5,2 Q 5,8 18,-3" fill="none" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round" opacity={fade} style="stroke-dasharray: 50; stroke-dashoffset: {50 * p};"/>
					<circle cx="-28" cy="5" r="2.5" fill="#1f2937" opacity={fade}/>
					<ellipse cx="22" cy="-5" rx="3" ry="2" fill="#1f2937" opacity={fade * 0.4} transform="rotate(-20)"/>

				{:else if effect.type === 'highlight-swipe'}
					<!-- Neon swipe with glow -->
					<rect x="-35" y="-10" width="70" height="20" rx="3" fill="#d4f542" opacity={fade * 0.5} filter="url(#neon-glow)"/>
					<rect x="-30" y="-6" width="60" height="12" rx="2" fill="#E8F5A8" opacity={fade * 0.3}/>

				{:else if effect.type === 'eraser-dust'}
					<!-- Floating dust particles -->
					{#each [{x: -12, y: -8, r: 2, d: 1}, {x: 0, y: -12, r: 2.5, d: 1.2}, {x: 14, y: -6, r: 1.8, d: 0.9}, {x: -8, y: 8, r: 1.5, d: 0.8}, {x: 10, y: 12, r: 1.2, d: 0.7}] as particle}
						<circle cx={particle.x} cy={particle.y - p * 20} r={particle.r * (1 - p * 0.3)} fill="#f8bbd9" opacity={fade * 0.7}/>
					{/each}
					<!-- Small flakes -->
					<ellipse cx="-15" cy="5" rx="2" ry="1" fill="#FCE4EC" opacity={fade * 0.5} transform="rotate({p * 45})"/>
					<ellipse cx="18" cy="0" rx="1.5" ry="0.8" fill="#FCE4EC" opacity={fade * 0.4} transform="rotate({-p * 30})"/>

				{:else if effect.type === 'ink-bleed'}
					<!-- Organic spreading ink -->
					<ellipse rx={6 + p * 25} ry={4 + p * 18} fill="#2D3748" opacity={fade * 0.25}/>
					<ellipse rx={4 + p * 15} ry={3 + p * 10} fill="#4A5568" opacity={fade * 0.2}/>
					{#each Array(4) as _, i}
						<circle cx={(Math.sin(i * 1.5) * 15 * p)} cy={(Math.cos(i * 1.2) * 10 * p)} r={2 + p * 4} fill="#1A202C" opacity={fade * 0.15}/>
					{/each}

				{:else if effect.type === 'chalk-smudge'}
					<!-- Waxy smudge -->
					<ellipse rx="25" ry="15" fill="#E07B67" opacity={fade * 0.2}/>
					<ellipse rx="18" ry="10" fill="#E07B67" opacity={fade * 0.15} transform="rotate({p * 20})"/>
					{#each [{x: -15, y: -5}, {x: 10, y: 8}, {x: 5, y: -10}, {x: -8, y: 12}] as pos}
						<circle cx={pos.x} cy={pos.y} r={3 + Math.random() * 2} fill="#E07B67" opacity={fade * 0.12}/>
					{/each}
					<!-- Wax crumbs -->
					<circle cx="20" cy="-8" r="1.5" fill="#E07B67" opacity={fade * 0.4}/>
					<circle cx="-18" cy="10" r="1" fill="#E07B67" opacity={fade * 0.3}/>

				{:else if effect.type === 'tape-crease'}
					<!-- Pressed tape with highlight -->
					<line x1="-25" y1="0" x2="25" y2="0" stroke="rgba(255,255,255,0.7)" stroke-width="1.5" opacity={fade}/>
					<line x1="-20" y1="3" x2="20" y2="3" stroke="rgba(0,0,0,0.08)" stroke-width="0.5" opacity={fade}/>
					<ellipse cx="0" cy="0" rx="30" ry="8" fill="none" stroke={effect.accent || '#B8A9C9'} stroke-width="0.5" opacity={fade * 0.5}/>

				{:else if effect.type === 'paperclip-snap'}
					<!-- Spring motion lines -->
					{#each [{x: -18, y: -15}, {x: 22, y: -15}, {x: -18, y: 35}, {x: 22, y: 35}] as pos}
						<line x1={pos.x} y1={pos.y} x2={pos.x * (0.6 + p * 0.4)} y2={pos.y * (0.6 + p * 0.4)} stroke="#A8A8A8" stroke-width="1.5" opacity={fade * 0.6}/>
					{/each}
					<!-- Bounce ring -->
					<ellipse rx={15 + p * 10} ry={10 + p * 8} fill="none" stroke="#C0C0C0" stroke-width="1" opacity={fade * 0.4}/>
				{/if}
			</g>
		{/each}

		<!-- Ambient artist desk details -->
		<ellipse cx="30" cy="880" rx="22" ry="12" fill="#9CA3AF" opacity="0.06" filter="url(#toolrack-noise)"/>
		<circle cx="120" cy="400" r="2" fill="#D4A574" opacity="0.15"/>
	</svg>
</aside>

<!-- ============================================================================= -->
<!-- STYLES - FUN ARTIST ANIMATIONS WITH 30% SCALE -->
<!-- ============================================================================= -->

<style>
	/* --------------------------------------------------------------------------- */
	/* Base Container */
	/* --------------------------------------------------------------------------- */

	.tool-rack-container {
		position: fixed;
		left: 0;
		top: 0;
		height: 100vh;
		width: 26vw;
		max-width: 220px;
		pointer-events: none;
		user-select: none;
		z-index: 5;
		display: none;
		overflow: visible;
	}

	@media (min-width: 1024px) {
		.tool-rack-container {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			padding-top: 4vh;
		}
	}

	.tool-rack-container.paused .tool-item {
		animation-play-state: paused !important;
	}

	.tool-svg {
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	/* --------------------------------------------------------------------------- */
	/* Tool Base - 30% Bigger Scale */
	/* --------------------------------------------------------------------------- */

	.tool-item {
		transform-box: fill-box;
		transform-origin: center center;
		cursor: pointer;
		pointer-events: visiblePainted;
		transform: translate(var(--tx, 0), var(--ty, 0)) rotate(var(--rot, 0deg)) scale(1.3);
		transition: filter 0.2s ease;
	}

	.tool-item.reduced-motion {
		animation: none !important;
	}

	.tool-svg.reduced-motion .tool-item {
		animation: none !important;
	}

	.tool-item.hovered {
		z-index: 100;
		filter: drop-shadow(3px 6px 10px rgba(0,0,0,0.2));
	}

	/* --------------------------------------------------------------------------- */
	/* 1. PENCIL - Sketchy & Energetic */
	/* --------------------------------------------------------------------------- */

	.idle-pencil {
		animation: pencil-idle var(--dur, 4s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes pencil-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) translateY(0) scale(1.3); }
		15% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 2deg)) translateY(-2px) scale(1.3); }
		30% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) translateY(1px) scale(1.3); }
		45% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 1deg)) translateY(-1px) scale(1.3); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 2deg)) translateY(2px) scale(1.3); }
		75% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.5deg)) translateY(0) scale(1.3); }
	}

	.hover-pencil {
		transition: transform 0.15s ease;
	}

	.tool-item:has(.hover-pencil).hovered {
		animation: pencil-excited 0.6s ease-in-out infinite !important;
	}

	@keyframes pencil-excited {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 5deg)) translateX(3px) scale(1.3); }
		50% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 8deg)) translateX(5px) translateY(-2px) scale(1.3); }
	}

	/* Shavings animation */
	.shavings {
		animation: shavings-drift 3s ease-in-out infinite;
	}

	@keyframes shavings-drift {
		0%, 100% { transform: translate(0, 0) rotate(0deg); }
		50% { transform: translate(1px, -2px) rotate(5deg); }
	}

	/* --------------------------------------------------------------------------- */
	/* 2. PEN - Elegant Flowing Motion */
	/* --------------------------------------------------------------------------- */

	.idle-pen {
		animation: pen-idle var(--dur, 6s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes pen-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) translateY(0) scale(1.3); }
		25% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 0.5deg)) translateY(-1px) scale(1.3); }
		50% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.5deg)) translateY(1px) scale(1.3); }
		75% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) translateY(-0.5px) scale(1.3); }
	}

	.tool-item:has(.hover-pen).hovered {
		animation: pen-poised 0.4s ease-out !important;
	}

	@keyframes pen-poised {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		30% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 5deg)) translateY(5px) scale(1.3); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 8deg)) translateY(-3px) scale(1.3); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 3deg)) translateX(2px) scale(1.3); }
	}

	/* Ink drop pulsing */
	.ink-drop {
		animation: ink-pulse 2s ease-in-out infinite;
	}

	@keyframes ink-pulse {
		0%, 100% { transform: scale(1); opacity: 0.3; }
		50% { transform: scale(1.3); opacity: 0.5; }
	}

	/* --------------------------------------------------------------------------- */
	/* 3. MARKER - Bouncy & Bright */
	/* --------------------------------------------------------------------------- */

	.idle-marker {
		animation: marker-idle var(--dur, 3s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes marker-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) translateY(0) scale(1.3); }
		20% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 2deg)) translateY(-3px) scale(1.3); }
		40% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) translateY(1px) scale(1.3); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 1deg)) translateY(-2px) scale(1.3); }
		80% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 2deg)) translateY(2px) scale(1.3); }
	}

	.tool-item:has(.hover-marker).hovered {
		animation: marker-bounce 0.5s ease-out !important;
		filter: drop-shadow(0 0 15px rgba(212, 245, 66, 0.6));
	}

	@keyframes marker-bounce {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		40% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 10deg)) scale(1.43) translateY(-8px); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 5deg)) scale(1.365) translateY(-3px); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 3deg)) scale(1.326) ; }
	}

	.trail {
		animation: trail-flicker 1.5s ease-in-out infinite;
	}

	@keyframes trail-flicker {
		0%, 100% { opacity: 0.1; }
		50% { opacity: 0.3; }
	}

	/* --------------------------------------------------------------------------- */
	/* 4. ERASER - Wobbly & Apologetic */
	/* --------------------------------------------------------------------------- */

	.idle-eraser {
		animation: eraser-idle var(--dur, 5s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes eraser-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3, 1.3); }
		20% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 1deg)) scale(1.326, 1.274); }
		40% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 0.5deg)) scale(1.274, 1.326); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.5deg)) scale(1.313, 1.287); }
		80% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) scale(1.287, 1.313); }
	}

	.tool-item:has(.hover-eraser).hovered {
		animation: eraser-squish 0.4s ease-in-out infinite alternate !important;
	}

	@keyframes eraser-squish {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3, 1.3); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 2deg)) scale(1.404, 1.105); }
	}

	.crumbs {
		animation: crumbs-shake 0.3s ease-in-out infinite;
	}

	@keyframes crumbs-shake {
		0%, 100% { transform: translate(0, 0); }
		25% { transform: translate(0.5px, -0.5px); }
		75% { transform: translate(-0.5px, 0.5px); }
	}

	/* --------------------------------------------------------------------------- */
	/* 5. BRUSH PEN - Dramatic Painter Strokes */
	/* --------------------------------------------------------------------------- */

	.idle-brush {
		animation: brush-idle var(--dur, 7s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes brush-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) translateY(0) scale(1.3); }
		15% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 2deg)) translateY(-1px) scale(1.3); }
		30% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 3deg)) translateY(2px) scale(1.3); }
		45% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) translateY(-2px) scale(1.3); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 2deg)) translateY(1px) scale(1.3); }
		75% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 3deg)) translateY(-1px) scale(1.3); }
	}

	.tool-item:has(.hover-brush).hovered {
		animation: brush-stroke 0.8s ease-in-out !important;
	}

	@keyframes brush-stroke {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		25% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 15deg)) translateY(5px) translateX(-5px) scale(1.3); }
		50% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 10deg)) translateY(-10px) translateX(8px) scale(1.3); }
		75% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 5deg)) translateY(-5px) scale(1.3); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 5deg)) translateX(3px) scale(1.3); }
	}

	.splotch {
		animation: splotch-grow 4s ease-in-out infinite;
	}

	@keyframes splotch-grow {
		0%, 100% { transform: scale(1); opacity: 0.2; }
		50% { transform: scale(1.2); opacity: 0.35; }
	}

	/* --------------------------------------------------------------------------- */
	/* 6. CRAYON - Resistant Waxy Motion */
	/* --------------------------------------------------------------------------- */

	.idle-crayon {
		animation: crayon-idle var(--dur, 8s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes crayon-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		25% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.8deg)) translateY(1px) scale(1.3); }
		50% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 0.5deg)) translateY(-0.5px) scale(1.3); }
		75% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.3deg)) translateY(0.5px) scale(1.3); }
	}

	.tool-item:has(.hover-crayon).hovered {
		animation: crayon-resist 0.5s ease-in-out infinite alternate !important;
	}

	@keyframes crayon-resist {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) translateX(0) scale(1.3); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 4deg)) translateX(5px) translateY(-2px) scale(1.3); }
	}

	.residue {
		animation: residue-fade 3s ease-in-out infinite;
	}

	@keyframes residue-fade {
		0%, 100% { opacity: 0.3; transform: translate(0, 0); }
		50% { opacity: 0.5; transform: translate(1px, 1px); }
	}

	/* --------------------------------------------------------------------------- */
	/* 7. WASHI TAPE - Fluttering Ribbon */
	/* --------------------------------------------------------------------------- */

	.idle-tape {
		animation: tape-idle var(--dur, 5s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
		transform-origin: left center;
	}

	@keyframes tape-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		20% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 1deg)) scale(1.287, 1.3); }
		40% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 0.5deg)) scale(1.306, 1.3); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 0.8deg)) scale(1.293, 1.3); }
		80% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 0.3deg)) scale(1.302, 1.3); }
	}

	.tool-item:has(.hover-tape).hovered {
		animation: tape-flutter 0.4s ease-in-out infinite alternate !important;
	}

	@keyframes tape-flutter {
		0% { transform: translate(var(--tx), calc(var(--ty) - 3px)) rotate(calc(var(--rot) - 2deg)) scale(1.3, 1.235); }
		100% { transform: translate(var(--tx), calc(var(--ty) - 6px)) rotate(calc(var(--rot) + 2deg)) scale(1.3, 1.17); }
	}

	.curl {
		animation: curl-wave 2s ease-in-out infinite;
		transform-origin: left center;
	}

	@keyframes curl-wave {
		0%, 100% { transform: rotate(0deg); }
		50% { transform: rotate(10deg); }
	}

	/* --------------------------------------------------------------------------- */
	/* 8. PAPERCLIP - Springy Metallic */
	/* --------------------------------------------------------------------------- */

	.idle-clip {
		animation: clip-idle var(--dur, 4s) ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes clip-idle {
		0%, 100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		20% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 2deg)) scale(1.326); }
		40% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 1deg)) scale(1.287); }
		60% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 2deg)) scale(1.313); }
		80% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 1deg)) scale(1.274); }
	}

	.tool-item:has(.hover-clip).hovered {
		animation: clip-spring 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) !important;
	}

	@keyframes clip-spring {
		0% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3); }
		30% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 15deg)) scale(1.17, 1.43); }
		50% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 10deg)) scale(1.365, 1.235); }
		70% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) - 5deg)) scale(1.274, 1.326); }
		100% { transform: translate(var(--tx), var(--ty)) rotate(calc(var(--rot) + 3deg)) scale(1.3); }
	}

	/* --------------------------------------------------------------------------- */
	/* Click Effects Base */
	/* --------------------------------------------------------------------------- */

	.click-effect {
		pointer-events: none;
	}

	/* --------------------------------------------------------------------------- */
	/* Reduced Motion - Disable all animations */
	/* --------------------------------------------------------------------------- */

	@media (prefers-reduced-motion: reduce) {
		.tool-item,
		.tool-item * {
			animation: none !important;
			transition: opacity 0.2s ease !important;
		}

		.tool-item.hovered {
			transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1.3) !important;
			filter: brightness(1.15) drop-shadow(2px 4px 6px rgba(0,0,0,0.15));
		}
	}
</style>
