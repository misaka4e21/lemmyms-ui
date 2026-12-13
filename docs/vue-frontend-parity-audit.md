# Vue frontend parity audit

> Final status: the reconciliation is complete. The implemented fixes and final verification results are recorded in [vue3-final-parity-report.md](vue3-final-parity-report.md). This audit is retained as the detailed route, component, and API index used during the review.

This is a work in progress. A route mapping shows where to inspect a feature;
it does not establish that its actions and states are equivalent. The audit
uses the legacy source and local fixtures, without live backend acceptance.

## Progress checkpoint — 2026-12-04

- OpenSpec `migrate-to-vue3-vite-varlet` is `ready`: 35 of 41 tasks are complete. Tasks 8.1–8.6 remain open; no task in that group is fully verified.
- The route table and API-operation index below are navigation aids, not proof that every action, permission branch, preference, or state has been checked.
- The findings table records the behaviors reviewed so far and identifies remaining checks. Recent work covered comment branch pagination, deleted and locked content, docked composition, and separate reply drafts.
- The most recent focused run of `PostDiscussion.test.ts` passed 22 tests, including switching reply targets and retaining text after a rejected submission; the Vue type check passed. The full-suite and build figures below predate those most recent focused checks and should not be read as a fresh full run.
- The individually checked behaviors below were rechecked with seven relevant Vue test files on 2026-12-04: 68 tests passed. This focused run does not complete their broader feature groups.
- Continue with the unchecked groups below. For comments, review draft behavior across reload and navigation, locked/deleted/removed variants, and differences between slim and full comment responses. Then compare the remaining groups against their legacy source and add evidence for every conditional path.
- Scope remains frontend-only: use local fixtures and mocked responses; deployment and live backend acceptance are not required. Preserve functionality even when layout differs, and use suitable Varlet controls where available.

## Route mappings

The legacy route declarations are in `src/shared/utils/routes.ts`. Vue routes
are in `vue-app/src/router.ts`. Each route below appears in both tables; the
Vue column names its page under `vue-app/src/views/`.

| Legacy route | Legacy page under `src/shared/components/` | Vue page |
| --- | --- | --- |
| `/` | `home/home.tsx` | `HomeFeed.vue` |
| `/login` | `home/authenticate/login.tsx` | `Login.vue` |
| `/login_reset` | `home/authenticate/login-reset.tsx` | `LoginReset.vue` |
| `/signup` | `home/authenticate/signup.tsx` | `Signup.vue` |
| `/create_post` | `post/create-post.tsx` | `PostComposerRoute.vue`, `PostComposer.vue`, `PostForm.vue` |
| `/create_community` | `community/create-community.tsx` | `CommunityForm.vue` |
| `/create_multi_community` | `multi-community/create-multi-community.tsx` | `MultiCommunityForm.vue` |
| `/create_private_message/:recipient_id` | `private_message/create-private-message.tsx` | `PrivateMessageCreate.vue` |
| `/communities` | `community/communities.tsx` | `Communities.vue` |
| `/multi_communities` | `multi-community/multi-communities.tsx` | `MultiCommunities.vue` |
| `/post/:post_id/:comment_id?`, `/comment/:comment_id` | `post/post.tsx` | `PostDiscussion.vue` |
| `/c/:name`, `/c/:name/settings` | `community/community.tsx`, `community/community-settings.tsx` | `Community.vue`, `CommunitySettings.vue` |
| `/m/:name`, `/m/:name/settings` | `multi-community/multi-community.tsx`, `multi-community/multi-community-settings.tsx` | `MultiCommunity.vue`, `MultiCommunitySettings.vue` |
| `/u/:username` | `person/profile.tsx` | `Profile.vue` |
| `/notifications` | `person/notifications.tsx` | `Notifications.vue` |
| `/settings` | `person/settings.tsx` | `AccountSettings.vue` |
| `/modlog/:communityId?` | `modlog.tsx` | `Modlog.vue` |
| `/setup` | `home/setup.tsx` | `Setup.vue` |
| `/admin` | `home/admin-settings.tsx` | `AdminSettings.vue` |
| `/reports` | `person/reports.tsx` | `Reports.vue` |
| `/registration_applications` | `person/registration-applications.tsx` | `RegistrationApplications.vue` |
| `/pending_follows` | `community/pending-follows.tsx` | `PendingFollows.vue` |
| `/search` | `search.tsx` | `Search.vue` |
| `/password_change/:token` | `person/password-change.tsx` | `PasswordChange.vue` |
| `/verify_email/:token` | `person/verify-email.tsx` | `VerifyEmail.vue` |
| `/oauth/callback` | `home/oauth/oauth-callback.tsx` | `OAuthCallback.vue` |
| `/instances` | `home/instances.tsx` | `Instances.vue` |
| `/legal` | `home/legal.tsx` | `LegalInformation.vue` |
| `/activitypub/externalInteraction` | `remote-fetch.tsx` | `ExternalInteraction.vue` |

