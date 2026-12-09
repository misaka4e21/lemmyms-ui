# Tasks

## 1. Token foundation

- [x] 1.1 Create `vue-app/src/styles/tokens.css` with the MD2 type roles, spacing, radii, layout widths, control height, and field-decorator margins from `design.md`. Verify the file is imported and `pnpm dev:vue` starts with no missing styles.
- [x] 1.2 Move the base, shell, Markdown, focus, and shared page-layout rules from the `<style>` block in `App.vue` to `vue-app/src/styles/global.css`, set the device default font stack on `html body` and `#app`, then import both style files in `main.ts`. Verify `App.vue` has no global style block, `pnpm test:vue` still passes, and a named theme leaves the computed font family unchanged.
- [x] 1.3 Add `--color-outline-variant` and the semantic aliases from `design.md` to both palettes in `vue-app/src/services/theme.ts`. Verify a new theme test asserts that every required alias and outline token exists in both palettes.
- [x] 1.4 Update `applyTheme` and the `theme-color` meta value in `vue-app/index.html` so the browser chrome follows the active primary color. Verify the light and dark values in a jsdom test and confirm the initial HTML no longer uses `#6750a4`.
- [x] 1.5 Add a source test that fails when `--color-surface`, `--color-on-surface`, `--color-error-container`, or `--color-on-error-container` appears in a Vue style. Verify the test passes on the current tree and fails when one of those names is added temporarily.
- [x] 1.6 Remove the hardcoded Roboto declarations from `EmbedPost.vue` and use the shared font token. Verify `rg -n 'Roboto' vue-app/src` returns no matches and the embed page keeps its layout at 320px and 800px.

## 2. Shared components and form controls

- [x] 2.1 Add `vue-app/src/components/layout/PageHeader.vue` with the eyebrow, title, intro, metadata, and actions slots from `design.md`. Verify a component test renders one `h1#page-title` with the display role and the expected eyebrow.
- [x] 2.2 Add `vue-app/src/components/layout/FilterPanel.vue` using `var-paper` with `variant="outlined"` and `:radius="4"`. Verify a component test renders the paper surface with the shared filter-panel class and slot content.
- [x] 2.3 Add `vue-app/src/components/layout/TopbarIconButton.vue` as a 48px round text button and use it for the app-bar menu, theme, notifications, invitations, avatar, and logout controls. Verify the shell test still finds every control and the logout button has the same shape as the others.
- [x] 2.4 Update `LocalizedTextField.vue` to keep the external label, pass `:hint="false"` to `var-input`, and use the shared label, control, and hint spacing. Verify a component test asserts the visible label, the non-floating hint mode, and the error and hint slots.
- [x] 2.5 Update `LocalizedSelect.vue` to render the external label span, pass `:hint="false"` to `var-select`, and keep a placeholder only for an empty multiple select. Verify a component test asserts the label, selected value, and non-floating hint mode.
- [x] 2.6 Apply the shared form-grid gap, label weight, hint size, and 44px control row to the forms that use the localized controls. Verify mixed text and select rows align at 768px and 1280px.
- [x] 2.7 Run the shared layout and form-control component tests together. Verify `pnpm test:vue` passes for the new tests.

## 3. Page layout migration

