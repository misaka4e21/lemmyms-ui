# installation-administration-ui Specification

## Purpose

Give deployment operators a browser interface for managing LemmyMultisite sites, deployment administrators, deployment settings, global instance denials, media deletion work, and audit history without depending on an enabled local site.

## Requirements

### Requirement: Deployment administration routes work without a local site
The frontend SHALL serve the deployment administration panel at `/installation` and its sign-in page at `/installation/login` on the configured frontend origin. Direct navigation and refresh SHALL render these routes when no local site exists or every site is disabled. The panel MUST NOT require site setup, redirect to site sign-in, request site configuration, profile, or account endpoints, or render the social navigation shell and post composer.

#### Scenario: Open the panel with no sites
- **WHEN** no local site exists and the user opens `/installation`
- **THEN** the deployment sign-in page renders
- **AND** no site API or site session request is sent

#### Scenario: Open the panel while every site is disabled
- **WHEN** every local site is disabled and a signed-in deployment administrator opens `/installation`
- **THEN** the panel renders with its own navigation and data
- **AND** the client does not redirect to setup, home, or site sign-in

#### Scenario: Refresh a deployment route
- **WHEN** the browser refreshes `/installation` or `/installation/login`
- **THEN** the same route loads without depending on a site Host match

### Requirement: Deployment session is isolated from site sessions
Sign-in SHALL use the deployment login operation and the same-origin HttpOnly installation cookie. Authenticated requests SHALL use same-origin browser credentials and MUST NOT add an Authorization header or store a deployment token in browser storage. The client MUST NOT read the cookie. A site session MUST NOT authorize deployment routes, and the deployment cookie MUST NOT authorize site requests. The panel SHALL restore the session through `/me`, keep it across reloads and tabs while valid, and clear in-memory state after sign-out, password change, or an unauthorized response.

#### Scenario: A site session opens the panel
- **WHEN** the browser has a site session but no deployment session and opens `/installation`
- **THEN** the deployment sign-in page renders
- **AND** the site session is not used for deployment requests

#### Scenario: A deployment session is present during site requests
- **WHEN** the client sends a site API request in a browser that also has a deployment session
- **THEN** the installation cookie path keeps it off the site API request
- **AND** the client does not add the installation credential as site authorization

#### Scenario: Deployment session is rejected
- **WHEN** a deployment request returns unauthorized because the session expired or was revoked
- **THEN** the client clears its in-memory deployment session
- **AND** redirects to `/installation/login`

#### Scenario: Token stays out of URLs and non-deployment requests
- **WHEN** the browser renders deployment routes or sends deployment requests
- **THEN** no deployment token appears in route paths, query strings, page content, `sessionStorage`, `localStorage`, or request headers

#### Scenario: Reload restores the cookie session
- **WHEN** the browser refreshes `/installation` while the installation cookie is valid
- **THEN** the client validates the session through `/api/v4/installation/me`
- **AND** renders the deployment panel without site API requests

### Requirement: Deployment sign-in and sign-out
The sign-in page SHALL collect a username and password, disable submission while a request is pending, and show a generic error that does not reveal whether the username exists. Successful sign-in SHALL open the panel and load the current administrator. Sign-out SHALL revoke the current deployment session, clear local session state, and return to the sign-in page without revoking other sessions.

#### Scenario: Successful sign-in
- **WHEN** an administrator submits valid deployment credentials
- **THEN** the panel opens and loads the current administrator and management data

#### Scenario: Invalid sign-in
- **WHEN** the login operation rejects the credentials
- **THEN** the page shows a generic error
- **AND** no deployment session is stored

#### Scenario: Sign-out
- **WHEN** the administrator signs out from the panel
- **THEN** the current session is revoked
- **AND** the browser returns to `/installation/login` with no deployment token retained

### Requirement: Current administrator can change the password
The panel SHALL let the current administrator submit the current password, a new password, and confirmation. A failed request SHALL leave the session usable and show the backend error. A successful request SHALL clear the local deployment session because every session for that administrator is revoked, then return to sign-in with a success notice. Password fields MUST NOT be rendered again or stored in browser storage.

#### Scenario: Password change succeeds
- **WHEN** the current administrator submits a valid password change
- **THEN** the client clears its deployment session and opens the sign-in page with a notice to sign in again

#### Scenario: Password change is rejected
- **WHEN** the current password is wrong, the new passwords differ, or the new password violates the password policy
- **THEN** the panel shows the backend error
- **AND** the current session remains usable

