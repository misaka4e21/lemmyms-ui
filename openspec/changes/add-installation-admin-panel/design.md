# Design

## Context

See `proposal.md` for motivation and `specs/installation-administration-ui/spec.md` for the required behavior.

The Vue client currently resolves a site on route changes with `lemmyApi.getSite()` and gates protected routes with `validateSession()`. `App.vue` always renders the social shell and, on mount and route changes, loads shared site data, the site account, and unread polling. Its transport uses same-origin cookies. Those assumptions fail when no site exists or all sites are disabled.

The deployment API is served under `/api/v4/installation/*`. The backend resolves no tenant for that prefix, returns `Cache-Control: no-store`, and authenticates requests with a revocable bearer session except for login. The frontend Nginx image already proxies `/api/` and falls back to the SPA for `/installation` paths. The generated service worker currently falls back to a cached `/index.html` when a navigation request fails.

The installed `lemmy-js-client` submodule does not define the installation operations or types. Existing extensions such as `adminSecurity.ts` and `adminCommunities.ts` define local service types and call backend paths directly.

## Goals / Non-Goals

**Goals:**

- Give deployment management its own route subtree, layout, session state, and request transport.
- Cover every operation in `/api/v4/installation/*` with matching request and response types.
- Keep site sessions, site cookies, site queries, and the social shell out of deployment routes and deployment API calls.
- Keep server authorization, lifecycle checks, credential redaction, and audit behavior authoritative.
- Add tests that run without a live backend and verify built service worker and route artifacts.

**Non-Goals:**

- Change backend routes, authorization, validation, migrations, or response shapes.
- Modify `lemmy-js-client` or `lemmy-translations`.
- Add dedicated admin domains, DNS, TLS, or reverse-proxy configuration. The panel uses the existing frontend origin and `/installation` path.
- Add management features the backend does not expose, such as other-administrator session lists, password resets for other administrators, site restore, or arbitrary media purge.
- Change site-level setup, sign-in, navigation, or administration pages.

## Decisions

### Use a standalone route subtree

Add `/installation/login` and `/installation` to `routeRecords`. Give both routes route metadata that marks them as deployment administration routes. Handle that metadata before site validation, site lookup, setup redirects, and account loading in `router.beforeEach`.

Route `/installation` requires a validated deployment session. When a stored token exists, the guard validates it with `GET /api/v4/installation/me`. A missing or rejected session redirects to `/installation/login`. Successful sign-in returns only to a `prev` path under `/installation` and rejects cross-origin or arbitrary paths. The sign-in page remains available when no local site exists.

In `App.vue`, render deployment routes through a top-level branch before the adult-consent gate, embed handling, social shell, and post composer. This prevents `onMounted` shell loading, site refresh, unread polling, and navigation rendering. The standalone views provide their own header, page width, and account controls.

The deployment view uses the existing shared width and spacing roles, such as `page-shell--wide` and shared tokens, with its own header surface. It does not reuse `SocialLayout`. Using a dedicated layout avoids coupling to site data and keeps the page reachable when the backend has zero sites.

Alternative considered: keep the social shell and hide site controls after site lookup fails. That still sends site requests, depends on failed-request timing, and leaves unrelated shell behavior active. A separate top-level route branch removes those dependencies.

### Separate session state and API transport

Split local code into two modules.

- `services/installationAdmin.ts` owns backend request and response types, endpoint functions, query-string building, and a dedicated fetch helper.
- `services/installationAdminSession.ts` owns the reactive session state, token persistence, current administrator, sign-in, sign-out, password change, and unauthorized-session notification.

The installation fetch helper uses `credentials: "omit"`, `cache: "no-store"`, and a same-origin relative path. It adds `Authorization: Bearer <token>` only for authenticated deployment operations. Login omits the authorization header. The helper sets JSON content headers only when a JSON body is present and reuses the existing `ApiError` shape for failed responses.

The session module stores the token in `sessionStorage` under one dedicated key and mirrors it in memory for reactive rendering. `sessionStorage` keeps the session across reloads in the same tab without sharing it with unrelated tabs or site cookies. `localStorage` would extend exposure beyond the tab. A cookie is unavailable because the backend returns a JSON token and sets no deployment cookie. Storage access is wrapped so a disabled or restricted storage implementation falls back to memory and reports the reduced persistence where needed.