## Pending review checklist

The following items are review work, not claims of feature parity. For each,
compare legacy branches with the Vue mapping and record request, permission,
loading, empty, success and failure evidence before checking it off.

### Individually checked behaviors

These checkboxes cover only the narrowly stated behavior and evidence; they do
not mark their broader feature group or OpenSpec task complete.

- [x] Home tagline renders as Markdown — legacy `home/home.tsx`; Vue `HomeFeed.vue`; `HomeFeed.test.ts`.
- [x] Home distinguishes permanent and temporary account bans — legacy `home/banned-dialog.tsx`; Vue `HomeFeed.vue`; `HomeFeed.test.ts`.
- [x] Home post sort uses account/site defaults and respects a URL override — legacy `home/home.tsx`; Vue `routeLoaders.ts`; `routeLoaders.test.ts`.
- [x] Community feed offers the community tag filter and passes its selected ID — legacy `community/community.tsx`; Vue `Community.vue` and `routeLoaders.ts`; `Community.test.ts` and `routeLoaders.test.ts`.
- [x] Registration CAPTCHA audio plays, permits replay, and resets on refresh — legacy `home/authenticate/signup.tsx`; Vue `Signup.vue`; `Signup.test.ts`.
- [x] Password-reset requests validate and trim email, reject invalid submissions, and show success or failure — legacy `home/authenticate/login-reset.tsx`; Vue `LoginReset.vue`; `LoginReset.test.ts`.
- [x] Password change after reset submits the token and matching passwords, reports failures, and returns to login on success — legacy `person/password-change.tsx`; Vue `PasswordChange.vue`; `PasswordChange.test.ts`. The Vue form additionally enforces an eight-character minimum.
- [x] Registration requires configured legal consent and offers the adult-content preference without a site warning — legacy registration controls; Vue `Signup.vue`; `Signup.test.ts`.
- [x] Image URL preview and missing-alt-text reminder in post composition — legacy `post/post-form.tsx`; Vue `PostForm.vue`; `PostForm.test.ts`.
- [x] Deleted/removed comment text and deleted leaf visibility, including the author exception — legacy `comment/comment-node.tsx`; Vue `CommentFeed.vue` and `PostDiscussion.vue`; their focused tests.
- [x] Separate in-session reply drafts survive switching targets; rejected comment text remains available — Vue `PostDiscussion.vue`; `PostDiscussion.test.ts`. Reload/navigation remain unchecked.
- [x] Reply branch pagination follows the returned cursor and handles duplicate results and request failures — Vue `PostDiscussion.vue`; `PostDiscussion.test.ts`. Slim/full response equivalence remains unchecked.

### Feature groups still requiring review

