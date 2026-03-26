# Fanmade | RoxPage - VTuber Landing Page

**RoxPage** is a VTuber personal website for "VRox" (roxannexp). It features an immersive "Notebook / Artist Desk" aesthetic with interactive decorations, physics-based elements, and a cohesive visual theme.

- **Live Site:** [https://roxxannexp.com](https://roxxannexp.com) (or https://roxpage.vercel.app/)
- **Primary Language:** English
- **Framework:** Svelte 5 + SvelteKit 2
- **Styling:** Tailwind CSS 4 with custom design tokens
- **Database:** MongoDB
- **Package Manager:** Bun

## Features
- **Dynamic Breathing Lighting:** A subtle ambient lighting system animates CSS variables on a 14-second cycle with warm/neutral/cool phases using `color-mix()`.
- **Physics Decorations:** Interactive paper scraps and wind simulations powered by InteractJS and GSAP.
- **Lore & Schedule API:** Built-in MongoDB integrations for managing live stream schedules and expandable lore cards.
- **Modern Architecture:** Uses Svelte 5 Runes natively (`$state`, `$derived`, `$props`) for top-tier reactive performance.

## Prerequisites
- [Bun](https://bun.sh/) installed locally.
- A MongoDB cluster/URI (if you plan to use the schedule/admin backend).
- (Optional) Twitch API credentials for live status pulling.

## Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <repo-url>
   cd RoxPage
   ```

2. **Install dependencies:**
   ```bash
   bun install
   ```

3. **Configure Environment Variables:**
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   Fill in your actual API keys and database URI inside `.env`.

4. **Run the Development Server:**
   This command also runs the prebuild hook to generate gallery assets automatically:
   ```bash
   bun run dev
   ```
   Open `http://localhost:5173` in your browser.

## Build for Production

1. Create a production build:
   ```bash
   bun run build
   ```

2. You can preview the optimized build locally:
   ```bash
   bun run preview
   ```

## Key Technologies
- **SvelteKit 2 & Vite 7** - Core framework and bundler
- **Tailwind CSS 4** - Styling system, combined with custom CSS tokens
- **GSAP & InteractJS** - For physics, micro-animations, and drag-and-drop elements
- **Svelte-Fa** - FontAwesome icon framework
- **MongoDB** - Native driver connection for schedule/lore card backend
