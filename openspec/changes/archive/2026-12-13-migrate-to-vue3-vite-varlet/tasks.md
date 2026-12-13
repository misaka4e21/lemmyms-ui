# Tasks

## 1. Feature and backend inventory

- [x] 1.1 Record every current route, visible action, permission state, preference, UI server resource, and its Lemmy API calls; verify each API operation against the target backend and document any required adapter or deployment change.
- [x] 1.2 Establish route and interaction acceptance coverage for the current application, including direct URLs, auth redirects, and error states; verify the inventory against the existing route table and page components.

## 2. Vue application foundation

- [x] 2.1 Add Vue 3, Vite, Vue Router, and VarletJS build configuration while keeping the existing entry runnable; verify both build entries can be produced during migration.
- [x] 2.2 Create the Vue app shell, router, route guards, navigation and focus behavior, error handling, and client-side route data loading; verify direct route rendering and browser history with route tests.
- [x] 2.3 Port framework-neutral API, session, localization, Markdown, media, date, and preference services into Vue-compatible modules; verify representative API calls, translation loading, and cookie-based session checks.
- [x] 2.4 Define VarletJS Material Design 2 theme tokens, light and dark variants, and reusable localized controls; verify keyboard access, focus states, and theme changes in component tests.
- [x] 2.5 Build the application layout with a responsive navigation shell informed by the companion frontend and an independently designed MD2 main content area; verify shell navigation and page structures across feeds, discussions, forms, and administration views without losing existing controls or display modes.
- [x] 2.6 Document the Vue application structure, routing and service conventions, and local development/build commands; verify the documented commands work from a clean dependency install.
- [x] 2.7 Audit every Vue view for native controls and hand-built card surfaces; replace each with a suitable VarletJS component and record exceptions only where VarletJS has no suitable component.
- [x] 2.8 Add a typed, shared current-account state to the session service; deduplicate account lookups for the application shell and administration route, and derive site administrator permissions from the shared backend response.
- [x] 2.9 Verify administrator, non-administrator, unresolved, and failed account states across the application shell and administration route; keep both aligned with the shared current-user status and prevent stale route snapshots or failed lookups from being treated as current account or role data.

## 3. Community and content workflows

- [x] 3.1 Migrate home feeds, community and multi-community views, community creation and settings, instance lists, subscriptions, and pending follows; verify filters, cursors, query parameters, and permission-dependent actions.
- [x] 3.2 Migrate post and comment views, nested discussions, permalink navigation, cross-posts, Markdown forms, media upload/viewing, and content actions; verify create, edit, delete, vote, save, hide, report, reply, and error states against the API.
- [x] 3.3 Migrate search and remote-object lookup, including all existing search types and query options; verify URL-restorable search state and resolved, missing, and failed object cases.
- [x] 3.4 Add or update tests and feature documentation for community and content workflows; verify the route/action inventory from tasks 1.1 and 1.2 is covered by the migrated pages.
- [x] 3.5 Preserve clearing semantics for optional community and multi-community text settings; verify empty summaries and sidebars persist through the backend.

## 4. Account workflows

- [x] 4.1 Migrate setup, login, signup, logout, password reset/change, email verification, OAuth provider login, and OAuth callback; verify cookie security, protected-route redirects, registration requirements, and callback error handling.
- [x] 4.2 Migrate profiles, account settings, avatar and password controls, language and theme selection, and personal display preferences; verify settings persist and affect subsequent views.
- [x] 4.3 Migrate notifications, unread counts, private messages, invites, personal content lists, and account/community blocks; verify each existing action and its success, loading, empty, and failure states.
- [x] 4.4 Add or update account-flow tests and documentation; verify the account route and preference inventory is covered and no browser code reads an HttpOnly JWT.
- [x] 4.5 Initialize first-time site configuration from backend-provided values where available and use explicit defaults only for creation settings with no backend value.

## 5. Moderation and administration workflows

