# Design

## Context

See `proposal.md` for the motivation. The current Vue admin page keeps the user list in `SiteUserManagement.vue` and loads 20 accounts at a time. The backend `GET /admin/users` already accepts `search_term`, `banned_only`, `sort`, and cursor parameters. The pinned `lemmy-js-client` version predates `search_term`, so the request works at runtime while the TypeScript type rejects it.

The admin settings view is 1,694 lines. Users, media, and taglines already live in separate components. The site, rate limit, instance, emoji, and authentication tabs still share one template, one script, and one scoped style block.

`GET /admin/users/{person_id}` returns a `LocalUserView` for a local account in the current site. The pinned client does not expose that method. The application already has a same-origin `apiFetch` helper, a route loader pattern, and a shared current-account state.

## Goals / Non-Goals

**Goals:**

- Search the whole local user list through the backend.
- Keep filter, sort, pagination, email visibility, and detail navigation predictable.
- Add a user detail route with the account actions the backend already supports.
- Reduce `AdminSettings.vue` to a shell without changing its visual output.

**Non-Goals:**

- Cross-site or cross-tenant user search.
- An administrators-only filter, display-name search, or username column sorting.
- Bulk user actions.
- Backend API changes.
- A visual redesign of the administration page.

## Decisions

### Server-side search with debounced input

`SiteUserManagement.vue` will send `search_term` with the trimmed input value. Input changes wait 300 ms before requesting. Pressing Enter requests immediately. The component resets the cursor on any search, filter, or sort change so the first page always matches the new query.

The component will keep a request sequence number. A response is applied only when its sequence matches the latest request. This handles a fast response from an old query arriving after a slower response from a newer query. Aborting requests would also work, but the client wrapper does not expose a consistent signal option, and a sequence guard is smaller.

Previous results stay visible while a new request runs. A failed request shows an error and leaves the last successful result in place. The error banner states that the visible data came from the previous request, so the page does not present a failed query as current.

Alternative considered: continue filtering the loaded page and load more pages until a match appears. That produces wrong results when a match sits on a page the user has not loaded, and it can make many requests for one search.

### Use only backend-supported filters and sort orders

The status control will offer `All` and `Banned`. `All` shows every local user, including banned accounts. `Banned` sends `banned_only: true`. The current `Active` option is removed because the backend has no active-only filter, and filtering the current page produces the same kind of wrong result the search change removes.

The sort control will offer `Newest` and `Oldest` and send the existing `sort` parameter. The backend supports only those two orders for this endpoint. Column sorting by username or registration date stays out of scope because those parameters do not exist.

### Email visibility is a local view control

`showEmails` starts as `false`. The user table keeps the email column so the layout does not shift, but the cell renders an email only when the control is on. The detail view shows the account email because the administrator reached that account intentionally. The backend still authorizes access and returns email addresses to site administrators. This control only changes what the page renders.

### Detail route uses the existing admin endpoint

The detail page will live at `/admin/users/:person_id` with a route loader. The loader reads the shared current account first. A non-administrator gets `{ myUser, user: undefined }` and sees the existing authorization state. An administrator gets the account from the API path `/api/v4/admin/users/{person_id}` through `apiFetch`.

Using `apiFetch` avoids adding a runtime method to the pinned client package. A missing or foreign account returns an API error, and the router's existing load-error banner shows it. Direct navigation works because the loader does not depend on list state.

Alternative considered: open the details in a dialog on the list page. A route gives direct links, browser history, and a natural place for account actions. It also keeps the list component focused on search and paging.

### Detail actions reuse existing mutations

The detail view will use the existing `addAdmin`, `banPerson`, and `purgePerson` calls. The current user state is updated when an action changes the signed-in administrator. A successful ban updates the detail account from the `person_view` in the response. A successful purge navigates back to the user list.

Make/remove administrator stays available in the list. Ban, unban, and purge live on the detail page. The list already shows the role toggle, and duplicating destructive actions in every row would add confirmation and reason handling to the table.

### Split the admin page along tab boundaries

`AdminSettings.vue` will become a shell for the header, authorization state, tab bar, and tab panels. The site, rate limit, instance, emoji, and authentication tabs move to separate components under `vue-app/src/components/admin/`. The existing users, media, and taglines components stay where they are.

The extracted tab state and handlers live in `components/admin/useAdminSettings.ts`. The shell creates one reactive state object and one action object, then passes them to each panel. Panels bind the state through `toRefs` and call the actions they need. One shared source of truth keeps the split mechanical and avoids duplicating form initialization or list refresh logic.

The existing class names and CSS declarations move to `components/admin/admin-settings.css` and stay under the `.admin-settings` root. The task is a file split only, so the rendered structure and spacing should remain the same. Existing tests that find `#site-settings` and `#rate-limits` through `v-show` should continue to pass.

### Patch the pinned client type

`patches/lemmy-js-client@1.0.0-low-bandwidth-mode.2.patch` will add `search_term?: string` to `dist/types/AdminListUsers.d.ts`. Reinstalling dependencies applies the patch. The same change can be dropped once the project moves to a client build generated from the backend version that includes the field.

The detail endpoint does not need a client patch because the loader calls `apiFetch`. If a later change moves more admin endpoints into the client, the patch should be replaced with a generated client build.

## Risks / Trade-offs

- Backend version drift: the local backend has the search and detail endpoints, but a deployed older backend would ignore `search_term` and reject the detail request. Mitigation: confirm the target backend includes the commit that added these endpoints before rollout.
- Stale results after a failed search: the table may show the previous query while an error banner explains the failure. Mitigation: the request sequence guard prevents an older success from replacing a newer success, and the error banner stays until the next request starts.
- Removing the Active filter: administrators lose a page-local shortcut. Mitigation: the filter was already incorrect for accounts outside the loaded page, and the new All and Banned options match the backend.
- Email toggle as a privacy control: the toggle only changes what the page renders. Mitigation: treat it as a display preference in labels and documentation, not as access control.
- Style regression during the file split: moving markup out of a scoped style block can change which selectors apply. Mitigation: move the existing rules with their markup, keep the class names, and run the existing admin tests plus a visual check of every tab.
- Detail actions and session state: removing the signed-in administrator's own role changes the current session. Mitigation: update the shared current-user settings after the mutation and let the existing authorization state handle the next page.

## Migration Plan

This change only touches the frontend. Deploy order: backend version with `search_term` and the admin user detail endpoint first, then this frontend build. No data migration is required.

Roll back by reverting the frontend build. The previous frontend still works with the newer backend because the backend additions are backward compatible.
