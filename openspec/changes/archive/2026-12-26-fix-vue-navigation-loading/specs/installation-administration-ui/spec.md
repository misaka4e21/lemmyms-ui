# Spec Delta

## ADDED Requirements

### Requirement: Deployment list pagination keeps loaded entries stable
Cursor-paginated deployment lists SHALL disable pagination controls while a request is pending, ignore stale responses, keep current entries visible when loading another page fails, and offer an inline retry. When a list appends pages, existing entries SHALL remain in order without duplicates.

#### Scenario: Media queue next page is pending
- **WHEN** an administrator requests the next media queue page
- **THEN** the current entries and selection remain visible
- **AND** the pagination controls stay disabled until the request completes

#### Scenario: Deployment list requests race
- **WHEN** an earlier page response arrives after a newer request
- **THEN** the client keeps the result from the newer request

#### Scenario: Audit log appends a page
- **WHEN** the administrator loads another audit log page
- **THEN** the returned entries are appended in backend order without duplicating existing entries

#### Scenario: Deployment page request fails
- **WHEN** loading another deployment list page fails
- **THEN** the current entries and selection remain visible with an inline error and retry action