- [ ] Feed and community discovery: sort, listing scope, time, tags, read and hidden filters, pagination, follow and block.
- [ ] Posts and comments: create, edit, delete, vote, save, report, media, cross-post, nested replies, pagination and locked states.
- [ ] Multi-communities: creation, follow, membership, edit, deletion, feeds and permissions.
- [ ] Search and remote interaction: all result types, filters, URL restoration, missing and failed results.
- [ ] Authentication and registration: login, reset, OAuth, CAPTCHA, invitations, legal consent and application requirements.
- [ ] Account and profile: preferences, avatar, security, collections, blocks, invitations and user notes.
- [ ] Notifications and private messages: categories, unread state, actions, pagination and errors.
- [ ] Moderation and administration: queues, authorization branches, content and account actions, reasons and failures.
- [ ] Shared presentation: navigation, localization, themes, accessibility, Markdown, uploads and display modes.
- [ ] Frontend resources and final review: routes, embeds, feeds, assets and unresolved inventory entries.

## Home page findings

| Legacy behavior and source | Vue mapping and status |
| --- | --- |
| Home shows the site tagline as Markdown when supplied (`home/home.tsx`, `GetSiteResponse.tagline`). | Restored in `HomeFeed.vue`; `HomeFeed.test.ts` checks Markdown rendering. |
| Home warns a banned user and distinguishes permanent and temporary bans (`home/home.tsx`, `home/banned-dialog.tsx`). | Restored in `HomeFeed.vue`; `HomeFeed.test.ts` checks permanent, temporary, and unbanned states. |
| Home site sidebar displays site summary and Markdown sidebar, languages, creation links, modlog, admin settings for administrators, site badges, admins, and active plugins (`home/site-sidebar.tsx`). | Relocated to `/site` by user request, implemented in `SiteInformation.vue`; `SiteInformationPage.test.ts` checks summary, sidebar, languages, a statistic, admin link, and creation restrictions for guests, regular users, administrators and banned users. Remaining statistics need focused checks. |
| Home defaults its sort to the account preference or site setting (`home/home.tsx`, `getHomeQueryParams`). | Restored in `HomeFeed.vue` and `routeLoaders.ts`; `routeLoaders.test.ts` checks account, site, and URL override. |
| Home lists followed communities and multi-communities (`home/home.tsx`). | Relocated to `/site` by user request in `SiteInformation.vue`; `SiteInformationPage.test.ts` checks local and remote followed communities and a followed multi-community link. |
| Administrators can view a local account's registration answer (`person/profile.tsx`). | Restored in `Profile.vue`; `Profile.test.ts` checks the request, Markdown, role and locality restrictions, and failures. |
| Administrators can ban or unban a non-administrator account, provide a reason and expiry, and remove or restore content (`person/profile.tsx`). | Restored in `Profile.vue`; `Profile.test.ts` checks ban and unban requests and response state. Expiry, content removal, permission and failure branches need further tests. |
| A profile provides an administrator moderation-history link and a Matrix message link when the account has a Matrix ID (`person/profile.tsx`). | Restored in `Profile.vue`; `Profile.test.ts` checks both link targets. |
| Links to remote users, communities, and multi-communities include their actor host (`person/person-listing.tsx`, `community/community-link.tsx`, `multi-community/multi-community-link.tsx`). | Shared `objectPath.ts` is used at the mapped Vue call sites; `objectPath.test.ts` and `PostFeed.test.ts` check local and remote targets. Other navigation paths still need review. |
| The current user's profile lists followed communities (`person/profile.tsx`). | Restored in `Profile.vue`; `Profile.test.ts` checks a remote community link. |
| Community post feeds can filter by community tag (`community/community.tsx`). | Restored in `Community.vue` and `routeLoaders.ts`; `Community.test.ts` and `routeLoaders.test.ts` check the filter and request. |
| Community sidebar provides post creation, scoped search, modlog, moderator links, blocking, and administrator removal (`community/community-sidebar.tsx`). | Restored in `Community.vue` and `CommunityActions.vue`; `Community.test.ts` and `CommunityActions.test.ts` check navigation, blocking, and removal. Permission, visibility, and error branches need further checks. |
| Home, community, and multi-community feeds accept custom time ranges (`common/time-interval-filter.tsx`). | `TimeRangeFilter.vue` restores custom intervals; `TimeRangeFilter.test.ts` checks submission. Account settings also use the control. More combinations and settings persistence need verification. |
| Community and multi-community feeds use saved sort and time defaults (`community/community.tsx`, `multi-community/multi-community.tsx`). | `routeLoaders.ts` and the page controls use the saved defaults; `routeLoaders.test.ts` covers account preferences and URL overrides. |
| Requests redirect to setup for an unconfigured site, away from setup after an administrator exists, and away from closed registration (`src/server/handlers/catch-all-handler.tsx`). | Restored in `router.ts`; `router.test.ts` checks all three transitions using mocked site responses. |
| Filters display their current selection before being opened (`common/filter-chip-dropdown.tsx`). | `LocalizedSelect.vue` and direct `var-select` uses render selected labels immediately. `controls.test.ts` and `Community.test.ts` check initial labels; other direct controls need focused checks. |
| Vote controls and displayed counts respect community vote settings and the user's subscription; voting is disabled for banned users (`common/vote-buttons.tsx`). | `voting.ts`, `FeedItemActions.vue`, and `PostDiscussion.vue` apply those rules. `voting.test.ts` covers vote modes and `FeedItemActions.test.ts` checks disabled votes and a community ban. Discussion and vote-count branches need more focused tests. |
| Multi-community sidebar shows its creator, deleted state, and subscription statistics (`multi-community/multi-community-sidebar.tsx`). | Restored in `MultiCommunity.vue`; `MultiCommunity.test.ts` checks the creator link, deletion state, and a subscriber count. |
| Registration captcha provides audio playback when a WAV is supplied (`home/authenticate/signup.tsx`). | Restored with a Varlet icon button in `Signup.vue`; `Signup.test.ts` checks playback, replay, and refresh. |
| Registration requires legal consent when terms are present and always exposes the NSFW preference (`home/authenticate/registration-legal-info.tsx`, `registration-checkboxes.tsx`). | `Signup.vue` explicitly enforces consent and shows the preference with or without a site warning; `Signup.test.ts` checks both conditions and the submitted value. |
| An existing personal note appears when editing it (`person/profile.tsx`, `common/modal/person-note-modal.tsx`). | `Profile.vue` initializes the note from the person response; `Profile.test.ts` checks the saved value is displayed. |
| Markdown composition provides formatting controls and shortcuts, emoji selection, mention and community completion, and multi-file upload (`common/markdown-textarea.tsx`, `common/emoji-picker.tsx`). | `MarkdownEditor.vue` provides icon-only Varlet buttons with accessible labels, a Varlet uploader and popup. `MarkdownEditor.test.ts` checks formatting, shortcuts, emoji picker, person and community mentions, emoji completion, upload ordering and failures. Further keyboard accessibility and edge cases still need checks. |
| Top-level comments and replies retain separate drafts during composition (`comment/comment-form.tsx`). | `PostDiscussion.vue` clears only the submitted draft; `PostDiscussion.test.ts` verifies switching between reply targets, preserving a top-level draft after a reply, and retaining rejected comment text. Reload and navigation cases still need review. |
| Create and cross-post from community and discussion pages (`post/create-post.tsx`, `post/post.tsx`). | `PostComposer.vue` hosts `PostForm.vue` in a docked editor. `postComposer.test.ts` covers community and cross-post context, sign-in, loading errors, concurrent requests and existing drafts; `PostComposer.test.ts` checks minimizing and publication; `PostComposerIntegration.test.ts` checks the fixed publish button; `PostComposerRoute.test.ts` covers legacy direct links; `PostForm.test.ts` checks creation and scheduled publication payloads. A local Chromium check at 320 px confirmed that the editor and scheduling panel fit the viewport; broader keyboard and responsive behavior still need checks. |
| The post form previews image URLs and reminds the author when media has no alternative text (`post/post-form.tsx`). | Restored in `PostForm.vue`; `PostForm.test.ts` checks the preview and the warning before and after entering alt text. |
| Profile images have a fallback when a remote avatar cannot load. | `UserAvatar.vue` restores the initial after an image error and retries when the source changes; `UserAvatar.test.ts` covers both states. Local Chromium confirmed the fallback on a public post. |
| The navigation shell exposes sign-in on narrow screens. | A 320 px local Chromium check found and verified fixes for a hidden login button and overlapping navigation controls in `App.vue`; the navigation and language controls fit within the viewport. |
| Comment listings replace deleted and removed content with status text and hide deleted leaf comments except for their author (`comment/comment-node.tsx`, `CommentContent`). | `CommentFeed.vue` and `PostDiscussion.vue` implement the status and leaf rules; `CommentFeed.test.ts` and `PostDiscussion.test.ts` check deleted parents and leaves, the author exception, removed and ordinary comments. |
| Locked, deleted or removed posts disallow new top-level comments; replies respect post/comment locks and moderator permissions (`post/post.tsx`, `comment/comment-node.tsx`). | `PostDiscussion.vue` disables the controls and guards submission; `PostDiscussion.test.ts` checks a locked post and moderator reply access. Deleted, removed and individual comment-lock variants still need focused checks. |
| Expand a comment branch (`comment/comment-node.tsx`, `post/post.tsx`). | `PostDiscussion.vue` loads descendants and follows each branch's pagination cursor; `PostDiscussion.test.ts` checks overlapping results, failures, and two pages. Differences between slim and full comment responses still need review. |

