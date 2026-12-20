# Tasks

## 1. Local deployment API and session services

- [x] 1.1 Add deployment request and response types and endpoint functions in `vue-app/src/services/installationAdmin.ts` for session, administrator, site, settings, denylist, media queue, and audit operations. Verify with focused Vitest coverage for every method, path, query string, JSON body, `credentials: "omit"`, `cache: "no-store"`, authorization header usage, and backend error parsing.
- [x] 1.2 Add the installation fetch helper in `vue-app/src/services/installationAdmin.ts` so login omits the bearer header, authenticated calls add it, non-JSON bodies omit the JSON content header, and unauthorized responses are distinguishable from other errors. Verify the fetch tests cover these header and error cases.
- [x] 1.3 Add `vue-app/src/services/installationAdminSession.ts` with reactive current administrator and token state, `sessionStorage` persistence with a memory fallback, stored-session validation through `/me`, login, logout, and password change. Verify tests cover reload restore, restricted storage, invalid login, failed logout retaining state, successful logout clearing state, successful password change clearing state, and unauthorized responses clearing state without writing the token to URLs or site storage.
- [x] 1.4 Add a session-ended notification path that lets the router clear and replace deployment routes after a 401 response while keeping site `clearSession` behavior unchanged. Verify tests assert one redirect to `/installation/login` and no site session mutation.

## 2. Standalone routes and application shell

- [x] 2.1 Add `/installation/login` and `/installation` route records with deployment metadata in `vue-app/src/router.ts`, a guard that skips site validation and site lookup for these routes, a stored-session check for `/installation`, and a `prev` redirect restricted to `/installation` paths. Verify router tests cover unauthenticated redirects, valid session entry, invalid session redirect, rejected external `prev` values, direct navigation, and refresh without `getSite` or `getMyUser` calls.
- [x] 2.2 Update `vue-app/src/App.vue` so deployment routes render a top-level standalone outlet before the consent gate, embedding branch, social shell, and post composer. Verify shell tests assert deployment routes render no social navigation, no unread polling, no site refresh, no account refresh, and no composer while existing site routes keep their current behavior.
- [x] 2.3 Add `vue-app/src/views/InstallationLogin.vue` with Varlet username and password fields, password-manager-friendly autocomplete attributes, pending submission lock, generic error display, and success navigation to `/installation`. Verify view tests cover valid sign-in, generic credential errors, disabled pending actions, and login notices after logout or password change.
- [x] 2.4 Add `vue-app/src/views/InstallationAdmin.vue` with the standalone header, current administrator display, sign-out action, password-change dialog, section tabs, and `tab` query synchronization. Verify view tests cover sign-out failure and success, password confirmation cancel and confirm, successful password change returning to login with a notice, direct `tab` loading, browser history restoration, and unknown tab fallback to Sites.
- [x] 2.5 Add `vue-app/src/components/installation/installation-admin.css` using shared tokens and page width roles for the standalone header, tab panels, forms, lists, status surfaces, and narrow layouts. Verify component tests exercise the responsive class structure and shared focus, error, and success roles, then run `pnpm typecheck:vue` to confirm the view and component templates compile.

## 3. Sites section

- [x] 3.1 Add `vue-app/src/components/installation/InstallationSitesPanel.vue` with the site list, site detail request, active and disabled status, counters, federation state, registration mode, SMTP configured state, and the removed-hostnames list. Verify tests cover loading, error, empty, populated, disabled-site, detail, and credential-omission states.
- [x] 3.2 Add site creation, enable, disable, and confirmation behavior to `InstallationSitesPanel.vue`. Verify tests cover required form fields, pending locks, successful refresh, hostname conflict errors, enable and disable responses, disable confirmation cancel, failed state changes preserving prior status, and no password in errors or rendered rows.
- [x] 3.3 Add hostname editing and confirmed site removal to `InstallationSitesPanel.vue`, refreshing the site list and removed hostnames after removal. Verify tests cover successful rename, backend rejection keeping the old hostname, successful removal adding the tombstone, failed removal keeping the site, and absence of any restore action.

## 4. Administrator accounts and deployment settings

