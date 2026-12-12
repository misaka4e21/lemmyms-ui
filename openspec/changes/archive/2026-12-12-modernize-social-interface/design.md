# Design

## Context

See proposal.md for the motivation and the two delta specs for the behavior contract.

vue-app/src/App.vue owns the top bar, the var-tree-menu navigation, the route outlet, the current account, theme, language, and notification state. The shell currently switches to a modal drawer below 75rem. Page content uses the shared page-shell--wide or page-shell--standard roles inside an 86rem frame. Feed pages place a PageHeader, a four-column FilterPanel, and the feed in a vertical stack. Search, Communities, MultiCommunities, Instances, and Notifications still place a page header, a stacked filter panel, and their results in one vertical flow. Profile uses the feed layout but keeps identity, content filtering, and management controls in separate blocks.

The existing MD2 token layer in vue-app/src/styles/tokens.css supplies type roles, 4px and 8px radii, spacing, layout widths, and breakpoints at 30, 40, 48, 64, and 75rem. vue-app/src/services/theme.ts supplies the light and dark palettes. The route loaders already return the site, current account, community, profile, and feed data needed by the new layout. No loader change is required for the contextual rail.

Existing shell tests cover the authenticated top bar, the notification and invitation badges, the mobile drawer focus trap, and the shared layout components. Feed and discussion tests cover action labels, media states, comment focus, and reply behavior. The new shell needs to keep those behaviors and update selectors where the markup changes.

## Goals / Non-Goals

**Goals:**

- Give desktop screens a stable three-column composition with a bounded feed column.
- Use a 72px icon rail between tablet and desktop widths.
- Use one modal drawer on mobile with no persistent bottom navigation.
- Keep the MD2 radius, elevation, type, and palette system.
- Put feed filters, post actions, and discussion controls into compact layouts without losing actions.
- Reuse the data already loaded for each route in the contextual rail.
- Give search, directory, profile, and notification pages a consistent layout with compact toolbars and contextual rails.
- Keep identity, content, filters, and management controls in clear layers.

**Non-Goals:**

- Adding discovery APIs, recommendation feeds, or new backend requests.
- Adding a web font or changing the palette family.
- Adding a mobile bottom navigation bar or an inline compose prompt.
- Rewriting route loaders, API clients, permissions, or persisted preferences.
- Replacing Varlet with a new component library.

## Decisions

### Keep the MD2 surface system

Content cards keep the 4px MD2 small radius and elevation 1. The top app bar keeps the MD2 elevation 4, the drawer uses elevation 16, dialogs use elevation 24, and menus use elevation 8. Buttons keep a 4px radius, and chips, badges, and avatars keep their intentional round shape. The existing display, title, item-title, body, body-2, and caption roles carry the hierarchy. Feed post titles use item-title at 18/22 with weight 600. Metadata uses body-2 at 14/20.

Add two state aliases to both palettes:

| Token | Value | Use |
|---|---|---|
| --surface-hover | hsla(var(--hsl-primary), 0.08) | Row and card hover |
| --surface-selected | hsla(var(--hsl-primary), 0.12) | Active navigation item |

Keep --surface-page, --surface-card, --surface-panel, --divider, and the text aliases unchanged. The new state aliases resolve in light, dark, and named themes because they read the active primary HSL value.

Alternative: use 12px cards and pill buttons. Rejected because the project is keeping MD2 and the existing style spec already defines the small-radius surface scale.

### Shell grid and breakpoints

Use these layout tokens:

| Token | Value | Role |
|---|---|---|
| --shell-nav-width | 14rem, 224px | Full navigation |
| --shell-nav-collapsed | 4.5rem, 72px | Icon rail |
| --shell-rail-width | 18rem, 288px | Contextual rail |
| --layout-feed | 40rem, 640px | Feed column |
| --layout-discussion | 42rem, 672px | Discussion column |
| --shell-gap | 1.5rem, 24px | Column gap |
| --shell-padding | 1.5rem, mobile 1rem | Outer padding |

