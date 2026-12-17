# Tasks

## 1. Administrator community service

- [x] 1.1 Add `vue-app/src/services/adminCommunities.ts` with `AdminCommunityScope`, `AdminCommunity`, `AdminCommunityView`, list and ban request types, and `listAdminCommunities` using `apiFetch` and query serialization for `view`, `search_term`, `page_cursor`, and `limit`. Verify with `vue-app/src/services/adminCommunities.test.ts` covering local and banned query strings, omitted empty parameters, trimmed search terms, response parsing, and API errors.
- [x] 1.2 Add `setCommunityBan` and an origin helper to the service, with tests covering the POST `/api/v4/admin/communities/ban` payload (`community_id`, `banned`, `reason`), success and error propagation, and origin extraction for owned, other-site, and remote communities.
- [x] 1.3 Run `pnpm exec vitest run --config vitest.config.ts vue-app/src/services/adminCommunities.test.ts` and verify all service cases pass.

## 2. Admin Communities panel and tab

- [x] 2.1 Add `vue-app/src/components/admin/AdminCommunitiesPanel.vue` with Local and Banned scope controls, a search form, cursor pagination, request sequencing, loading, empty, and error states, and row rendering. Local rows show state labels derived from `communityPolicy()` and lifecycle flags plus router links to the community and settings pages. Banned rows show the banned state without a community page link. Verify with `AdminCommunitiesPanel.test.ts` covering both scopes, labels and links, search and scope pagination resets, stale response handling, and load failure state.
- [x] 2.2 Add the Banned scope inline Unban action to `AdminCommunitiesPanel.vue` with required reason validation, `setCommunityBan` submission with `banned: false`, removal from the list on success, and backend error preservation. Verify with component tests covering blank reason enforcement, payload, success removal, and failure while the entry stays banned.
- [x] 2.3 Add the `communities` tab to `AdminSettings.vue` and include it in `adminTabs`, then render `AdminCommunitiesPanel`. Initialize the panel scope from `route.query.view` so `view=banned` opens the Banned scope and other values open Local. Sync scope changes to the route query with `tab=communities` and `view=<scope>`. Verify with `AdminSettings.test.ts` covering admin tab visibility, `?tab=communities&view=banned`, non-administrator and unresolved account hiding with no admin community request, and the panel request mock.
- [x] 2.4 Add English, Simplified Chinese, and Traditional Chinese entries to `local-translations.json` for the Communities tab, Local and Banned scopes, community state labels, empty and loading text, and ban and unban messages. Run `pnpm translations:generate` and verify the generated translation files contain the new keys.
- [x] 2.5 Update `docs/vue-admin-workflows.md` with the Communities tab behavior, Local and Banned scopes, search and pagination, local state labels and links, banned unban, and the `/api/v4/admin/communities` endpoint use. Verify the documented test names and endpoint text match the implementation.

## 3. Community page ban entry and moderation log support

- [x] 3.1 Pass the loaded site's local site id from `Community.vue` to `CommunityActions.vue` and compute ownership by comparing `community.community.origin_local_site_id` with that id. Hide ownership-dependent administrator actions when the site id or origin field is unavailable. Verify with `CommunityActions.test.ts` and `Community.test.ts` covering owned, other-site, remote, and missing-origin communities.
- [x] 3.2 Add the admin-only Ban community form to `CommunityActions.vue` for visible non-owned communities. Require a non-empty reason, submit `setCommunityBan` with `banned: true`, display backend errors without leaving the view, and navigate with `router.replace` to `/admin?tab=communities&view=banned` after success. Keep Remove and Restore available to administrators for all visible communities and limit Purge to owned communities. Verify with `CommunityActions.test.ts` covering administrator and non-administrator visibility, owned-community hiding, reason enforcement, submitted payload, failure keeping the view, post-ban navigation, and purge visibility.
- [x] 3.3 Add the `admin_ban_community` moderation log filter option and localized action label in `Modlog.vue`, using a local extended filter type for the pinned client union. Verify with `Modlog.test.ts` covering selecting the filter for the URL and request action type and rendering labels and reverted state for an `admin_ban_community` entry.
- [x] 3.4 Add the remaining community ban and moderation log strings to `local-translations.json` for English, Simplified Chinese, and Traditional Chinese and run `pnpm translations:generate`. Verify the generated files and the community and moderation log tests pass.
- [x] 3.5 Update `docs/vue-community-workflows.md` to describe the administrator Ban community entry on non-owned community pages, post-ban navigation, the moderation log community ban filter and label, and the new focused tests. Verify the documented commands include the updated test files.

## 4. Integration checks

- [x] 4.1 Run `pnpm test:vue` and verify all Vue tests pass, including the new service, panel, admin settings, community action, and moderation log cases.
- [x] 4.2 Run `pnpm typecheck:vue` and verify it passes with the local administrator community service types and the extended moderation log filter type.
- [x] 4.3 Run `pnpm translations:generate` and verify generated translation files stay in sync with `local-translations.json` with no unexpected changes after a second run.
