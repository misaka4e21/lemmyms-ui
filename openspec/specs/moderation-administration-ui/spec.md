# moderation-administration-ui Specification

## Purpose

This capability covers existing moderator and administrator workflows for reviewing reports, managing communities and users, and configuring an instance.

## Requirements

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

### Requirement: Administrators manage site users and uploaded media
The frontend SHALL provide the legacy user and administrator management and uploaded media management workflows to authorized administrators.

#### Scenario: Manage site users
- **WHEN** an administrator searches or filters users and changes administrator membership
- **THEN** the frontend submits the requested action and shows the resulting list or an error

#### Scenario: Manage uploaded media
- **WHEN** an administrator lists or removes an uploaded item
- **THEN** the frontend shows the resulting media list and any backend error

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

### Requirement: Administrators see an empty state when a user has no registration application
When an administrator opens the registration application for a local site user, the client SHALL distinguish a missing application from a failed request. A backend `not_found` response SHALL display a localized empty-state message. Network, authorization, and other backend failures SHALL keep the existing error state.

#### Scenario: User has no registration application
- **WHEN** an administrator opens the registration application for a user whose detail request returns `not_found`
- **THEN** the client shows a localized message that the user has no registration application and does not show the request error

#### Scenario: Registration application request fails
- **WHEN** the registration application request fails for any reason other than `not_found`
- **THEN** the client keeps showing the existing registration application error message

#### Scenario: Empty state uses the selected language
- **WHEN** an administrator uses any interface language shipped by the client and opens a user without a registration application
- **THEN** the empty-state message appears in that interface language without falling back to English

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

### Requirement: Administrators filter site users by login address
The admin user list SHALL send a login IP filter to the backend. The filter SHALL accept an exact IPv4 or IPv6 address or a CIDR range. The list SHALL reset cursor pagination when the filter changes and SHALL show the backend error when the address is invalid.

#### Scenario: Exact login IP filter
- **WHEN** an administrator enters an exact address that appears in a current-site account's non-feed sessions
- **THEN** the client requests the user list with that address and displays the matching account

#### Scenario: CIDR login IP filter
- **WHEN** an administrator enters a CIDR range that contains a current-site account's session address
- **THEN** the client requests the user list with that range and displays the matching account

#### Scenario: Invalid login IP filter
- **WHEN** the backend rejects the address as invalid
- **THEN** the client shows the error and does not present the failed result as current

#### Scenario: Login IP filter resets paging
- **WHEN** an administrator changes the login IP filter after opening a later page
- **THEN** the next request starts from the first page

### Requirement: Administrators filter site users by registration address
The admin user list SHALL send a registration IP filter to the backend. The filter SHALL accept an exact IPv4 or IPv6 address or a CIDR range. An account without a registration address SHALL NOT appear in the result.

#### Scenario: Registration IP filter
- **WHEN** an administrator filters by an address recorded as a current-site account's registration address
- **THEN** the client requests the user list with that registration address and displays the account

#### Scenario: No registration address
- **WHEN** no current-site account has a matching registration address
- **THEN** the client shows the empty result returned by the backend

### Requirement: Administrators filter site users by a target account's address
The admin user list SHALL accept a same-IP target account. It SHALL send the target person ID to the backend and SHALL show which account is providing the address. The target account SHALL be absent from the displayed result.

#### Scenario: Same-IP filter from a user detail view
- **WHEN** an administrator chooses to view other accounts sharing a target account's login address
- **THEN** the client opens the user list with the target person ID and lists the other accounts

#### Scenario: Clear the same-IP filter
- **WHEN** an administrator clears the same-IP filter
- **THEN** the client requests the user list without the target person ID and removes the active filter label

### Requirement: Administrators read an account security summary
The site user detail view SHALL load the admin security summary for the selected current-site account. The summary SHALL show TOTP state, email verification state, registration application state, registration address, last login address, retained IP history with first-seen and last-seen times, and recent non-feed sessions. Missing addresses SHALL display as unavailable.

#### Scenario: Security summary loads
- **WHEN** an administrator opens a site user detail view
- **THEN** the client loads the account security summary and shows the returned states, addresses, history, and sessions

#### Scenario: Session list is empty
- **WHEN** the account has no recent non-feed sessions
- **THEN** the client shows an empty session state and keeps the account details visible

#### Scenario: Security summary fails
- **WHEN** the security summary request fails
- **THEN** the client shows an error for that card without discarding the loaded account details

#### Scenario: Cross-site or unauthorized account
- **WHEN** the backend rejects the security summary because the account is unavailable or the user lacks permission
- **THEN** the client shows the backend error and does not display security data

### Requirement: Administrators revoke an account's sessions
The user detail view SHALL offer a revoke-all-sessions action for an authorized administrator. The action SHALL require confirmation, SHALL disable while the request is pending, and SHALL show the backend result or error. Revoking the current account's sessions SHALL clear the client session and return the user to sign in.

#### Scenario: Revoke another account's sessions
- **WHEN** an administrator confirms session revocation for another current-site account
- **THEN** the client submits the action, shows success, and marks the session list as revoked or reloads it