The application shell switches at these widths:

| Viewport | Navigation | Content | Contextual rail |
|---|---|---|---|
| 80rem and wider | 224px full navigation | 640px feed or 672px discussion | 288px |
| 75rem up to 80rem | 72px icon rail | 640px feed or 672px discussion | 288px |
| 48rem to 75rem | 72px icon rail | Fluid up to 640px or 672px | Hidden |
| Below 48rem | Modal drawer | Fluid with 16px padding | Hidden, content moves inline |

The workspace uses grid-template-columns: var(--shell-nav-width) minmax(0, 1fr). At the icon-rail breakpoint the navigation column becomes --shell-nav-collapsed. The page-level SocialLayout uses grid-template-columns: minmax(0, 640px) 288px with a 24px gap and a centered track. The discussion variant substitutes 672px.

The shell keeps the existing 30, 40, 48, 64, and 75rem breakpoints and adds 80rem. The 64rem breakpoint continues to control settings grids. The 40rem breakpoint compacts the top bar. The 30rem breakpoint hides the brand wordmark.

CSS media queries use literal values such as 79.999rem, 74.999rem, and 47.999rem. The drawer media query in App.vue changes from 74.999rem to 47.999rem.

Alternative: keep the 224px navigation at 75rem. The three tracks plus gaps need 1248px, which does not fit a 1200px viewport. The icon rail keeps the rail visible while the content column stays at its designed width.

### Split the shell into focused components

Add these layout components:

| Component | Responsibility |
|---|---|
| layout/AppTopbar.vue | Brand, search, create action, notifications, account entry |
| layout/AppNavigation.vue | Full navigation, icon rail, drawer content |
| layout/SocialLayout.vue | Centered feed column with an optional rail slot |
| layout/ContextRail.vue | Sticky rail container and MD2 cards |
| layout/FeedToolbar.vue | Feed scope, content type, sort, view, time, and advanced filters |

App.vue keeps ownership of the session, route, navigation data, theme, language, drawer state, and focus handling. The new components receive props and emit intent. SocialLayout takes a width role of feed or discussion. ContextRail takes a default slot and hides itself when the slot is empty.

Keep PageHeader, FilterPanel, TopbarIconButton, and SpacedVarCard. FeedToolbar can use the FilterPanel surface for its advanced filter body. Pages that are not feeds continue to use the existing width roles.

Alternative: build the whole shell inside App.vue. Rejected because the file already owns session, theme, language, routing, unread counts, navigation permissions, and error handling. Separate view components make the responsive variants testable.

### Top app bar

Use a semantic header element with a CSS grid instead of the current var-app-bar left and right slots. The grid has a brand track, a flexible search track capped at 36rem, and an action track. The header uses the MD2 surface color and elevation 4.

The search field uses var-input with a search prefix and an accessible label. Submitting it pushes /search with the existing q query parameter. Below 40rem the inline field becomes an icon button that opens /search.

The action track contains the single global create-post button, the existing notification menu, and the account avatar. The button uses primary text on desktop and an icon with an accessible label on compact widths. When the current route data includes a community, the button passes that community to openPostComposer. Other routes open the generic composer. Signed-out visitors see the existing login button.

The account avatar is the full account menu trigger. The menu contains profile, notifications, invitations, settings, theme, language, and logout. This keeps the top bar stable at 320px and gives the avatar a consistent meaning on desktop, tablet, and mobile. The drawer does not repeat the full account menu.

Alternative: keep the language select and theme toggle in the top bar. Rejected because the search field and create action already consume the available width on mobile.

### Navigation

Replace var-tree-menu with a flat RouterLink list. Build a computed navigation model from the existing permission checks and destination set. Each item carries a label, destination, icon name, and active-prefix rule.

The full navigation uses group overlines, 44px rows, a 4px active background, and a primary-colored icon and label. The icon rail centers the icons, keeps group dividers, and exposes each label through var-tooltip and aria-label. Active state uses aria-current="page".