### Requirement: Deployment administrators can be listed, created, and removed
The panel SHALL list deployment administrators without password hashes, create another administrator with a username and password, and delete another administrator after confirmation. The signed-in account MUST NOT have an enabled delete action. A rejected deletion, including an attempt to delete the last administrator, SHALL leave the list unchanged and show the error.

#### Scenario: Create an administrator
- **WHEN** an administrator submits a valid username and password
- **THEN** the new account appears in the refreshed list without a password or password hash

#### Scenario: Current administrator cannot be deleted
- **WHEN** the administrator list contains the signed-in account
- **THEN** that account has no enabled delete action

#### Scenario: Last administrator deletion is rejected
- **WHEN** the backend rejects deleting the last remaining administrator
- **THEN** the account remains in the list and the error is shown

#### Scenario: Delete another administrator
- **WHEN** the administrator confirms deletion of another account and the backend accepts it
- **THEN** the account leaves the refreshed list

### Requirement: Management sections are addressable in the URL
The panel SHALL expose sections for sites, administrators, deployment settings, instance denylist, media deletion queue, and audit log. The active section SHALL be stored in the `tab` query parameter. Browser back and forward navigation SHALL restore the selected section, and section changes SHALL reset cursor pagination for the selected list.

#### Scenario: Open a section by URL
- **WHEN** an administrator opens `/installation?tab=audit`
- **THEN** the panel activates the audit section directly

#### Scenario: Switch sections with browser navigation
- **WHEN** the administrator moves between sections and uses browser back
- **THEN** the panel restores the previous section

#### Scenario: Change section after loading a second page
- **WHEN** an administrator leaves a paginated list and returns to that section
- **THEN** the list starts from its first page

### Requirement: Sites section lists every local site
The Sites section SHALL list every local site, including disabled sites, with hostname, site name, active or disabled status, creation time, content counters, federation state, registration mode, and whether site SMTP is configured. Selecting a site SHALL request its detail. Every site view SHALL omit SMTP connection strings and other credentials.

#### Scenario: List contains active and disabled sites
- **WHEN** the backend returns one active site and one disabled site
- **THEN** both appear with their status and safe configuration summary

#### Scenario: Open site detail
- **WHEN** the administrator selects a listed site
- **THEN** the client requests that site detail and displays the returned values

#### Scenario: Site has SMTP configured
- **WHEN** the backend reports that a site SMTP connection is configured
- **THEN** the panel shows the configured state and sender without displaying the connection string

### Requirement: Removed hostnames remain visible
The Sites section SHALL list removed hostnames and their removal time. Removed hostname entries MUST NOT show a restore action.

#### Scenario: Review removed hostnames
- **WHEN** removed-site records exist
- **THEN** the Sites section lists each reserved hostname and its removal time
- **AND** no restore control is present

### Requirement: Administrators can provision sites
The panel SHALL let a deployment administrator create a site with hostname, site name, initial administrator username and password, and optional administrator email, SMTP connection, and SMTP sender. Submission SHALL disable duplicate actions while pending. Success SHALL refresh the site list from the backend. Failure SHALL show the backend error and leave the list unchanged.

#### Scenario: Create a site
- **WHEN** the administrator submits valid required site fields
- **THEN** the new site appears in the refreshed list with its backend status and safe summary

#### Scenario: Site creation fails
- **WHEN** the backend rejects a hostname conflict or invalid field
- **THEN** the panel shows the error and does not add a site locally
- **AND** no submitted password appears in the error or site list

### Requirement: Administrators control site availability
Each site SHALL provide enable and disable actions that submit the corresponding backend operation, disable relevant controls while pending, and replace the displayed state with the backend response. Disabling SHALL require confirmation. A failed request SHALL keep the previous displayed state and show the error.

#### Scenario: Disable an active site
- **WHEN** the administrator confirms disabling an active site
- **THEN** the request runs and the site shows the returned disabled state

#### Scenario: Enable a disabled site
- **WHEN** the administrator enables a disabled site
- **THEN** the site shows the returned active state

#### Scenario: Site state change fails
- **WHEN** the backend rejects an enable or disable request
- **THEN** the site keeps its prior displayed state and the panel shows the error

### Requirement: Administrators can change a site hostname
Each site detail SHALL provide a hostname edit operation. The panel SHALL show the hostname returned by the backend after success and keep the old hostname after failure. Content checks and removed-hostname conflicts remain backend decisions and SHALL be surfaced through the returned error.

#### Scenario: Hostname change succeeds
- **WHEN** the administrator submits an eligible hostname and the backend accepts it
- **THEN** the site detail and list show the returned hostname

