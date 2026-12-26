# Design

## Context

The Vue client loads route data inside a global `beforeEach` guard, stores the result in `currentRouteState`, and mounts views that read that state through `useRouteData`. `App.vue` keys the routed view by `routeViewKey`, and `CursorPagination.vue` is shared by route-backed lists and components that load pages locally.

The current state has four constraints that shape this work:

- `main.ts` awaits localization and `router.isReady()` before mounting, so the document is empty during initial data loading.
- Shared site and account data are fetched separately by the guard, route loaders, and `App.vue`, with no navigation-level reuse.
- Route data for the current navigation overwrites the previous route state, and loaded cursor pages are kept only in that current state.
- `CursorPagination.vue` switches every consuming component into an infinite-scroll element when the account preference is enabled, while most local loaders still replace their page and never update the router loading state.

See `proposal.md` for the user-facing motivation and the capability delta specs for the required behavior.

## Goals / Non-Goals

**Goals:**

- Keep a loading surface visible during cold start and client navigation, including slow or failed initial requests.
- Make site and current-account lookups single-flight within a navigation while keeping explicit refreshes for focus, resume, account changes, and mutations.
- Give every cursor-paginated list consistent pending, append, stale-response, retry, and error behavior.
- Restore loaded infinite-scroll pages and scroll position on browser back or forward within the current session.
- Preserve current list content when a later page request fails.

**Non-Goals:**

- No backend or API contract changes.
- No cross-reload or cross-tab persistence of paginated route data.
- No offline cache for API responses beyond the existing service worker behavior.
- No redesign of page layouts outside the loading and pagination states.

## Decisions

### Mount the app before route readiness

`main.ts` will initialize the English localization bundle and theme before mounting, then mount `App` without awaiting `router.isReady()`. Browser-language catalog loading will run after mount and will fall back to English if a chunk fails. The router will expose an initial-navigation state, and `App.vue` will render a full-page loading view until the first route resolves. Later navigations will keep the shell mounted and show the loading indicator in the shell.

This gives the document a meaningful DOM before site, session, or page requests can delay startup. A static placeholder in `index.html` would cover only the first paint and would duplicate the shell styling. Mounting before route readiness also lets the existing route error UI handle a failed initial request.

### Show shell loading with Varlet surfaces

The shell will display a visible loading state through Varlet loading components and localized status text. The full-page startup view will use a status region and a Varlet loading indicator. Later navigation will show a thin loading bar at the top of the shell plus an accessible status message, while `aria-busy` remains on the main content region. The status remains visible with reduced motion, so animation is not the only signal.

The loading indicator belongs in the shared shell because route loaders can be triggered by links, browser history, redirects, focus recovery, and form submissions. Per-page loading messages remain useful for panels that load data outside route navigation.

### Reuse site and account data per navigation

The router guard will start a navigation generation before it loads site or session data. The site service and session service will expose navigation-aware loaders that cache the in-flight promise and resolved value for that generation. The guard, route loaders, and `App.vue` shell update will all use those loaders. Explicit `refreshSharedSite()` and `refreshCurrentUser()` calls will bypass the cached value and replace it for the active generation.

Route loaders currently call `lemmyApi.getSite()` and `lemmyApi.getMyUser()` directly in several places. Those calls will move to the shared loaders so a route that needs site data does not repeat the guard request, and the shell update after navigation does not fetch the same data again. A short time-to-live cache was considered, but it can expire during a slow loader and still duplicate the request while also hiding a newer session for longer than intended. A navigation generation covers the guard, loader, and post-navigation shell update without keeping stale data across independent navigations.

### Use controlled cursor pagination for every list

`CursorPagination` will become a controlled view over the parent's request state. It will accept `previous`, `next`, `loading`, and `error` props, emit page-change events with an append flag, and expose a retry event. Manual page controls will be disabled while `loading` is true. In infinite-scroll mode, the var-list will display the parent's loading and error state, ignore load events while a request is active, and reset after the parent's request resolves or rejects.

A shared local cursor-list composable will own page state, request sequencing, append versus replace behavior, error retention, and retry for components that do not use route loaders. A next-page request will append items when infinite scrolling is active and will replace the displayed page when the user presses a manual page control. The installation audit log will retain its existing append-on-next behavior. Each request receives a sequence number, and responses from an older sequence are ignored. Selection state will remain for appended pages and clear only when the base query changes.

