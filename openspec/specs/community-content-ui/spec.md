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

### Requirement: Post editing preserves available fields and moderator authority
The frontend SHALL expose legacy post edit fields permitted to the current user and submit moderator edits through the backend's moderator operation.

#### Scenario: Moderator edits another person's post
- **WHEN** an authorized moderator edits and saves another person's post
- **THEN** the frontend submits the moderator edit and displays the saved post or the backend error

#### Scenario: Owner edits post attributes
- **WHEN** an owner edits supported attributes including language, tags, or adult-content status
- **THEN** the frontend retains unchanged attributes and persists the requested changes

### Requirement: Discussion supports comment views and context
The frontend SHALL support the legacy tree and flat comment views, contextual comment permalinks, and loading additional replies for a comment.

#### Scenario: Open a comment permalink
- **WHEN** a user opens a comment permalink
- **THEN** the selected comment and its available discussion context are displayed and identified

#### Scenario: Load replies
- **WHEN** a user requests more replies under a comment
- **THEN** the frontend adds the returned replies to that comment without duplicating existing entries or discarding the current discussion

#### Scenario: Change comment view
- **WHEN** a user switches between tree and flat views
- **THEN** the discussion uses the chosen view and preserves it in the URL

### Requirement: Users choose comment language
The frontend SHALL allow users to select an available language when creating or editing a comment and retain the existing selection when editing.

#### Scenario: Submit a comment language
- **WHEN** a user chooses a language and saves a comment
- **THEN** the chosen language is submitted with the comment and the saved result or error is shown

### Requirement: Markdown composition supports inline media and emoji
Supported Markdown editors SHALL provide emoji selection and inline image or video upload, including pasting media where the legacy editor supports it.

#### Scenario: Insert uploaded media
- **WHEN** a user uploads or pastes a supported file into an enabled editor
- **THEN** the resulting media reference is inserted at the editing position, or an upload error is shown without losing the text

#### Scenario: Insert emoji
- **WHEN** a user selects an available standard or site custom emoji
- **THEN** the editor inserts its corresponding text or media reference at the editing position

### Requirement: Post composition offers link assistance
The frontend SHALL provide legacy link metadata suggestions, related posts, and archive links while composing a post.

#### Scenario: Enter a valid post URL
- **WHEN** a user enters a valid URL
- **THEN** the frontend offers an available suggested title and related posts, and presents the supported archive links

#### Scenario: Metadata lookup fails
- **WHEN** metadata or related-post lookup fails
- **THEN** the user can continue composing and submit the post without losing entered content

### Requirement: Markdown content renders supported BBCode
The client MUST render the supported BBCode tags in Markdown content, including `[b]`, `[i]`, `[u]`, `[s]`, `[url]`, `[email]`, `[img]`, `[code]`, `[quote]`, and `[details]`. Unsupported tags SHALL not be interpreted as BBCode, unmatched open tags SHALL remain visible as text, and the existing sanitization policy SHALL remain the security boundary.

#### Scenario: Render inline formatting
- **WHEN** content contains `[b]text[/b]`, `[i]text[/i]`, `[u]text[/u]`, or `[s]text[/s]`
- **THEN** the client displays the formatted text without the surrounding tags

#### Scenario: Render links and images
- **WHEN** content contains `[url]...[/url]`, `[url=...]...[/url]`, `[email]...[/email]`, or `[img]...[/img]`
- **THEN** the client displays a link or image subject to the existing link and image policy

#### Scenario: Render a quote block
- **WHEN** content contains `[quote="author"]...[/quote]`
- **THEN** the client displays a blockquote without the surrounding tags, with an optional author line that links to the author's profile and to the quoted post or comment when `topic:` or `post:` metadata is present

#### Scenario: Leave unmatched tags literal
- **WHEN** content contains a BBCode open tag without a matching close tag
- **THEN** the client shows the tag text and does not create the formatted element

#### Scenario: Keep code blocks verbatim
- **WHEN** a code fence or inline code span contains BBCode tags
- **THEN** the client displays the code content without parsing those tags

#### Scenario: Sanitize BBCode output
- **WHEN** BBCode content or attributes contain disallowed markup such as a script element
- **THEN** the client removes the disallowed markup before rendering

### Requirement: BBCode spoilers reveal on activation
The client MUST render inline and block `[spoiler]` content as hidden content that reveals on click or Enter. A revealed spoiler SHALL remain readable text, and its control MUST expose its expanded state to assistive technology.

#### Scenario: Reveal an inline spoiler
- **WHEN** a user activates an inline `[spoiler]` control
- **THEN** the hidden content becomes visible and the control reports that it is expanded

#### Scenario: Reveal a block spoiler with the keyboard
- **WHEN** focus is on a block `[spoiler]` control and the user presses Enter
- **THEN** the hidden content becomes visible

#### Scenario: Hide a revealed spoiler
- **WHEN** a user activates a revealed spoiler outside an interactive child element and without a text selection
- **THEN** the content becomes hidden again

### Requirement: Infinite scrolling appends content pages
When infinite scrolling is enabled for a paginated content view, loading the next page SHALL append new items to the existing list, retain earlier items, and continue from the returned cursor. The loading state SHALL reset after each request, duplicate concurrent loads SHALL be ignored, and a failed load SHALL keep the current list visible.

#### Scenario: Scroll to the end of a feed
- **WHEN** a user reaches the end of a paginated feed and a next-page cursor exists
- **THEN** the next page is appended below the current items
- **AND** the loading indicator clears so a later page can load

#### Scenario: Duplicate infinite-scroll trigger
- **WHEN** a load is already in flight and another trigger fires
- **THEN** the client sends only one request for that cursor

#### Scenario: Infinite-scroll load fails
- **WHEN** the next page request fails
- **THEN** existing items remain visible and an inline retry is shown

### Requirement: Infinite-scroll feed state survives browser history
When a user opens a detail view from an infinite-scroll content view and returns with browser back, the client SHALL restore the appended items, cursor state, and prior scroll position for that history entry within the current session.

#### Scenario: Return to a scrolled feed
- **WHEN** a user loads several feed pages, opens a post, and presses browser back
- **THEN** the feed shows the previously loaded pages near the prior scroll position
- **AND** the user can continue loading from the next cursor

#### Scenario: Return with different filters
- **WHEN** a user changes a feed filter after returning from a detail view
- **THEN** the list starts from the first page for the new filter

### Requirement: Paginated content overlays keep the latest page
Paginated content overlays such as vote details SHALL keep the current page visible while another page is pending, disable page controls, ignore stale responses, and show an inline error with retry when a page fails.

#### Scenario: Vote details page is pending
- **WHEN** an authorized user requests another page of votes
- **THEN** the current voters remain visible and page controls are disabled until the request completes

#### Scenario: Vote details page requests race
- **WHEN** an earlier vote page response arrives after a newer request
- **THEN** the client keeps the newer page

#### Scenario: Vote details page fails
- **WHEN** a vote page request fails
- **THEN** the current page remains visible with an inline error and retry action
