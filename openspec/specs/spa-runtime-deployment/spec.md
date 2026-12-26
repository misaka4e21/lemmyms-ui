# spa-runtime-deployment Specification

## Purpose

This capability defines how the Lemmy client loads and navigates as a static single-page application in the LemmyMultisite deployment, including resource and protocol routing.

## Requirements

### Requirement: The Vue frontend preserves legacy functionality
The Vue frontend MUST provide every user-facing function of the legacy frontend, including routes, actions, permission-dependent behavior, preferences, navigation, and frontend resources, except for donation prompts and the Resources navigation group. Its visual styling MAY differ from the legacy frontend.

#### Scenario: Use a legacy frontend function
- **WHEN** a user performs a supported legacy frontend action under the same applicable conditions
- **THEN** the Vue frontend provides the corresponding behavior, including the relevant success, loading, empty, permission, and error states

#### Scenario: Open a legacy route
- **WHEN** a user opens a supported legacy route with its parameters
- **THEN** the Vue frontend presents the corresponding function and preserves its route state

### Requirement: The client omits donation prompts and the Resources navigation group
The Vue client MUST NOT render a Resources navigation group, donation reminder, donation link, or donation dismissal control. It MUST NOT call the backend donation-dialog operation.

#### Scenario: Open the application shell
- **WHEN** a user opens any client page
- **THEN** no Resources navigation group or donation entry is presented

#### Scenario: Open the home feed
- **WHEN** a signed-in user opens the home feed
- **THEN** no donation reminder or donation action is rendered

### Requirement: The client supports direct navigation to its routes
The frontend MUST render its client routes when opened directly or refreshed, preserve path and query parameters, and provide browser history navigation without requiring server-side rendering.

#### Scenario: Load or refresh a nested client route
- **WHEN** a browser requests a valid client route directly or refreshes it
- **THEN** the frontend service returns the SPA entry document and the client renders the requested route

#### Scenario: Navigate with browser history
- **WHEN** a user navigates between client routes and uses browser back or forward
- **THEN** the client restores the corresponding route and query state

### Requirement: The frontend image serves the SPA and proxies LemmyMultisite requests
The primary frontend Docker image MUST use Nginx to serve the static SPA and reverse-proxy backend paths to a runtime-configurable LemmyMultisite upstream. The proxy MUST preserve the original `Host`, cookies, and forwarding headers so tenant selection and cookie-based authentication continue to work. API, media, discovery, health, feeds, and federation requests MUST reach their designated backend handlers. For paths shared by browser routes and ActivityPub objects, routing MUST respect the request's accepted content type.

#### Scenario: Send a same-origin API request
- **WHEN** the client requests a Lemmy API resource
- **THEN** Nginx proxies the same-origin API path to the configured backend upstream while preserving cookies, the original host, and forwarding headers

#### Scenario: Request an overlapping ActivityPub path
- **WHEN** a request targets a path shared by a browser route and a federated object path
- **THEN** Nginx forwards ActivityPub content-negotiation requests to LemmyMultisite and serves the SPA for ordinary browser requests

#### Scenario: Start the frontend without a fixed backend address
- **WHEN** the frontend container starts with a configured LemmyMultisite upstream
- **THEN** Nginx uses that runtime value for backend proxy routes without requiring a backend address to be baked into the image

#### Scenario: Request a missing static asset
- **WHEN** a requested versioned asset or translation catalog does not exist
- **THEN** the frontend returns a not-found response instead of the SPA document

### Requirement: Existing UI-provided resources remain available
The deployment MUST preserve the existing manifest, service worker, theme and code-theme resources, RSS redirects, and embeddable post page behavior, or provide compatible routes with the same user-visible result.

#### Scenario: Open a feed URL
- **WHEN** a user or feed reader requests the front-page, profile, community, or multi-community feed URL
- **THEN** the request reaches the corresponding Lemmy feed resource

#### Scenario: Embed a post
- **WHEN** an external page loads a post embed URL
- **THEN** the client presents the post embed and the deployment permits the documented embedding behavior

#### Scenario: Load application resources
- **WHEN** a browser requests the manifest, service worker, or a selected theme resource
- **THEN** the deployment returns the matching resource with an appropriate content type

### Requirement: Translation catalogs use the LemmyMS translations source
The `lemmy-translations` submodule MUST track `https://github.com/LemmyMS/lemmyms-translations` on its `main` branch, and builds MUST use the pinned submodule revision checked out with recursive submodule initialization.

#### Scenario: Build with translation catalogs
- **WHEN** a build checks out the repository and initializes submodules recursively
- **THEN** the translation catalogs are taken from the pinned commit of the LemmyMS translations repository and are included in the frontend build

### Requirement: Frontend images are built and published to GHCR
GitHub Actions MUST build the primary Docker image for pull requests without publishing it, and MUST publish images to `ghcr.io/lemmyms/lemmyms-ui` for branch pushes and `v*` tag pushes. Published images MUST include branch or version tags and a commit SHA tag.

#### Scenario: Validate a pull request image
- **WHEN** a pull request workflow runs
- **THEN** it checks out submodules and builds the primary Docker image without pushing it to GHCR

#### Scenario: Publish a branch or version image
- **WHEN** a branch or `v*` tag is pushed
- **THEN** the workflow builds and publishes the image to GHCR with the matching branch or version metadata and commit SHA tags

