# Proposal

## Why

The current client is built from Inferno TSX components and webpack, while the project needs a Vue 3 interface that fits the LemmyMultisite deployment model. Rebuilding the UI around Vue 3, Vite, and VarletJS will establish that platform while keeping the existing Lemmy client workflows available.

## What Changes

- Replace the Inferno UI and webpack client build with Vue 3, Vite, Vue Router, and VarletJS components where they fit.
- Use the companion LemmyMultisite frontend as a reference for the overall application layout and navigation. Redesign the main content area independently around VarletJS Material Design 2 patterns while preserving every existing route, content workflow, account feature, moderation tool, administration page, translation, theme, accessibility behavior, and other current UI capability.
- Run as a client-rendered SPA; server-side rendering is out of scope for this change.
- Build a static frontend artifact for the LemmyMultisite frontend service. Preserve same-origin API access, direct navigation to frontend routes, and Nginx routing of API and federated protocol requests.
- Replace or relocate UI server handlers that currently provide RSS redirects, post embeds, theme assets, manifests, service worker, and related resources so their user-visible behavior remains available in the target deployment.
- Keep authentication compatible with the backend's cookie and OAuth flows, and verify API behavior against the LemmyMultisite version used by this deployment.

## Capabilities

### New Capabilities

- `community-content-ui`: Browse and search feeds, communities, posts, comments, and multi-communities; create and interact with content; resolve remote objects.
- `account-experience-ui`: Authenticate, manage profiles and settings, use notifications and private messages, and control personal content and preferences.
- `moderation-administration-ui`: Use existing community moderation, reporting, registration management, and site administration workflows.
- `spa-runtime-deployment`: Navigate the client-rendered application and serve it through the LemmyMultisite frontend and reverse-proxy arrangement while preserving protocol routing and UI-provided resources.

### Modified Capabilities

None. The repository has no existing OpenSpec capabilities.

## Impact

- Replaces the Inferno-based `src/shared/components` UI and the webpack client entry/build with Vue 3 single-file components, Vue Router, Vite, and VarletJS.
- Reworks UI integration with `lemmy-js-client`, existing service modules, localization, themes, Markdown rendering, media handling, OAuth, and persisted user preferences.
- Replaces the current Express-rendered page flow and its UI-specific handlers with static SPA delivery and compatible resource handling. The LemmyMultisite backend and reverse proxy remain responsible for API, media, and federated protocol traffic.
- Requires a feature-parity inventory and verification against the target backend, including overlapping browser and ActivityPub paths and cookie-based authentication.
