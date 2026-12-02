# Spec Delta

## Purpose

Provides authorized moderators and administrators with site, community, and content management workflows.

## ADDED Requirements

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
