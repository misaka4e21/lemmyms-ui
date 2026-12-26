# Proposal

## Why

The Vue client can show a blank document during a slow cold start, lose loaded infinite-scroll pages when a user returns from a detail view, and replace an entire loaded list when a later page request fails. Several page switches also repeat site and account requests, while local pagination components can remain stuck in a loading state or accept stale responses.

These failures affect both normal browsing and administrative screens. Fixing them now keeps route loading predictable for any instance and removes the unreliable state handling that appears whenever a user enables infinite scrolling.

## What Changes

- Mount the client with a visible loading state before initial route data finishes, and show a clear loading indicator during later client-side navigation.
- Reuse one site lookup and one current-account lookup across the route guard, page loader, and application shell during a navigation. Keep explicit refreshes for focus, resume, account changes, and mutations.
- Make cursor pagination safe for every list. Infinite scrolling appends pages, resets its loading state, ignores stale responses, and disables manual page controls while a request is pending.
- Preserve loaded infinite-scroll pages and the previous scroll position when browser history returns to a list.
- Keep the current list visible when an additional page fails, show an inline error, and let the user retry that page without reloading the whole application.
- Add regression coverage for cold-start loading, request reuse, infinite-scroll pagination, stale responses, browser back restoration, and load-more errors.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `spa-runtime-deployment`: Adds cold-start and navigation loading behavior, shared site and account request reuse, browser-history restoration for paginated content, and isolation of load-more failures from full-page route errors.
- `interface-style-system`: Adds visible loading indicators for startup and navigation, and pending states that disable pagination controls while a request runs.
- `community-content-ui`: Defines infinite-scroll append behavior and restoration of loaded feed pages and scroll position after browser history navigation.
- `moderation-administration-ui`: Defines pending, stale-response, and load-more error behavior for paginated administration lists.
- `installation-administration-ui`: Defines pending, stale-response, and load-more error behavior for deployment administration pagination.

## Impact

The change affects the Vue runtime entry point, router, application shell, cursor pagination component, route-data composable, site and session services, and paginated views and administration panels. It does not change backend endpoints or request payloads, and it adds no runtime dependencies.
