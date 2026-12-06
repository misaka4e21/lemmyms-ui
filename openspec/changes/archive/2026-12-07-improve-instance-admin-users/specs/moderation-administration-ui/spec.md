# Spec Delta

## ADDED Requirements

### Requirement: Administrators search the full site user list
The admin user list SHALL send search terms to the backend and SHALL reset cursor pagination when the search term, status filter, or sort order changes. It SHALL present results for all local users of the current site, including users outside the currently loaded page.

#### Scenario: Search all local users
- **WHEN** an administrator enters a username or email fragment
- **THEN** the client requests the site user list with that search term
- **AND** displays matching local users across pages

#### Scenario: Search state changes reset pagination
- **WHEN** the administrator changes the search term, status filter, or sort order after paging
- **THEN** the next request starts from the first page

#### Scenario: Stale search responses
- **WHEN** a newer search request finishes before an older request
- **THEN** the client keeps the results of the newer request

#### Scenario: Search failure
- **WHEN** the backend rejects the search request
- **THEN** the client shows an error and does not present the failed result as current

### Requirement: Administrators use server-supported user filters and sort order
The admin user list SHALL offer only status filters and sort orders supported by the backend. It SHALL offer All and Banned status filters, and Newest and Oldest sort orders.

#### Scenario: Filter banned users
- **WHEN** an administrator selects the Banned filter
- **THEN** the client requests banned users and displays the returned list

#### Scenario: Sort users
- **WHEN** an administrator selects Newest or Oldest
- **THEN** the client requests that sort order and displays the returned list

#### Scenario: Unsupported active filter
- **WHEN** the user management interface is displayed
- **THEN** it does not offer an Active filter that cannot be applied to the whole site

### Requirement: Administrators reveal email addresses on request
The admin user list SHALL hide email addresses by default and SHALL reveal them only after an administrator chooses to show emails.

#### Scenario: Emails hidden by default
- **WHEN** an administrator opens the site user list
- **THEN** email addresses are not displayed

#### Scenario: Administrator shows emails
- **WHEN** an administrator activates the Show emails control
- **THEN** email addresses for the displayed users become visible

#### Scenario: Administrator hides emails again
- **WHEN** an administrator deactivates the Show emails control
- **THEN** email addresses are hidden again

### Requirement: Administrators inspect a site user
The client SHALL provide a site user detail view for an authorized administrator. The view SHALL load a local account owned by the current site and SHALL show the account details returned by the backend.

#### Scenario: Open user details
- **WHEN** an administrator selects a user in the site user list
- **THEN** the client opens that user's detail view
- **AND** shows the account details returned by the backend

#### Scenario: Direct detail navigation
- **WHEN** an administrator opens a user detail URL directly
- **THEN** the client loads the same account details

#### Scenario: Missing or foreign account
- **WHEN** the requested account is not available to the current site
- **THEN** the client shows the backend error and does not present account details

#### Scenario: Non-administrator access
- **WHEN** a user without the administrator role opens the detail view
- **THEN** the client shows the existing authorization state and does not load the account

### Requirement: Administrators act on a site user
The user detail view SHALL expose make administrator, remove administrator, ban, unban, and purge actions only when the current account and backend response permit them.

#### Scenario: Change administrator membership
- **WHEN** an administrator makes or removes another user's administrator role
- **THEN** the client submits the change and shows the updated role or the backend error

#### Scenario: Ban or unban a user
- **WHEN** an administrator submits a ban or unban with the required reason
- **THEN** the client submits the change and shows the updated ban state or the backend error

#### Scenario: Purge a user
- **WHEN** an administrator confirms a purge with the required reason
- **THEN** the client submits the purge and reflects success or the backend error

#### Scenario: Action denied
- **WHEN** the backend denies an administrator action
- **THEN** the client shows the error and does not claim success
