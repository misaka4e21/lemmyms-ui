# Vue parity workflow and backend verification

This record covers the workflows restored by the `complete-vue-frontend-parity`
OpenSpec change. It compares the legacy Inferno requests with the Vue calls and
the `lemmy-js-client` submodule (`lemmyms` branch), which carries the
multisite API types and endpoints used by the Vue app.

## Operation comparison

| Workflow                                         | Legacy evidence                                                                                                                                                                           | Vue implementation and reproducible check                                                                                                                                                              | Client/backend contract                                                                                                                                                                              |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account display preferences and site consent     | `src/shared/components/person/settings.tsx` persists `low_bandwidth_mode`; legacy rendering does not consult it.                                                                          | `vue-app/src/views/AccountSettings.vue`, `vue-app/src/services/session.ts`, and `vue-app/src/services/consent.ts`; see `AccountSettings.test.ts`, `usePostListingMode.test.ts`, and `consent.test.ts`. | The setting remains in the `SaveUserSettings` payload and settings UI. It does not alter media requests or rendering. Consent is local browser state and site warning data comes from `getSite`.     |
| Site user/admin management                       | `src/shared/components/home/admin-settings.tsx` lists users and performs admin membership operations.                                                                                     | `SiteUserManagement.vue`; `SiteUserManagement.test.ts` checks filters, pagination, role visibility, successful mutations and errors.                                                                   | Uses the client user-list and admin membership operations with typed request/response values.                                                                                                        |
| Site media                                       | `src/shared/components/home/admin-settings.tsx` lists site media and removes uploads.                                                                                                     | `SiteMediaManagement.vue`; `SiteMediaManagement.test.ts` checks pagination, confirmation, cancellation, refresh and errors.                                                                            | Client exports `listMedia` (`GET /account/media/list`) and `adminDeleteMedia` (`DELETE /image`). The admin deletion operation is distinct from a user's own `deleteMedia` (`DELETE /account/media`). |
| Taglines                                         | `src/shared/components/home/admin-settings.tsx` and `src/shared/components/home/tagline-form.tsx` list, create, edit and delete.                                                          | `SiteTaglineManagement.vue`; `SiteTaglineManagement.test.ts` checks validation, pagination and mutations.                                                                                              | Client exports `listTaglines`, `createTagline`, `editTagline`, and `deleteTagline` under `/admin/tagline`.                                                                                           |
| Community moderators, transfer, tags and reports | `src/shared/components/community/community.tsx`, `community-settings.tsx`, and `community-report.tsx`.                                                                                    | `CommunityModeratorManagement.vue`, `CommunityTagManagement.vue`, and `CommunityActions.vue`; corresponding tests cover role-gated controls, payloads, refresh and errors.                             | Client exports moderator, transfer, tag, and community-report requests; role checks in Vue complement, but do not replace, server authorization.                                                     |
| Purge and account moderation                     | Legacy purge calls are in `src/shared/components/{post/post,community/community,person/profile,home/home}.tsx`; profile notes and admin membership are in the legacy profile/admin views. | `Profile.vue`, `PostDiscussion.vue`, and `CommunityActions.vue`; `Profile.test.ts` and `PostDiscussion.test.ts` cover confirmation, authorization, payloads and failures.                              | Client exports `purgePerson`, `purgeCommunity`, `purgePost`, and `purgeComment` at `/admin/purge/{person,community,post,comment}`.                                                                   |
| Notifications and vote details                   | Legacy content action and settings components use the community/post notification and admin vote-list operations.                                                                         | `NotificationSettings.test.ts` and `VoteDetails.test.ts` cover current values, update errors, post/comment lists and pagination.                                                                       | Client exposes typed community/post notification and `listPostLikes` / `listCommentLikes` operations; vote-list methods are documented as admin-only.                                                |
| Read state and feed actions                      | `src/shared/components/post/post.tsx`, `community/community.tsx`, and feed action components mark posts read and expose item actions.                                                     | `PostFeed.test.ts` and `FeedItemActions.test.ts` cover individual/bulk read requests, votes, saves, hide/report/block and moderator actions.                                                           | Client exposes `markPostAsRead` (`/post/mark_as_read`) and `markManyPostsAsRead` (`/post/mark_as_read/many`), plus the existing item action methods.                                                 |
| Legal information                                | Legacy site data exposes `legal_information`; the legal route is public.                                                                                                                  | `LegalInformation.test.ts` covers direct navigation, safe Markdown, loading, empty and failed loads.                                                                                                   | Vue reads `site_view.local_site.legal_information` from `getSite`; no new backend endpoint or response field is introduced.                                                                          |

