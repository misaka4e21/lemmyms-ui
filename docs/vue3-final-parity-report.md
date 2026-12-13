# Vue frontend parity report

This report closes the frontend parity work for the `migrate-to-vue3-vite-varlet` change. It records the route and feature reconciliation, the gaps found during the review, the Vue implementation and focused test evidence, and the final local verification results. Live backend acceptance, deployment, production cutover, and legacy-stack removal remain outside this change.

## Route reconciliation

The legacy route table in `src/shared/utils/routes.ts` maps to the Vue route table in `vue-app/src/router.ts`. Every legacy path is present with the same parameters, including `/post/:post_id/:comment_id?`, `/comment/:comment_id`, community and multi-community settings, OAuth callbacks, password and email token routes, and remote interaction.

The Vue application adds these routes without replacing a legacy path:

| Vue route | Purpose |
| --- | --- |
| `/site` | Site information previously shown in the home sidebar |
| `/community_invitations` | Community invitation inbox added by the community policy workflow |
| `/admin/users/:person_id` | Administrator account detail |
| `/embed/post/:post_id` | Embeddable post view previously produced by the UI server |

The existing route/action inventory remains in `vue3-migration-inventory.md`. The detailed legacy-to-Vue component map remains in `vue-frontend-parity-audit.md`.

## Gaps found and resolved

| Feature group | Legacy behavior and source | Vue implementation | Focused evidence |
| --- | --- | --- | --- |
| Home listing scopes | Home offered `suggested` when the site configured a suggested multi-community and `moderator_view` for moderators (`home/home.tsx`, `common/listing-type-dropdown.tsx`) | `HomeFeed.vue` adds both options from the loaded site and account data | `HomeFeed.test.ts` |
| Feed resources | Home, community, multi-community, and notifications exposed RSS URLs (`home/home.tsx`, `community/community.tsx`, `multi-community/multi-community.tsx`, `person/notifications.tsx`) | `services/feeds.ts` builds same-origin feed URLs; `HomeFeed.vue`, `Community.vue`, `MultiCommunity.vue`, and `Notifications.vue` render the links | `feeds.test.ts`, `HomeFeed.test.ts`, `Notifications.test.ts` |
| Unread moderation state | The navbar displayed unread report, registration application, and pending follow counts and polled while authenticated and visible (`app/navbar.tsx`, `UnreadCounterService.ts`) | `services/unread.ts` maps all backend counts and polls every 30 seconds while visible; `App.vue` renders role-appropriate badges | `unread.test.ts`, `shell.test.ts` |
| Cursor pagination | The legacy paginator could return to the first page when no direction cursor existed (`common/paginator-cursor.tsx`) | `CursorPagination.vue` emits an empty cursor from the first-page control | `CursorPagination.test.ts` |
| Remote follow | Signed-out users could enter their own instance to follow a community or multi-community (`common/subscribe-button.tsx`, `remote-fetch.tsx`) | `RemoteFollowDialog.vue` is used by both follow buttons and routes through `/activitypub/externalInteraction` | `community-follow.test.ts` |
| Leaving the admin team | Administrators could leave the site administrator team (`home/admin-settings.tsx`) | `SiteUserManagement.vue` confirms the action, updates the shared account state, and returns home | `SiteUserManagement.test.ts` |
| OAuth presets | Provider presets filled the provider form (`home/oauth/oauth-providers-tab.tsx`) | `AdminAuthenticationPanel.vue` offers the same presets and leaves credentials blank for entry | `AdminPanels.test.ts` |
| Instance policy review | The administrator instance tab supported kind filters, domain search, and cursor pagination (`home/admin-settings.tsx`, `home/instances.tsx`) | `useAdminSettings.ts` and `AdminInstancesPanel.vue` perform the filtered, paginated backend queries and refresh after mutations | `AdminPanels.test.ts` |
| Instance information | The public instance list showed software and version (`home/instances.tsx`) | `Instances.vue` renders software and version with the status and update time | `Instances.test.ts` |
| Community directory detail | The directory showed active users, posts, comments, and visibility (`community/communities.tsx`) | `Communities.vue` adds the missing directory statistics and visibility label | `Communities.test.ts` |
| Community notices | Community pages warned about restricted posting and signed-out state (`community/community-sidebar.tsx`) | `Community.vue` renders the restricted-posting and guest notices | `Community.test.ts` and type check |
| Draft cleanup | Logout removed saved Markdown drafts (`common/markdown-textarea.tsx`) | `services/drafts.ts` removes only Vue draft keys; `App.vue` calls it on logout | `drafts.test.ts` |
| Cake day | Person listings and profiles identified accounts on their anniversary (`person/cake-day.tsx`, `person/profile.tsx`) | `CakeDayBadge.vue` is used beside profile, post, and comment authors | `CakeDayBadge.test.ts` |
| Post utilities | Posts offered source view, share, Markdown-link copy, embed copy, and federated link actions (`post/post-action-bar.tsx`, `common/content-actions/content-action-dropdown.tsx`) | `PostDiscussion.vue` adds the utilities menu, source view, and clipboard/share actions | `PostDiscussion.test.ts` |
| Reply branch count | Branch expansion displayed the number of remaining replies (`comment/comment-node.tsx`) | `PostDiscussion.vue` uses `x_more_replies` with the remaining count | `PostDiscussion.test.ts` |
| Not-found page | The error page used localized labels (`app/error-page.tsx`) | `NotFound.vue` uses the existing not-found translation keys | Type check and production build |

## Deliberate exception

The random-community shortcut requested from the legacy community directory is intentionally not present in the Vue frontend, per the user's direction that it is not needed. The additional Resources navigation group and every donation reminder, donation link, donation dismissal call, and donation-related service or test are also intentionally absent from the Vue client. No other legacy frontend control identified in this review was dropped.

## Verification

Run from the repository root with the locked dependencies already installed:

```sh
./node_modules/.bin/vitest run --config vitest.config.ts
./node_modules/.bin/vue-tsc --noEmit -p vue-app/tsconfig.json
./node_modules/.bin/vite build --config vite.config.ts
node scripts/write-vue-service-worker.mjs
node scripts/verify-vue-artifact.mjs
```

Results on 2026-12-13:

- Vitest: 78 test files passed, 314 tests passed.
- Vue type check: passed with no diagnostics.
- Vite production build: passed; 2,195 modules transformed.
- Service worker generation and static artifact verification: passed.

The tests use local fixtures and mocked API responses. They do not exercise a live LemmyMultisite backend, authenticated production accounts, or the public reverse proxy. Those checks remain part of deployment acceptance.
