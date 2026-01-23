# Verification

## Required commands (use bun)

- bun install
- bun dev (manual check)
- bun build
- bun lint (if present)
- bun check / typecheck (if present)

## Manual visual verification checklist

- Desktop + mobile screenshots for touched sections
- Reduced motion: animation disabled
- No layout shift from animations (transform-only confirmed)
- Mobile scroll: no flashing / reflow jank
- Safari/iOS risky features have fallbacks or degrade cleanly

## Proof format

- Files changed list
- Before/after screenshots
- Command outputs pasted (or summarized with logs attached)
