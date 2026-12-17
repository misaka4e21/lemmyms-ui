# Spec Delta

## ADDED Requirements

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
