# Spec Delta

## Purpose

This capability covers existing moderator and administrator workflows for reviewing reports, managing communities and users, and configuring an instance.

## ADDED Requirements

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