The token never enters a URL, rendered text, application logs, or `sessionStorage` keys for site state. The installation fetch helper is used for every `/api/v4/installation/*` request. Existing `apiFetch`, `lemmyApi`, and `fetchCurrentUser` remain unchanged and continue to handle site cookies and site sessions.

On any unauthorized installation response, the session module clears the token and current administrator, emits a session-ended event, and the router replaces the current route with `/installation/login`. Sign-out sends `POST /api/v4/installation/logout`, clears local state after success, and keeps the session and shows an error when the request fails. Sign-out revokes only the current backend session. Password change clears all backend sessions for the account, so a successful client request clears local state and shows the sign-in page with a notice.

Alternative considered: call the existing `apiFetch` and set an authorization header from views. That helper always uses `credentials: "same-origin"`, so deployment requests would carry site cookies. A separate helper makes the isolation rule explicit and testable.

### Match the backend contract without changing the generated client

Define TypeScript interfaces in `services/installationAdmin.ts` for the backend request, response, and view shapes in `crates/db_views/site/src/installation.rs` and `crates/db_schema/src/source/installation_audit_log.rs`. Reuse the generic `PagedResponse<T>` shape from the installed client for cursor-paginated responses. Keep field names in snake_case to match JSON and reduce translation mistakes.

The service covers the complete backend surface.

| Area | Endpoints under `/api/v4/installation` | Notes |
| --- | --- | --- |
| Session | `POST /login`, `POST /logout`, `GET /me`, `PUT /password` | Login is the only unauthenticated operation. Password change revokes all sessions for the account. |
| Administrators | `GET /admins`, `POST /admins`, `DELETE /admins/{id}` | Responses omit password hashes. The backend protects the current and last administrator. |
| Sites | `GET /sites`, `POST /sites`, `GET /sites/{id}`, `PUT /sites/{id}/enable`, `PUT /sites/{id}/disable`, `PUT /sites/{id}/hostname`, `DELETE /sites/{id}`, `GET /removed-sites` | Site views carry safe config and counters. Removal is permanent and reserves the hostname. |
| Deployment settings | `GET /settings`, `PUT /settings/email` | Views report sources and configured state. Update fields distinguish absent from explicit `null`. |
| Global denylist | `GET /denylist`, `POST /denylist`, `DELETE /denylist/{id}` | Entries include expiry state. Local hostnames are rejected by the backend. |
| Media deletion queue | `GET /media/deletion-queue`, `POST /media/deletion-queue/retry` | Queue responses are cursor paginated. Retry accepts optional `media_ids` and returns counts. |
| Audit log | `GET /audit` | Cursor-paginated entries with redacted structured details. |

Updating the generated client would add a submodule commit and release coordination for a frontend-only feature. Local types follow the pattern already used for newer multisite extensions. Contract tests will assert every method, path, body, and query parameter used by the UI.

### Keep section navigation and pagination in the URL

The panel exposes six sections: Sites, Administrators, Settings, Instance denylist, Media cleanup, and Audit log. The selected section is stored as `tab` in the page query. An unknown or missing `tab` opens Sites. Changing tabs uses `router.replace`, while a route watcher updates the active section on browser history navigation.

Only the active section is mounted with `v-if`, so opening the panel does not fire all six list requests. Mounting a section loads its first page. Changing sections resets cursor state, matching the requirement that returning to a paginated list starts at the first page. Cursor pages use the existing `CursorPagination` component with backend `prev_page` and `next_page` values.

### Refresh list state from backend responses

Mutations do not optimistically edit server-owned lifecycle state. Each panel disables its active controls, sends the request, assigns direct response views when the endpoint returns the updated entity, and reloads affected lists. Examples include refreshing sites and removed hostnames after removal, refreshing administrators after creation or deletion, refreshing settings after email updates, and reloading the media queue after retry.

Each panel keeps a monotonic request sequence or equivalent guard so a completed older request cannot overwrite a newer result. Failed mutations preserve the current rows and selection and show the backend message. Initial load failures show an error state. Successful empty responses show a localized empty state only after the request resolves.

### Model email updates as three explicit actions

The email settings response never returns the connection string. A prefilled form would imply the secret is available and an empty input would be ambiguous between unchanged and clear.

Render connection and sender controls separately with explicit actions. A field can stay untouched, be submitted with a new value, or be cleared with a request containing `null` for that field only. The connection input starts empty and is cleared after a successful update. The server may return the sender address, so its input can start from the current value and submit only when changed. The component builds a partial request body containing only selected fields. Setting one field leaves the other field out of the body.

