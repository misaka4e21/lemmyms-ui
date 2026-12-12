# Spec Delta

## Purpose

Defines the application shell, navigation, feed composition, and contextual surfaces that give the Vue client a social-network layout while keeping every existing route and action reachable.

## ADDED Requirements

### Requirement: Desktop shell presents navigation, content, and context
At viewports 80rem and wider the application SHALL show three persistent regions: primary navigation at 224px, a bounded content column, and a 288px contextual rail. Feed content SHALL use a 640px column. Discussion content SHALL use a 672px column. The rail SHALL remain visible from 75rem up to 80rem while navigation collapses.

#### Scenario: Open a feed at 1280px
- **WHEN** a user opens a feed page at 1280px
- **THEN** the page shows the full navigation, a 640px feed column, and the contextual rail

#### Scenario: Open a discussion at 1280px
- **WHEN** a user opens a post discussion at 1280px
- **THEN** the post and comments use the 672px discussion column and the contextual rail remains visible

#### Scenario: Open a feed at 1200px
- **WHEN** a user opens a feed page at 1200px
- **THEN** navigation collapses to the icon rail and the feed and contextual rail remain visible

#### Scenario: Open a feed below the rail breakpoint
- **WHEN** a user opens a feed page below 75rem
- **THEN** the contextual rail is absent and the feed keeps a bounded content column

### Requirement: Navigation collapses to an icon rail
At 48rem and wider but below 80rem the primary navigation SHALL appear as a 72px icon rail. Each destination SHALL keep its accessible name, active state, permission gating, and keyboard order. The drawer SHALL replace the icon rail below 48rem. Account controls SHALL remain on the top app bar avatar and SHALL NOT be rendered inside the icon rail.

#### Scenario: Use the icon rail at tablet width
- **WHEN** a signed-in user opens the application at 1024px
- **THEN** every available navigation destination appears as an icon with an accessible name and the current destination is marked active

#### Scenario: Restricted navigation stays hidden
- **WHEN** a non-administrator opens the icon rail
- **THEN** administration destinations remain unavailable

#### Scenario: Keyboard navigation in the icon rail
- **WHEN** a keyboard user tabs through the icon rail and activates a destination
- **THEN** focus stays visible and the matching route opens

#### Scenario: Account controls stay in the top bar
- **WHEN** a user opens the icon rail
- **THEN** the rail shows destinations only and the account menu remains on the top-bar avatar

### Requirement: Mobile navigation uses a modal drawer
Below 48rem the application SHALL expose navigation through a modal drawer opened from the top app bar. The drawer SHALL show a header with a top-left toggle button and a user information card. The toggle button SHALL close the drawer and return focus to the top app bar menu button. The drawer SHALL trap focus, close on Escape, scrim activation, or the header toggle, and SHALL NOT render the full account menu. The shell SHALL NOT render a persistent bottom navigation bar.

#### Scenario: Open the mobile drawer
- **WHEN** a mobile user activates the menu button
- **THEN** a modal drawer shows the top-left toggle, the user information card, and every available navigation destination, and moves focus to the toggle

#### Scenario: Drawer header shows identity
- **WHEN** a signed-in user opens the mobile drawer
- **THEN** the user card shows the avatar, display name, handle, and quick links to profile, notifications, and invitations

#### Scenario: Drawer header shows the signed-out state
- **WHEN** a signed-out visitor opens the mobile drawer
- **THEN** the user card shows the sign-in action instead of account identity

#### Scenario: Close from the drawer header
- **WHEN** the drawer is open and the user activates the top-left toggle
- **THEN** the drawer closes and focus returns to the top app bar menu button

#### Scenario: Close the mobile drawer
- **WHEN** the drawer is open and the user presses Escape or activates the scrim
- **THEN** the drawer closes and focus returns to the menu button

#### Scenario: Mobile shell has no bottom navigation
- **WHEN** a user opens any route below 48rem
- **THEN** the shell shows the top app bar and content without a persistent bottom navigation bar

#### Scenario: Context moves inline on mobile
- **WHEN** a mobile user opens a feed, community, or profile page with contextual information
- **THEN** the contextual information appears below the page header in collapsible sections

### Requirement: Account menu attaches to the top-bar avatar
The top app bar SHALL expose the full account menu from the current account avatar. The menu SHALL contain profile, notifications, invitations, settings, theme, language, and logout. The full navigation, icon rail, and drawer SHALL NOT render a duplicate full account menu.

#### Scenario: Signed-in user opens the account menu
- **WHEN** a signed-in user activates the top-right avatar
- **THEN** the account menu opens with profile, notifications, invitations, settings, theme, language, and logout

#### Scenario: Signed-out visitor sees the sign-in action
- **WHEN** a signed-out visitor opens the top app bar
- **THEN** the login action is available and no account menu is shown

#### Scenario: Keyboard access to the account menu
- **WHEN** a keyboard user focuses the avatar and activates it
- **THEN** the menu opens and its items are reachable with a visible focus indicator

