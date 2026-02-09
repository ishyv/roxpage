# Atmosphere System

The atmosphere system provides a runtime-configurable way to control all decorative and atmospheric effects across the RoxPage site.

## Architecture

The system consists of four main components:

### 1. Registry (`src/lib/atmosphere/registry.ts`)

- **`ATMOSPHERE_DEFAULTS`**: Central source of truth for all configuration keys and their default values
- **`VALIDATION_RULES`**: Validation functions for each configuration key
- **`CONTROL_METADATA`**: UI metadata (labels, types, grouping, hints) for the admin interface
  **`AtmosphereConfig`**: Mutable TypeScript type representing the full configuration
- **`sanitizeConfig()`**: Validates and sanitizes a partial configuration patch

### 2. Runtime Store (`src/lib/atmosphere/runtime.svelte.ts`)

Client-side reactive store implemented as a Svelte 5 rune-based class:

- **`atmosphereRuntime`**: Singleton instance exported
- **`config`**: Reactive getter for the current configuration
- **`applyPatch(patch, broadcast)`**: Merge a partial config update
- **`replaceConfig(newConfig, broadcast)`**: Replace the entire config
- **`resetToDefaults(broadcast)`**: Reset to default values
- **BroadcastChannel integration**: Automatically syncs updates across tabs

### 3. Server Adapter (`src/lib/atmosphere/server-adapter.ts`)

Server-side persistence layer:

