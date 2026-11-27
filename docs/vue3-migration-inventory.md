# Vue migration inventory

This inventory records the existing client surface and the compatibility checks required for the Vue migration. It is based on the current route table, page and shared component tree, client service calls, Express handlers, and the target backend route declarations.

## Page routes

| Route | Existing page behavior |
| --- | --- |
| `/` | Home feeds, listing controls, post views, and site sidebar content |
| `/login`, `/login_reset`, `/signup` | Login, password recovery, registration, captcha, legal consent, and application forms |
| `/create_post`, `/create_community`, `/create_multi_community`, `/create_private_message/:recipient_id` | Content and community creation, multi-community creation, and private-message composition |
| `/communities`, `/multi_communities`, `/instances` | Community discovery, multi-community lists, and federated instance lists |
| `/post/:post_id/:comment_id?`, `/comment/:comment_id` | Post details, discussion trees, comment permalinks, and cross-posts |
| `/c/:name`, `/c/:name/settings`, `/m/:name`, `/m/:name/settings` | Community and multi-community pages, settings, tags, follow state, and moderator controls |
| `/u/:username` | Profile details and profile content tabs |
| `/notifications`, `/settings` | Notifications, unread state, personal settings, account content, and safety preferences |
| `/modlog/:communityId?`, `/reports`, `/pending_follows`, `/registration_applications` | Moderation and administrator queues, logs, and review actions |
| `/setup`, `/admin` | Initial site setup and site administration |
| `/search`, `/activitypub/externalInteraction` | Search and remote-object resolution/interaction |
| `/password_change/:token`, `/verify_email/:token`, `/oauth/callback` | Account recovery, email verification, and OAuth completion |
| `/legal` | Instance legal information |

The route table has 32 entries, including parameterized paths. Protected-route redirects apply to `/create_*`, `/notifications`, `/settings`, `/admin`, `/reports`, `/registration_applications`, and `/activitypub/*`. Page controls also check backend role and object-level permissions; route access alone does not grant moderator or administrator actions.

## Existing feature surface

| Area | Existing behavior to retain |
| --- | --- |
| Application shell | Navbar and footer, theme switching, skip link and focus target, adult-consent dialog, language selection, notification and moderation counters, login/profile entry, responsive navigation |
| Feeds and discovery | Home/local/all/subscribed feeds, listing scope and sort, cursor pagination, list/card/small-card modes, communities, multi-communities, instances, search by content/person/community, remote object resolution |
| Posts and comments | Create/edit/delete, votes and vote lists, save/hide/read, reports, Markdown editor and preview, media upload, content warnings, image/video viewing, nested comments, comment sorting/collapse, permalinks, cross-posts, post notifications, moderator actions |
| Communities | Create/edit/delete, follow/unfollow, pending follow requests, community tags, community settings, moderator assignment, bans, reports, notification preferences, community and multi-community membership |
| Accounts | Login/logout, registration, captcha, legal and application steps, OAuth, TOTP, password recovery/change, email verification, profile and avatar, private messages, invites, notifications, saved/read/hidden/liked content, account and instance blocks |
| Moderation and administration | Reports and resolutions, modlog, remove/restore, warn, lock, distinguish, feature, ban/unban, purge, registration applications, site setup/settings, instance block/allow lists, rate limits, custom emojis, taglines, OAuth providers, media administration, user administration |
| Accessibility and preferences | Localized labels, keyboard and focus handling, screen-reader text, responsive layouts, reduced-motion styles, NSFW/adult consent, theme/language/feed preferences, Markdown draft recovery, video volume/mute, scroll restoration |

## Client API operations and target coverage

The client calls the following `lemmy-js-client` operations. The target backend exposes corresponding handlers in its `/api/v4` route tree, except login, which needs the v3 compatibility route described below. `setHeaders` configures the client and is not an API endpoint.