The full navigation and icon rail render destinations only. The drawer uses the same list with visible labels and adds a drawer header above it. The header has a top-left toggle button and a user information card. The card shows the avatar, display name, handle, and quick links to profile, notifications, and invitations. Signed-out visitors see a sign-in action in the card. The top app bar avatar owns the full account menu, so the drawer card does not repeat theme, language, settings, or logout.

The existing focus trap, Escape handler, scrim close, and focus return behavior stay in place. Opening the drawer moves focus to the header toggle. The toggle, Escape key, and scrim all close the drawer and return focus to the top app bar menu button.

Choose icon names from the installed Varlet icon set and verify each one renders in the supported browsers. The existing shell already uses menu, bell-outline, email-outline, power, translate, and warning.

Alternative: restyle var-tree-menu. Rejected because the tree disclosure model does not fit a flat social navigation list and makes the icon-rail variant harder to control.

### Feed header and toolbar

Feed pages use a compact PageHeader with the site or community name as the eyebrow, the page title as the display role, and no action slot. The global create action lives in the top bar.

FeedToolbar sits under the header and sticks below the top bar. It has two rows:

| Row | Controls |
|---|---|
| Scope | var-segmented-buttons for local, all, and subscribed |
| Content and actions | var-segmented-buttons for posts and comments, sort menu, view menu, filter button |

The filter button opens a var-popup. On desktop the popup is a compact centered panel. On mobile it uses the bottom position. The panel holds time range, show hidden, show read, hide posts with media, and the listing view mode. The selected values come from the route query and every change calls the existing updateQuery.

The toolbar uses a var-paper surface at elevation 1 and the MD2 small radius. It does not wrap the whole feed. On narrow screens the segmented groups scroll horizontally and the filter button stays at the end.

Alternative: keep the four-column FilterPanel. Rejected because it consumes most of the first feed screen and stacks into a tall block on mobile.

### Feed post composition

Extract PostCard.vue from PostFeed.vue. The card uses SpacedVarCard with the MD2 small radius and elevation 1. Its vertical order is author row, title, body summary, media, action row.

The author row contains a 40px avatar, the display name and handle, the community link, a relative or formatted time, and a more menu. The title uses the item-title role and links to the discussion. The body clamps to five lines in list mode and stays available in card mode. Media keeps the existing VarletImage behavior, content-warning state, and lazy loading.

The action row keeps comments, upvote, downvote, and save visible. FeedItemActions gains a compact presentation that renders those primary actions as icon buttons with counts and moves hide, report, block user, block community, read-state, and moderation actions into a var-menu. Every icon button has a localized aria-label and a tooltip. The existing action logic stays in FeedItemActions.

Keep the existing semantic classes used by tests, including .post-summary, .content-image, .user-avatar, and the post or comment links, or update the tests with the new structure.

Alternative: keep the current row of text buttons. Rejected because the row dominates the card and does not scale to narrow widths.

### Discussion and comments

The discussion page uses the 672px SocialLayout variant. The post becomes the primary card with a breadcrumb, title, author row, body, media, and the compact action row. The community context moves to the rail.

Comments render as a thread list instead of a stack of cards. Each row has a 32px avatar, author and time line, Markdown body, and a compact action row. Tree view uses a 2px guide line and padding-inline-start capped at three visual levels. Flatter indentation keeps deep federated threads readable. The existing collapse, load-replies, permalink, bot-comment, deleted, removed, and focus states remain.

The inline composer stays at the top of the comment section. The bottom reply dock keeps its fixed position and gets an MD2 8px top radius, elevation 8, and the shared surface and divider tokens.

On mobile the rail is hidden and the community card appears below the post card in a var-collapse section. The reply dock uses the full viewport width.

Alternative: keep one card per comment. Rejected because the repeated card surfaces make long threads noisy and consume too much vertical space.

### Community and profile headers