#### Scenario: Revoke the current account's sessions
- **WHEN** an administrator confirms session revocation for their own account
- **THEN** the client clears the local session state and sends the user to the sign-in flow

#### Scenario: Cancel session revocation
- **WHEN** an administrator dismisses the confirmation
- **THEN** the client sends no request

#### Scenario: Session revocation fails
- **WHEN** the backend denies or fails the action
- **THEN** the client shows the error and does not claim success

### Requirement: Administrators disable an account's TOTP
The user detail view SHALL offer a disable-TOTP action when the account has TOTP enabled. The action SHALL require confirmation, SHALL disable while pending, and SHALL update the displayed TOTP state from the backend response. A backend error SHALL leave the displayed state unchanged.

#### Scenario: Disable TOTP
- **WHEN** an administrator confirms TOTP reset for an account with TOTP enabled
- **THEN** the client submits the action and shows TOTP as disabled

#### Scenario: TOTP already disabled
- **WHEN** the account security summary reports TOTP as disabled
- **THEN** the client does not offer the reset action

#### Scenario: TOTP reset fails
- **WHEN** the backend denies or fails the TOTP reset
- **THEN** the client shows the error and keeps the previous TOTP state

### Requirement: Administrators list accounts sharing an address
The user detail view SHALL provide a paginated list of other current-site accounts sharing the target account's most recent non-feed login address. Each entry SHALL link to that account's detail view.

#### Scenario: Browse same-IP accounts
- **WHEN** an administrator opens the same-IP section and changes page
- **THEN** the client displays the requested accounts and the total count

#### Scenario: No shared address
- **WHEN** the target account has no recent non-feed login address or no other account shares it
- **THEN** the client shows an empty state with the returned total

#### Scenario: Same-IP request fails
- **WHEN** the same-IP request fails
- **THEN** the client shows the error and keeps the account detail visible

### Requirement: Administrators manage screened IP rules
The Security tab SHALL list screened IP rules for the current site and SHALL let an administrator filter by address or CIDR range. It SHALL let an administrator create, edit, and delete a rule with a block, allow, or administrator-allow action. The list SHALL show the range, action, match count, and last match time.

#### Scenario: Create a rule
- **WHEN** an administrator submits a valid address or range and action
- **THEN** the client creates the rule and shows it in the list

#### Scenario: Edit a rule
- **WHEN** an administrator changes a rule's range or action and saves it
- **THEN** the client updates the rule and reflects the saved values

#### Scenario: Delete a rule
- **WHEN** an administrator confirms deletion of a rule
- **THEN** the client removes the rule and shows the updated list

#### Scenario: Duplicate rule
- **WHEN** the backend rejects a duplicate range and action
- **THEN** the client shows the error and keeps the existing rule

#### Scenario: Last administrator-allow rule
- **WHEN** the backend rejects removing or changing the last administrator-allow rule while the allowlist is enabled
- **THEN** the client shows the error and keeps the rule and action

#### Scenario: Filter with no matches
- **WHEN** no rule overlaps the filter
- **THEN** the client shows an empty list state

### Requirement: Administrators review security actions
The Security tab SHALL show a paginated security action log for the current site. Entries SHALL show the actor, target, action kind, reason, request address, and time. The log SHALL accept target account and action kind filters and SHALL reset pagination when either filter changes.

#### Scenario: Read the security log
- **WHEN** an administrator opens the security log
- **THEN** the client displays the returned entries in reverse chronological order

#### Scenario: Filter by action kind
- **WHEN** an administrator selects an action kind
- **THEN** the client requests the log with that action and displays only matching entries

#### Scenario: Filter by target account
- **WHEN** an administrator filters the log by a target person ID
- **THEN** the client requests the log for that target and displays the matching entries

#### Scenario: Log entry without target or reason
- **WHEN** an entry has no target account or reason
- **THEN** the client shows an unavailable label for those fields

#### Scenario: Security log fails
- **WHEN** the security log request fails
- **THEN** the client shows the error and does not present stale entries as current

### Requirement: Administrators configure site IP policy
The site administration page SHALL show and save the per-account IP history limit and the administrator IP allowlist flag. The history limit SHALL accept values from 0 through 100. Enabling the allowlist without an administrator-allow rule SHALL surface the backend validation error and keep the saved state.

#### Scenario: Save the history limit
- **WHEN** an administrator saves a history limit from 0 through 100
- **THEN** the client submits the value and shows the saved setting

#### Scenario: Reject an invalid history limit
- **WHEN** an administrator enters a history limit outside 0 through 100
- **THEN** the client prevents submission or shows the backend validation error

#### Scenario: Enable the administrator allowlist
- **WHEN** the site has an administrator-allow rule and the administrator enables the allowlist
- **THEN** the client saves the flag and shows it as enabled

#### Scenario: Enable the allowlist without a rule
- **WHEN** the site has no administrator-allow rule and the administrator enables the allowlist
- **THEN** the client shows the backend error and does not report success

