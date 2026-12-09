# Proposal

## Why

The Vue client uses Varlet components and an MD2 palette, but each view still defines its own title size, spacing, card radius, panel surface, and form label treatment. Those local choices have drifted enough to break dark-mode surfaces and make text fields, selects, and page headers disagree on alignment. A shared style layer now keeps the remaining migration work from adding more one-off CSS.

## What Changes

- Add shared design tokens for the MD2 type scale, line heights, spacing, corner radii, layout widths, and semantic color aliases.
- Correct the color tokens that currently fall back to light-only values in dark mode, and keep the browser theme color aligned with the active palette.
- Add shared page-header, filter-panel, and form-field patterns built on Varlet components.
- Replace the three native buttons and the page-level surface divs with Varlet buttons, cards, and papers where a suitable component exists.
- Normalize form labels, control heights, icon-button shapes, page width roles, and responsive breakpoints.
- Use the device default font stack for interface text, including the embed route and named themes. Do not load or name a bundled webfont.
- Update the Varlet audit documentation so its component inventory matches the source.

No API, backend, route, permission, or persisted-preference behavior changes.

## Capabilities

### New Capabilities

- `interface-style-system`: shared MD2 visual tokens, component selection rules, page layout conventions, form control alignment, and light and dark theme correctness.

### Modified Capabilities

None. The change preserves every existing UI capability and changes only how the interface is styled.

## Impact

Affected code includes `vue-app/src/App.vue`, a new shared style entry, `vue-app/src/services/theme.ts`, the shared localized controls, page-level views and components with local surface or title rules, `vue-app/src/views/EmbedPost.vue`, `vue-app/index.html`, and `docs-varlet-audit.md`. The change adds no backend dependency. It may change visual density, card appearance, and page widths, so visual review is part of acceptance.
