# Tasks

## 1. Tokens and theme

- [ ] 1.1 Add --shell-nav-width, --shell-nav-collapsed, --shell-rail-width, --layout-feed, --layout-discussion, --shell-gap, and --shell-padding to vue-app/src/styles/tokens.css. Verify the values match design.md and run rg -n -- '--layout-feed|--shell-rail-width|--shell-nav-collapsed' vue-app/src/styles/tokens.css.
- [ ] 1.2 Add --surface-hover and --surface-selected to the light and dark palettes in vue-app/src/services/theme.ts and extend vue-app/src/services/theme.test.ts to assert both aliases resolve in both schemes. Verify pnpm test:vue -- theme.test.ts passes.
- [ ] 1.3 Document the 80rem shell breakpoint and the feed and discussion width roles in the layout token section of vue-app/src/styles/tokens.css. Verify the file names 30, 40, 48, 64, 75, and 80rem and run pnpm test:vue -- theme.test.ts.

## 2. Application shell

- [ ] 2.1 Add vue-app/src/components/layout/AppTopbar.vue with brand, search, a single create-post action, notification menu, account avatar, and signed-out login state. Add a component test that covers search submission, create intent, and the absent create action for signed-out visitors.
- [ ] 2.2 Add vue-app/src/components/layout/AppNavigation.vue with full, icon-rail, and drawer presentations. Render every existing destination with its permission gate, aria-current active state, and accessible labels. Extend vue-app/src/shell.test.ts to verify destinations, administrator gating, icon labels, and active state.
- [ ] 2.3 Add vue-app/src/components/layout/SocialLayout.vue and vue-app/src/components/layout/ContextRail.vue. Verify SocialLayout centers the feed role, applies the discussion role, and omits the rail when its slot is empty. Add the coverage to vue-app/src/components/layout/layout.test.ts.
- [ ] 2.4 Switch vue-app/src/App.vue to AppTopbar, AppNavigation, and the drawer breakpoint at 47.999rem. Remove var-tree-menu, move language, theme, invitations, and logout into the navigation account menu and mobile drawer, and keep the existing focus trap and focus return. Verify pnpm test:vue -- shell.test.ts passes.
- [ ] 2.5 Add the shared sticky offsets and z-index values for the top bar, feed toolbar, popup, drawer, and reply dock in vue-app/src/styles/global.css. Verify the shell test keeps the drawer focus trap and the CSS defines one z-index token per layer.
- [ ] 2.6 Update docs/vue3-application.md with the new shell components, desktop width roles, icon-rail breakpoint, and drawer-only mobile behavior. Verify every named component exists in vue-app/src/components/layout/.

## 3. Feed layout

- [ ] 3.1 Add vue-app/src/components/layout/FeedToolbar.vue with scope and content-type segmented controls, sort and view menus, a filter button, and a popup for time range and visibility toggles. Add a component test that covers every emitted filter change and the current-value restore path.
- [ ] 3.2 Extract vue-app/src/components/PostCard.vue from vue-app/src/components/PostFeed.vue. Keep the author row, title, summary, media, sensitive state, and the existing post links. Verify pnpm test:vue -- PostFeed.test.ts passes with the extracted card.
- [ ] 3.3 Add a compact presentation mode to vue-app/src/components/FeedItemActions.vue. Keep comment, vote, and save actions visible, move hide, report, block, read-state, and moderation actions into a menu, and keep every action label. Extend FeedItemActions coverage or the nearest feed test to assert each action remains reachable.
- [ ] 3.4 Migrate vue-app/src/views/HomeFeed.vue to SocialLayout, the compact PageHeader, FeedToolbar, and PostCard. Keep the existing query parameters and cursor behavior. Verify the home feed test covers scope, content type, sort, time, view, and visibility changes.
- [ ] 3.5 Add the home rail cards using the site and myUser data already returned by loadHome. Cover site information, subscribed communities, and explore links. Verify a test spy confirms no additional discovery request during render.
- [ ] 3.6 Update docs-varlet-audit.md with the top-bar search composition, the compact action menu, and the FeedToolbar popup. Verify the documented exceptions match the new Vue source.

