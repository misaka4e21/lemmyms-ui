# Design

## Context

See `proposal.md` for motivation. The Vue administration page `vue-app/src/views/AdminSettings.vue` owns its tab list and renders all panels behind a resolved `isAdmin` check. Existing panels such as `SiteUserManagement.vue` and `AdminSecurityLogsPanel.vue` fetch their own data on mount and use `CursorPagination`. `vue-app/src/services/adminSecurity.ts` shows the service pattern for newer administrator endpoints: local types and `apiFetch` calls that leave the pinned `lemmy-js-client` package unchanged.

The backend exposes `GET /api/v4/admin/communities` with `view=local|banned`, `search_term`, `page_cursor`, and `limit`, and `POST /api/v4/admin/communities/ban` with `community_id`, `banned`, and `reason`. Both return `AdminCommunityView { community, banned }`. The Local view filters by `community.origin_local_site_id` and skips directory, privacy, login, removal, deletion, and follow filters. The Banned view returns current-site `community_ban` rows. Backend community reads apply the ban filter for every caller, including administrators, so a banned community's direct page returns not found.

The pinned `lemmy-js-client` types lack the new administrator community endpoints, the `admin_ban_community` moderation log kind, and the multisite `origin_local_site_id` field that the backend serializes on `Community` responses when present.

## Goals / Non-Goals

**Goals:**
- Add an admin Communities tab with Local and Banned scopes, server search, cursor pagination, and explicit loading, empty, and error states.
- Provide reason-backed ban and unban controls, including the entry point on non-owned community pages and navigation to the Banned scope after a ban.
- Align admin actions on community pages with backend ownership rules.
- Add English, Simplified Chinese, and Traditional Chinese strings for new labels and messages.
- Cover list behavior, payloads, permissions, navigation, and moderation log labels with focused tests.

**Non-Goals:**
- Backend changes or database migrations.
- A new list scope for all visible non-local communities. Banning an unbanned non-local community starts from that community's page.
- Ban expiry, bulk bans, or changes to report workflows.
- Changes to the public `/communities` directory filters.
- Changes to existing community settings forms.

## Decisions

### Add a typed admin community service backed by `apiFetch`

Add `vue-app/src/services/adminCommunities.ts` with `AdminCommunityScope` (`local` or `banned`), an `AdminCommunity` type extending `Community` with optional `origin_local_site_id`, `AdminCommunityView`, list and ban request types, and `listAdminCommunities` and `setCommunityBan` functions. Use `apiFetch` against the v4 endpoints, matching `adminSecurity.ts`.

This keeps the change scoped to the UI without a generated client update. The service can later delegate to generated client methods if the submodule adds the endpoints. Define a small helper that reads `origin_local_site_id` from a community object so components avoid duplicated casts.

Alternative considered: update the `lemmy-js-client` submodule now. That needs submodule syncing, package build output, and updates to generated unions such as `ModlogKind`; it is separate client maintenance work.

### Let `AdminCommunitiesPanel` own list state

Add `vue-app/src/components/admin/AdminCommunitiesPanel.vue` and a `communities` tab in `AdminSettings.vue`. Include `communities` in `adminTabs` so `?tab=communities` selects the new tab. The panel fetches on mount, matching the existing panels that render under `v-show`.

The panel keeps a `scope` ref initialized from `route.query.view === "banned" ? "banned" : "local"`. Switching scope replaces the current query with `{...route.query, tab: "communities", view: scope}` so the post-ban redirect opens the Banned scope and reloads keep it. Search uses a submitted form, resets page cursors, and increments a request sequence number so stale responses do not replace newer results. Changing scope also resets page cursors. Requests use `limit: 20`, and `CursorPagination` drives `prev_page` and `next_page`.

The Local list shows each community's title and name, state labels derived from `communityPolicy()` and lifecycle flags (private access, directory-hidden, login-required, removed, deleted), and links to `/c/:name` and `/c/:name/settings`. The Banned list shows title and name, a banned label, and an inline reason form for Unban. Banned entries do not link to the community page because direct reads return not found. On unban success the panel removes the entry and leaves pagination unchanged; a failure shows the backend message and keeps the entry.

Alternative considered: load list data in `loadAdminSettings` alongside site data. That would couple every admin page load to community paging and search, while existing admin lists fetch from their own panels. Component-owned state fits the current structure.

### Determine community ownership from `origin_local_site_id`

`Community.vue` already loads `site` in its route data. Pass `site.site_view.local_site.id` as a `localSiteId` prop to `CommunityActions.vue`. The action component compares it with the community's `origin_local_site_id` when deciding ownership. The backend omits `origin_local_site_id` for external remote communities, so an absent origin with `local=false` is treated as non-owned. An absent origin with `local` true or missing data, or a missing site id, hides ownership-dependent administrator actions.

Report, block, and notification controls stay available to signed-in users. Administrators keep Remove/Restore for all visible communities because local removal applies to both owned and non-owned communities. Ban community appears only to administrators on non-owned communities. Purge is gated on administrator status and ownership because the backend rejects purges for communities not owned by the current site. The Ban button opens an inline reason form matching the Remove form, and an empty reason disables submission.

After a successful ban, call `router.replace({ path: "/admin", query: { tab: "communities", view: "banned" } })`. The action component already navigates after purge success, and this avoids rendering a community page that normal reads now hide. Failed bans keep the form and show the backend error.

Alternative considered: emit a ban event and let `Community.vue` navigate. Keeping navigation in `CommunityActions.vue` matches the existing purge behavior and keeps the test surface in one component.

### Extend moderation log types locally

The pinned client unions for `ModlogKind` and `ModlogKindFilter` lack `admin_ban_community`. Add a local extended filter type in `Modlog.vue` and include the new option in the filter list, with localized labels. `loadModlog` already forwards the query value as the action type, so no loader change is needed. Existing target links and reversed-state rendering remain unchanged.

### Add localized strings in the local catalog

Add new keys to `local-translations.json` for English, Simplified Chinese, and Traditional Chinese, then run `pnpm translations:generate` so generated translation files stay aligned. Reuse existing keys where a label already exists, such as `banned`, `unban`, `reason`, `removed`, `deleted`, and community visibility labels.

## Risks / Trade-offs

- [Stale responses during fast scope or search changes] → Guard requests with a sequence counter and ignore older completions.
- [Pinned client types omit multisite fields and new modlog kinds] → Keep narrow local types and the origin helper in the service or view layer; update the client submodule later if desired.
- [Banned communities become unavailable through normal routes] → Redirect to the Banned scope after a ban and omit community page links from banned entries.
- [Additional request on admin page load] → The panel follows existing admin panel behavior by fetching on mount; lazy tab loading can be added later across panels.
- [Unban removes the entry without refetching] → The backend response confirms the new state; scope changes, searches, and reloads fetch fresh pages.
- [Moderation log target links can still point to a banned community] → Keep existing target rendering; the new work covers filtering and labels. A future link policy can hide unavailable targets if needed.

## Migration Plan

No data migration is required. Deploy the frontend after the backend that provides the administrator community endpoints and `community_ban`. Against an older backend, the new list requests show backend errors and ban calls fail without claiming success. Rollback is a frontend revert.
