## ADDED Requirements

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
