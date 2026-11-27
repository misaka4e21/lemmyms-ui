# Design

## Context

See `proposal.md` for the motivation and scope. The current application uses Inferno class components, Inferno Router, and shared TypeScript services. Its Express server fetches site and route data before rendering pages. The target deployment runs a frontend container behind the LemmyMultisite public ingress. Nginx in the frontend container serves the SPA and reverse-proxies backend paths to LemmyMultisite; the outer ingress remains responsible for public TLS and host routing. The companion frontend demonstrates the static Vite output and deployment contract.

The route inventory includes public content, account flows, moderator and administrator pages, OAuth callbacks, remote object lookup, RSS redirects, embeds, theme resources, and PWA resources. The client also relies on `lemmy-js-client`, i18next, date-fns, Markdown and media utilities, dynamic imports, and site or user preferences.

## Goals / Non-Goals

**Goals:**

- Replace the browser application with Vue 3, Vue Router, Vite, and VarletJS while retaining the behaviors listed in the capability specs.
- Use VarletJS Material Design 2 components for every interface element with a suitable library component. Reserve custom Vue components for Lemmy-specific content or interactions that VarletJS does not provide, and compose them from VarletJS components wherever possible.
- Deliver a static frontend service that works behind the LemmyMultisite Nginx routing and same-origin API model.
- Keep the migration reviewable by migrating and checking feature groups before switching the production entry point.

**Non-Goals:**

- Server-side rendering or server-side route data prefetch.
- Changes to LemmyMultisite API behavior, database schema, federation semantics, or tenant resolution.
- Replacing the Lemmy API client contract unless the target backend compatibility audit requires a client adapter.

## Decisions

### Vue application and routing

Use Vue 3 single-file components with Composition API and Vue Router in HTML5 history mode. Keep browser paths and query parameters compatible with the current route table. Move route guards, data loading, scroll behavior, and error handling into router guards and route-level composables. Route components fetch their own data after navigation and provide loading, empty, permission, and error states because the application will no longer receive server-rendered route data.

Keep the existing data service boundaries where they can be made framework-neutral. Wrap `lemmy-js-client` calls in Vue composables or domain services rather than translating API behavior into view components. Replace Inferno-specific state, context, refs, and lifecycle patterns with Vue reactivity, provide/inject, template refs, and lifecycle hooks. Preserve authorization decisions from backend responses and keep the JWT inaccessible to browser script when it is held in an HttpOnly cookie.

### Shared current-user session state

Maintain one typed, reactive current-user state in the session service and expose it to the application shell and route-level features. Use one shared loader so concurrent requests for the current account reuse the same in-flight request and response. Derive roles such as site administration from the current-user response instead of keeping separate role booleans. Track unresolved, loading, authenticated, anonymous, and error states distinctly so an unavailable user response is not presented as confirmed lack of permission. The backend remains authoritative for protected operations. Do not add Pinia solely for this single shared session domain; use Vue reactivity.

### Configuration forms and persisted state

Initialize controls for existing site and community configuration from the backend response. Do not silently substitute guessed values into a loaded configuration form; if a required setting is unavailable, expose that state instead of allowing a guessed value to be saved. For first-time site creation, use backend-provided defaults where available and otherwise use explicit documented creation defaults. Submit explicit empty values for optional text fields when the user clears them, where the backend supports clearing. After successful configuration mutations, update the displayed records from the mutation response or reload the affected server data so lists do not remain stale.

### Application layout

Use the companion LemmyMultisite frontend as a reference for the application shell and navigation hierarchy. The shell may use a top app bar, a permanent navigation drawer on wide screens, a modal drawer on narrow screens, and grouped account, notification, and management links. Include the current profile or login entry, unread notification indicator, language selector, and accessible menu controls where the user's role and site state allow them. Adapt these patterns to this application's routes and feature set rather than copying the reference markup or visual details.

### MD2 main content area

Design the main content area independently using VarletJS Material Design 2 hierarchy, typography, surfaces, spacing, and responsive layout. A page should organize its title and primary action first, then relevant context and filters or sorting controls, followed by the main task content. Feed pages can present their existing list, card, or small-card modes; discussion pages should make the post and nested comment hierarchy clear; settings and administration pages should group related forms and status information into readable sections. Add secondary context beside the main task only where it helps the page, and stack it below the primary content on narrow screens.

Do not carry over the companion frontend's main-content width, card appearance, spacing, or page composition. Use VarletJS components for every supported interface element, including cards, buttons, inputs, selects, checkboxes, uploaders, date and time pickers, dialogs, menus, tabs, pagination, loading indicators, notifications, and navigation. Do not recreate a VarletJS control or card surface with native HTML and custom styles when a suitable VarletJS component exists.

Custom Vue components may handle Lemmy-specific content and behavior, such as post and comment composition, Markdown editing, media viewing, or moderation workflows. They should use VarletJS components for their controls and card surfaces whenever those components fit. Use custom controls or surfaces only when VarletJS has no suitable component.

Define light and dark palettes through Varlet's Material Design 2 theme variables. Preserve existing theme selection and user preferences while mapping available themes to the new tokens. Keep translated labels, keyboard operation, focus handling, responsive behavior, and content warnings in each component's acceptance checks.

### API and LemmyMultisite compatibility

Use public same-origin API paths so browser requests carry the backend's host-scoped session cookie and reach the tenant selected by the request host. The Nginx configuration in the frontend image proxies those paths to an upstream address supplied at container runtime, preserving the original `Host`, cookies, and forwarding headers. Keep OAuth callback and login behavior compatible with the target backend. Before porting a feature group, compare the API operations and request/response types it uses with the LemmyMultisite deployment and the repository's pinned `lemmy-js-client` version. Add a narrow adapter for confirmed differences; do not silently remove or replace an existing workflow.

