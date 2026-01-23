# Motion Rules

## Allowed motion

- Reveal/intro animations
- Hover micro-interactions (lift, sheen, tiny wiggle)
- Special effects like light sweep overlays (if already in system)

## Idle animation policy

- Must be transform-only (no layout shift)
- Use transform-origin near bottom for hanging/tilting artifacts
- Reduce-motion disables all non-essential animation

## No-go

- Constant busy loops everywhere
- High-frequency shaking
- Anything that causes scroll jank on mobile

## Required

- Respect prefers-reduced-motion
- Provide fallbacks for backdrop-filter / mask-image features
