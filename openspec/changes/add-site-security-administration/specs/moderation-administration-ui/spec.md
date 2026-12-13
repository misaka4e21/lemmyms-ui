# Spec Delta

## ADDED Requirements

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