The frontend Nginx must proxy API, media, discovery, health, feed, and federation paths to LemmyMultisite. Paths such as `/c`, `/u`, `/m`, `/post`, and `/comment` can represent both client pages and ActivityPub objects; Nginx must forward ActivityPub media-type requests to LemmyMultisite while ordinary browser requests use the SPA route fallback. The public outer ingress continues to provide TLS and route requests to the frontend service.

### Static build and delivery

Use Vite to produce a versioned static `dist` artifact and package it in the primary Docker image using a multi-stage build. The runtime image uses Nginx to serve the SPA on port 80, matching the target Compose service contract, and to proxy backend routes to a LemmyMultisite upstream configured at runtime. The frontend Nginx must serve real files directly, return a 404 for missing assets and translation catalogs, and use the SPA entry document as the fallback for client routes. Keep `index.html` revalidatable and cache fingerprinted assets as immutable.

Nginx must preserve the original request host, cookies, and forwarding headers for proxied requests. Routes shared between SPA pages and ActivityPub objects must use request content negotiation to send ActivityPub requests to the backend and browser requests to the SPA. The public outer ingress remains responsible for TLS and public host entry; the container does not bake in deployment-specific upstream addresses.

Provide frontend-side route handling for resources currently implemented by the Express UI server, including feed redirects, manifest and service-worker files, theme and code-theme resources, and the post embed page. Feed redirect paths must lead to the corresponding backend feed URL. The embed route needs a deployment response policy that permits its documented framing behavior; the target outer proxy currently adds `X-Frame-Options: SAMEORIGIN`, so this path needs explicit proxy-level verification and configuration as part of deployment integration.

Use Nginx in the frontend image as the static web server and backend reverse proxy. It handles `/api/`, media, feeds, discovery, health, federation, and ActivityPub content negotiation against a runtime-configured upstream. The image contains the static app and Nginx, and does not require the current UI Express process for normal page delivery.

### Translation catalog source

Point the `lemmy-translations` git submodule at `https://github.com/misaka4e21/lemmyms-translations`, tracking `main`. Builds and CI initialize submodules recursively and consume the pinned submodule commit, keeping catalog updates explicit and reproducible.

### Container image publishing

Add a GitHub Actions workflow that builds the primary Dockerfile on pull requests without pushing. Branch pushes and `v*` tags build and publish `ghcr.io/misaka4e21/lemmyms-ui` with branch or version metadata tags and a commit SHA tag. Use Buildx, GitHub Actions layer cache, and the workflow's `GITHUB_TOKEN` with package write permission. Keep image coordinates and trigger behavior in the workflow rather than deployment-specific machine configuration.

### Feature migration and release sequence

Inventory current routes, visible actions, permission states, user preferences, and server-provided resources before replacing them. Port shared API, localization, Markdown, media, and theme foundations first, then migrate community/content, account, and moderation/administration page groups. Keep the existing application runnable while the Vue implementation is developed and compare both implementations against the route and action inventory. Remove the Inferno and webpack runtime only after the Vue application meets the parity checks.

Build and deploy the frontend artifact independently from the Rust backend. Verify direct route loads, authentication, ordinary API traffic, federated content negotiation, resources, and feed readers through the target reverse proxy before switching the frontend service. Keep a prior frontend image or static release available for rollback; no backend database migration is expected from this UI re-platforming.

## Risks / Trade-offs

- [Client-side navigation delays page content until JavaScript and API requests finish] → Provide route-level loading and error states, preserve deep links, and verify the primary routes on representative devices.
- [Search crawlers and clients that depend on server-rendered page content may receive less information] → Keep canonical route metadata and evaluate crawler expectations during acceptance; SSR remains outside this change.
- [The Material Design 2 refresh changes visual hierarchy and may alter the density familiar to Lemmy users] → Preserve all actions and information, and compare each migrated page against the route/action inventory.
- [The backend fork or deployed API may differ from the pinned client types] → Audit endpoint coverage and authentication behavior before migrating each feature group, then add explicit compatibility adapters for confirmed differences.
- [The current reverse proxy's frame header can block external post embeds] → Test the embed through the complete proxy chain and add a route-specific exception in the deployment configuration where required.
- [An incomplete route fallback could send HTML for missing scripts, images, or catalogs] → Serve assets with exact-file rules before the SPA fallback and check status and content types in deployment verification.

## Migration Plan

1. Record the current route, action, permission, preference, and UI-server-resource inventory and confirm target API coverage.
2. Add the Vue/Vite foundation, VarletJS MD2 theme, Vue Router, shared API services, and baseline localization and accessibility behavior while keeping the current application entry intact.
3. Migrate the community/content, account, and moderation/administration page groups. Check each group against the existing route and action inventory.
4. Add static serving and resource routes for the LemmyMultisite frontend service, then verify same-origin API, federation routing, RSS, embeds, themes, and PWA resources through the target proxy.
5. Switch the frontend image to the Vue/Vite build after parity checks pass. Retain the previous image or release for rollback.
6. Remove Inferno, Inferno Router, webpack-specific client and server build dependencies, and obsolete UI SSR handlers after the Vue service is the active entry point and rollback no longer requires them.

## Open Questions

None. The implementation must resolve backend endpoint differences and the embed frame policy during the compatibility and deployment work described above.