### Requirement: Administrators configure the verification email rate limit
The rate limit form SHALL include the resend-verification-email request count and interval. Saving the form SHALL send both values with the other rate limits.

#### Scenario: Save the verification email limit
- **WHEN** an administrator changes the resend-verification-email count or interval and saves the rate limits
- **THEN** the client sends both values and shows the saved state

### Requirement: Administrators list communities owned by the current site
The `/admin` page SHALL provide a Communities tab with Local and Banned scopes. The Local scope SHALL use the administrator community listing for the current site and SHALL display every returned community, including communities hidden from directories, requiring login, private, removed, deleted, or unfollowed. Local entries SHALL show their current state and link to the community page and community settings page.

#### Scenario: Owned communities appear regardless of visibility
- **WHEN** an administrator opens the admin Communities tab and selects Local
- **THEN** the client requests the administrator listing's local view and displays the returned communities, including directory-hidden, login-required, private, removed, deleted, and unfollowed entries
- **AND** each entry links to its community page and settings page

#### Scenario: Non-administrator access
- **WHEN** a non-administrator or an unresolved account opens `/admin`
- **THEN** the Communities tab is unavailable and the client sends no administrator community listing request

### Requirement: Administrators review and unban communities banned on the current site
The Banned scope SHALL use the administrator community listing and SHALL display each community banned on the current site with its banned state. Banned entries SHALL show the community name and title without linking to the unavailable community page, and SHALL provide an Unban action that requires a reason and updates the list from the backend response.

#### Scenario: Load banned communities
- **WHEN** an administrator selects the Banned scope
- **THEN** the client requests the administrator listing's banned view and displays the returned communities with their banned state
- **AND** the entries do not link to the community page

#### Scenario: Unban a community
- **WHEN** an administrator enters a non-empty reason and submits Unban for a banned community
- **THEN** the client submits the ban endpoint with the community id, `banned=false`, and the reason
- **AND** removes the unbanned entry from the Banned list after success

#### Scenario: Unban requires a reason
- **WHEN** the Unban reason is empty or only whitespace
- **THEN** the client does not send an unban request

#### Scenario: Unban failure
- **WHEN** the backend rejects an unban request
- **THEN** the client displays the backend error and keeps the community in the banned state

### Requirement: Administrators search and paginate the community list
The Communities tab SHALL send search terms to the administrator community listing for the selected scope and SHALL reset cursor pagination when the scope or search term changes. It SHALL ignore stale responses and SHALL show loading, empty, and error states without presenting a failed response as current.

#### Scenario: Search resets pagination
- **WHEN** an administrator submits a search term after moving to a later page
- **THEN** the next request starts from the first page with the trimmed search term
- **AND** the displayed entries reflect the matching results

#### Scenario: Change scope resets pagination
- **WHEN** an administrator switches between Local and Banned after moving to a later page
- **THEN** the default request for the selected scope starts from the first page

#### Scenario: Stale search response
- **WHEN** a newer search request finishes before an older request
- **THEN** the client keeps the results of the newer request

#### Scenario: List request failure
- **WHEN** the administrator community listing request fails
- **THEN** the client shows the error state and does not present the failed response as current

### Requirement: Administrators ban non-owned communities from the community view
A site administrator viewing a visible community not owned by the current site SHALL see a Ban community action that requires a reason and submits a site-local ban. The action SHALL be absent for communities owned by the current site and for users without the administrator role. After a successful ban, the client SHALL leave the unavailable community view and open the administrator Communities tab in the Banned scope.

#### Scenario: Ban a remote or other-site community
- **WHEN** an administrator opens a visible community not owned by the current site, enters a reason, and submits Ban community
- **THEN** the client submits the ban endpoint with the community id, `banned=true`, and the reason

#### Scenario: Owned community hides the action
- **WHEN** an administrator views a community owned by the current site
- **THEN** the Ban community action is not shown

#### Scenario: Non-administrator access
- **WHEN** a user without the administrator role views a non-owned community
- **THEN** the Ban community action is not shown

#### Scenario: Missing reason
- **WHEN** the Ban community reason is empty or only whitespace
- **THEN** the client does not send a ban request

#### Scenario: Ban failure
- **WHEN** the backend rejects a ban request
- **THEN** the client displays the backend error and keeps the community view open

#### Scenario: Post-ban navigation
- **WHEN** a ban request succeeds
- **THEN** the client opens the administrator Communities tab in the Banned scope

### Requirement: Community ban actions appear in the moderation log
The moderation log SHALL offer an action filter for community bans and SHALL display a localized action label for ban and unban entries. Reverted community ban entries SHALL show the existing reversed-action state.

#### Scenario: Filter community ban actions
- **WHEN** a user selects the community ban filter in the moderation log
- **THEN** the URL and request use the `admin_ban_community` action type

#### Scenario: Display community ban entries
- **WHEN** the moderation log renders an `admin_ban_community` entry
- **THEN** the entry shows a localized community ban label
- **AND** a reverted entry shows the existing reversed-action state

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
