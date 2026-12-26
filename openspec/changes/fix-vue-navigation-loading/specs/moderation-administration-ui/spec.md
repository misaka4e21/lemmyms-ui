# Spec Delta

## ADDED Requirements

### Requirement: Administration lists handle pagination state safely
Cursor-paginated administration lists SHALL keep current rows visible while a later page is pending, disable page controls during the request, ignore responses from superseded requests, and show an inline retry when a page fails. When infinite scrolling is enabled, next-page results SHALL append to loaded rows and SHALL NOT clear existing rows.

#### Scenario: Infinite-scroll administration list appends a page
- **WHEN** an administrator reaches the end of an administration list with a next-page cursor
- **THEN** the next page is appended to the existing rows
- **AND** the loading state clears after the request completes

#### Scenario: Administration list requests race
- **WHEN** an earlier page response arrives after a newer page request
- **THEN** the client keeps the rows from the newer request

#### Scenario: Administration page request fails
- **WHEN** loading another page in an administration list fails
- **THEN** the current rows remain visible with an inline error and retry action

#### Scenario: Administration page request is pending
- **WHEN** an administrator requests another page
- **THEN** the pagination controls are disabled until the request completes