## Reproducible checks and results

The legacy source paths above, pinned client declarations/implementations under
`node_modules/lemmy-js-client/dist`, and the listed Vue tests provide a local
request-contract comparison. For example, inspect the exact client routes with:

```sh
rg -n 'async (listMedia|adminDeleteMedia|listTaglines|createTagline|editTagline|deleteTagline|markPostAsRead|markManyPostsAsRead|listPostLikes|listCommentLikes|purgePerson|purgeCommunity|purgePost|purgeComment)' node_modules/lemmy-js-client/dist/http.js
```

No incompatible request or response field was identified by this static
comparison. Live checks were run against `https://bbs.limonnur.party` on
2026-12-02. Its TLS certificate is self-signed, so the one-off Node test process
used `NODE_TLS_REJECT_UNAUTHORIZED=0`; no repository TLS setting was changed.
The repository's read-only `check:vue-staging` script reported:

- **Passed:** home page and fingerprinted assets; direct route fallback and
  missing-asset status; PWA/theme/plain-text resources; same-origin tenant API;
  post embed framing policy.
- **Skipped:** ActivityPub negotiation because `/api/v4/site` reports
  `federation_enabled: false`.
- **Failed:** `/feeds/local.xml` did not respond before the script's 15-second
  timeout. The failure reproduces with `pnpm check:vue-staging` and is a feed
  backend response issue; feed redirects were checked before the timeout.

Additional GET-only API probes returned:

| Request                                        | Observed result                                   | Compatibility evidence                                                            |
| ---------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /api/v4/site`                             | 200 JSON with `site_view` and federation disabled | Matches the `getSite` response consumed by the application shell and legal route. |
| `GET /api/v4/post?id=1`                        | 200 JSON with `post_view`                         | Matches the post route response shape used by discussion/feed views.              |
| `GET /api/v4/community?id=9`                   | 200 JSON with `community_view` for `torchlight`   | Matches the community route's expected response.                                  |
| `GET /api/v4/admin/tagline/list?limit=1`       | 200 JSON `{ "items": [] }`                        | The site exposes the typed tagline list operation and paged response shape.       |
| `GET /api/v4/account/media/list?limit=1`       | 401 JSON `incorrect_login`                        | The media list endpoint exists and enforces authentication.                       |
| `GET /api/v4/post/like/list?post_id=1&limit=1` | 401 JSON `incorrect_login`                        | The vote details endpoint exists and denies this anonymous request as expected.   |

No incompatible request or response field was found in the static comparison
or these live probes. Authenticated mutations, administrator/moderator role
enforcement, and successful user-setting saves were not exercised because no
test credentials were provided. The initial local-container inspection also
remains unavailable because access to
`/run/user/1000/podman/podman.sock` was denied. To extend this run, execute the
Vue administration and moderation workflows against this host using test
administrator, moderator, and regular accounts and record each mutation's
response/error.

## OpenSpec overlap

`migrate-to-vue3-vite-varlet` and `complete-vue-frontend-parity` both add delta
requirements to `account-experience-ui`, `community-content-ui`, and
`moderation-administration-ui`. The migration change owns the broad route and
workflow requirements; this change adds the targeted preference, consent,
notifications, read-state, vote-details, feed-action, reporting, purge,
tagline, media, and legal requirements. Keep both delta sets when syncing or
archiving either change; merge them into the shared main specs rather than
replacing one set with the other. The migration change's live parity and cutover
tasks remain open independently.
