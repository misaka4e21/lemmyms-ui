# Proposal

## Why

The deployment administration client keeps its administrator JWT in `sessionStorage` and sends it as an Authorization header. Same-origin script can read that token. The backend now issues the deployment session through an HttpOnly cookie with a path limited to `/api/v4/installation`.

## What Changes

- Remove the login response JWT type, the installation auth adapter token getter, and Authorization header construction from the deployment API client.
- Send deployment requests with `credentials: "same-origin"` and no token header.
- Remove `sessionStorage` token persistence from the session service. Keep the current administrator and status in reactive memory and restore them through `/api/v4/installation/me` on page entry.
- Clear in-memory state after sign-out, password change, or an unauthorized response. Other tabs clear on their next unauthorized request.
- Update router, shell, view, and service tests for cookie-backed sessions and no browser token storage.
- Update the deployment administration documentation and specification.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `installation-administration-ui`: The deployment session uses a same-origin HttpOnly cookie, restores through `/me`, and keeps no token in JavaScript memory or browser storage.

## Impact

- Vue services: `vue-app/src/services/installationAdmin.ts` and `vue-app/src/services/installationAdminSession.ts`.
- Vue tests and route integration: service, router, shell, view, and component tests.
- Documentation: `docs/installation-admin-panel.md`.