### Requirement: The interface follows the VarletJS Material Design 2 visual system
The client MUST use VarletJS Material Design 2 components for every interface element for which VarletJS provides a suitable component, including card surfaces and interactive controls. Custom Vue components MAY implement Lemmy-specific content or behavior, but MUST use VarletJS components for their controls and card surfaces where suitable components exist. The client MUST preserve all existing Lemmy UI features, responsive behavior, keyboard access, localized labels, and theme selection.

#### Scenario: Render the application shell
- **WHEN** a user opens any client page
- **THEN** the application presents consistent top-level navigation and account entry points, with a responsive drawer, role-appropriate management links, notification state, and language selection where applicable

#### Scenario: Render a page's main content area
- **WHEN** a user opens a feed, discussion, profile, form, or administration page
- **THEN** the page organizes its title and primary actions, relevant filters or context, and main task content using an MD2 hierarchy suited to that page while retaining all existing controls and information

#### Scenario: Preserve existing content display choices
- **WHEN** a user selects an available feed display mode or opens a nested discussion
- **THEN** the client preserves the selected list, card, or small-card mode and presents comment nesting and content actions clearly

#### Scenario: Use a standard interactive control
- **WHEN** a page presents a supported form, dialog, notification, selection, or navigation control
- **THEN** it uses the matching VarletJS component with the project's localized labels and accessible state

#### Scenario: Render a card surface
- **WHEN** a page presents content or a form in a card-shaped surface
- **THEN** it uses the VarletJS card component and styles it with the project's MD2 theme tokens

#### Scenario: Audit interface elements for VarletJS components
- **WHEN** an interface element is added or migrated
- **THEN** the implementation uses a suitable VarletJS component when one exists, and documents a custom implementation only when VarletJS has no suitable component

#### Scenario: Use a control without a matching library component
- **WHEN** an existing interaction has no suitable VarletJS component
- **THEN** the client provides a custom control that follows the same Material Design 2 tokens and accessibility behavior

#### Scenario: Use the interface on a narrow viewport
- **WHEN** a user opens a page on a mobile-width viewport
- **THEN** content and controls remain usable without losing existing actions

### Requirement: Client startup and navigation expose loading states
The client SHALL render a visible loading state before initial route data is available and SHALL show a visible busy indicator while a client-side navigation waits for destination data. A slow or failed initial request SHALL produce loading and error UI while the document stays mounted and usable.

#### Scenario: Slow cold start
- **WHEN** a browser opens a route and initial site, session, or page data is still pending
- **THEN** the client displays a visible loading state instead of an empty document
- **AND** renders the route after the data resolves

#### Scenario: Slow client navigation
- **WHEN** a user opens another client route whose data is still loading
- **THEN** the shell shows a visible loading indicator until the destination is ready
- **AND** the application remains responsive

#### Scenario: Initial route load fails
- **WHEN** the initial route cannot load its data
- **THEN** the client leaves the loading state and shows the route error with a retry action

### Requirement: Route and shell loading reuse shared requests
During one navigation, the client SHALL reuse the same site and current-account lookup across route checks, page loaders, and shell updates. It SHALL issue one in-flight request for each shared resource and SHALL still revalidate on focus, resume, account changes, or explicit mutations.

#### Scenario: Navigate to a route that needs site and account data
- **WHEN** the route guard, page loader, and shell all need site or current-account data for the same navigation
- **THEN** each resource is requested once and all consumers receive that result

#### Scenario: Revalidate after focus or account change
- **WHEN** the user returns to the tab, resumes the page, changes account, or completes a mutation that refreshes shared data
- **THEN** the client performs an explicit refresh even if a recent result exists

#### Scenario: Shared lookup fails
- **WHEN** the shared site or current-account lookup fails
- **THEN** consumers receive the failure and show the existing error or unavailable state without treating it as confirmed anonymous data

### Requirement: Additional page failures keep current content
A failure while loading an additional page SHALL keep the current list visible and SHALL NOT replace the route with a full-page load error. The client SHALL show an inline error near the list and allow retrying the failed page. Full-page errors SHALL remain for failures that prevent the initial route from loading.

#### Scenario: Infinite-scroll page fails
- **WHEN** loading the next page at the end of an infinite-scroll list fails
- **THEN** the already loaded items remain visible
- **AND** an inline error offers a retry for that page

#### Scenario: Manual next page fails
- **WHEN** a user requests the next page with manual pagination and the request fails
- **THEN** the current page remains displayed with an inline error and retry action

#### Scenario: Initial route data fails
- **WHEN** the first load of a route fails
- **THEN** the route shows the full-page error state and retry action

### Requirement: Browser history restores loaded list state
When browser history returns to a route whose pages were loaded during the current session, the client SHALL restore those loaded pages before restoring the saved scroll position. A direct load or refresh SHALL start from the route's initial page.

#### Scenario: Return to a loaded list
- **WHEN** a user leaves a list after loading several pages and uses browser back
- **THEN** the client restores the loaded pages for that history entry before restoring scroll position

#### Scenario: Refresh a list URL
- **WHEN** a user refreshes or opens a list URL directly
- **THEN** the client starts from the route's initial page and available cursor query

#### Scenario: Return after account change
- **WHEN** the account changes or signs out before the user returns to a cached list
- **THEN** the client discards cached pages that belong to the previous account