| API family | Client operations | Target backend route family |
| --- | --- | --- |
| Site and instance | `getSite`, `createSite`, `editSite`, `getFederatedInstances`, `getModlog`, `createTagline`, `editTagline`, `deleteTagline`, `listTaglines` | `/site`, `/federated_instances`, `/modlog`, `/admin/tagline` |
| Community | `getCommunity`, `listCommunities`, `createCommunity`, `editCommunity`, `deleteCommunity`, `removeCommunity`, `followCommunity`, `transferCommunity`, `addModToCommunity`, `banFromCommunity`, `getRandomCommunity`, `createCommunityTag`, `editCommunityTag`, `deleteCommunityTag`, `editCommunityNotifications`, `listCommunityPendingFollows`, `approveCommunityPendingFollow`, `createCommunityReport`, `resolveCommunityReport` | `/community`, `/community/list`, `/community/random`, `/community/follow`, `/community/mod`, `/community/ban_user`, `/community/transfer`, `/community/tag`, `/community/notifications`, `/community/pending_follows`, `/community/report` |
| Multi-community | `getMultiCommunity`, `listMultiCommunities`, `createMultiCommunity`, `editMultiCommunity`, `createMultiCommunityEntry`, `deleteMultiCommunityEntry`, `followMultiCommunity` | `/multi_community` and `/multi_community/entry` |
| Posts | `getPosts`, `getPost`, `createPost`, `editPost`, `deletePost`, `removePost`, `likePost`, `listPostLikes`, `savePost`, `hidePost`, `markPostAsRead`, `markManyPostsAsRead`, `lockPost`, `featurePost`, `modEditPost`, `warnPost`, `editPostNotifications`, `getSiteMetadata`, `createPostReport`, `resolvePostReport` | `/post`, `/post/list`, `/post/like`, `/post/like/list`, `/post/save`, `/post/hide`, `/post/mark_as_read`, `/post/lock`, `/post/feature`, `/post/mod_edit`, `/post/warn`, `/post/notifications`, `/post/site_metadata`, `/post/report` |
| Comments | `getComments`, `getCommentsSlim`, `createComment`, `editComment`, `deleteComment`, `removeComment`, `likeComment`, `listCommentLikes`, `saveComment`, `lockComment`, `distinguishComment`, `warnComment`, `createCommentReport`, `resolveCommentReport` | `/comment`, `/comment/list`, `/comment/list/slim`, `/comment/like`, `/comment/like/list`, `/comment/save`, `/comment/remove`, `/comment/lock`, `/comment/distinguish`, `/comment/warn`, `/comment/report` |
| Search and remote lookup | `search`, `resolveObject` | `/search`, `/resolve_object` |
| Accounts and authentication | `getMyUser`, `login`, `register`, `logout`, `changePassword`, `changePasswordAfterReset`, `resetPassword`, `resendVerificationEmail`, `verifyEmail`, `getCaptcha`, `generateTotpSecret`, `editTotp`, `deleteAccount`, `saveUserSettings`, `exportUserSettings`, `importUserSettings` | `/api/v3/user/login` (cookie compatibility route), `/account`, `/account/auth`, `/account/settings`, `/account/settings/export`, `/account/settings/import` |
| Personal activity | `getUnreadCounts`, `listNotifications`, `markNotificationAsRead`, `markAllNotificationsAsRead`, `markDonationDialogShown`, `listPersonContent`, `listPersonSaved`, `listPersonRead`, `listPersonHidden`, `listPersonLiked`, `listMedia`, `deleteMedia`, `createPrivateMessage`, `editPrivateMessage`, `deletePrivateMessage`, `createPrivateMessageReport`, `createRegistrationInvitation`, `listRegistrationInvitations`, `revokeRegistrationInvitation` | `/account/unread_counts`, `/account/notification`, `/account/donation_dialog_shown`, `/person/content`, `/account/saved`, `/account/read`, `/account/hidden`, `/account/liked`, `/account/media`, `/private_message`, `/private_message/report`, `/account/invitation` |
| People and blocks | `getPersonDetails`, `listPersons`, `blockPerson`, `blockCommunity`, `userBlockInstancePersons`, `userBlockInstanceCommunities`, `notePerson` | `/person`, `/person/list`, `/account/block/person`, `/account/block/community`, `/account/block/instance/persons`, `/account/block/instance/communities`, `/person/note` |
| Moderation and administration | `listReports`, `resolvePrivateMessageReport`, `approveRegistrationApplication`, `listRegistrationApplications`, `addAdmin`, `banPerson`, `adminListUsers`, `adminAllowInstance`, `adminBlockInstance`, `adminListMedia`, `purgeComment`, `purgeCommunity`, `purgePerson`, `purgePost`, `listCustomEmojis`, `createCustomEmoji`, `editCustomEmoji`, `deleteCustomEmoji`, `createOAuthProvider`, `editOAuthProvider`, `deleteOAuthProvider`, `authenticateWithOAuth` | `/report/list`, `/private_message/report/resolve`, `/admin/registration_application`, `/admin/add`, `/admin/ban`, `/admin/users`, `/admin/instance/block`, `/admin/instance/allow`, `/image/list`, `/admin/purge`, `/custom_emoji`, `/oauth_provider`, `/oauth/authenticate` |
| Image and media | `uploadImage` | `/image` (Pictrs-backed upload route) |

