# Tasks

## 1. Single-owner token layer

- [x] 1.1 Move every semantic alias that resolves through palette HSL into theme.ts light and dark objects as the single owner, and delete the duplicate alias block from the tokens.css :root rule. Verify no --surface-*, --text-*, --divider, or --status-* alias is declared in both tokens.css and theme.ts.
- [x] 1.2 Keep tokens.css limited to scheme-independent values (type, spacing, radii, layout, control height, field-decorator margins). Verify the app still resolves every alias at runtime by running pnpm test:vue and pnpm typecheck:vue.
- [x] 1.3 Confirm global.css first-paint fallbacks remain so the body paints before applyTheme. Verify by loading the app with JavaScript disabled and checking the page background is not transparent.

## 2. Shared helpers and ripple

- [x] 2.1 Express divider and status-text roles through the single-owner theme.ts aliases so a repeated pattern has one definition and no per-page literal. Components read the alias inline (var(--divider), var(--color-danger), var(--text-secondary)). No redundant helper classes are added, since the app already reads these aliases directly and the aliases resolve in light, dark, and every named theme, verified by the theme token-existence tests.
- [x] 2.2 Add an opt-in ripple prop to SpacedVarCard that forwards to Varlet, and keep PostCard using it. Verify PostCard still shows ripple and a new selectable card gains it by passing the prop.
- [x] 2.3 Reuse the PostCard press treatment on the selectable directory entity cards by giving them the same Varlet ripple. Static thread and instance rows keep no fake press feedback, because their only targets are inner links and Varlet buttons. Equivalent selectable controls use Varlet's native ripple rather than a hand-written hover/active background.

## 3. Bring off-theme surfaces onto tokens

- [x] 3.1 Rebuild EmbedPost.vue on the semantic surface, text, and status tokens instead of its literal dark palette, keeping its compact h1 and standalone embed behavior. Verify it follows light, dark, and a named theme in both directions.
- [x] 3.2 Remove hardcoded hex fallbacks from component styles so each status and divider role reads the shared theme.ts alias from task 2.1. Verify no var(--color-*, #hex) fallback and no bare hex status color remains in vue-app/src/components outside an allowlist.
- [x] 3.3 Map magic border-radius values in PostDiscussion.vue, AccountSettings.vue, VoteDetails.vue, MarkdownEditor.vue, AdminUserDetail.vue, and SiteUserManagement.vue to --radius-sm or --radius-md. Verify no numeric border-radius literal remains outside an allowlist.
- [x] 3.4 Replace the PostComposer custom box-shadow with the existing elevation role. Verify the composer overlay keeps its perceived elevation in both themes.

## 4. Vue theme scope

- [x] 4.1 Confirm namedThemePalettes in theme.ts, the AccountSettings theme selector, and public-vue/assets/css/themes/ list the same twelve named themes plus light, dark, and system. Verify each legacyThemeNames entry has a served css file with a check in the test set.
- [x] 4.2 Verify each of the twelve named themes resolves every semantic alias (surface, text, divider, status) with readable contrast, since named themes override only primary and body. Add a focused test asserting the required semantic tokens exist for a named theme apply.
- [x] 4.3 Leave the shared scss theme sources and webpack build-themes-list.ts untouched. Verify the legacy webpack build and the Vue build both still succeed with pnpm build:vue and the existing theme list unchanged.

## 5. Verification and docs

- [x] 5.1 Add source-scan tests asserting no hex color literals and no numeric border-radius in vue-app/src/views and vue-app/src/components outside a small allowlist. Verify pnpm test:vue passes with the scans.
- [x] 5.2 Run pnpm typecheck:vue, pnpm test:vue, and pnpm build:vue and confirm all pass.
- [x] 5.3 Review EmbedPost, PostDiscussion, AccountSettings, PostComposer, HomeFeed, and Search in light and dark at 320, 768, and 1280 px, and confirm interaction feedback, radii, and surfaces match the spec.
- [x] 5.4 Update docs-varlet-audit.md so the component and style inventory matches the source after the ripple, helper, and token changes.