Community and profile pages use a var-paper hero at elevation 1. The hero holds an optional banner, an overlapping avatar, the display name, handle, statistics as var-chip values, and the permitted actions. The banner is 160px on desktop and 120px on mobile. The avatar is 96px on desktop and 72px on mobile.

Content type and collection controls use var-segmented-buttons or var-tabs. Sort and view controls stay in a compact toolbar. The existing summary, policy, moderators, bio, joined date, counts, and moderated communities move to ContextRail on desktop and into var-collapse sections on mobile.

SocialLayout uses grid template areas so the rail renders once. On mobile the rail area moves below the main area, which avoids duplicate controls and duplicate data.

Alternative: render a separate mobile about section and a desktop rail. Rejected because the same content and actions would diverge over time.

### Contextual rail data

The rail uses only the data already returned by the route loader:

| Page | Data source | Cards |
|---|---|---|
| Home | site, myUser, posts or comments | Site information, subscribed communities, explore links |
| Community | community, site, myUser | About, statistics, policy, moderators |
| Multi-community | multiCommunity, site, myUser | About, member communities |
| Post discussion | post, site, myUser | Community card, author card |
| Profile | profile, site, myUser | Bio, joined date, counts, moderated communities |

The rail is sticky below the top bar, uses a maximum height of calc(100vh - topbar - 48px), and scrolls internally. Empty cards are omitted. If a page provides no rail content, SocialLayout centers the content column.

The rail adds no listCommunities, recommendation, or trend request.

Alternative: add a trending communities card. Deferred because the current route loaders do not provide that data and the user asked to avoid new discovery requests.

### Directory layout

Add --layout-directory at 45rem, 720px, to the layout tokens. Extend SocialLayout with a directory width alongside feed and discussion. Directory pages use SocialLayout width="directory" and a rail slot at 75rem and wider. At 1280px the shell fits 224px navigation, 720px directory content, 288px rail, and 24px gaps with 24px outer padding. At 75rem to 80rem the icon rail leaves enough room for the directory column and rail.

Directory pages share three regions:

| Region | Content |
|---|---|
| Header | Compact PageHeader with the page title and primary actions |
| Toolbar | var-paper surface with scope or status segmented buttons, sort, search, and a filter entry |
| Results | Two-column entity grid or a single-column status list |

The results grid uses two columns at 64rem and wider and one column below. Entity cards use the MD2 small radius and elevation 1, keep a 160px to 220px visual rhythm, clamp summaries to three lines, and place one primary action in the card footer. The instance list uses single-column rows instead of cards.

The rail uses ContextRail with existing route data. Search shows search tips and directory shortcuts. Communities and multi-communities show site information and create or personal collection cards. Instances show federation guidance and site or explore links. Notifications show settings and unread summaries. No directory page adds a discovery request.

### Search page

Search becomes a search-first page. The header stays compact with the Discover eyebrow and Search title. A var-paper search surface sits below the header and holds a full-width search input with a primary submit button. The surface sticks below the top bar while the user scrolls the results.

Result types become tabs: All, Posts, Comments, Communities, Users, and Multi-communities. The tabs update the existing type query parameter. A filter button opens a var-popup with scope, community, creator, title-only, and URL-only controls. The popover keeps every existing query parameter and restores current values.

Results render in this order: resolved object card, group headings with counts, then the group content. Community, user, and multi-community groups use the two-column entity grid. Posts and comments use PostFeed and CommentFeed in the directory column. The rail shows search tips and directory shortcuts.

At 320px the search input and submit button stay in one column, the type tabs scroll horizontally, and the filter popover uses the bottom position.

### Communities and multi-communities

Both pages use the directory header, toolbar, two-column entity grid, and rail.

The communities toolbar holds listing scope, sort, search, and a filter entry. The community card adds the community icon, title, handle, subscriber count, a three-line summary, and the follow action. The rail holds a create-community card, the signed-in user's subscribed communities, and site information.

The multi-communities toolbar holds listing scope, sort, and search. The multi-community card shows the title, handle, member community count, owner, summary, and the follow action. The rail holds a create-multi-community card, the signed-in user's multi-community follows, and site information.