#### Scenario: Drawer user card stays informational
- **WHEN** the drawer shows a signed-in user card
- **THEN** the card shows identity and quick links without repeating the theme, language, settings, or logout menu

### Requirement: Feed pages expose one create-post action
Feed pages SHALL show a compact title block. The shell SHALL expose exactly one create-post action in the top app bar. The action SHALL open the existing composer for the page context, including the selected community where one applies. Feed pages SHALL NOT render an inline compose prompt or a second create-post entry.

#### Scenario: Signed-in user opens the home feed
- **WHEN** a signed-in user opens the home feed
- **THEN** the top app bar shows one create-post action and the feed shows no inline compose prompt

#### Scenario: Community feed uses its context
- **WHEN** a signed-in user activates create post on a community feed
- **THEN** the composer opens with that community selected

#### Scenario: Signed-out visitor opens a feed
- **WHEN** a signed-out visitor opens a feed page
- **THEN** the page presents the existing sign-in path for protected composition instead of an enabled composer action

#### Scenario: Mobile feed keeps one create action
- **WHEN** a signed-in user opens a feed page below 48rem
- **THEN** the top app bar shows one create-post action and the shell shows no second create entry

### Requirement: Feed toolbar preserves filter and URL state
The feed toolbar SHALL expose listing scope, post or comment type, sort, time range, view mode, and advanced visibility filters. It SHALL read and update the existing URL query parameters, and each changed control SHALL request the corresponding results.

#### Scenario: Change listing scope
- **WHEN** a user selects local, all, or subscribed scope
- **THEN** the URL records the selection and the feed requests matching content

#### Scenario: Change sort or time range
- **WHEN** a user changes sort or time range
- **THEN** the selected value remains visible and the resulting feed uses it

#### Scenario: Open advanced filters
- **WHEN** a user opens the advanced filter control on desktop or mobile
- **THEN** hidden, read, and media visibility options remain reachable and retain their current values

#### Scenario: Switch between posts and comments
- **WHEN** a user switches the content type
- **THEN** the page displays the matching post or comment feed without losing the other toolbar selections

### Requirement: Contextual rail uses loaded route data
The contextual rail SHALL render site, community, or profile context from data already loaded for the current route. It SHALL NOT issue discovery requests for trending communities, recommended users, or similar content. When a route has no contextual data, the shell SHALL omit the rail and keep the content column centered.

#### Scenario: Home rail shows site context
- **WHEN** a signed-in user opens the home feed
- **THEN** the rail shows available site information and subscribed communities without an additional discovery request

#### Scenario: Community rail shows community context
- **WHEN** a user opens a community page
- **THEN** the rail shows available summary, statistics, policy, and moderators for that community

#### Scenario: Profile rail shows profile context
- **WHEN** a user opens a profile page
- **THEN** the rail shows available bio, joined date, counts, and moderated communities

#### Scenario: Route without rail content
- **WHEN** a user opens a page with no contextual data
- **THEN** the rail is absent and the content column remains centered

### Requirement: Feed posts keep every action reachable
A feed post SHALL present the author, community, title, summary, media, and an action row. Opening the post, commenting, voting, and saving SHALL remain visible. Hide, report, block, read-state, and moderation actions SHALL remain reachable from a menu. Every action available before the change SHALL remain available.

#### Scenario: Signed-in user views a feed post
- **WHEN** a signed-in user views a feed post
- **THEN** the post shows its primary actions and a menu for secondary actions

#### Scenario: Open the secondary action menu
- **WHEN** a user opens the post action menu
- **THEN** the remaining permitted actions are present with accessible labels

#### Scenario: Sensitive media stays covered
- **WHEN** a post requires a content warning and the user has not revealed it
- **THEN** the media remains covered and the reveal control stays available

#### Scenario: Keyboard reachability
- **WHEN** a keyboard user moves through a post
- **THEN** every visible action and the secondary action menu can be reached with a visible focus indicator

### Requirement: Discussion presentation preserves thread behavior
The discussion page SHALL present the post as the primary content surface and comments as a threaded list with visible depth. It SHALL preserve tree and flat views, sort selection, comment permalink focus, collapse and expansion, reply controls, and the reply composer.

#### Scenario: Open a discussion with nested comments
- **WHEN** a user opens a post with nested comments
- **THEN** the post appears first and comments show their depth through indentation or a depth guide

#### Scenario: Deep thread stays readable
- **WHEN** a comment thread exceeds the supported indentation depth
- **THEN** deeper replies remain reachable through a continuation control

#### Scenario: Change comment view or sort
- **WHEN** a user changes the comment view or sort
- **THEN** the discussion reloads with that choice preserved in the URL

#### Scenario: Open a comment permalink
- **WHEN** a user opens a comment permalink
- **THEN** the requested comment is identified and its surrounding context is shown

#### Scenario: Mobile discussion stays single-column
- **WHEN** a user opens a discussion below 48rem
- **THEN** the post, comments, and reply composer use one column without horizontal overflow
