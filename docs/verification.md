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

## How To Verify OG Tags

- Start local server: `bunx vite dev --host 127.0.0.1 --port 4173 --strictPort`
- Fetch `/schedule` HTML and inspect head tags order:
  `Invoke-WebRequest http://127.0.0.1:4173/schedule -UseBasicParsing | Select-Object -ExpandProperty Content`
- Confirm there is exactly one `og:image` and it is absolute with deterministic version:
  `https://.../api/og/schedule.png?v=<updatedAt-based-value>`
- Confirm `src/app.html` has no `og:*` or `twitter:*` tags.
- Validate image endpoint headers:
  `Invoke-WebRequest http://127.0.0.1:4173/api/og/schedule.png -UseBasicParsing | Select-Object -ExpandProperty Headers`
- Verify `Content-Type` is `image/png` and cache header is present.
