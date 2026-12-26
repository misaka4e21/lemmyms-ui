# Design

## Context

See proposal.md for motivation. The Vue theme service at vue-app/src/services/theme.ts owns the light and dark HSL palettes and the twelve named theme primaries, and it applies them through the Varlet StyleProvider. The token file at vue-app/src/styles/tokens.css owns the MD2 type scale, spacing, radii, layout widths, and a block of semantic aliases (--surface-page, --surface-card, --text-primary, --divider, and the status aliases) under :root. Those same semantic aliases are also restated inside both the light and dark objects in theme.ts, so a role has two definitions. Named themes resolve by spreading the active light or dark object and overriding only --hsl-primary and optionally --hsl-body, which is why they already pick up the alias layer.

Current drift against the interface-style-system spec, measured in the source: views/EmbedPost.vue sets its own dark palette with literals (#171717, #eee, #444, #8fc7ff, #9d3030); about a dozen component styles carry hardcoded fallbacks such as var(--color-danger, #b00020) and var(--color-on-surface-variant, #625b71); views/PostDiscussion.vue uses border-radius 8px and 12px, AccountSettings.vue uses 8px, and VoteDetails.vue, MarkdownEditor.vue, AdminUserDetail.vue, and SiteUserManagement.vue use 0.5rem; components/PostComposer.vue sets a custom box-shadow 0 -8px 32px #0003; and ripple is applied only on components/PostCard.vue. Nine files repeat a border-bottom 1px solid var(--color-outline, ...) row-divider rule with differing fallbacks.

On theme scope, the Vue namedThemePalettes set and public-vue/assets/css/themes/ already agree on the same twelve names (darkly, darkly-red, darkly-compact, darkly-pureblack, litely, litely-red, litely-compact, vaporwave-dark, vaporwave-light, i386-dark, RBlind-Dark, RBlind-Light), plus light, dark, and system. The shared sources under src/assets/css/themes/ (the scss files, _variables files, and the rblind folder) are still imported by the legacy webpack app through src/server/utils/build-themes-list.ts, so they are Vue-shared assets rather than Vue dead code and stay out of scope.

## Goals / Non-Goals

**Goals:**

- Give each token one owning definition so the alias layer is not written twice.
- Remove off-theme and magic-value styling from the affected components and route it through tokens.
- Make ripple and focus feedback consistent across standard interactive Varlet surfaces.
- Keep the selectable and served Vue theme set equal to light, dark, system, and the twelve named themes, without touching the webpack theme sources.
- Factor the repeated row-divider and status-color patterns into shared helpers.

**Non-Goals:**

- Changing the MD2 design target, the small-radius and elevation scale, or the brand palette.
- Reverting the locked decisions: device font stack, external form labels, named themes, three-column shell with mobile drawer, no bottom nav, no inline compose, and the single top-bar create-post action.
- Adding components, routes, backend calls, a visual regression service, or new themes.
- Renaming the Material 3 style color-role tokens such as --color-surface-container. The interface keeps the MD2 shape and elevation choices unchanged even though these names follow the Material 3 role vocabulary.
- Deleting or editing shared theme sources under src/assets/css/themes/.

## Decisions

### Single owner for semantic aliases

Keep theme.ts as the owner of every semantic alias that resolves through palette HSL, since it already re-declares them per light and dark palette and can vary them by named theme. Delete the duplicate alias block from the tokens.css :root rule. tokens.css keeps only scheme-independent values: type, spacing, radii, layout, control height, and the field-decorator margins. global.css keeps its first-paint fallbacks such as var(--surface-page, #f7f5fa) so the body still paints before applyTheme runs.

Alternative: keep tokens.css :root as the single owner and drop the aliases from theme.ts. Rejected because named themes swap --hsl-body and --hsl-primary at apply time, and aliases defined once against --color-* would not re-resolve per theme unless they lived in the object the StyleProvider applies.

### Ripple and feedback coverage

Apply ripple through the shared wrappers instead of per page. SpacedVarCard gains an opt-in ripple prop that PostCard already sets, so other selectable cards reuse the same treatment without a new component. Primary and selectable Varlet buttons keep the library ripple default. Semantic rows that are not Varlet buttons, such as thread rows, instance rows, and directory entity cards, reuse the existing PostCard press treatment so equivalent controls feel alike. No custom ripple implementation is added.

Alternative: add a global v-ripple directive on every clickable element. Rejected because Varlet components already carry ripple so the directive would double it on buttons, and anchors and semantic rows need a targeted treatment rather than a blanket directive.

### Repeated-pattern helpers

Add small shared classes in global.css for the divider role and the status text colors, reading the existing tokens, and replace the per-file border-bottom divider rules and status color rules with them. Rebuild EmbedPost.vue on the semantic surface and text tokens instead of its literal dark palette, while keeping its compact h1 and standalone embed behavior. Map the magic radii to --radius-sm or --radius-md, and map the PostComposer custom shadow to the existing elevation role.

Alternative: add a component for each pattern. Rejected for dividers and status text, since those are pure CSS roles. The wrappers that carry behavior (SpacedVarCard, FilterPanel, TopbarIconButton) already exist.

### Theme scope stays Vue-only

Treat the supported Vue set as light, dark, system, plus the twelve names in namedThemePalettes, which prepare-vue-public.mjs mirrors into public-vue. Verify these three stay in sync and that each named theme resolves every semantic token, and make the settings selector read the same list. Leave the shared scss sources and the webpack build-themes-list.ts untouched, since the legacy app still uses them.

Alternative: prune src/assets/css/themes/ down to the twelve. Rejected because those files are the source for both frontends, so removing them would break the webpack build and sits outside the Vue scope.

### Verification

Reuse pnpm typecheck:vue, pnpm test:vue, and pnpm build:vue. Add source scans to the style test set: no hex color literals or numeric border-radius in vue-app/src/views and vue-app/src/components outside a small allowlist, and every legacyThemeNames entry has a served css file. Review EmbedPost, PostDiscussion, AccountSettings, PostComposer, HomeFeed, and Search in light and dark at 320, 768, and 1280 px.

## Risks / Trade-offs

- [Removing the tokens.css aliases can break a style that reads --surface-page before applyTheme runs] -> main.ts applies the theme before mount, and global.css keeps the first-paint fallback, so the body still paints.
- [Ripple on semantic rows can look like a card press on a plain list] -> Reuse the existing PostCard treatment, keep ripple to surfaces the spec calls primary action or selectable row, and review row density.
- [Tokenizing EmbedPost changes its fixed dark look] -> It renders inside other sites, so check contrast in both schemes rather than assuming the app background.
- [Token scans can flag legitimate literals such as pure-white overlays] -> Keep a narrow allowlist in the test rather than loosening the rule everywhere.
- [No webfont is introduced, so only shape and feedback change] -> Existing 320 and 1280 px type review still applies.

## Migration Plan

1. Move the semantic aliases to theme.ts as the single owner and delete the duplicate tokens.css :root aliases.
2. Add the shared divider and status-color helpers to global.css, and the ripple opt-in to SpacedVarCard.
3. Convert EmbedPost.vue to the semantic tokens, then remove hex fallbacks, magic radii, and the custom shadow across the affected components group by group.
4. Reconcile the Vue theme set: confirm legacyThemeNames, the settings selector, and public-vue/assets/css/themes/ list the same twelve, and verify named-theme token resolution.
5. Add the source-scan assertions and run typecheck:vue, test:vue, build:vue, and the visual review; update docs-varlet-audit.md.

Rollback is a source revert. No data, route, API, or preference migration is involved.

## Open Questions

None. Theme-asset ownership and the ripple mechanism are both resolved above.