The route list and these findings are only the first pass. Actions, conditional
branches, preferences, shared controls, and resources still need item-level
mapping and verification before task 8.1 can be marked complete.

Latest local verification: 52 Vue test files and 182 tests passed, the Vue
type check passed, and the static production build and artifact verification
passed. Chromium checks used the local frontend and simulated editor data; they
do not establish full feature parity or live backend acceptance.

## API operation index

This source index identifies candidate call sites for review. A matching operation does not prove that controls, parameters, permissions, or response states match. “Review” includes calls made through adapters or other APIs.

| Operation | Legacy call sites | Vue call sites |
| --- | --- | --- |
| `addAdmin` | `src/shared/components/community/community.tsx`, `src/shared/components/home/admin-settings.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/SiteUserManagement.vue`, `vue-app/src/views/Profile.vue` |
| `addModToCommunity` | `src/shared/components/community/community-settings.tsx`, `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/CommunityModeratorManagement.vue` |
| `adminAllowInstance` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `adminBlockInstance` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `adminListMedia` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteMediaManagement.vue` |
| `adminListUsers` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteUserManagement.vue` |
| `approveCommunityPendingFollow` | `src/shared/components/community/pending-follows.tsx` | `vue-app/src/views/PendingFollows.vue` |
| `approveRegistrationApplication` | `src/shared/components/person/registration-applications.tsx` | `vue-app/src/views/RegistrationApplications.vue` |
| `authenticateWithOAuth` | `src/shared/components/home/oauth/oauth-callback.tsx` | `vue-app/src/views/OAuthCallback.vue` |
| `banFromCommunity` | `src/shared/components/community/community-settings.tsx`, `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/reports.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue`, `vue-app/src/views/Reports.vue` |
| `banPerson` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/reports.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue`, `vue-app/src/views/Reports.vue` |
| `blockCommunity` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/settings.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/components/PersonalBlocks.vue` |
| `blockPerson` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/settings.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/components/PersonalBlocks.vue`, `vue-app/src/views/Profile.vue` |
| `changePassword` | `src/shared/components/person/settings.tsx` | `vue-app/src/views/AccountSettings.vue` uses `apiSend`; compare contract and states. |
| `changePasswordAfterReset` | `src/shared/components/person/password-change.tsx` | `vue-app/src/views/PasswordChange.vue` |
| `createComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `createCommentReport` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `createCommunity` | `src/shared/components/community/create-community.tsx` | `vue-app/src/views/CommunityForm.vue` |
| `createCommunityReport` | `src/shared/components/community/community-sidebar.tsx` | `vue-app/src/components/CommunityActions.vue` |
| `createCommunityTag` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/components/CommunityTagManagement.vue` |
| `createCustomEmoji` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `createMultiCommunity` | `src/shared/components/multi-community/create-multi-community.tsx` | `vue-app/src/views/MultiCommunityForm.vue` |
| `createMultiCommunityEntry` | `src/shared/components/multi-community/multi-community-settings.tsx` | `vue-app/src/views/MultiCommunitySettings.vue` |
| `createOAuthProvider` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `createPost` | `src/shared/components/post/create-post.tsx` | `vue-app/src/views/PostForm.vue` |
| `createPostReport` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `createPrivateMessage` | `src/shared/components/person/notifications.tsx`, `src/shared/components/private_message/create-private-message.tsx` | `vue-app/src/views/PrivateMessageCreate.vue` |
| `createPrivateMessageReport` | `src/shared/components/person/notifications.tsx` | `vue-app/src/views/Notifications.vue` |
| `createRegistrationInvitation` | `src/shared/components/person/invites.tsx` | `vue-app/src/components/InvitationManager.vue` |
| `createSite` | `src/shared/components/home/setup.tsx` | `vue-app/src/views/Setup.vue` |
| `createTagline` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteTaglineManagement.vue` |
| `deleteAccount` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/AccountSecurity.vue` uses `apiSend`; compare contract and states. |
| `deleteComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `deleteCommunity` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/views/CommunitySettings.vue` |
| `deleteCommunityTag` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/components/CommunityTagManagement.vue` |
| `deleteCustomEmoji` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `deleteMedia` | `src/shared/components/common/media-uploads.tsx`, `src/shared/components/post/post-form.tsx` | `vue-app/src/components/SiteMediaManagement.vue` |
| `deleteMultiCommunityEntry` | `src/shared/components/multi-community/multi-community-settings.tsx` | `vue-app/src/views/MultiCommunitySettings.vue` |
| `deleteOAuthProvider` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `deletePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `deletePrivateMessage` | `src/shared/components/person/notifications.tsx` | `vue-app/src/views/Notifications.vue` |
| `deleteTagline` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteTaglineManagement.vue` |
| `distinguishComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `editComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `editCommunity` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/views/CommunitySettings.vue` |
| `editCommunityNotifications` | `src/shared/components/community/community.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/NotificationSettings.vue` |
| `editCommunityTag` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/components/CommunityTagManagement.vue` |
| `editCustomEmoji` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `editMultiCommunity` | `src/shared/components/multi-community/multi-community-settings.tsx` | `vue-app/src/views/MultiCommunitySettings.vue` |
| `editOAuthProvider` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `editPost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `editPostNotifications` | `src/shared/components/post/post.tsx` | `vue-app/src/components/NotificationSettings.vue` |
| `editPrivateMessage` | `src/shared/components/person/notifications.tsx` | `vue-app/src/views/Notifications.vue` |
| `editSite` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/views/AdminSettings.vue` |
| `editTagline` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteTaglineManagement.vue` |
| `editTotp` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/AccountSecurity.vue` |
| `exportUserSettings` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/AccountSecurity.vue` |
| `featurePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `followCommunity` | `src/shared/components/community/communities.tsx`, `src/shared/components/community/community.tsx`, `src/shared/components/post/post.tsx`, `src/shared/components/remote-fetch.tsx` | `vue-app/src/components/CommunityFollowButton.vue` |
| `followMultiCommunity` | `src/shared/components/multi-community/multi-communities.tsx`, `src/shared/components/multi-community/multi-community.tsx` | `vue-app/src/components/MultiCommunityFollowButton.vue` |
| `generateTotpSecret` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/AccountSecurity.vue` |
| `getCaptcha` | `src/shared/components/home/authenticate/signup.tsx` | `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/Setup.vue`, `vue-app/src/views/Signup.vue` |
| `getComments` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/PostDiscussion.vue` |
| `getCommentsSlim` | `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` loads replies with `getComments`; compare pagination and tree behavior. |
| `getCommunity` | `src/shared/components/community/community-settings.tsx`, `src/shared/components/community/community.tsx`, `src/shared/components/modlog.tsx`, `src/shared/components/post/create-post.tsx`, `src/shared/components/search.tsx` | `vue-app/src/components/CommunityTagManagement.vue`, `vue-app/src/services/routeLoaders.ts` |
| `getFederatedInstances` | `src/shared/components/home/admin-settings.tsx`, `src/shared/components/home/instances.tsx`, `src/shared/components/person/settings.tsx` | `vue-app/src/components/PersonalBlocks.vue`, `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/AdminSettings.vue` |
| `getModlog` | `src/shared/components/modlog.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `getMultiCommunity` | `src/shared/components/multi-community/multi-community-settings.tsx`, `src/shared/components/multi-community/multi-community.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `getMyUser` | `src/shared/components/home/authenticate/login.tsx`, `src/shared/components/home/authenticate/signup.tsx`, `src/shared/components/home/oauth/oauth-callback.tsx`, `src/shared/components/person/password-change.tsx`, `src/shared/components/person/settings.tsx` | `vue-app/src/services/routeLoaders.ts`, `vue-app/src/services/session.ts` |
| `getPersonDetails` | `src/shared/components/modlog.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/private_message/create-private-message.tsx`, `src/shared/components/search.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `getPost` | `src/shared/components/post/post.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `getPosts` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/post/post-form.tsx` | `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/PostForm.vue` |
| `getRandomCommunity` | `src/shared/components/community/communities.tsx` | `vue-app/src/views/Communities.vue` |
| `getRegistrationApplication` | `src/shared/components/person/profile.tsx` | `vue-app/src/views/Profile.vue` |
| `getSite` | `src/shared/components/home/authenticate/login.tsx`, `src/shared/components/home/oauth/oauth-callback.tsx`, `src/shared/components/person/password-change.tsx`, `src/shared/components/person/settings.tsx` | `vue-app/src/App.vue`, `vue-app/src/components/InvitationManager.vue`, `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/AdminSettings.vue` |
| `getSiteMetadata` | `src/shared/components/post/post-form.tsx` | `vue-app/src/views/PostForm.vue` |
| `hidePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `importUserSettings` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/AccountSecurity.vue` |
| `likeComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `likePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `listCommentLikes` | `src/shared/components/common/modal/view-votes-modal.tsx` | `vue-app/src/components/VoteDetails.vue` |
| `listCommunities` | `src/shared/components/community/communities.tsx`, `src/shared/components/post/create-post.tsx`, `src/shared/components/search.tsx` | `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/MultiCommunitySettings.vue` |
| `listCommunityPendingFollows` | `src/shared/components/community/pending-follows.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listCustomEmojis` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/MarkdownEditor.vue`, `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/AdminSettings.vue` |
| `listMedia` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listMultiCommunities` | `src/shared/components/multi-community/multi-communities.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listNotifications` | `src/shared/components/person/notifications.tsx` | `vue-app/src/components/NotificationMenu.vue`, `vue-app/src/services/routeLoaders.ts` |
| `listPersonContent` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPersonHidden` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPersonLiked` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPersonRead` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPersonSaved` | `src/shared/components/person/profile.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPersons` | `src/shared/components/community/community-settings.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listPostLikes` | `src/shared/components/common/modal/view-votes-modal.tsx` | `vue-app/src/components/VoteDetails.vue` |
| `listRegistrationApplications` | `src/shared/components/person/registration-applications.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listRegistrationInvitations` | `src/shared/components/person/invites.tsx` | `vue-app/src/components/InvitationManager.vue` |
| `listReports` | `src/shared/components/person/reports.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `listTaglines` | `src/shared/components/home/admin-settings.tsx` | `vue-app/src/components/SiteTaglineManagement.vue` |
| `lockComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `lockPost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `login` | `src/shared/components/home/authenticate/login.tsx` | `vue-app/src/views/Login.vue` and `vue-app/src/services/session.ts` use the cookie login adapter. |
| `markAllNotificationsAsRead` | `src/shared/components/person/notifications.tsx` | `vue-app/src/views/Notifications.vue` |
| `markManyPostsAsRead` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx` | `vue-app/src/components/PostFeed.vue` |
| `markNotificationAsRead` | `src/shared/components/person/notifications.tsx` | `vue-app/src/views/Notifications.vue` |
| `markPostAsRead` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/PostFeed.vue` |
| `modEditPost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `notePerson` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/Profile.vue` |
| `purgeComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `purgeCommunity` | `src/shared/components/community/community.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/CommunityActions.vue` |
| `purgePerson` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/Profile.vue` |
| `purgePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/PostDiscussion.vue` |
| `register` | `src/shared/components/home/authenticate/signup.tsx`, `src/shared/components/home/setup.tsx` | `vue-app/src/views/Signup.vue` |
| `removeComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/reports.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue`, `vue-app/src/views/Reports.vue` |
| `removeCommunity` | `src/shared/components/community/community.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/views/Reports.vue` |
| `removePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/person/reports.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue`, `vue-app/src/views/Reports.vue` |
| `resendVerificationEmail` | `src/shared/components/home/authenticate/login.tsx` | `vue-app/src/views/Login.vue` |
| `resetPassword` | `src/shared/components/home/authenticate/login-reset.tsx` | `vue-app/src/views/LoginReset.vue` |
| `resolveCommentReport` | `src/shared/components/person/reports.tsx` | `vue-app/src/views/Reports.vue` |
| `resolveCommunityReport` | `src/shared/components/person/reports.tsx` | `vue-app/src/views/Reports.vue` |
| `resolveObject` | `src/shared/components/remote-fetch.tsx` | `vue-app/src/services/routeLoaders.ts` |
| `resolvePostReport` | `src/shared/components/person/reports.tsx` | `vue-app/src/views/Reports.vue` |
| `resolvePrivateMessageReport` | `src/shared/components/person/reports.tsx` | `vue-app/src/views/Reports.vue` |
| `revokeRegistrationInvitation` | `src/shared/components/person/invites.tsx` | `vue-app/src/components/InvitationManager.vue` |
| `saveComment` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `savePost` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/FeedItemActions.vue`, `vue-app/src/views/PostDiscussion.vue` |
| `saveUserSettings` | `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/settings.tsx` | `vue-app/src/App.vue`, `vue-app/src/views/AccountSettings.vue` |
| `search` | `src/shared/components/search.tsx` | `vue-app/src/components/CommunityModeratorManagement.vue`, `vue-app/src/components/PersonalBlocks.vue`, `vue-app/src/services/routeLoaders.ts`, `vue-app/src/views/PostForm.vue`, `vue-app/src/views/Search.vue` |
| `transferCommunity` | `src/shared/components/community/community-settings.tsx`, `src/shared/components/community/community.tsx`, `src/shared/components/home/home.tsx`, `src/shared/components/multi-community/multi-community.tsx`, `src/shared/components/person/notifications.tsx`, `src/shared/components/person/profile.tsx`, `src/shared/components/post/post.tsx` | `vue-app/src/components/CommunityModeratorManagement.vue` |
| `uploadImage` | `src/shared/components/common/markdown-textarea.tsx`, `src/shared/components/home/emojis-form.tsx`, `src/shared/components/post/post-form.tsx` | `vue-app/src/services/media.ts` |
| `userBlockInstanceCommunities` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/PersonalBlocks.vue` |
| `userBlockInstancePersons` | `src/shared/components/person/settings.tsx` | `vue-app/src/components/PersonalBlocks.vue` |
| `verifyEmail` | `src/shared/components/person/verify-email.tsx` | `vue-app/src/views/VerifyEmail.vue` |