- [x] 3.1 Apply `PageHeader`, the wide width role, and `FilterPanel` to HomeFeed, Communities, Instances, and MultiCommunities. Verify their tests pass and the four pages share title and filter alignment at 1280px.
- [x] 3.2 Apply `PageHeader`, the wide width role, and a `var-paper` entity header to Community and MultiCommunity. Verify their tests pass and the header actions wrap without overflow at 768px.
- [x] 3.3 Apply `PageHeader` and the standard width role to Search, Profile, Notifications, Modlog, and Reports. Verify their tests pass and the page titles use the same display role.
- [x] 3.4 Apply the auth width role and shared title, card, and field styles to Login, LoginReset, PasswordChange, VerifyEmail, and OAuthCallback. Verify their tests pass and the card content does not exceed 36rem.
- [x] 3.5 Apply `PageHeader` and the standard width role to AccountSettings, AdminSettings, AdminUserDetail, CommunitySettings, MultiCommunitySettings, PendingFollows, CommunityInvitations, and RegistrationApplications. Verify their tests pass and two-column settings grids stack at 64rem.
- [x] 3.6 Apply the form width role and shared field spacing to PostForm, CommunityForm, MultiCommunityForm, PrivateMessageCreate, Setup, and Signup. Verify their tests pass and form controls keep labels and hints at 320px.
- [x] 3.7 Limit the PostDiscussion body and LegalInformation text to the reading measure while keeping the standard outer width. Verify the discussion test passes and post text stays within the measure at 1280px.
- [x] 3.8 Replace the page-specific 480px, 760px, 42rem, 55rem, 38rem, and 22.5rem media queries with the shared 30, 40, 48, 64, and 75rem breakpoints. Verify `rg -n '480px|760px|42rem|55rem|38rem|22\.5rem' vue-app/src -g '*.vue'` returns no matches and the responsive checks still pass.

## 4. Surfaces, Varlet replacements, and documentation

- [x] 4.1 Replace the hand-drawn surfaces in HomeFeed, Communities, Community, MultiCommunity, MultiCommunities, Instances, Search, and Profile with `FilterPanel` or `var-paper`. Verify `rg -n 'background: var\(--color-surface-container, #fff\)' vue-app/src -g '*.vue'` returns no page-level panels.
- [x] 4.2 Remove page-level `--card-border-radius` and one-off card padding overrides, keeping only the shared compact and roomy card roles. Verify `rg -n -- '--card-border-radius: (0\.75rem|1rem)' vue-app/src -g '*.vue'` returns no matches.
- [x] 4.3 Replace the AdultConsentGate native buttons and local section surface with `var-popup`, `SpacedVarCard`, and `var-button`. Verify the component test covers the continue and back actions and keyboard focus stays inside the gate.
- [x] 4.4 Replace the suggested-title native button in PostForm with a Varlet text button. Verify the PostForm test still applies the suggestion and no native button remains in the file.
- [x] 4.5 Run a native-control audit across `vue-app/src` and document the remaining semantic `form`, `label`, `a`, heading, media, and iframe elements. Verify `rg -n '<button|<input|<select|<textarea' vue-app/src -g '*.vue'` returns only documented exceptions.
- [x] 4.6 Update `docs-varlet-audit.md` and `docs/vue3-application.md` with the token layer, device font stack, shared layout components, form label model, and current component inventory. Verify the documented exceptions match the source audit.

## 5. Theme and dark-mode verification

- [x] 5.1 Replace the undefined color names in AdultConsentGate, PostComposer, PostDiscussion, MarkdownEditor, AdminUserDetail, and SiteUserManagement with the semantic aliases. Verify the source scan from task 1.5 passes and the affected tests still pass.
- [x] 5.2 Add a component test for AdultConsentGate and the error surfaces that renders both light and dark palettes. Verify the card, border, and status text resolve without light-only fallback values.
- [x] 5.3 Check the light, dark, and named theme palettes and the device font on the representative pages, then record the theme-color values. Verify every page keeps readable text, a matching browser theme color, and the expected font family.

## 6. Integration verification

- [x] 6.1 Run `pnpm test:vue`, `pnpm typecheck:vue`, and `pnpm build:vue`. Verify all three commands pass.
- [x] 6.2 Review HomeFeed, Communities, PostDiscussion, Profile, Login, AccountSettings, AdminSettings, and Notifications at 320, 768, and 1280px in light and dark themes, including one long-label locale. Verify titles, filters, forms, cards, and theme colors align, the computed font-family matches the device stack in light, dark, and one named theme, and no horizontal overflow appears.
- [x] 6.3 Run the final source audit for native buttons, undefined color names, duplicate page-header rules, and page-specific card radii. Verify every remaining exception is listed in `docs-varlet-audit.md`.
