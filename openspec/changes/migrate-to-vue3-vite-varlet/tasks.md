# Tasks

## 1. Feature and backend inventory

- [ ] 1.1 Record every current route, visible action, permission state, preference, UI server resource, and its Lemmy API calls; verify each API operation against the target backend and document any required adapter or deployment change.
- [ ] 1.2 Establish route and interaction acceptance coverage for the current application, including direct URLs, auth redirects, and error states; verify the inventory against the existing route table and page components.

## 2. Vue application foundation

- [ ] 2.1 Add Vue 3, Vite, Vue Router, and VarletJS build configuration while keeping the existing entry runnable; verify both build entries can be produced during migration.
- [ ] 2.2 Create the Vue app shell, router, route guards, navigation and focus behavior, error handling, and client-side route data loading; verify direct route rendering and browser history with route tests.
- [ ] 2.3 Port framework-neutral API, session, localization, Markdown, media, date, and preference services into Vue-compatible modules; verify representative API calls, translation loading, and cookie-based session checks.
- [ ] 2.4 Define VarletJS Material Design 2 theme tokens, light and dark variants, and reusable localized controls; verify keyboard access, focus states, and theme changes in component tests.
- [ ] 2.5 Build the application layout with a responsive navigation shell informed by the companion frontend and an independently designed MD2 main content area; verify shell navigation and page structures across feeds, discussions, forms, and administration views without losing existing controls or display modes.
- [ ] 2.6 Document the Vue application structure, routing and service conventions, and local development/build commands; verify the documented commands work from a clean dependency install.

## 3. Community and content workflows

- [ ] 3.1 Migrate home feeds, community and multi-community views, community creation and settings, instance lists, subscriptions, and pending follows; verify filters, cursors, query parameters, and permission-dependent actions.
- [ ] 3.2 Migrate post and comment views, nested discussions, permalink navigation, cross-posts, Markdown forms, media upload/viewing, and content actions; verify create, edit, delete, vote, save, hide, report, reply, and error states against the API.
- [ ] 3.3 Migrate search and remote-object lookup, including all existing search types and query options; verify URL-restorable search state and resolved, missing, and failed object cases.
- [ ] 3.4 Add or update tests and feature documentation for community and content workflows; verify the route/action inventory from tasks 1.1 and 1.2 is covered by the migrated pages.

## 4. Account workflows

- [ ] 4.1 Migrate setup, login, signup, logout, password reset/change, email verification, OAuth provider login, and OAuth callback; verify cookie security, protected-route redirects, registration requirements, and callback error handling.
- [ ] 4.2 Migrate profiles, account settings, avatar and password controls, language and theme selection, and personal display preferences; verify settings persist and affect subsequent views.
- [ ] 4.3 Migrate notifications, unread counts, private messages, invites, personal content lists, and account/community blocks; verify each existing action and its success, loading, empty, and failure states.
- [ ] 4.4 Add or update account-flow tests and documentation; verify the account route and preference inventory is covered and no browser code reads an HttpOnly JWT.

## 5. Moderation and administration workflows

- [ ] 5.1 Migrate post, comment, private-message, and other report queues and their moderation actions; verify resolution, restoration, removal, bans, reasons, and authorization errors.
- [ ] 5.2 Migrate community moderation, community modlog, pending follow review, registration applications, and site reports and modlog; verify role-based access and queue actions.
- [ ] 5.3 Migrate site and administrator configuration pages, including existing site settings, rate limits, instance blocks/allow lists, emojis, themes, and OAuth provider settings; verify save, validation, and backend error states.
- [ ] 5.4 Add or update moderation/admin tests and documentation; verify every existing management route and role-dependent control is represented in the acceptance inventory.

## 6. Static resources and LemmyMultisite delivery

- [ ] 6.1 Build a static production artifact and frontend service on the target port 80 contract; verify a clean production build, correct content types, fingerprinted asset caching, and 404 responses for missing assets.
- [ ] 6.2 Configure SPA fallback and same-origin API access without intercepting API, media, discovery, health, or federation paths; verify direct route refreshes and both HTML and ActivityPub requests on overlapping routes through the target proxy.
- [ ] 6.3 Preserve RSS redirects, manifest, service worker, theme and code-theme resources, and the post embed page; verify feed-reader redirects, PWA resource types, and embed rendering through the complete proxy chain.
- [ ] 6.4 Resolve and document any required route-specific proxy policy, including the frame header for embeds; verify the documented deployment configuration matches the LemmyMultisite frontend service contract without embedding machine-specific paths.

## 7. Cutover and cleanup

- [ ] 7.1 Run the full feature parity checks against the route/action inventory on the target backend, including authentication, tenant host selection, feeds, embeds, resource fallbacks, and federation content negotiation; record results and resolve regressions.
- [ ] 7.2 Switch the production frontend entry and image to the Vue/Vite build with a prior release available for rollback; verify deep links, browser navigation, static asset caching, and rollback procedure in staging.
- [ ] 7.3 Remove Inferno, Inferno Router, obsolete SSR handlers, and webpack-only client/server build dependencies after the Vue entry is active; verify production build, type checking, linting, and retained resource routes.
- [ ] 7.4 Update deployment and contributor documentation for the final static frontend build and LemmyMultisite integration; verify all documented build and deployment steps match the released artifact.