Both pages keep the Random action on the communities page and the create actions in the header. Empty results use one card-level empty state.

### Instances

Instances use the directory column with a status-oriented list instead of a card grid. Status tabs cover All, Linked, Allowed, and Blocked. The toolbar keeps the domain filter and maps the status value to the existing kind query parameter.

Each instance row shows the domain, site name, last update, a status chip, and a row action. Rows use the shared surface, divider, and focus styles. At 48rem and below the domain, site name, update time, and status stack without horizontal overflow. The rail shows federation guidance and site information.

### Profile

The profile header keeps the banner and avatar but reorganizes identity and actions. The header shows the banner, a 96px avatar on desktop or 72px on mobile, display name, handle, a three-line bio summary, inline post and comment counts, the joined date, and primary actions.

The primary actions are Message and, for the signed-in user, Settings. Block, registration, RSS, and administrative links move into a More menu. The profile header does not carry the full bio when the bio is long. The About rail carries the full bio and joined date.

Content tabs sit below the header: All, Posts, Comments, and Uploads. For the signed-in user, a collection selector chooses the saved, liked, read, or hidden collection. The selected tab or collection updates the existing contentType and viewType query parameters. The content column keeps PostFeed, CommentFeed, and the upload grid.

Administrator notes, bans, purge, and moderator controls move into a collapsible Management section below the content tabs. The section is collapsed by default and keeps every permitted action reachable. The ContextRail holds About, Moderated communities, Subscribed communities, and Multi-communities.

At 48rem and below the header stacks, the tabs scroll horizontally, and the rail moves below the content. The long bio and the management section remain reachable.

### Notifications

Notifications become a grouped inbox. The header keeps Mark all as read. Notification types become tabs: All, Mentions, Replies, Subscribed, Private messages, and Moderation. The unread-only control becomes a switch or chip in the toolbar.

The rows group under Today, Yesterday, and Earlier. Each row shows a type label, title, context, excerpt, time, unread dot, and a mark-read action. Private message rows keep edit, delete, and report actions.

The rail shows a notification settings link, unread counts by type computed from the loaded items, and a private messages link. Counts use only the current page data and do not issue an extra request.

At 48rem and below the type tabs scroll horizontally, the rows stack, and the rail content moves below the list.

### Settings and form pages

Settings and form pages keep their existing width roles and field order. They adopt the shared surfaces, spacing, and control radius only.

### Accessibility and responsive rules

The drawer retains its focus trap, aria-modal, Escape handling, scrim close, and focus return. Opening the drawer moves focus to the header toggle. The header toggle, Escape key, and scrim all close the drawer and return focus to the top app bar menu button. The top-bar avatar menu is keyboard reachable and closes on Escape or outside activation. Directory toolbars and type tabs keep keyboard focus visible. Type tabs use tab semantics and arrow-key movement where the component supports it. Date group headings are semantic headings. Profile management sections use a disclosure button with aria-expanded. Icon-only navigation and action buttons use localized aria-label values plus tooltips. Active destinations use aria-current="page". Touch targets stay at least 44px. Focus rings keep the existing 3px primary outline. Layout properties use logical values such as padding-inline and inset-inline-start. Reduced-motion behavior stays global.

At 320px the brand wordmark hides and the top bar keeps the menu, search, create, notifications, and avatar controls. Directory cards stack, search fields use one column, and status or type tabs scroll horizontally. The feed header, toolbar, post card, discussion, directory cards, profile header, and notification rows must not create horizontal overflow with a long locale such as German or Finnish.

### Testing

Update shell.test.ts for the 47.999rem drawer breakpoint, the absence of a bottom navigation bar, the drawer header toggle, the drawer user card, the icon-rail labels, the wide-screen navigation toggle, and the top-bar create action. Extend the top-bar test for the account menu attached to the avatar. Verify the navigation no longer renders a footer account menu. Update layout.test.ts for SocialLayout, the directory width, and FeedToolbar. Add or update Search, Communities, MultiCommunities, Instances, Profile, and Notifications tests for tabs, toolbars, rails, date groups, and the management disclosure. Verify the new rails do not issue discovery requests. Update feed and discussion tests for the compact action row and overflow menu. Keep the existing media, vote, read-state, comment focus, and reply coverage.

