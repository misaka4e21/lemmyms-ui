# Vue application

The Vue migration lives beside the existing webpack application until the cutover tasks are complete. Vite serves `vue-app/` and writes production files to `dist-vue/`; the legacy `dist/` directory remains owned by webpack. The Vue app is a client rendered SPA.

## Structure

- `vue-app/src/main.ts` initializes localization and the saved color scheme before mounting Vue, the Varlet Dialog service, and the router. It imports `styles/tokens.css` and `styles/global.css` before the application shell. Vite uses `unplugin-vue-components` with `@varlet/import-resolver` to import template components and their styles on demand; do not maintain a second manual Varlet registration list.
- `vue-app/src/styles/tokens.css` defines the MD2 type roles, spacing, radii, layout widths, control height, and semantic surface aliases. `vue-app/src/styles/global.css` applies the device default font stack, the shell layout, Markdown, focus styles, and shared page classes. Named theme CSS cannot replace the UI font because the font rule targets `html body` and `#app`.
- `vue-app/src/router.ts` owns the route table, authentication metadata, asynchronous route loader contract, and browser history.
- `vue-app/src/views/` holds route page components. Each route can provide a `meta.load` function that resolves before the page is rendered; query and path parameters are made available in route data. `Reports.vue` loads the moderation report queue with URL-restorable type, resolution, community-rule, and cursor filters.
- `Modlog.vue`, `PendingFollows.vue`, and `RegistrationApplications.vue` cover activity review, community follow requests, and administrator registration review. These pages submit their decisions through the Lemmy API and expose backend permission errors through the shared route or action error states.
- `CommunityInvitations.vue` lists pending community invitations, resolves community and issuer names through `loadCommunityInvitations`, and refreshes the shared unread count after accept or decline. Community creation and settings use `CommunityPolicyFields.vue` with `services/communityPolicy.ts` for independent access, login, federation, directory, feed hiding and joining settings. Account settings exposes the community invitation preference, and `CommunityInviteForm.vue` lets community managers invite local or remote accounts.
- `Search.vue` preserves URL-based Lemmy search filters and renders resolved remote objects; `PostForm.vue`, `PostDiscussion.vue`, and `ExternalInteraction.vue` implement the post publishing, discussion, and remote-community handoff routes. `Setup.vue`, `Login.vue`, `Signup.vue`, password recovery and email verification views, `OAuthCallback.vue`, `Profile.vue`, `AccountSettings.vue`, `Notifications.vue`, and `PrivateMessageCreate.vue` cover the migrated first-run, authentication, profile, settings, inbox, and message composition routes.
- `vue-app/src/components/` contains shared controls built on Varlet components. Use `LocalizedButton`, `LocalizedTextField`, and `LocalizedSelect` for translated controls. The two field controls use external labels, `hint="false"`, and the shared 44px row. Use `SpacedVarCard` when a card needs the common Varlet title and subtitle slot spacing, and `ImageUploadPicker` for image selection and preview.
- `vue-app/src/components/layout/` contains the shared `PageHeader`, `FilterPanel`, and `TopbarIconButton` components. `FilterPanel` wraps a Varlet paper surface. `TopbarIconButton` keeps the 48px round app-bar action shape.
- `vue-app/src/composables/` contains Vue composition helpers, including the reactive i18next bridge.
- `vue-app/src/services/` contains framework-neutral API, cookie session, localization, Markdown, media, date, preference, and theme adapters. Use `communityPolicy.ts` for community policy types and validation, `communityInvitations.ts` for community invitation requests, and `unread.ts` for shared notification and invitation counts. Components should call these services rather than build API URLs or read session cookies themselves.

The router keeps Lemmy's current path shapes. Protected routes verify the backend session through `/api/v4/account/validate_auth`. Login goes through the target backend's `/api/v3/user/login` compatibility route so the backend can set its HttpOnly cookie. Browser code must not inspect or persist the JWT.

## Account route coverage

The migrated account routes are `/login`, `/login_reset`, `/signup`, `/password_change/:token`, `/verify_email/:token`, `/oauth/callback`, `/u/:username`, `/settings`, `/notifications`, `/community_invitations`, and `/create_private_message/:recipient_id`. Account settings cover profile fields, uploads, password and security controls, interface and display preferences, community invitation preferences, discussion languages, and personal blocks. Profiles retain the all/posts/comments/uploads filters and the saved/liked/read/hidden collections for the signed-in account. Notifications preserve type and unread filters, per-item and bulk read state, and private-message edit, delete, and report actions. Invitation create/revoke and account, community, and instance block controls are available from account settings.

The Vue acceptance suite covers account route loading, cookie-only authentication, preference persistence, notification read state, private-message sending, invitation management, and block removal. It checks that account operations use backend API responses and that no Vue browser code reads an HttpOnly JWT.

Moderation acceptance coverage checks report filters and pagination, report resolution, post removal and restoration, community and site bans, permission errors, modlog context and filtering, pending-follow approval, and administrator approval of registration applications. Report actions follow moderator or administrator role data and pass action reasons to the backend. The corresponding pages preserve community-scoped modlog routes and URL filters for queue views.

The Vite development server proxies `/api` and `/pictrs` to `http://localhost:8536` by default. Set `VITE_LEMMY_API_TARGET` when the local Lemmy API uses another origin. Requests stay on the development origin so the browser sends its host scoped session cookie. The primary `Dockerfile` builds the production SPA and serves it through Nginx, which also proxies backend routes using `LEMMY_BACKEND_ADDRESS`. Resource routing, image tags, and deployment guidance are in [vue-deployment.md](vue-deployment.md). GitHub Actions initializes `lemmy-translations` recursively and publishes the GHCR image on branch and version-tag pushes.

## Commands

Install the locked dependencies with pnpm, then run the Vue entry independently from webpack:

```sh
pnpm install --frozen-lockfile
pnpm dev:vue
pnpm build:vue
pnpm test:vue
pnpm typecheck:vue
pnpm check:vue-staging
```

The dev server listens at `http://localhost:5173`. `build:vue` creates a clean, fingerprinted artifact in `dist-vue/` and verifies the static deployment contract. `test:vue` runs the Vue route, service, control, and shell tests in jsdom. `typecheck:vue` checks Vue templates and TypeScript without emitting files. `check:vue-staging` performs read-only HTTP checks; configure its required staging URL, post id, and ActivityPub object path as described in [Vue deployment](vue-deployment.md). The existing `dev`, `build:dev`, and `build:prod` commands continue to operate the legacy application during migration.
