# Spec Delta

## ADDED Requirements

### Requirement: Client startup and navigation expose loading states
The client SHALL render a visible loading state before initial route data is available and SHALL show a visible busy indicator while a client-side navigation waits for destination data. A slow or failed initial request SHALL produce loading and error UI while the document stays mounted and usable.

#### Scenario: Slow cold start
- **WHEN** a browser opens a route and initial site, session, or page data is still pending
- **THEN** the client displays a visible loading state instead of an empty document
- **AND** renders the route after the data resolves

#### Scenario: Slow client navigation
- **WHEN** a user opens another client route whose data is still loading
- **THEN** the shell shows a visible loading indicator until the destination is ready
- **AND** the application remains responsive

#### Scenario: Initial route load fails
- **WHEN** the initial route cannot load its data
- **THEN** the client leaves the loading state and shows the route error with a retry action

### Requirement: Route and shell loading reuse shared requests
During one navigation, the client SHALL reuse the same site and current-account lookup across route checks, page loaders, and shell updates. It SHALL issue one in-flight request for each shared resource and SHALL still revalidate on focus, resume, account changes, or explicit mutations.

#### Scenario: Navigate to a route that needs site and account data
- **WHEN** the route guard, page loader, and shell all need site or current-account data for the same navigation
- **THEN** each resource is requested once and all consumers receive that result

#### Scenario: Revalidate after focus or account change
- **WHEN** the user returns to the tab, resumes the page, changes account, or completes a mutation that refreshes shared data
- **THEN** the client performs an explicit refresh even if a recent result exists

#### Scenario: Shared lookup fails
- **WHEN** the shared site or current-account lookup fails
- **THEN** consumers receive the failure and show the existing error or unavailable state without treating it as confirmed anonymous data

### Requirement: Additional page failures keep current content
A failure while loading an additional page SHALL keep the current list visible and SHALL NOT replace the route with a full-page load error. The client SHALL show an inline error near the list and allow retrying the failed page. Full-page errors SHALL remain for failures that prevent the initial route from loading.

#### Scenario: Infinite-scroll page fails
- **WHEN** loading the next page at the end of an infinite-scroll list fails
- **THEN** the already loaded items remain visible
- **AND** an inline error offers a retry for that page

#### Scenario: Manual next page fails
- **WHEN** a user requests the next page with manual pagination and the request fails
- **THEN** the current page remains displayed with an inline error and retry action

#### Scenario: Initial route data fails
- **WHEN** the first load of a route fails
- **THEN** the route shows the full-page error state and retry action

### Requirement: Browser history restores loaded list state
When browser history returns to a route whose pages were loaded during the current session, the client SHALL restore those loaded pages before restoring the saved scroll position. A direct load or refresh SHALL start from the route's initial page.

#### Scenario: Return to a loaded list
- **WHEN** a user leaves a list after loading several pages and uses browser back
- **THEN** the client restores the loaded pages for that history entry before restoring scroll position

#### Scenario: Refresh a list URL
- **WHEN** a user refreshes or opens a list URL directly
- **THEN** the client starts from the route's initial page and available cursor query

#### Scenario: Return after account change
- **WHEN** the account changes or signs out before the user returns to a cached list
- **THEN** the client discards cached pages that belong to the previous account