#### Scenario: Hostname change is rejected
- **WHEN** the backend rejects the hostname because of local content, an existing site, or a removed hostname
- **THEN** the panel keeps the previous hostname and shows the error

### Requirement: Administrators can remove sites
Site removal SHALL require confirmation that states site data will be deleted. Success SHALL remove the site from the list and refresh removed hostnames. Failure SHALL keep the site visible and show the backend error.

#### Scenario: Remove a site
- **WHEN** the administrator confirms removing a site and the backend succeeds
- **THEN** the site leaves the list and its hostname appears in removed hostnames after refresh

#### Scenario: Site removal fails
- **WHEN** the backend rejects or fails the removal
- **THEN** the site remains listed with its previous state and the error is shown

### Requirement: Deployment settings show values and their sources
The Settings section SHALL show whether installation SMTP is configured and whether the connection and sender come from a site, the database, the configuration file, or no source. It SHALL show per-site email overrides, the fallback sender, and read-only startup settings including bind address, port, TLS state, pict-rs availability, object-storage availability, worker concurrency, and JSON logging. Connection strings, keys, and credentials MUST NOT appear.

#### Scenario: Read deployment settings
- **WHEN** the administrator opens deployment settings
- **THEN** the view shows configured state, source, fallback sender, site overrides, and startup summary

#### Scenario: Credentials are omitted
- **WHEN** the backend reports that SMTP or object storage is configured
- **THEN** the panel shows only the configured state and never renders the connection string or key

### Requirement: Email overrides support explicit set and clear actions
The email form SHALL let the administrator keep each field unchanged, write a new value, or clear the database override. Unchanged fields MUST be omitted from the request. Setting one field MUST NOT modify the other field. Success SHALL refresh the displayed settings from the backend. Failure SHALL keep the previous displayed settings and show the error. Submitted or stored credential values MUST NOT remain in status text or browser storage.

#### Scenario: Set a new fallback connection
- **WHEN** the administrator submits a new connection value for installation email
- **THEN** the settings view refreshes without displaying the connection value

#### Scenario: Clear the sender override
- **WHEN** the administrator clears the database sender and the backend succeeds
- **THEN** the refreshed view reports the sender source after the database value is removed

#### Scenario: Leave a field untouched
- **WHEN** the administrator changes only the sender and submits
- **THEN** the connection field is omitted from the request and its stored value remains unchanged

#### Scenario: Invalid email setting
- **WHEN** the backend rejects an invalid SMTP URL or sender address
- **THEN** the previous settings remain displayed and the error is shown

### Requirement: Administrators manage the global instance denylist
The denylist section SHALL list every global entry with domain, reason, creator, creation time, expiration time when present, and expiry state. It SHALL allow adding an entry with a domain, reason, and optional expiration time, and deleting an entry after confirmation. Successful changes SHALL refresh the list. Validation errors SHALL be shown without changing entries locally.

#### Scenario: Add a denial
- **WHEN** the administrator submits a valid domain, reason, and optional expiration
- **THEN** the entry appears in the refreshed global list with its expiry state

#### Scenario: Delete a denial
- **WHEN** the administrator confirms deleting an entry
- **THEN** the entry leaves the refreshed list

#### Scenario: Local hostname is rejected
- **WHEN** the backend rejects a local site hostname or invalid domain
- **THEN** the list remains unchanged and the error is shown

### Requirement: Administrators inspect and retry media deletion work
The media cleanup section SHALL load pending entries with cursor pagination and show media metadata, queue time, attempt count, last attempt time, and last error. It SHALL support retrying selected entries and all pending entries. After retry, the panel SHALL show the attempted, deleted, failed, and remaining counts and refresh the queue. A failed request SHALL keep current rows and selection and show the error.

#### Scenario: Retry selected entries
- **WHEN** the administrator selects entries and confirms retry
- **THEN** the client submits those media identifiers and displays the returned counts

#### Scenario: Retry all entries
- **WHEN** the administrator confirms retrying all pending entries
- **THEN** the client submits a retry without a subset and displays the returned counts

#### Scenario: Load another queue page
- **WHEN** the backend returns a next-page cursor
- **THEN** the next request uses that cursor and stale responses are ignored

#### Scenario: Retry request fails
- **WHEN** the retry operation fails
- **THEN** the current rows and selected identifiers remain available and the error is shown

### Requirement: Administrators read the deployment audit log
The audit section SHALL load entries in backend order with cursor pagination and show time, administrator username, action, target type, target identifier when present, and structured details. Details SHALL render as escaped text and MUST NOT execute markup.

