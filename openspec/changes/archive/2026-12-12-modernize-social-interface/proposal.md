# Proposal

## Why

The Vue client now has a consistent MD2 token layer, but the application shell still reads like an administration console: a tree menu, full-width pages, a large filter panel, and long rows of text buttons. Desktop screens have enough room for persistent navigation, a bounded content column, and site context. Mobile screens need a simpler shell that keeps the same actions reachable through a drawer.

## What Changes

- Replace the full-width application frame with a desktop three-column shell: persistent navigation, a bounded feed column, and a contextual rail.
- Use a 224px navigation column at 80rem and wider. Collapse navigation to a 72px icon rail at 48rem and wider but below 80rem. Hide the contextual rail below 75rem.
- Keep the 640px feed column as the default reading width. Use 672px for post discussions. Use a 288px contextual rail.
- Use a top app bar and a modal drawer on mobile, with no persistent bottom navigation. The drawer opens with a top-left toggle button and a user information card at the top. Move contextual rail content below the page header as collapsible sections.
- Keep the MD2 visual system: 4px content-card radius, MD2 elevation 1 for cards, 4px button radius, 8px dialog radius, pill-shaped chips and avatars, device default font stack, and the existing light and dark palettes.
- Rebuild the top bar around the site brand, search, notifications, and the current account. Attach the full account menu to the top-right avatar, including profile, notifications, invitations, settings, theme, language, and logout.
- Keep the left navigation, icon rail, and drawer focused on destinations. The drawer user card shows identity and quick links without duplicating the full account menu.
- Reduce each feed page header to a compact title block. Keep one create-post action in the top app bar and add no inline compose prompt.
- Replace the four-column feed filter panel with a sticky feed toolbar. The toolbar provides listing scope, post or comment type, sort, view mode, time range, and advanced visibility toggles. It keeps the existing query parameters and URL behavior.
- Restructure feed posts around an author row, title, summary, media, compact action row, and overflow menu. All existing actions remain reachable.
- Restructure discussions around a post hero card and a threaded comment list with indent guides. Keep tree and flat views, sort controls, comment permalinks, collapse behavior, and the reply composer.
- Give community and profile pages MD2 hero headers with banner, avatar, statistics, and content tabs. Show the existing summary, policy, moderators, and profile details in the contextual rail on desktop and in collapsible sections on mobile.
- Add a shared directory layout with a 720px content column, a compact toolbar, a two-column entity grid or a status list, and a contextual rail at wide widths.
- Redesign Search as a search-first page with a prominent search field, type tabs, a filter popover, and grouped results.
- Redesign Communities and Multi-communities as directory pages with entity cards and contextual rails.
- Redesign Instances as a status-oriented list with status tabs, domain search, and instance rows.
- Redesign Profile with a banner and identity header, content tabs, and a contextual rail. Collapse administrator and moderation controls into a management section.
- Redesign Notifications with type tabs, date grouping, compact rows, and a settings and unread-summary rail.
- Reuse the data already returned by the existing route loaders for all new rails and summaries. Add no new discovery request.
- Use only data already returned by the existing route loaders for the contextual rail. Add no trending-community, recommended-user, or other new API request.

## Capabilities

### New Capabilities

- `social-shell-ui`: desktop shell composition, navigation behavior, mobile drawer, feed toolbar, contextual rail, feed post composition, and discussion presentation.

### Modified Capabilities

- `interface-style-system`: add feed, discussion, and directory width roles, shell layout tokens, and the expanded breakpoint set while keeping the MD2 radius and elevation scale.

## Impact

Affected code includes `vue-app/src/App.vue`, `vue-app/src/styles/tokens.css`, `vue-app/src/styles/global.css`, `vue-app/src/services/theme.ts`, new shell and feed layout components, `PostFeed.vue`, `HomeFeed.vue`, `PostDiscussion.vue`, `CommentFeed.vue`, `Community.vue`, `Profile.vue`, `Notifications.vue`, `Search.vue`, `Communities.vue`, `MultiCommunities.vue`, `Instances.vue`, and their tests. The change adds no backend dependency, no route, and no persisted preference. Visual review at desktop and mobile widths is part of acceptance.