Route-backed lists keep using route loaders and `loadCursorPage`, but they will pass the same loading and error props to `CursorPagination`. The shared composable is preferred over duplicating sequence and append logic in each panel because the affected components currently implement slightly different loading and selection rules.

### Keep pagination failures local to the list

`loadCursorPage` will store a cursor-level error on the current route state and keep the existing route data intact. It will not call `setRouteLoadError`, which currently hides the routed view. Route-backed list views will read the cursor error and pass it to `CursorPagination` or render an inline retry near the list.

For manual pagination that changes the route cursor, the router guard will detect a same-route cursor change and treat a loader failure as an incremental page failure. It will keep the current page data and show an inline retry rather than replacing the route with a full-page load error. Initial route loads and cross-route navigations keep the current full-page error and retry behavior. The guard must still reject stale responses when a newer navigation starts.

This split is necessary because `App.vue` hides the routed view whenever `routeLoadError` is set. Cursor errors need a separate field and rendering path so the loaded list remains visible.

### Restore infinite-scroll pages from a bounded history cache

The router will keep a small in-memory LRU cache of route-backed list snapshots, keyed by history entry position and `fullPath`. A snapshot stores route data, the current cursor metadata, the account identity, and the scroll position captured when leaving the route. The cache will hold only recent route entries and will clear when the account changes or signs out.

The router will mark browser history navigations so `beforeEach` can restore a matching snapshot before the destination view renders. Restoring data before rendering lets the existing `scrollBehavior` restore the saved scroll position against the full list height. When the browser does not provide a saved position, the router will restore the snapshot's scroll value after the view mounts. Direct loads and refreshes have no snapshot and continue to load the first page.

Storing snapshots in `history.state` was considered and rejected because route data can be large and would be copied into browser history storage. Persisting the cache in `sessionStorage` was also rejected for this change because it would retain API data across reloads and would need invalidation rules for every session change. The bounded in-memory cache covers back and forward navigation within one page lifetime.

### Keep local and route-backed pagination on one contract

Both list paths will use the same loading and error contract. Route-backed lists supply `navigationPending` and a cursor error from `currentRouteState`. Local lists supply their composable state. `CursorPagination` will rely on the parent to own the request lifecycle and reset loading in a `finally` path. This removes the current failure mode where a local request never clears the infinite-scroll spinner.

## Risks / Trade-offs

- Returning cached history pages can show data that changed since the user left the list. Mitigation: keep the cache limited to the current session, clear it on account changes, and load fresh data on explicit navigation, focus refresh, or reload.
- A history cache can retain large page payloads. Mitigation: cap the number of entries and do not cache routes without a cursor-paginated loader.
- Navigation-generation caching can hide a session change that happens in another tab until focus, resume, or an authentication guard runs. Mitigation: preserve the existing focus and pageshow revalidation paths and always validate sessions for protected routes.
- Aborting a same-route cursor navigation on failure changes the update path for manual pagination. Mitigation: add focused router tests for push and history navigation, verify that the current route state and scroll stay intact, and verify that retry loads the failed cursor.
- Appending pages to administration lists increases the size of the DOM. Mitigation: keep the cursor contract, stop loading when the backend has no next cursor, and avoid duplicate entries by keying rows on their stable identifiers.
- Scroll restoration in jsdom does not exercise layout. Mitigation: test the restoration ordering with mocked scroll calls and keep the existing browser staging check for real layout behavior.

## Migration Plan

1. Add shared navigation-aware site and current-account loaders, then switch the router guard, route loaders, and shell update to use them.
2. Mount the application before initial route readiness and add the startup and navigation loading states.
3. Add controlled loading and error props to `CursorPagination`, then introduce the local cursor-list composable and migrate local paginated components.
4. Move incremental load failures to cursor-level error state, update route-backed list views to render inline retry, and preserve full-page errors for initial route loads.
5. Add the bounded history cache and browser back restoration for infinite-scroll pages.
6. Add unit and integration tests, then run Vitest, Vue type checking, and the Vite production build.

No server migration or data migration is required. The frontend change can be rolled back by reverting the release because it does not add backend fields or persistent browser storage.
