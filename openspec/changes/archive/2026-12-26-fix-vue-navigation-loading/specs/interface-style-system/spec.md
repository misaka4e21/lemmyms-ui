# Spec Delta

## ADDED Requirements

### Requirement: Loading and pending controls are visible and usable
The interface SHALL show a visible loading indicator for startup, client navigation, and paginated list requests. Loading indicators SHALL use the installed component library and localized accessible text. Pagination controls SHALL be disabled while their request is pending and re-enabled after success or failure.

#### Scenario: Startup or navigation is pending
- **WHEN** the client is starting or waiting for a route
- **THEN** a visible loading indicator is shown and announced as a status

#### Scenario: Pagination request is pending
- **WHEN** the user requests another page
- **THEN** the pagination controls are disabled and show a loading state
- **AND** they become usable after the request resolves or fails

#### Scenario: Loading indicator runs with reduced motion
- **WHEN** the user has enabled reduced motion
- **THEN** loading feedback remains visible without relying on animation