Submitted connection text remains only in the component input until the request settles. It is never copied into reactive display state, query data, audit output, or browser storage. Status messages report configured state and source only.

### Organize views and components

Add `views/InstallationLogin.vue` and `views/InstallationAdmin.vue`. Place section components under `components/installation/` and shared styles in `components/installation/installation-admin.css`.

- `InstallationLogin.vue` renders the standalone sign-in form and success notices after logout or password change.
- `InstallationAdmin.vue` renders the standalone header, current administrator controls, password dialog, tab bar, and active section.
- `InstallationSitesPanel.vue` owns the site list, detail, creation form, lifecycle actions, hostname form, removal confirmation, and removed hostnames.
- `InstallationAdminsPanel.vue` owns administrator listing, creation, deletion, and current-account deletion protection.
- `InstallationSettingsPanel.vue` owns email controls, source display, site overrides, and read-only startup settings.
- `InstallationDenylistPanel.vue` owns list, create, expiry input, and confirmed deletion.
- `InstallationMediaPanel.vue` owns cursor pages, row selection, retry counts, and selected or full retries.
- `InstallationAuditPanel.vue` owns cursor pages and escaped detail rendering.

Use Varlet components for tabs, buttons, inputs, selects, checkboxes, dialogs, cards, and loading indicators. Use existing confirmation helpers and design tokens. Detail panels may be inline cards or Varlet dialogs according to the available width. Preserve keyboard order and focus return after dialogs close.

### Keep deployment routes out of offline site fallback

The generated service worker treats navigation requests specially. On a network failure it returns the cached `/index.html`, which is the site shell. Update `scripts/write-vue-service-worker.mjs` so navigation requests for `/installation` and paths under `/installation/` are not satisfied from that cached site shell. Their failed navigation should surface as a browser network failure. The existing API bypass already skips `/api/` requests, so deployment API calls are not cached by the service worker.

Add `/installation` to the generated `robots.txt` disallow list in `scripts/prepare-vue-public.mjs`. Nginx already sends `/api/` to the backend and serves the SPA fallback for `/installation`, so no Nginx template change is required.

### Test at route, shell, service, and artifact layers

Add Vitest coverage for typed request builders and fetch behavior, token lifecycle, route guards, standalone shell rendering, all six panels, confirmation flows, pagination, stale responses, and backend error handling. Extend router tests to assert deployment routes do not call `getSite`, `getMyUser`, or site sign-in validation.

Extend built artifact verification for the service worker navigation fallback and robots entry. Run Vue type checking, focused Vitest suites, and `pnpm build:vue` so `scripts/verify-vue-artifact.mjs` validates the generated output.

## Risks / Trade-offs

- [A same-origin script can read `sessionStorage` tokens] -> Keep the token out of URLs, logs, and rendered content, limit its lifetime with backend session expiry, clear it on unauthorized responses, and avoid adding third-party scripts. Storing the token in memory only would remove reload persistence required by the spec.
- [A path on every proxied host exposes the panel through deployment entry points] -> Keep deployment authentication and rate limits independent from sites. Operators can restrict `/installation` and `/api/v4/installation` at an outer proxy if needed. This design adds no DNS or TLS prerequisite.
- [Browser storage can be disabled] -> Fall back to an in-memory session and let reload require sign-in again. Sign-in and API behavior remain usable in the current page.
- [An older service worker can briefly serve the site fallback] -> Generate and deploy the updated worker with the new SPA build. The existing worker code uses immediate activation and client claim, so the new handler takes over after the browser checks `service-worker.js`.
- [A failed sign-out could look successful] -> Clear local state only after backend revocation succeeds. On failure, keep the session and show the error so the administrator can retry.
- [Site removal and media retries are destructive] -> Require explicit confirmation and use backend responses for resulting state. Never infer success from a submitted request.
- [The deployment ingress is maintained outside this repository] -> Verify the existing outer proxy forwards `/installation` SPA requests and `/api/v4/installation` API requests before production rollout.

## Migration Plan

This change requires no database or backend migration. Add the routes, standalone layout, local services, section panels, styles, service worker update, robots entry, and tests. Build the Vue artifact and verify direct navigation and API proxy behavior in the frontend image. Roll back by deploying the previous frontend image. Existing deployment sessions in `sessionStorage` are ignored by the previous client and cannot authorize site APIs.

## Open Questions

None.