- [x] 5.1 Migrate post, comment, private-message, and other report queues and their moderation actions; verify resolution, restoration, removal, bans, reasons, and authorization errors.
- [x] 5.2 Migrate community moderation, community modlog, pending follow review, registration applications, and site reports and modlog; verify role-based access and queue actions.
- [x] 5.3 Migrate site and administrator configuration pages, including existing site settings, rate limits, instance blocks/allow lists, emojis, themes, and OAuth provider settings; verify save, validation, and backend error states.
- [x] 5.4 Add or update moderation/admin tests and documentation; verify every existing management route and role-dependent control is represented in the acceptance inventory.
- [x] 5.5 Refresh or update instance-policy, custom-emoji, and OAuth-provider lists after successful changes so the admin panel reflects the persisted backend state.
- [x] 5.6 Remove guessed fallbacks from existing site-configuration fields or show an unavailable state when the backend does not return a setting; prevent saving guessed values as if they were loaded configuration.

## 6. Static resources and LemmyMultisite delivery

- [x] 6.1 Build a static production artifact and frontend service on the target port 80 contract; verify a clean production build, correct content types, fingerprinted asset caching, and 404 responses for missing assets.
- [x] 6.2 Configure SPA fallback and same-origin API access without intercepting API, media, discovery, health, or federation paths; verify direct route refreshes and both HTML and ActivityPub requests on overlapping routes through the target proxy.
- [x] 6.3 Preserve RSS redirects, manifest, service worker, theme and code-theme resources, and the post embed page; verify feed-reader redirects, PWA resource types, and embed rendering through the complete proxy chain.
- [x] 6.4 Resolve and document any required route-specific proxy policy, including the frame header for embeds; verify the documented deployment configuration matches the LemmyMultisite frontend service contract without embedding machine-specific paths.
- [x] 6.5 Update the `lemmy-translations` submodule upstream to `https://github.com/misaka4e21/lemmyms-translations` on `main`; verify the repository tracks its pinned revision and CI/builds initialize the submodule recursively.
- [x] 6.6 Update the primary Dockerfile to build the SPA and serve it with Nginx, including runtime-configurable LemmyMultisite proxy upstreams, preserved host/cookie/forwarding headers, and ActivityPub content negotiation; verify SPA routes, assets, and proxied backend paths.
- [x] 6.7 Add a GitHub Actions workflow that builds pull requests without publishing and publishes branch and `v*` tag images to `ghcr.io/misaka4e21/lemmyms-ui` with branch/version and commit SHA tags; verify workflow permissions, submodule checkout, build, and tag metadata.

## 7. Deployment documentation completed during migration

- [x] 7.4 Update deployment and contributor documentation for the final Nginx frontend image, GHCR tags, translation submodule, and LemmyMultisite integration; verify all documented build and deployment steps match the released artifact.

## 8. Frontend feature parity

- [x] 8.1 Reconcile the legacy route table, pages, shared components, and existing inventory; record every user-facing route, action, conditional permission and preference state, navigation path, and frontend resource with its legacy source location and Vue mapping. Verify the inventory against the source, including conditional branches and shared controls.
- [x] 8.2 Compare community, feed, search, post, comment, media, and multi-community features against the inventory; fix gaps and record Vue source and focused test evidence for each item, including request payloads and success, loading, empty, permission, and error states with local fixtures.
- [x] 8.3 Compare authentication, profile, account settings, preferences, notifications, messages, invites, and personal content features against the inventory; fix gaps and record Vue source and focused test evidence for each item using local fixtures and mocked responses.
- [x] 8.4 Compare moderation, reports, community management, and site administration features against the inventory; fix gaps and record Vue source and focused test evidence for each item, including role-dependent controls and failure states using local fixtures.
- [x] 8.5 Compare shared navigation, localization, themes, accessibility, Markdown, uploads, display modes, and frontend resources against the inventory; fix gaps and record Vue source and focused test evidence for each item. Visual styling may differ from the legacy frontend.
- [x] 8.6 Review the completed inventory for unmapped or unverified features and resolve every remaining frontend gap; run the Vue test suite, type check, and production build and record the results. Live backend acceptance, deployment, production cutover, rollback, and legacy-stack removal are outside this change.
- [x] 8.7 Remove the Resources navigation group and all donation-related client code, tests, localization usage, and documentation; verify no route renders a donation prompt, donation link, or donation dismissal control.
