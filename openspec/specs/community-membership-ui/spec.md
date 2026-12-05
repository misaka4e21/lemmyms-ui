# community-membership-ui Specification

## Purpose

Lets users control community invitations, lets community managers invite members, and lets recipients review and answer pending invitations in the Vue client.

## Requirements

### Requirement: Users choose their community invitation preference
Account settings SHALL show the allow additions, invitation only and reject all invitation preferences, default to invitation only when the backend value is absent, and persist the selected value.

#### Scenario: First load uses the default preference
- **WHEN** the current account response does not include a community invitation preference
- **THEN** account settings selects invitation only

#### Scenario: Save a new preference
- **WHEN** a user selects allow additions or reject all and saves account settings
- **THEN** the selection is saved and shown again when account settings are reloaded

### Requirement: Community managers invite members
Community settings SHALL show an invite form to moderators and administrators of a local community. The form SHALL resolve a username, let the manager request direct addition, and send the community, person and direct-add flag to the backend.

#### Scenario: Invite a local user
- **WHEN** a moderator submits a valid local username without direct addition
- **THEN** the client reports that an invitation was sent and the pending invitation belongs to the recipient

#### Scenario: Directly add a consenting user
- **WHEN** a moderator submits a username with direct addition and the recipient allows direct additions
- **THEN** the client reports the addition and the recipient becomes a member

#### Scenario: Recipient rejects invitations
- **WHEN** the recipient refuses invitations or direct additions
- **THEN** the client shows the backend error and does not report success

#### Scenario: Invite a remote user
- **WHEN** a moderator invites a remote account
- **THEN** the client reports an invitation and membership remains pending until the recipient accepts

### Requirement: Recipients review and answer pending invitations
The Vue client SHALL provide a community invitations page that requires authentication, lists pending invitations with community and issuer names, and lets the recipient accept or decline each invitation.

#### Scenario: Review pending invitations
- **WHEN** an authenticated user opens the community invitations page
- **THEN** the page lists each pending invitation with its community and issuer

#### Scenario: Accept an invitation
- **WHEN** the recipient accepts an invitation
- **THEN** the page refreshes the invitation list and the community reflects the new membership

#### Scenario: Decline an invitation
- **WHEN** the recipient declines an invitation
- **THEN** the invitation is removed from the pending list

#### Scenario: No pending invitations
- **WHEN** the recipient has no pending invitations
- **THEN** the page shows an empty state

#### Scenario: Issuer cannot be resolved
- **WHEN** an invitation has no resolvable issuer
- **THEN** the page shows the localized remote community moderator fallback

#### Scenario: Invitation response fails
- **WHEN** accepting or declining an invitation fails
- **THEN** the page shows the error and keeps the invitation in the list

### Requirement: Invitation unread count is visible
The application shell SHALL show the backend community invitation count as a navigation badge for authenticated users and refresh the count after an invitation response.

#### Scenario: Pending invitation count
- **WHEN** the backend reports one or more pending community invitations
- **THEN** the navigation shows a badge with the count

#### Scenario: Invitation count clears
- **WHEN** the user accepts or declines the last pending invitation
- **THEN** the badge count refreshes and disappears when the count reaches zero

#### Scenario: Signed-out user
- **WHEN** no user is signed in
- **THEN** the navigation does not show a community invitation badge
