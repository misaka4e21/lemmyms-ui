# Tasks

## 1. Client search support

- [x] 1.1 Add `search_term?: string` to the `AdminListUsers` declaration in `patches/lemmy-js-client@1.0.0-low-bandwidth-mode.2.patch`, reapply the patch with `pnpm install --offline`, and verify the installed `node_modules/lemmy-js-client/dist/types/AdminListUsers.d.ts` contains the field.
- [x] 1.2 Update `SiteUserManagement.vue` to send the trimmed `search_term` and add a 300 ms debounce plus Enter handling. Verify with a component test that one input change produces one request with the expected term.
- [x] 1.3 Add a request sequence guard and reset the cursor when the search term changes. Verify a component test where an older response resolves after a newer response and the newer result remains.
- [x] 1.4 Replace the page-local search expectations in `SiteUserManagement.test.ts` with server-search expectations, including a search followed by pagination. Verify `pnpm test:vue -- SiteUserManagement` passes.

## 2. Filters, sort, and email visibility

- [x] 2.1 Replace the `Active` option with `All` and `Banned`, send `banned_only` only for Banned, and add Newest and Oldest sort through `sort`. Verify request payloads in `SiteUserManagement.test.ts`.
- [x] 2.2 Add a `Show emails` and `Hide emails` control and hide email cells by default. Verify tests for the hidden default, reveal, and hide again.
- [x] 2.3 Add the new localized labels with English defaults and verify the component renders them through the existing localization setup.

## 3. User detail route and actions

- [x] 3.1 Add `loadAdminUser` to `routeLoaders.ts` using `loadCurrentUser` and `apiFetch` for `/api/v4/admin/users/{person_id}`. Verify route loader tests cover administrator success, non-administrator skip, and API failure.
- [x] 3.2 Add the `/admin/users/:person_id` route to `router.ts` with `requiresAuth` and the new loader. Verify router tests resolve the route and invoke the loader.
- [x] 3.3 Create `AdminUserDetail.vue` with account details, loading, authorization, and backend-error states. Verify component tests for each state.
- [x] 3.4 Add make/remove administrator, ban/unban, and purge actions using the existing API methods, including reason, confirmation, and current-session updates. Verify tests assert the request payloads, disabled states for administrator and self targets, and backend denial handling.
- [x] 3.5 Link user names in the list to the detail route and return to the users tab after a purge. Verify the list navigation test and `AdminSettings` tab initialization from `?tab=users`.

## 4. Split the admin settings view

- [x] 4.1 Extract the site tab into `components/admin/AdminSiteSettingsPanel.vue`, move its form state and handlers, and keep the existing markup and CSS values. Verify `AdminSettings.test.ts` still edits site settings and removes icons and banners.
- [x] 4.2 Extract the rate limit and instance policy tabs into their own components, keeping the current request payloads and list refresh behavior. Verify the existing admin tests and add focused tests for both panels.
- [x] 4.3 Extract the emoji and authentication tabs into their own components, keeping create, edit, delete, and refresh behavior. Verify the existing admin tests and add focused tests for both panels.
- [x] 4.4 Reduce `AdminSettings.vue` to the shell, tab bar, and authorization state, removing unused imports and state. Verify `pnpm typecheck:vue` and `pnpm test:vue -- AdminSettings` pass.
- [x] 4.5 Check every tab in a running build against the pre-split page and confirm layout, labels, and controls are unchanged. Verify with a manual pass at desktop and narrow widths.

## 5. Integration checks

- [x] 5.1 Run `pnpm typecheck:vue`, `pnpm test:vue -- SiteUserManagement AdminUserDetail AdminSettings routeLoaders router`, and `pnpm build:vue`. Verify all commands pass.
- [x] 5.2 Against a backend build that includes `search_term` and `/admin/users/{person_id}`, verify a search that matches a user beyond the first page, a banned filter, email reveal, detail actions, and a purge return to the user list.
