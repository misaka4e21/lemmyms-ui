# Proposal

## Why

The Vue client already runs on a deliberate Material Design 2 token layer built on Varlet, and the `interface-style-system` spec says standard controls, shared tokens, and complete light/dark themes are required. A scan of the current 84 styled components shows the interface drifts from that spec: `EmbedPost.vue` hardcodes a full palette, magic radii and one-off shadows appear across pages, hex status-color fallbacks repeat in about a dozen files, and ripple feedback reaches only `PostCard`. The design rules also mix Material 2 shape with Material 3 color-role names and leave theme assets in the repo that the Vue build never loads. Tightening the system and clearing that drift now keeps later feature work from adding more page-local CSS.

## What Changes

- Bring every surface back to the shared MD2 token system. Replace hardcoded colors, magic radii, and one-off shadows in page styles with existing tokens, and rebuild `EmbedPost.vue` so it follows the active theme.
- Make interaction feedback consistent with Material. Add Varlet ripple to the interactive surfaces that lack it so press, focus, and hover states agree across the app.
- Scope theming to the themes this Vue frontend supports. Keep the selectable set equal to light, dark, system, and the twelve named palettes the Vue build loads, confirm each one resolves every semantic token, and stop the Vue style layer from reaching into the legacy webpack theme list or extra-theme folder.
- Clean up and abstract the style layer. Remove the `:root` semantic aliases that duplicate `theme.ts`, factor the repeated row-divider and other shared patterns into global helpers or existing wrapper components, and give the token layer a single source of truth.
- Keep the locked decisions intact: device default font stack, external form labels, the brand-red palette, the desktop three-column shell with a mobile drawer, the MD2 small radius and elevation scale, and no bottom navigation or inline compose prompt. The change touches only Vue-owned theme wiring and leaves the shared theme sources the legacy webpack app still uses in place.

No route, API, permission, or persisted-preference behavior changes. This is a visual and style-code change with no data migration.

## Capabilities

### New Capabilities

None. The visual system already has an owning capability.

### Modified Capabilities

- `interface-style-system`: tighten the token, surface, and theme requirements so shared tokens are the single source (no duplicated alias layer), require interaction feedback (ripple, focus, press) to be consistent, require the app-wide theme set to stay scoped to what the Vue frontend loads, and add a requirement that styling is centralized rather than re-declared per page.

## Impact

Affected code lives under `vue-app/`: `styles/tokens.css`, `styles/global.css`, `services/theme.ts`, the `SpacedVarCard` wrapper, and the off-theme or magic-value views and components (`views/EmbedPost.vue`, `views/PostDiscussion.vue`, `components/PostComposer.vue`, `components/VoteCounts.vue`, and the files carrying repeated hex fallbacks or one-off radii). The Vue theme list is reconciled against the twelve served css files without deleting shared theme sources. `docs-varlet-audit.md` is updated so the component inventory matches the source. Varlet stays the component library and MD2 stays the design target. The shell keeps its single top-bar create-post action, so no floating action button is introduced here.