Static inspection of the target Rust route declarations found handlers for these operation families. The target also retains `/api/v3/user/login`; that wrapper sets the `jwt` cookie as `HttpOnly`, `SameSite=Lax`, and `Secure` on HTTPS. The current UI instead reads the JWT from `document.cookie` and writes it from JavaScript. The Vue session layer uses the v3 login response's `Set-Cookie`, verifies the session with `/api/v4/account/validate_auth`, and does not read or write the JWT in browser code. The v4 login route returns a JWT in JSON and does not set the cookie.

## Browser storage and session state

| State | Current storage or source | Migration constraint |
| --- | --- | --- |
| Authenticated session | `jwt` cookie; current UI reads/writes it in JavaScript | Use target v3 login/logout HttpOnly cookie behavior; never expose JWT to Vue code |
| Adult-content consent | `adultConsent` cookie | Retain expiry/path and consent gating behavior |
| Account settings | Lemmy account settings API | Keep theme, interface language, default listing scope, listing mode, NSFW, and display preferences synchronized with the account |
| OAuth state | `localStorage` | Preserve state validation and clear it after callback handling |
| Markdown drafts | `localStorage` keyed by editor context | Preserve restoration and logout cleanup behavior |
| Video playback | `localStorage` volume and mute values | Preserve mute and volume across routes |
| Scroll restoration | `sessionStorage` keyed by route | Preserve scroll positions during route navigation |
| Notification counters | `/api/v4/account/unread_counts` polling while authenticated and visible | Preserve unread notification, report, application, and pending-follow indicators |

## UI server resources and deployment checks

The current Express service provides static assets under a commit-specific path; a post embed at `/embed/post/:post_id`; `/.well-known/security.txt`; `/robots.txt`; `/service-worker.js`; `/manifest.webmanifest`; theme and code-theme CSS routes; `/css/themelist`; and RSS redirects at `/feed`, `/.rss`, `/u/:name/feed`, `/u/:name.rss`, `/c/:name/feed`, `/c/:name.rss`, `/m/:name/feed`, and `/m/:name.rss`. The catch-all also supplies page metadata, canonical route data, and status/error responses through SSR, which will not be retained under the agreed SPA design.

The target deployment routes API and federation paths to LemmyMultisite and ordinary pages to its frontend service. Before cutover, verify which service owns `.well-known`, `/robots.txt`, feed paths, manifest and service-worker paths, and the theme-list endpoint; some may be consumed by the outer proxy before a frontend static server sees them. The current outer proxy adds `X-Frame-Options: SAMEORIGIN`, so the post embed needs a route-specific response policy if it must remain embeddable from other origins.

No missing API handler was identified in the static route audit. Runtime compatibility, cookie behavior, tenant-host selection, and the noted proxy-owned resources still require deployment verification.

## Route and interaction acceptance coverage

Use these cases as the baseline acceptance set for the Vue router and migrated pages. Exercise each route by entering its URL directly, refreshing while on the route, and using browser back/forward after navigating to it from another page. Parameterized routes must be exercised with valid and invalid values.

