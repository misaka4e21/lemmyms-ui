# community-visibility-ui Specification

## Purpose

Lets moderators configure community visibility in the frontend and gives users clear descriptions of who can browse each mode and where its posts appear.

## Requirements

### Requirement: Home-hidden visibility modes can be selected
The legacy and Vue frontends SHALL offer the `home_hidden_public` and `home_hidden_followers` visibility values when creating or editing a community.

#### Scenario: Moderator creates a publicly browseable home-hidden community
- **WHEN** a moderator selects `home_hidden_public` while creating a community
- **THEN** the selected value is submitted and shown when editing that community

#### Scenario: Moderator creates a followers-only home-hidden community
- **WHEN** a moderator selects `home_hidden_followers` while creating a community
- **THEN** the selected value is submitted and shown when editing that community

### Requirement: Home-hidden visibility modes have accurate localized descriptions
The legacy and Vue frontends SHALL display a name and description for each new mode that explains its browsing access, local-only availability, and exclusion from the All feed.

#### Scenario: User reads the public mode description
- **WHEN** the `home_hidden_public` mode is shown in the frontend
- **THEN** its description says that anyone can browse it, it is local only, and its posts are excluded from the All feed

#### Scenario: User reads the followers-only mode description
- **WHEN** the `home_hidden_followers` mode is shown in the frontend
- **THEN** its description says that approved followers, moderators, and administrators can browse it, it is local only, and its posts are excluded from the All feed

### Requirement: Followers-only mode uses private-community guidance
Community creation and editing forms SHALL show the private-community sidebar warning when the selected visibility requires an approved follow.

#### Scenario: Select followers-only home-hidden visibility
- **WHEN** a moderator selects `home_hidden_followers` while creating or editing a community
- **THEN** the private-community sidebar warning is shown

#### Scenario: Select publicly browseable home-hidden visibility
- **WHEN** a moderator selects `home_hidden_public` while creating or editing a community
- **THEN** the private-community sidebar warning is not shown