Run pnpm test:vue, pnpm typecheck:vue, and pnpm build:vue. Review Home, Community, PostDiscussion, Profile, Search, Notifications, and a settings page at 320, 375, 768, 1024, 1200, 1280, and 1440px in light and dark themes.

## Risks / Trade-offs

- A 224px navigation plus 640px feed plus 288px rail is 1248px with gaps and padding, so it starts at 80rem. Mitigation: use the 72px icon rail from 75rem to 80rem.
- The top bar can become crowded at 320px. Mitigation: hide the wordmark below 30rem, use icon-only search and create actions, and keep the full account menu behind the avatar.
- The drawer user card and top-bar account menu can duplicate identity and controls. Mitigation: keep the drawer card informational, with quick links only, and keep theme, language, settings, and logout in the top-bar menu.
- The single global create action loses community context unless the shell reads route data. Mitigation: read the loaded community from the current route state and fall back to the generic composer.
- The icon rail depends on icon names that may not exist in the installed set. Mitigation: verify each icon during implementation and keep the label in aria-label and title when a tooltip is unavailable.
- The contextual rail can duplicate content that already appears in the page. Mitigation: render it once and use grid areas to move it below the main column on mobile.
- The sticky toolbar and Varlet popups can compete for stacking context. Mitigation: define shared z-index tokens for the top bar, toolbar, popup, drawer, and reply dock.
- Existing tests depend on the old tree menu and text-button rows. Mitigation: update the tests with the new structure and keep the underlying action logic unchanged.
- MD2 surfaces can look flat in a three-column layout. Mitigation: use elevation 1 on cards, elevation 4 on the top bar, restrained dividers, and spacing hierarchy rather than larger radii.
- A 720px directory column plus 224px navigation, 288px rail, and gaps reaches 1280px. Mitigation: hide the rail below 75rem and let the directory column use minmax(0, 720px).
- Entity cards can become tall and inconsistent. Mitigation: clamp summaries to three lines and keep one primary action per card.
- Notification type tabs can crowd mobile widths. Mitigation: horizontal tabs with a scroll affordance and visible focus.
- Profile management controls can dominate the page. Mitigation: keep them in a collapsed disclosure and preserve every permitted action.

## Migration Plan

1. Add the shell, state, and width tokens. Add the hover and selected aliases to both palettes and the theme test.
2. Add AppTopbar, AppNavigation, SocialLayout, and ContextRail. Switch App.vue to the new shell and move the drawer breakpoint to 48rem.
3. Update the shell and layout tests, then verify every existing navigation destination and account control.
4. Add FeedToolbar and PostCard. Migrate HomeFeed and keep the existing feed query state.
5. Refactor FeedItemActions into the compact presentation and migrate PostFeed and CommentFeed.
6. Migrate PostDiscussion to the discussion layout, thread rows, and rail.
7. Migrate Community, MultiCommunity, and Profile headers, tabs, and rail content.
8. Migrate Notifications, Search, Communities, MultiCommunities, and Instances to the compact toolbar and list or grid treatments.
9. Run the test, type-check, and build commands. Review the representative pages at the target widths and themes.
10. Revise the shell so the full account menu lives on the top-bar avatar, add the drawer header toggle and user information card, and remove the navigation footer account controls.
11. Add the directory width token and SocialLayout variant, then migrate Search, Communities, MultiCommunities, Instances, Profile, and Notifications to the directory, profile, and inbox layouts.

Rollback is a source revert. This change adds no database state, no route, and no persisted preference.

## Open Questions

None. The desktop width, mobile drawer, MD2 direction, single create action, and data-source limits are fixed for this change.
