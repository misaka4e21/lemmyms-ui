# Spec Delta

## Purpose

This capability defines how the Lemmy client loads and navigates as a static single-page application in the LemmyMultisite deployment, including resource and protocol routing.

## ADDED Requirements

### Requirement: The client supports direct navigation to its routes
The frontend MUST render its client routes when opened directly or refreshed, preserve path and query parameters, and provide browser history navigation without requiring server-side rendering.

#### Scenario: Load or refresh a nested client route
- **WHEN** a browser requests a valid client route directly or refreshes it
- **THEN** the frontend service returns the SPA entry document and the client renders the requested route

#### Scenario: Navigate with browser history
- **WHEN** a user navigates between client routes and uses browser back or forward
- **THEN** the client restores the corresponding route and query state

### Requirement: The frontend is compatible with LemmyMultisite routing
The built frontend MUST be servable as a static frontend service behind the LemmyMultisite reverse proxy, use same-origin backend requests, and leave API, media, discovery, health, and federated protocol requests available to their designated backend handlers.

#### Scenario: Send a same-origin API request
- **WHEN** the client requests a Lemmy API resource
- **THEN** the request uses the public same-origin API path so backend cookies and host-based tenant selection apply

#### Scenario: Request an overlapping ActivityPub path
- **WHEN** a request targets a path shared by a browser route and a federated object path
- **THEN** the reverse proxy routes the request according to the accepted ActivityPub content type and ordinary browser requests reach the SPA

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

### Requirement: The interface follows the VarletJS Material Design 2 visual system
The client MUST use VarletJS Material Design 2 tokens and components for a consistent application layout and page presentation while preserving all existing Lemmy UI features, responsive behavior, keyboard access, localized labels, and theme selection.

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

#### Scenario: Use a control without a matching library component
- **WHEN** an existing interaction has no suitable VarletJS component
- **THEN** the client provides a custom control that follows the same Material Design 2 tokens and accessibility behavior

#### Scenario: Use the interface on a narrow viewport
- **WHEN** a user opens a page on a mobile-width viewport
- **THEN** content and controls remain usable without losing existing actions
