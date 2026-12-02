# community-content-ui Specification

## Purpose

This capability covers the existing Lemmy community and content workflows, including discovery, discussion, publishing, moderation actions available from content views, and federated object lookup.

## Requirements

### Requirement: Users can browse Lemmy content
The client MUST provide the existing home, community, multi-community, instance, post, and comment views with their current filters, sorting, pagination, and route parameters.

#### Scenario: Open a community or multi-community directly
- **WHEN** a user opens a valid community or multi-community URL, including a URL with query parameters
- **THEN** the client displays the matching content and preserves the requested view state

#### Scenario: Browse and paginate feeds
- **WHEN** a user changes a feed's sort, type, scope, or page cursor
- **THEN** the client requests and displays the corresponding results using the backend response

### Requirement: Users can find communities and content
The client MUST preserve the existing search and discovery workflows for posts, comments, people, communities, and instances.

#### Scenario: Search by type and filters
- **WHEN** a user submits a search with a selected type, sort, scope, or query parameter
- **THEN** the results reflect those selections and remain addressable by the resulting URL

#### Scenario: Resolve a remote object
- **WHEN** a user submits an external Lemmy object URL through the remote interaction flow
- **THEN** the client displays the resolved object or the existing not-found or request error state

### Requirement: Users can publish and manage posts and comments
The client MUST preserve existing post and comment creation, editing, deletion, voting, saving, hiding, reporting, image or video upload, and Markdown composition behavior, subject to backend permissions.

#### Scenario: Create or edit a post
- **WHEN** an authenticated user submits a valid post form with text, a link, media, or a supported combination
- **THEN** the client sends the existing Lemmy request and shows its success or error result

#### Scenario: Interact with a post or comment
- **WHEN** a user votes, saves, hides, reports, edits, deletes, or replies to content
- **THEN** the client applies the action supported by the user's permissions and reflects the returned state

#### Scenario: Open a comment permalink
- **WHEN** a user opens a comment URL directly
- **THEN** the client loads the containing discussion and focuses or identifies the requested comment

### Requirement: Users can manage community subscriptions and multi-communities
The client MUST preserve community follow and unfollow, pending follow approval, community creation, and multi-community creation, editing, selection, and membership workflows.

#### Scenario: Follow a restricted community
- **WHEN** a user requests to follow a community that requires approval
- **THEN** the client displays the pending state and exposes the existing approval workflow to authorized moderators

#### Scenario: Manage a multi-community
- **WHEN** an authenticated user creates or edits a multi-community or changes its member communities
- **THEN** the client persists the changes and displays the updated collection

#### Scenario: Clear optional community or multi-community text
- **WHEN** an authorized user clears an existing summary or sidebar and saves community or multi-community settings
- **THEN** the client sends an explicit clear operation supported by the backend and displays the persisted empty value

### Requirement: Content views preserve existing discussion controls
The client MUST retain current comment tree behavior, discussion sorting, cross-posts, media viewing, content warnings, and permitted moderator controls on content.

#### Scenario: View a discussion
- **WHEN** a user opens a post with comments
- **THEN** the client displays the nested discussion, selected sort, collapsed or removed states, and available reply controls

#### Scenario: View sensitive or linked media
- **WHEN** a post contains a content warning, thumbnail, image, video, or cross-post
- **THEN** the client presents the existing warning and media or cross-post interactions according to the user's preferences

### Requirement: Users report communities
The frontend SHALL allow an authenticated user to submit a community report with a reason and see the result.

#### Scenario: Report a community
- **WHEN** a user submits a community report
- **THEN** the frontend displays success or the backend error

### Requirement: Users inspect votes and manage read state
The frontend SHALL expose legacy vote details where authorized and support individual and bulk post read-state actions.

#### Scenario: Inspect votes
- **WHEN** an authorized user opens vote details for a post or comment
- **THEN** the frontend displays the available voters and pagination or an error

#### Scenario: Mark posts read
- **WHEN** an authenticated user marks a post or a supported collection of posts as read
- **THEN** the frontend persists and reflects the resulting read state

### Requirement: Feed actions remain accessible
The frontend SHALL provide the content actions available in legacy feed contexts to users with the corresponding permissions.

#### Scenario: Act on a feed item
- **WHEN** a user invokes an available action on a feed item
- **THEN** the action updates the item or displays a backend error