| Route group | Routes covered | Acceptance focus |
| --- | --- | --- |
| Public and auth | `/`, `/legal`, `/login`, `/login_reset`, `/signup`, `/password_change/:token`, `/verify_email/:token`, `/oauth/callback` | Correct page for a deep link; login destination return; closed registration; required captcha/application/legal steps; valid, invalid, expired, and replayed tokens; OAuth state validation and callback errors |
| Creation | `/create_post`, `/create_community`, `/create_multi_community`, `/create_private_message/:recipient_id` | Signed-out redirect with destination; signed-in form initialization; validation, submit success, API error, cancel/navigation warning, and recipient lookup |
| Discovery | `/communities`, `/multi_communities`, `/instances`, `/search` | Direct load and refresh; query parameters, type/scope/sort filters, cursor pagination, empty/loading/error results, and browser history restoring the selected view |
| Content detail | `/post/:post_id/:comment_id?`, `/comment/:comment_id`, `/c/:name`, `/c/:name/settings`, `/m/:name`, `/m/:name/settings`, `/u/:username` | Direct data fetch; post and comment permalink targeting; nested discussion and sort; community and profile tabs; unavailable object behavior; role-appropriate settings and actions |
| Personal and management | `/notifications`, `/settings`, `/modlog/:communityId?`, `/reports`, `/registration_applications`, `/pending_follows`, `/admin`, `/setup` | Auth redirect; moderator/admin permissions; unread counts; filters and cursors; queue actions; form validation and save errors; setup-state redirects |
| Other client route | `/activitypub/externalInteraction` | Protected access, remote target resolution, return path, and API error handling |

The route groups above account for all 32 route declarations in `src/shared/utils/routes.ts`. Keep this list synchronized if routes are added, removed, or renamed during migration.

### Authentication and site-state cases

- With no active session, opening any `/create_*`, `/notifications`, `/settings`, `/admin`, `/reports`, `/registration_applications`, or `/activitypub/*` route redirects to login and retains the original path and query string.
- With an active session, opening `/login`, `/login_reset`, `/signup`, `/password_change/*`, or `/verify_email/*` follows the existing anonymous-route behavior.
- If the site is not set up, a direct request to a route other than `/setup` sends the user to setup. If setup is already complete, `/setup` returns to `/`. If registration is closed, `/signup` returns to `/`.
- Login uses the target v3 cookie endpoint. After `Set-Cookie`, the client verifies the session through `/api/v4/account/validate_auth`; logout and expired sessions clear or invalidate the session without reading the HttpOnly cookie in JavaScript.

### Data, interaction, and error cases

- For each list and detail page, verify loading, successful data, empty data, backend failure, expired authentication, and unavailable-object states. Unknown frontend routes show a localized not-found page with a route home.
- Verify feed and search scope, sort, view mode, language filters, cursor previous/next/first-page behavior, and that URL-backed state survives refresh where the current UI exposes it.
- Verify publishing and content actions: create/edit/delete, vote and vote list, save, hide, read, reply, report/resolve, media upload/delete, cross-post, content warning, and permission-gated moderation actions.
- Verify account actions: registration requirements, login/logout, password and email flows, OAuth callback, TOTP, profile/avatar, preferences, notifications, private messages, invites, personal content lists, and block/unblock.
- Verify moderation/admin actions: report queues, remove/restore/warn/lock/distinguish/feature/ban/purge, pending follows, registration applications, modlog, site settings, rate limits, instance policy, custom emoji, taglines, OAuth providers, and media/user administration.
- For each mutating action, check pending/loading feedback, success state, backend validation errors, authorization failures, and refresh consistency. Preserve Markdown drafts, confirmation prompts, and unsaved-form warnings.
- Verify keyboard focus and skip navigation, localized labels, narrow viewport behavior, reduced motion, and that modal or drawer navigation restores focus when closed.

### Cross-page and server-resource cases

- Follow internal links between feeds, posts, comments, communities, profiles, account pages, and management pages; use back/forward and refresh without losing the expected route state.
- Verify RSS redirects, manifest, service worker, theme and code-theme assets, post embeds, security/robots resources, and missing-asset 404 behavior through the target proxy. Confirm ActivityPub content negotiation still sends protocol requests upstream while HTML requests render the SPA.