- **Storage**: MongoDB singleton document in `site_atmosphere` collection (`_id: "active"`)
- **`loadAtmosphereConfig()`**: Load config from MongoDB (returns defaults if document doesn't exist)
- **`saveAtmosphereConfig(patch)`**: Merge patch with existing config and save
- **`resetAtmosphereConfig()`**: Reset to defaults and save

###4. API Routes

**Public**: `GET /api/atmosphere`  
Returns the current atmosphere configuration. No authentication required.

**Admin**: `/api/admin/atmosphere`

- `GET`: Fetch current config (requires admin auth)
- `PUT`: Update config with partial patch (requires admin auth)
- `DELETE`: Reset to defaults (requires admin auth)

## Configuration Keys

All configuration keys are defined in `ATMOSPHERE_DEFAULTS`. They fall into these categories:

### Global Toggles (boolean)

- `ENABLE_DUST`: Dust motes layer
- `ENABLE_GRAIN_DRIFT`: Paper grain drift animation
- `ENABLE_QUOTE_PARALLAX`: Parallax quotes layer
- `ENABLE_INK_WASH`: Ink wash breathing effect
- `ENABLE_PAGE_SHADOW`: Scroll-responsive page shadow
- `ENABLE_MARGIN_NOTES`: Margin notes feature
- `ENABLE_BOOKMARK_SWAY`: Bookmark sway animation
- `ENABLE_PAGE_TURN`: Page turn overlay
- `ENABLE_NAV_SPINE_HOVER`: Navigation spine hover effect
- `ENABLE_EPHEMERA`: Floating ephemera layer
- `ENABLE_ORNAMENT_STAMPS`: Chapter ornament stamps
- `ENABLE_INK_DRIPS`: Ink drips layer

### Opacity Values (number, 0..1)

- `GRAIN_OPACITY`, `QUOTE_OPACITY`, `PAGE_TURN_OPACITY`, etc.
- `DUST_MIN_OPACITY`, `DUST_MAX_OPACITY`
- `INK_WASH_OPACITY_MIN`, `INK_WASH_OPACITY MAX`
- And many more...

### Durations (string, CSS format)

- `GRAIN_DRIFT_SPEED`: e.g., `"40s"` or `"2.5s"`
- `INK_WASH_DURATION`, `PAGE_TURN_DURATION`, etc.

### Distances (string, CSS units)

- `GRAIN_DRIFT_DISTANCE`: e.g., `"40px"` or `"2rem"`
- `QUOTE_FONT_SIZE`: e.g., `"2.2rem"`

### Numbers (positive)

- `DUST_COUNT`, `EPHEMERA_COUNT`, `INK_DRIP_COUNT` (integers)
- `QUOTE_PARALLAX_STRENGTH`, `QUOTE_DRIFT_SPEED`, etc. (any positive number)

See `src/lib/atmosphere/registry.ts` for the complete list and metadata.

## Validation & Sanitization

Each key has a validation rule that returns an error message or `null`:

- **Booleans**: Must be `true` or `false`
- **Opacity**: Must be a number between 0 and 1
- **CSS Duration**: Must match `/^\d+(\.\d+)?(s|ms)$/` (e.g., `"2s"`, `"500ms"`)
- **CSS Distance**: Must match `/^\d+(\.\d+)?(px|rem|em|%)$/` (e.g., `"40px"`, `"2rem"`)
- **Positive Number**: Must be a number >= 0
- **Positive Integer**: Must be an integer >= 0

The `sanitizeConfig()` function:

1. Ignores unknown keys
2. Validates each value using the appropriate rule
3. Logs a warning and skips invalid values (falls back to default)
4. Returns a clean partial config

## Usage

### In the Root Layout (`src/routes/+layout.svelte`)

On mount, the layout:

1. Fetches `/api/atmosphere`
2. Calls `atmosphereRuntime.replaceConfig(config)`
3. The runtime automatically applies CSS variables and broadcasts to other tabs

### In Components

Components should consume atmosphere config in one of two ways:

1. **Direct store access** (for reactive values):

   ```svelte
   <script>
     import { atmosphereRuntime } from '$lib/atmosphere/runtime.svelte';
   </script>

   {#if atmosphereRuntime.config.ENABLE_DUST}
     <DustLayer count={atmosphereRuntime.config.DUST_COUNT} />
   {/if}
   ```

2. **CSS variables** (for certain properties):
   ```css
   .grain-layer {
   	opacity: var(--atmo-grain-opacity);
   	animation-duration: var(--atmo-grain-drift-speed);
   }
   ```

### In the Admin UI (`src/routes/admin/atmosphere/+page.svelte`)

The admin page:

1. Loads the current config from `/api/admin/atmosphere`
2. Displays grouped controls (toggles, sliders, inputs) based on `CONTROL_METADATA`
3. On change, debounces and calls `atmosphereRuntime.applyPatch()` for live preview
4. Broadcasts updates via BroadcastChannel to all open tabs
5. On save, sends a `PUT` request to `/api/admin/atmosphere`

## Live Preview

1. Admin changes a value in the UI
2. `atmosphereRuntime.applyPatch()` is called (debounced 100ms)
3. The runtime:
   - Updates the reactive `config` state
   - Applies CSS custom properties
   - Broadcasts via BroadcastChannel
4. All open tabs (including the public page) receive the broadcast and update instantly
5. Changes are only persisted when the admin clicks "Save"

## CSS Variables Applied

The runtime automatically sets these CSS custom properties:

- `--atmo-grain-opacity`
- `--atmo-quote-opacity`
- `--atmo-page-shadow-intensity`
- `--atmo-margin-note-opacity`
- `--atmo-page-turn-opacity`
- `--atmo-grain-drift-speed`
- `--atmo-page-turn-duration`
- `--atmo-grain-drift-distance`
- `--atmo-quote-font-size`
- `--atmo-bookmark-sway-idle`
- `--atmo-bookmark-sway-hover`

Components consuming these values will automatically react to changes.

## Error Handling

### Client-Side

- Invalid values are ignored and logged to console
- Network failures fall back to defaults
- Admin UI shows error states and allows retry

### Server-Side

- Missing or invalid database documents fall back to defaults
- Invalid keys/values are sanitized out
- Errors are logged but don't crash the server

## Offline Behavior

- If `PUT` fails, the admin UI shows an error toast
- Local preview state is kept (not lost)
- User can retry saving manually

## BroadcastChannel

The system uses the `atmosphere_updates` channel to sync changes across tabs:

```js
{
  type: 'atmosphere_patch',
  patch: { ... }  // Partial config
}
```

- Admin tab broadcasts on every change
- Public tabs listen and apply patches
- No toast spam for public users (only admin sees save status)

## Extending the System

To add a new configuration key:

1. Add the default value to `ATMOSPHERE_DEFAULTS`
2. Add a validation rule to `VALIDATION_RULES`
3. Add UI metadata to `CONTROL_METADATA` (label, type, group, hint, order)
4. (Optional) Add a CSS variable mapping in `AtmosphereRuntime.#applyCssVars()`
5. Update components to consume the new key

The admin UI will automatically show the new control!

##Performance Considerations

- **Debouncing**: Preview updates are debounced to 100ms to avoid excessive re-renders
- **BroadcastChannel**: Lightweight and efficient for cross-tab communication
- **CSS Variables**: Updating CSS vars is fast and doesn't require component re-renders
- **Admin Mode**: The runtime knows when it's in admin mode to avoid spamming toasts

## Testing Checklist

Manual testing steps:

1. **Basic Flow**:
   - Run `bun run dev`
   - Open public page in Tab A
   - Open `/admin/atmosphere` in Tab B
   - Verify admin page loads and shows grouped controls

2. **Live Preview**:
   - Change a toggle in Tab B
   - Verify Tab A updates immediately (e.g., dust motes appear/disappear)
   - Change an opacity slider
   - Verify Tab A reflects the change in real-time

3. **Save/Revert**:
   - Make several changes
   - Click "Save" → status should show "Saved"
   - Refresh Tab A → changes should persist
   - Make more changes
   - Click "Revert" → should go back to saved state

4. **Reset to Defaults**:
   - Change multiple values
   - Click "Reset to Defaults"
   - Verify all controls reset to default values
   - Save to persist the reset

5. **Validation**:
   - Enter invalid values:
     - Opacity: `5` → should clamp or show error
     - Duration: `"lol"` → should show error
     - Count: `-10` → should show error
   - Verify sanitizer prevents crashes

6. **Offline**:
   - Disable network
   - Try to save
   - Verify error message is shown
   - Verify local preview state is retained

## File Locations

- **Registry**: `src/lib/atmosphere/registry.ts`
- **Runtime**: `src/lib/atmosphere/runtime.svelte.ts`
- **Server Adapter**: `src/lib/atmosphere/server-adapter.ts`
- **Public API**: `src/routes/api/atmosphere/+server.ts`
- **Admin API**: `src/routes/api/admin/atmosphere/+server.ts`
- **Admin UI**: `src/routes/admin/atmosphere/+page.svelte`
- **Layout Integration**: `src/routes/+layout.svelte`
- **Storage**: MongoDB collection `site_atmosphere`, document `_id: "active"`