## 4. Discussion

- [ ] 4.1 Migrate vue-app/src/views/PostDiscussion.vue to the discussion SocialLayout variant with the post hero card and a community rail card. Verify pnpm test:vue -- PostDiscussion.test.ts passes.
- [ ] 4.2 Replace per-comment cards in vue-app/src/views/PostDiscussion.vue with thread rows that use a 32px avatar, a depth guide capped at three visual levels, and the existing collapse, load-replies, permalink, bot-comment, deleted, removed, and focus states. Verify the discussion test covers focus, collapse, and reply loading.
- [ ] 4.3 Restyle the bottom reply dock with the MD2 8px top radius, elevation 8, shared surface tokens, and full-width mobile behavior. Verify the discussion test and a 375px layout check show no horizontal overflow.
- [ ] 4.4 Add the post author and community context to the discussion rail using the existing post and site data. Verify a test confirms the rail renders without an additional API call.
- [ ] 4.5 Restyle vue-app/src/components/CommentFeed.vue to the compact comment row treatment used by the discussion view. Keep the existing depth, bot-comment, deleted, removed, and action coverage. Verify pnpm test:vue -- CommentFeed.test.ts passes.

## 5. Community and profile

- [ ] 5.1 Migrate vue-app/src/views/Community.vue to the hero header, content tabs, compact toolbar, and contextual rail. Keep follow, create post, moderation, search, policy, statistics, and moderator data. Verify pnpm test:vue -- Community.test.ts passes.
- [ ] 5.2 Migrate vue-app/src/views/MultiCommunity.vue to the shared hero and rail treatment. Verify pnpm test:vue -- MultiCommunity.test.ts passes.
- [ ] 5.3 Migrate vue-app/src/views/Profile.vue to the banner and avatar hero, content tabs, compact toolbar, and contextual rail. Keep profile actions, admin controls, content collections, uploads, and block state. Verify pnpm test:vue -- Profile.test.ts passes.
- [ ] 5.4 Render the community and profile rail once through SocialLayout grid areas and move it below the main column below 75rem. Verify the layout test and a 375px review show one copy of each contextual control.

## 6. Secondary pages

- [ ] 6.1 Migrate vue-app/src/views/Notifications.vue to var-list and var-cell rows with avatar, context, time, and unread state. Verify pnpm test:vue -- Notifications.test.ts passes.
- [ ] 6.2 Move the vue-app/src/views/Search.vue query and type controls into a compact toolbar and keep the existing result groups and URL state. Add a focused vue-app/src/views/Search.test.ts for the toolbar and URL state, then verify pnpm test:vue -- Search.test.ts passes.
- [ ] 6.3 Apply the two-column card grid and compact toolbar to Communities, MultiCommunities, and Instances. Verify the three view tests pass and each grid collapses to one column below 64rem.
- [ ] 6.4 Apply the shared surface, spacing, and control radius to the settings and form pages without changing their width roles or field order. Verify AccountSettings, CommunitySettings, PostForm, and the shared form-control tests pass.

## 7. Integration checks

- [ ] 7.1 Run pnpm test:vue, pnpm typecheck:vue, and pnpm build:vue. Verify all three commands pass.
- [ ] 7.2 Review Home, Community, PostDiscussion, Profile, Search, Notifications, and one settings page at 320, 375, 768, 1024, 1200, 1280, and 1440px in light and dark themes. Verify no horizontal overflow, clipped labels, or unreachable controls.
- [ ] 7.3 Review the same pages with a long locale such as German or Finnish. Verify the top bar, toolbar, post card, comments, and rail wrap without cutting off labels.
- [ ] 7.4 Run the source audit for var-tree-menu, bottom navigation, inline compose prompts, large card radii, and new discovery calls. Verify no implementation remains outside the documented exceptions.
- [ ] 7.5 Run openspec validate modernize-social-interface. Verify the change validates after all tasks are complete.
