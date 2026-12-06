# Proposal

## Why

The instance administration page currently filters only the users already loaded in the current page. Administrators expect to search the site's whole user list by username or email, and the backend already supports that query. The page also carries several separate administration forms in one 1,694-line component, which makes later user-management work harder to review.

## What Changes

- Send the user search term to `GET /admin/users` and reset the cursor when the search term, status filter, or sort order changes. Debounce input and ignore stale responses.
- Replace the current `Active` status option with the server-supported `All` and `Banned` filters. `Active` has no backend filter today.
- Add `Newest` and `Oldest` sort options using the existing `sort` parameter.
- Add an administrator user detail page at `/admin/users/:person_id` backed by the existing `GET /admin/users/{person_id}` endpoint. Show account details and provide make/remove administrator, ban/unban, and purge actions when the backend permits them.
- Link user rows to the detail page and keep the inline administrator toggle.
- Hide email addresses in the user list by default and reveal them with a `Show emails` control.
- Split `AdminSettings.vue` into a shell and one component per tab. Keep the current markup and visual styles.
- Extend the pinned client type patch with `search_term` for `AdminListUsers`.

Out of scope: cross-site user search, an administrators-only filter, search by display name, column sorting by username, bulk actions, and backend API changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `moderation-administration-ui`: the site user management requirement now covers server-side search across all local users, server-supported status filters, sort order, email visibility, a user detail route, and permitted account actions.

## Impact

- `vue-app/src/components/SiteUserManagement.vue` and its tests.
- New user detail view, route, and loader.
- `vue-app/src/views/AdminSettings.vue` split into tab components with shared helpers.
- `vue-app/src/router.ts` and `vue-app/src/services/routeLoaders.ts`.
- `patches/lemmy-js-client@1.0.0-low-bandwidth-mode.2.patch`.
- Localized strings for the new controls and detail page.
- No backend or API changes.
