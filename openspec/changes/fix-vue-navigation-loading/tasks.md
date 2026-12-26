# Tasks

## 1. Shared navigation data loading

- [ ] 1.1 Add a navigation generation plus shared site and current-account loaders in `services/site.ts` and `services/session.ts`. Verify new tests prove one request per generation and that forced refresh bypasses the cached result.
- [ ] 1.2 Switch the router guard, route loaders, and `App.vue` shell update to the shared loaders, replacing direct `getSite()` and `getMyUser()` calls in those paths. Verify route and shell tests and add a request-count test for a home navigation.
- [ ] 1.3 Refresh or invalidate shared results on focus, pageshow, account change, sign-out, and explicit mutations. Verify tests cover refresh after focus and cache clearing after account change.

## 2. Startup and navigation loading

- [ ] 2.1 Refactor localization startup to use the bundled English catalog first and defer the browser-language catalog and date locale until after mount. Verify a failed catalog load still mounts the app with English text.
- [ ] 2.2 Mount the application without waiting for `router.isReady()` and expose initial navigation state from the router. Verify a shell test with a deferred initial loader shows a loading view before the route resolves.
- [ ] 2.3 Add the full-page startup loading view and keep the existing initial route error with retry after loading ends. Verify tests for both slow success and initial failure.
- [ ] 2.4 Add the shell navigation loading indicator with accessible status text, `aria-busy`, and reduced-motion behavior. Verify a shell test toggles navigation pending state and checks the visible status and busy state.

## 3. Cursor pagination contract

- [ ] 3.1 Make `CursorPagination.vue` accept controlled `loading` and `error` props, emit whether a page change appends, expose retry, and disable manual page controls while loading. Verify component tests for pending buttons, append events, and retry events.
- [ ] 3.2 Fix the infinite-scroll list binding so the parent request state resets the loading state, error state appears in the list, and duplicate load triggers are ignored while a request is active. Verify tests cover loading reset, error retry, and one request for repeated triggers.
- [ ] 3.3 Add a shared local cursor-list composable that tracks request sequence, append versus replace behavior, selection retention, error state, and retry. Verify unit tests for append, replacement, stale response rejection, and failed-page retry.

## 4. Migrate local paginated components

- [ ] 4.1 Migrate `SiteMediaManagement.vue`, `SiteTaglineManagement.vue`, `AdminCommunitiesPanel.vue`, `AdminSecurityLogsPanel.vue`, `SiteUserManagement.vue`, `VoteDetails.vue`, and `AdminInstancesPanel.vue` with `useAdminSettings.ts` to the shared cursor-list state and controlled pagination props. Verify focused tests for pending control locking, stale responses, append behavior, and inline retry.
- [ ] 4.2 Migrate `InstallationMediaPanel.vue` and `InstallationAuditPanel.vue` to the shared cursor-list state while keeping audit-log append ordering and selection rules. Verify tests for pending controls, stale response rejection, audit ordering, selection retention, and inline retry.
- [ ] 4.3 Pass `navigationPending` and any pagination error into `CursorPagination` from route-backed list views and community follower pagination. Verify affected view tests show pending controls and inline errors.

## 5. Incremental page errors and route cursor navigation

- [ ] 5.1 Add a cursor-level error field to route state and change `loadCursorPage` to keep existing route data when a later page fails. Verify router tests confirm data stays present and the full-page error stays unset.
- [ ] 5.2 Update `App.vue` and route-backed list views so cursor errors render inline with retry while full-page route errors still hide the routed view. Verify tests for both error paths.
- [ ] 5.3 Handle a same-route cursor failure in the router guard without replacing the current page or losing the current scroll position. Verify router tests for a failed next-page push and a successful retry.
- [ ] 5.4 Keep full-page error and retry behavior for initial route loads and cross-route navigation failures. Verify existing router and shell tests plus a new regression test.

## 6. History restoration and documentation

- [ ] 6.1 Add a bounded in-memory history cache keyed by history position, `fullPath`, and account identity, with clearing on account change and sign-out. Verify cache tests for bounds, lookup, and invalidation.
- [ ] 6.2 Detect browser history navigation and restore a cached route snapshot before view rendering, with a post-mount scroll fallback when no saved position exists. Verify router integration tests for restored data and mocked scroll restoration.
- [ ] 6.3 Make direct loads, refreshes, and filter changes start from the route's initial page, while a restored cached list can continue loading from its saved next cursor. Verify tests for all three paths.
- [ ] 6.4 Document infinite-scroll history restoration and inline pagination retry behavior in `docs/vue-community-workflows.md`. Verify the document names both behaviors and matches the implemented controls.

## 7. Integration verification

- [ ] 7.1 Run the full Vue test suite, Vue type check, and Vite production build. Verify all commands complete successfully.
- [ ] 7.2 Run `openspec validate fix-vue-navigation-loading --strict --json`. Verify the change remains valid after implementation.
