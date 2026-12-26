# Spec Delta

## ADDED Requirements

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
