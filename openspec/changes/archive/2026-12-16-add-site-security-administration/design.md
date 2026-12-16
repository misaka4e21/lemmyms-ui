# Design

## Context

See `proposal.md` for the motivation. The Vue client already has a site user list in `SiteUserManagement.vue`, a user detail route loaded by `loadAdminUser`, and an administration page with query-driven tabs. `useAdminSettings` owns the `EditSite` form payload and the shared error and notice state. `apiFetch` sends same-origin requests with tenant cookies, and `lemmyApi` wraps the pinned client.

The pinned `lemmy-js-client` exposes the first admin security read and actions, but its generated types stop before registration IP, IP history, screened IP rules, and security logs. The backend endpoints are live in the LemmyMultisite repository at commit `dbbeb5359`.

## Goals / Non-Goals

**Goals:**

- Keep the newer security request and response types in one Vue service module.
- Load security data without blocking the account detail page and keep failures scoped to the affected card.
- Reuse the existing cursor pagination, confirmation, localization, and administration tab patterns.
- Keep every control behind the existing administrator checks.

**Non-Goals:**

- Per-session revocation. The backend revokes all normal and feed-only tokens.
- Changes to the backend, generated client package, database, or deployment.
- Importing historical Discourse IP or audit records.
- Installation-wide IP rules or GeoIP data.

## Decisions

### Keep newer security types in a local service

Add `vue-app/src/services/adminSecurity.ts` with request and response types for the security summary, IP history rows, sessions, same-IP response, security logs, screened IP rules, and the two site IP policy fields. Use `lemmyApi` where the pinned client already has a method and cast the response to the local extended type. Use `apiFetch` for the endpoints the client does not expose.

The local service keeps the generated client pin stable and follows the pattern used for community policy and invitations. Updating the submodule would add generated-code churn and require a separate repository change before this UI work can land. Replace the local types with client types when the submodule catches up.

### Load account security after the account detail

Extend `loadAdminUser` only to load the account as it does today. Load the security summary and the same-IP list from `AdminUserDetail.vue` after the administrator check resolves. Keep separate loading, error, and empty states for the two reads.

A route-loader read would delay the whole page when one security endpoint fails. The current detail page already shows account data from the route loader, so client-side reads let the security card fail without discarding that data.

### Add one Security tab with two panels

Add `security` to the administration tab set and render `AdminSecurityPanel`. The panel holds the site IP policy card and two sub-panels: screened IP rules and the security action log. Put the policy card in this panel because the two settings control IP retention and administrator login access, and administrators will look for them next to the rule list.

The alternative was to put the two settings in the existing Site panel. That splits related controls across tabs and makes the allowlist warning harder to place next to the rules that satisfy it.

### Keep the user list filters in the existing component

Add login IP, registration IP, and same-IP values to `SiteUserManagement.vue`. Text filters use the existing debounce, selects apply immediately, and every filter change resets the cursor. Send `ip`, `registration_ip`, and `same_ip_person_id` with the existing `adminListUsers` request through a local request type that includes the newer `registration_ip` field.

A same-IP link from the detail view navigates to `/admin?tab=users&same_ip_person_id=<id>&same_ip_name=<name>`. The component reads that query, sends the filter, and shows a removable label with the target name. Clearing the label removes both query values.

The alternative was a separate user-list route. The existing page already owns pagination, search, and status filters, so a query-driven filter keeps one list implementation.

### Use the backend list limits and cursor paging

Screened IP rules use the list endpoint with a 300 ms debounce on the range filter and the backend's 200-item cap. The action log uses `PagedResponse<AdminActionLogView>` and `CursorPagination`. Target and action filters reset the cursor.

The screened IP endpoint returns a plain array with a 200-item limit. That is enough for the current rule count. If the backend adds paging later, the panel can switch to `CursorPagination` without changing the spec.

### Confirmation and session handling

Use `confirmWithVarlet` for session revocation, TOTP reset, and rule deletion. Disable each control while its request is pending and show the backend error inline.

When the target account is the current account, a successful session revocation clears the shared session state and routes to the sign-in view. For another account, reload the security summary so the session list reflects the deleted tokens.

### Verification email rate limit

Add `resend_verification_email` to `rateLimitValues` and the `saveRateLimits` key union. The pinned client already exposes the two fields on `LocalSiteRateLimit`, `EditSite`, and `CreateSite`.

## Risks / Trade-offs

- The local security types can drift from the backend. Keep them in one service file, cover every response shape with fixtures, and replace them when the pinned client exposes the full API.
- IP addresses and user-agent text are personal data. Render them only inside administrator-guarded views, keep them out of console output and local storage, and display them as text.
- A long user-agent or audit detail can break the layout. Use wrapping containers and plain text, and cap long values with the existing CSS overflow rules.
- A self session revocation can interrupt the current request flow. Clear the session only after a successful response, then navigate to sign in.
- A failed audit or rule request can leave older rows on screen. Keep the previous list visible with an error, and never show an optimistic success state.

## Migration Plan

Deploy the Vue build after the backend migration that adds the security endpoints, IP history, audit log, and screened IP rules. The frontend needs no data migration. A rollback to the previous frontend leaves the new backend data unused.

