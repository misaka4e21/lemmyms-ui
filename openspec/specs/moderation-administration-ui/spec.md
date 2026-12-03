# moderation-administration-ui Specification

## Purpose

This capability covers existing moderator and administrator workflows for reviewing reports, managing communities and users, and configuring an instance.

## Requirements

### Requirement: Moderators can review and act on reports
The client MUST preserve existing post, comment, private-message, and other report queues, report resolution, and related moderation actions according to the user's permissions.

#### Scenario: Review and resolve a report
- **WHEN** an authorized moderator opens a report queue and resolves or reopens a report
- **THEN** the client shows the report context and updates its status from the backend response

#### Scenario: Apply a moderation action from a report
- **WHEN** an authorized moderator removes or restores content, bans or unbans a person, or records a moderation reason
- **THEN** the client submits the permitted action and displays the updated content and moderation state

### Requirement: Moderators can manage community settings and activity
The client MUST preserve existing community settings, pending follows, community-level modlog, and moderation controls available in community and content views.

#### Scenario: Manage community settings
- **WHEN** an authorized community moderator edits community details or settings
- **THEN** the client saves supported values and displays validation errors returned by the backend

#### Scenario: Review community activity
- **WHEN** a moderator opens the community modlog or pending follow queue
- **THEN** the client displays the selected community's records and available review actions

### Requirement: Administrators can manage site configuration
The client MUST preserve existing setup, site administration, registration applications, site reports, site modlog, and administrative configuration forms.

#### Scenario: Configure site behavior
- **WHEN** an authorized administrator updates site settings, rate limits, themes, emojis, blocked or allowed instances, OAuth providers, or related existing settings
- **THEN** the client submits supported settings and reports success or backend validation errors

#### Scenario: Display the persisted site configuration
- **WHEN** the administrator opens or saves site configuration
- **THEN** editable values come from the backend response, unavailable values are not silently replaced with guessed settings, and successful mutations are reflected in the affected lists without stale entries

#### Scenario: Review administrative queues
- **WHEN** an administrator opens registration applications, reports, or the site modlog
- **THEN** the client displays the corresponding records and exposes actions permitted by the backend

### Requirement: Administrative controls respect backend authorization
The client MUST derive site administrator permissions from the shared current-account response and show or enable management actions only when the account role and backend response authorize them. An unresolved or failed account lookup MUST NOT be presented as a confirmed non-administrator state.

#### Scenario: User lacks permission
- **WHEN** a user without the required role opens a management page or receives an authorization failure
- **THEN** the client does not perform the restricted action and presents the existing access or error state

#### Scenario: Account role is unresolved
- **WHEN** the current-account response is still loading or has failed
- **THEN** the client presents a loading or error state and does not report that the user is a non-administrator

### Requirement: Administrators manage site users and uploaded media
The frontend SHALL provide the legacy user and administrator management and uploaded media management workflows to authorized administrators.

#### Scenario: Manage site users
- **WHEN** an administrator searches or filters users and changes administrator membership
- **THEN** the frontend submits the requested action and shows the resulting list or an error

#### Scenario: Manage uploaded media
- **WHEN** an administrator lists or removes an uploaded item
- **THEN** the frontend shows the resulting media list and any backend error

### Requirement: Administrators manage site taglines
The frontend SHALL let administrators list, create, edit, and delete site taglines.

#### Scenario: Edit a tagline
- **WHEN** an administrator saves a tagline
- **THEN** the persisted tagline appears in the list or the backend error is shown

### Requirement: Moderators manage community membership and tags
The frontend SHALL expose authorized moderator appointment and removal, leaving the moderator team, ownership transfer, and community tag creation, editing, and deletion.

#### Scenario: Transfer a community
- **WHEN** an authorized owner transfers ownership to an eligible user
- **THEN** the frontend displays the updated ownership or a backend error

### Requirement: Authorized users perform advanced moderation
The frontend SHALL provide legacy administrator purge actions for users, communities, posts and comments, administrator appointment and removal, moderator post editing, and user notes where authorized.

#### Scenario: Purge content
- **WHEN** an administrator confirms a purge with the required reason
- **THEN** the frontend submits the action and reflects success or the backend error

#### Scenario: Insufficient permission
- **WHEN** a user lacks the required role or the backend denies an action
- **THEN** restricted controls are unavailable or the authorization error is displayed without claiming success

### Requirement: Community managers inspect followers
The frontend SHALL provide authorized community managers a paginated list of community followers.

#### Scenario: Browse followers
- **WHEN** an authorized manager opens the followers section and changes page
- **THEN** the frontend displays the requested followers or a backend error

### Requirement: Moderation logs expose filters and action context
The frontend SHALL provide legacy moderator, user, and community filters and show the relevant targets and outcome of each moderation action.

#### Scenario: Filter the log
- **WHEN** a user selects a moderator, user, or community filter
- **THEN** the URL and displayed log reflect that selection and pagination uses the same filters

#### Scenario: Inspect a reverted action
- **WHEN** a log entry describes a reversal
- **THEN** the frontend distinguishes it from the original action and identifies the available target objects
