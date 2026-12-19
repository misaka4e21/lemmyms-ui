# Proposal

## Why

The LemmyMultisite backend now exposes a complete deployment administration API for sites, deployment administrators, deployment email, the global instance denylist, the media deletion queue, and the audit log. Operators currently have to call those endpoints by hand. The Vue client also ties page startup to site resolution and site sessions, so it cannot provide an administration entry when no site exists or every site is disabled.

## What Changes

- Add standalone deployment management routes at `/installation` and `/installation/login` on the existing frontend origin. These routes skip site resolution, site account queries, unread polling, and the site navigation shell. Direct navigation, refresh, and failed navigation fetches keep the deployment routes usable.
- Add a dedicated deployment session service. The JWT is sent only in the authorization header for `/api/v4/installation/*` requests and site cookies are omitted. The token is kept in tab-scoped browser storage and is cleared after a 401 response, logout, or password change.
- Add a Sites section for the site list, site detail, site creation, enable, disable, hostname changes, site removal, and removed hostnames. Rows show site status, content counters, federation state, registration mode, SMTP configuration state, and email override state.
- Add a deployment administrator section for listing administrators, creating an administrator, deleting another administrator, and changing the current administrator password. The UI will not offer session lists, password resets for other administrators, or site restore actions because the backend does not expose them.
- Add a Settings section for installation email configuration sources, site email overrides, and read-only startup settings. Email updates distinguish keeping a field unchanged, writing a new value, and clearing the database override. The view refreshes from the backend response.
- Add a global instance denylist section for listing, creating, and deleting domain entries with reason, creator, expiration time, and expiry state.
- Add a media cleanup section with cursor pagination, media metadata, retry state, and retry actions for selected entries or all pending entries. The response summary shows attempted, deleted, failed, and remaining counts.
- Add an audit section with cursor pagination for action time, administrator, action, target, and redacted structured details.
- Define deployment request and response types in a local service module. The current `lemmy-js-client` submodule does not contain these operations, and this change does not modify that submodule or require backend changes.
- Reuse existing Varlet components, design tokens, localization fallbacks, confirmation dialogs, cursor pagination, responsive layout, and keyboard accessibility. Confirmed data stays visible after failed mutations, and pending requests disable duplicate actions.

## Capabilities

### New Capabilities

- `installation-administration-ui`: Standalone deployment administration routes, session isolation, site lifecycle controls, administrator accounts, deployment settings, global instance denylist controls, media deletion queue controls, and audit log access.

### Modified Capabilities

None.

## Impact

This change affects routes, the application shell, deployment management views and components, the local service layer, session isolation, service worker navigation handling, generated robots rules, and related tests under `vue-app/src`, `scripts`, and `public-vue`. It does not change LemmyMultisite backend endpoints or storage, add runtime dependencies, or modify the `lemmy-js-client` and `lemmy-translations` submodules.
