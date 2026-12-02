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
- **Site users:** search and filter the paginated user list, then grant or
  revoke administrator membership when authorized.
- **Uploaded media:** browse the paginated site media list and confirm an
  administrator deletion.
- **Taglines:** page through site taglines and create, edit, or delete entries.

Site settings and rate limits use `editSite`. Instance policy uses
`adminBlockInstance` and `adminAllowInstance`; emoji actions use the custom
emoji endpoints; OAuth actions use the provider endpoints. Mutating controls
show pending state and surface failed API responses. The route/action inventory
in `vue3-migration-inventory.md` remains the acceptance list for the complete
moderation and administration surface.

Site user, media, and tagline actions use the typed Lemmy client operations.
They remain guarded by administrator UI state, and backend authorization
errors are shown without claiming the mutation succeeded.

## Focused checks

`vue-app/src/views/AdminSettings.test.ts` checks administrator and non-admin
rendering, site and rate-limit saves, instance policy removal, emoji editing
and deletion, OAuth provider editing and deletion, and a rejected site update.
The focused `SiteUserManagement.test.ts`, `SiteMediaManagement.test.ts`, and
`SiteTaglineManagement.test.ts` cover the restored administration lists and
mutations.
`vue-app/src/services/routeLoaders.test.ts` checks that the admin route loads
site settings, instance policy, and custom emoji data.