#### Scenario: Review audit entries
- **WHEN** the administrator opens the audit section
- **THEN** entries show the actor, action, target, time, and redacted details returned by the backend

#### Scenario: Audit details contain markup
- **WHEN** an audit detail string contains HTML characters
- **THEN** the panel shows the characters as text without executing them

#### Scenario: Load another audit page
- **WHEN** the backend returns a next-page cursor
- **THEN** the next page loads with that cursor and preserves existing entries in order

### Requirement: Management views expose pending, empty, and error states
Every section SHALL show loading while an initial request is pending, an empty state when no records exist, and an error state when a request fails. Mutating controls SHALL disable while pending. A failed mutation SHALL keep the last confirmed data visible. Responses from superseded requests MUST NOT replace newer data.

#### Scenario: Initial request fails
- **WHEN** a section initial request fails
- **THEN** the section shows an error and does not present an empty list as confirmed data

#### Scenario: Mutation is pending
- **WHEN** a create, update, delete, enable, disable, retry, or password request is pending
- **THEN** the submitting control is disabled and duplicate submission is blocked

#### Scenario: Older response arrives late
- **WHEN** an earlier response completes after a newer request
- **THEN** the panel keeps the newer response

### Requirement: Destructive and session-revoking actions require confirmation
Disabling or removing a site, deleting an administrator, deleting a denylist entry, retrying media deletion, and changing the current administrator password SHALL require an explicit confirmation step. The confirmation SHALL identify the action or target and SHALL allow cancellation without sending a request.

#### Scenario: Cancel a confirmation
- **WHEN** the administrator cancels a removal, deletion, retry, or password confirmation
- **THEN** no request is sent and the view remains unchanged

#### Scenario: Confirm an action
- **WHEN** the administrator confirms the action
- **THEN** the client sends the request and prevents duplicate confirmation while it is pending

### Requirement: Deployment administration follows the shared visual system
The panel SHALL use installed Varlet components for standard controls, dialogs, tabs, cards, inputs, and loading indicators. It SHALL use shared design tokens, support light and dark themes, localize labels and errors, preserve keyboard focus visibility and order, and remain usable at narrow viewports without hiding actions or overflowing text.

#### Scenario: Use the panel at a narrow viewport
- **WHEN** the viewport is narrow
- **THEN** tabs, forms, lists, and action controls remain reachable without horizontal text overflow

#### Scenario: Change the theme
- **WHEN** the user switches between light and dark themes
- **THEN** panel surfaces, text, borders, errors, and focus indicators remain readable

#### Scenario: Use the panel with a keyboard
- **WHEN** the administrator navigates and submits forms with a keyboard
- **THEN** every control has an accessible name, visible focus, and a usable order

### Requirement: Administrators can set and clear site SMTP overrides
The Sites section SHALL provide controls in the selected site's detail view to set or clear its SMTP connection and sender. Connection strings MUST NOT be displayed or written to browser storage. Unchanged fields MUST be omitted from requests, setting or clearing one field MUST NOT modify the other, and success SHALL refresh the site detail and list from the backend response.

#### Scenario: Set a site SMTP connection
- **WHEN** the administrator submits a new connection for the selected site
- **THEN** the request contains only the SMTP connection field
- **AND** the refreshed site detail and list show the configured state without displaying the connection string

#### Scenario: Clear a site SMTP connection
- **WHEN** the administrator clears the selected site's SMTP connection
- **THEN** the request sends `null` for the connection field
- **AND** the refreshed site detail and list show that the site connection is not configured

#### Scenario: Change a site SMTP sender
- **WHEN** the administrator changes the selected site's sender address
- **THEN** the request contains only the SMTP sender field
- **AND** the refreshed site detail and list show the new sender

#### Scenario: Clear a site SMTP sender
- **WHEN** the administrator clears the selected site's SMTP sender
- **THEN** the request sends `null` for the sender field
- **AND** the site detail indicates that the sender inherits installation settings

#### Scenario: Switching sites resets drafts
- **WHEN** the administrator selects a different site after entering a connection or sender draft
- **THEN** the connection draft is empty and the sender draft reflects the newly selected site
- **AND** the previous site's drafts do not appear

#### Scenario: SMTP update fails
- **WHEN** the backend rejects an invalid site SMTP value
- **THEN** the panel shows the error and keeps the last confirmed site detail and list values

#### Scenario: SMTP update is pending
- **WHEN** a site SMTP update request is in flight
- **THEN** the site SMTP controls are disabled and duplicate submissions are blocked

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
