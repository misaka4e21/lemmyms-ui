# Tasks

## 1. Security service and shared types

- [ ] 1.1 Add `vue-app/src/services/adminSecurity.ts` with local types for the security summary, IP history rows, login sessions, same-IP response, security logs, screened IP rules, and request payloads. Verify `adminSecurity.test.ts` covers every response shape and request body.
- [ ] 1.2 Add service functions for the security summary, session revocation, TOTP reset, same-IP lookup, security logs, and screened IP list, create, edit, and delete calls. Verify the service tests cover success responses and backend errors.
- [ ] 1.3 Add a local admin user list request type that includes `ip`, `registration_ip`, and `same_ip_person_id`. Verify type checking accepts the request through the pinned client call.
- [ ] 1.4 Add shared action labels and options for `block`, `allow`, `allow_admin`, `logout_user`, `disable_2fa`, `create_screened_ip`, `update_screened_ip`, and `delete_screened_ip`. Verify a unit test covers the label mapping.

## 2. Site user list IP filters

- [ ] 2.1 Add login IP and registration IP inputs to `SiteUserManagement.vue` with debounce, cursor reset, and request fields. Verify `SiteUserManagement.test.ts` asserts the query payload and first-page cursor reset.
- [ ] 2.2 Read `same_ip_person_id` and `same_ip_name` from the route query, send the same-IP filter, and show a removable active filter label. Verify the test covers a detail-page link, the filtered request, and clearing the filter.
- [ ] 2.3 Keep the previous successful list visible when an IP filter fails and show the backend error. Verify the test covers an invalid address response and a stale search response.

## 3. User detail security summary

- [ ] 3.1 Load the security summary in `AdminUserDetail.vue` after the administrator check and render TOTP, email verification, application state, registration IP, last IP, and IP history. Verify `AdminUserDetail.test.ts` covers a complete summary and missing addresses.
- [ ] 3.2 Render recent non-feed sessions with time, address, and user agent as text. Verify the test covers a populated list, an empty list, and a failed security request that keeps the account card visible.
- [ ] 3.3 Add the revoke-all-sessions action with confirmation, pending state, success handling, and self-revocation sign-out. Verify the test covers another account, the current account, cancellation, and a backend error.
- [ ] 3.4 Add the disable-TOTP action only when TOTP is enabled, with confirmation and state updates from the result. Verify the test covers success, the hidden action, and a failed reset.
- [ ] 3.5 Add the same-IP account section with pagination, total count, empty state, and links to matching detail pages. Verify the test covers page changes and a failed lookup.

## 4. Site security tab

- [ ] 4.1 Add `security` to the administration tab set, render `AdminSecurityPanel.vue`, and add the site IP policy card for `ip_history_limit` and `admin_ip_allowlist_enabled`. Verify `AdminSettings.test.ts` covers the tab, the values, and the `editSite` payload.
- [ ] 4.2 Add `AdminScreenedIpsPanel.vue` with the rule filter, list, create and edit form, action select, delete confirmation, match count, and last match time. Verify the panel test covers create, edit, delete, duplicate rejection, and the last administrator-allow rule error.
- [ ] 4.3 Add `AdminSecurityLogsPanel.vue` with target and action filters, cursor pagination, and plain-text actor, target, reason, IP, and time rendering. Verify the panel test covers filters, page changes, empty target or reason, and a backend error.
- [ ] 4.4 Extend the administration form values, the local `EditSite` shape, and the local site response type with the two IP policy fields. Verify the test asserts both fields in the save request and that an invalid history limit shows the backend error.
- [ ] 4.5 Document the new Security tab, its panels, and the user detail security controls in `docs/vue-admin-workflows.md`. Verify the documented paths match the source.

## 5. Verification email rate limit

- [ ] 5.1 Add `resend_verification_email` to `rateLimitValues` and the `saveRateLimits` key union in `useAdminSettings.ts`. Verify `AdminSettings.test.ts` asserts both verification email fields in the `editSite` payload.
- [ ] 5.2 Show the new rate limit row in `AdminRateLimitsPanel.vue` with the existing maximum and interval controls. Verify the rendered labels use the shared translation keys.

## 6. Translations and application documentation

- [ ] 6.1 Add English, Simplified Chinese, and Traditional Chinese entries for the security summary, IP filters, session actions, screened IP rules, security log, IP policy settings, and the verification email rate limit. Verify `pnpm translations:generate` includes the keys in every catalog.
- [ ] 6.2 Update `docs/vue3-application.md` with the `adminSecurity.ts` service and the new administration data flow. Verify the documented service path and route query names match the source.

## 7. Integration checks

- [ ] 7.1 Audit Vue sources for IP address rendering outside administrator-guarded views and for raw HTML rendering of audit details. Verify the search finds no such use and record any exception.
- [ ] 7.2 Run `pnpm test:vue` and verify the full Vue suite passes.
- [ ] 7.3 Run `pnpm typecheck:vue` and verify the Vue type check passes.
- [ ] 7.4 Run `pnpm build:vue` and verify the production SPA build completes.
- [ ] 7.5 Run `openspec validate add-site-security-administration --strict` and verify the change validates.

