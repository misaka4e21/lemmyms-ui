# Vue administration workflows

The `/admin` page is available to authenticated site administrators. It uses
the `GetSiteResponse` and `getFederatedInstances` data as its source of truth;
the page hides administrative controls for accounts without the administrator
role and reports backend authorization or validation errors inline.

## Configuration sections

- **Site:** site identity and legal text, registration policy and application
  questions, site icon and banner uploads, default theme and feed preferences,
  voting defaults, content and federation policy, blocked URLs, language
  choices, invitations, and image handling settings.
- **Rate limits:** message, post, registration, image, comment, search, and
  settings import/export limits. Each limit has a request count and interval.
- **Instance policy:** add a reasoned, optionally expiring instance block or
  create an allow rule; remove existing blocks or allow rules from the list.
- **Custom emojis:** upload an image or enter its URL, set shortcode/category,
  alt text and keywords, then create, edit, or delete the emoji.
- **OAuth providers:** create, edit, enable/disable, or delete providers. The
  edit form never displays the stored client secret; an empty secret leaves
  the current value in place.
- **Security:** manage site IP policy, screened IP rules, and the administrator
  security action log. The policy card sets the per-account IP history limit
  and the administrator IP allowlist flag. Screened IP rules support block,
  allow, and administrator-allow actions and show match counts. The security
  log filters by target account and action kind and pages through entries.
- **Site users:** search and filter the paginated user list by username, email,
  login IP, registration IP, and a same-IP target account. Then grant or revoke
  administrator membership when authorized.
- **Communities:** list every community owned by the current site in the Local
  scope, including directory-hidden, private, removed, deleted, and unfollowed
  communities, with state labels and links to the community and settings pages.
  The Banned scope lists communities banned on the current site and provides a
  reason-backed unban action. Search and cursor pagination use
  `GET /api/v4/admin/communities` with `view=local` or `view=banned`.
- **Uploaded media:** browse the paginated site media list and confirm an
  administrator deletion.
- **Taglines:** page through site taglines and create, edit, or delete entries.

The site user detail view loads the account security summary from
`GET /api/v4/admin/users/{person_id}/security`. It shows TOTP state, email
verification, registration application state, registration and last login
addresses, retained IP history, and recent non-feed sessions. Administrators
can revoke every session for the account or disable its TOTP after a
confirmation. The same view lists other accounts sharing the latest login
address and links to their detail pages or the filtered user list.

Site settings and rate limits use `editSite`. Instance policy uses
`adminBlockInstance` and `adminAllowInstance`; emoji actions use the custom
emoji endpoints; OAuth actions use the provider endpoints. Mutating controls
show pending state and surface failed API responses. The route/action inventory
in `vue3-migration-inventory.md` remains the acceptance list for the complete
moderation and administration surface.

Screened IP actions use the `/api/v4/admin/screened_ips` endpoints. The
security log uses `/api/v4/admin/security_logs`. Session revocation and TOTP
reset use the account security endpoints, and the user list sends the `ip`,
`registration_ip`, and `same_ip_person_id` filters to `adminListUsers`.

The administrator community list uses
`GET /api/v4/admin/communities?view=local|banned`, and community review and
site-local ban actions use `POST /api/v4/admin/communities/ban` with
`community_id`, `banned`, and a required `reason`. The Banned scope removes an
entry after a successful unban and keeps it in place when the backend rejects
the request.

Site user, media, and tagline actions use the typed Lemmy client operations.
They remain guarded by administrator UI state, and backend authorization
errors are shown without claiming the mutation succeeded.

## Focused checks

`vue-app/src/views/AdminSettings.test.ts` checks administrator and non-admin
rendering, site and rate-limit saves, the security tab and IP policy payload,
instance policy removal, emoji editing and deletion, OAuth provider editing and
deletion, the Communities tab query state, and a rejected site update.
`AdminCommunitiesPanel.test.ts` covers Local and Banned scopes, state labels and
links, search and pagination resets, stale responses, list failures, unban
payloads, unban errors, and loading and empty states. `AdminSecurityPanel.test.ts` covers
screened IP rule creation, editing, deletion and backend errors, plus security
log filters and pagination. `AdminUserDetail.test.ts` covers the security
summary, session revocation, TOTP reset, same-IP accounts, and their failure
states.
The focused `SiteUserManagement.test.ts`, `SiteMediaManagement.test.ts`, and
`SiteTaglineManagement.test.ts` cover the restored administration lists and
mutations.
`vue-app/src/services/routeLoaders.test.ts` checks that the admin route loads
site settings, instance policy, and custom emoji data.
