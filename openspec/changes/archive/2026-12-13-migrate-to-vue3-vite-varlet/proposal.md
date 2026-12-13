# Proposal

## Why

The current client is built from Inferno TSX components and webpack, while the project needs a Vue 3 interface that fits the LemmyMultisite deployment model. Rebuilding the UI around Vue 3, Vite, and VarletJS will establish that platform while keeping the existing Lemmy client workflows available.

## What Changes

- Replace the Inferno UI and webpack client build with Vue 3, Vite, Vue Router, and VarletJS. Use a VarletJS component wherever the library provides a suitable component for an interface element or card surface.
- Use the companion LemmyMultisite frontend as a reference for the overall application layout and navigation. Redesign the main content area independently around VarletJS Material Design 2 patterns while preserving every existing route, content workflow, account feature, moderation tool, administration page, translation, theme, accessibility behavior, and other current UI capability.
- Run as a client-rendered SPA; server-side rendering is out of scope for this change.
- Build a static frontend artifact for the LemmyMultisite frontend service. Preserve same-origin API access, direct navigation to frontend routes, and Nginx routing of API and federated protocol requests.
- Serve the built SPA from Nginx in the primary Docker image, with Nginx also reverse-proxying backend paths to a runtime-configurable LemmyMultisite upstream while preserving host-based tenant selection and cookie authentication.
- Track `lemmy-translations` from `https://github.com/misaka4e21/lemmyms-translations` and add a GitHub Actions workflow that builds pull requests and publishes branch, version-tag, and commit-tagged images to GHCR.
- Replace or relocate UI server handlers that currently provide RSS redirects, post embeds, theme assets, manifests, service worker, and related resources so their user-visible behavior remains available in the target deployment.
- Keep frontend authentication compatible with the backend's cookie and OAuth flows. Verify frontend behavior with local fixtures and mocked responses; live backend acceptance is outside this change.
- Compare every legacy frontend feature with the Vue implementation, record evidence, and fix missing behavior. Visual styling may differ from the legacy frontend.
- Remove the additional Resources navigation group and all donation reminders, donation links, donation dismissal calls, and related donation documentation from the Vue client. Donation prompts are explicitly excluded from the intended Vue feature surface.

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
- Updates the `lemmy-translations` submodule source, the primary Dockerfile and Nginx runtime configuration, and GitHub Actions image publishing configuration for GHCR.
- Requires a feature-parity inventory and frontend verification. Deployment, production cutover, rollback, and live backend acceptance are outside this change's completion criteria.