- [x] 4.1 Add `vue-app/src/components/installation/InstallationAdminsPanel.vue` for administrator listing, creation, deletion confirmation, self-delete protection, and last-administrator errors. Verify tests cover list rendering without hashes, valid creation refreshing the list, disabled delete action for the current account, canceled deletion, successful deletion, and rejected last-administrator deletion keeping the row.
- [x] 4.2 Add `vue-app/src/components/installation/InstallationSettingsPanel.vue` showing email configured state and source, fallback sender, per-site overrides, and read-only startup settings. Verify tests cover each source value, configured and unconfigured states, startup fields, loading and error states, and absence of connection strings or storage keys.
- [x] 4.3 Add separate connection and sender update controls to `InstallationSettingsPanel.vue` for unchanged, set, and clear actions that build partial request bodies and refresh from the response. Verify tests assert that defining one field omits the other, clearing sends `null` only for the selected field, connection input clears after success, validation errors retain displayed settings, and credential values never enter status text or storage.

## 5. Global denylist and media deletion queue

- [x] 5.1 Add `vue-app/src/components/installation/InstallationDenylistPanel.vue` with entry listing, expiry and expired display, creation form, optional expiration conversion, deletion confirmation, and backend error display. Verify tests cover permanent and expiring entries, invalid backend responses leaving the list unchanged, local hostname rejection, pending locks, confirmed deletion, and cancellation.
- [x] 5.2 Add `vue-app/src/components/installation/InstallationMediaPanel.vue` with cursor pagination, row metadata, attempt state, selection, retry selected, retry all, response counts, and selection retention after failure. Verify tests cover first and next page loading, stale response suppression, selected-id submission, all-queue submission, confirmation cancel and confirm, returned count display, queue refresh, credential-free metadata, and selected rows retained after an error.

## 6. Audit log and cross-section behavior

- [x] 6.1 Add `vue-app/src/components/installation/InstallationAuditPanel.vue` with cursor pagination, ordered entry display, actor, action, target, time, and escaped structured details. Verify tests cover initial load, next-page append order, empty and error states, stale response suppression, and HTML-looking detail text rendered as text without markup execution.
- [x] 6.2 Add panel-level tests for section switching that assert only the active section mounts and loads, returning to a paginated section resets its cursor, browser back and forward restore the section, and pending or failed mutations preserve confirmed data across sections.

## 7. Service worker, robots, and operator documentation

- [x] 7.1 Update `scripts/write-vue-service-worker.mjs` so navigation requests for `/installation` and paths under `/installation/` do not use the cached site `/index.html` fallback. Verify the generated service worker keeps API bypass behavior, leaves ordinary site navigation fallback intact, and passes the updated artifact verification in `scripts/verify-vue-artifact.mjs`.
- [x] 7.2 Update `scripts/prepare-vue-public.mjs` to add `/installation` to the generated `robots.txt` disallow rules and extend artifact checks for that entry. Verify `pnpm build:vue` completes and the generated `dist-vue/robots.txt` and `dist-vue/service-worker.js` contain the expected rules.
- [x] 7.3 Add `docs/installation-admin-panel.md` describing `/installation`, `/installation/login`, bootstrap credentials provided by the backend environment variables, same-origin path proxy requirements, tab-scoped session behavior, destructive site removal, and capabilities intentionally left to the backend. Verify each route and endpoint named in the document matches the implemented client and backend routes.

## 8. Integration checks

- [x] 8.1 Run `pnpm typecheck:vue`, `pnpm test:vue`, and `pnpm build:vue`, then confirm the route, shell, service, panel, service worker, and artifact tests all pass with no skipped deployment tests.
- [ ] 8.2 With the configured staging backend, verify direct navigation to `/installation` and `/installation/login`, sign-in, site creation and lifecycle actions, administrator creation and deletion, email updates and clears, global denylist changes, media retry, audit pagination, sign-out, and password-change session revocation. Capture browser network evidence that deployment pages issue no `/api/v4/site` or site account requests and that deployment calls carry no site cookies.
- [x] 8.3 Verify an existing site session still signs in, opens `/admin`, and performs site administration while a deployment session opens `/installation` independently. Confirm the deployment token does not appear in site request authorization headers and the site session does not authorize installation requests.
