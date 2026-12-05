# Spec Delta

## REMOVED Requirements

### Requirement: Home-hidden visibility modes can be selected
**Reason**: The backend now exposes independent access, login, federation, directory, feed and join policy fields. The Vue client no longer offers the two home-hidden presets as visibility values.
**Migration**: Existing home-hidden communities load as policy combinations. A public home-hidden community becomes public access with federation disabled and aggregate feed hiding enabled. A followers-only home-hidden community becomes private access with approval required, federation disabled and aggregate feed hiding enabled. Moderators can adjust each field with the new policy controls.

### Requirement: Home-hidden visibility modes have accurate localized descriptions
**Reason**: The Vue client describes the independent policy fields instead of a single home-hidden visibility value.
**Migration**: The policy form and community view show localized descriptions for access policy, join policy, login requirement, federation scope, directory visibility and aggregate feed hiding.

### Requirement: Followers-only mode uses private-community guidance
**Reason**: Follower approval is now a join policy that can apply to public, unlisted and private communities. The old warning trigger based on a home-hidden visibility value no longer describes the setting.
**Migration**: The private-community sidebar warning appears when access policy is private. A federated community that requires login shows the additional federation warning described in the policy controls.

## ADDED Requirements

### Requirement: Community policy controls are independent
The Vue client SHALL let a moderator set access policy, login requirement, federation scope, directory visibility, aggregate feed hiding and join policy when creating or editing a community. It SHALL submit all six fields as one policy object.

#### Scenario: Create a community with a non-legacy policy
- **WHEN** a moderator creates a public community that requires approval to join and allows federation
- **THEN** the request contains the complete policy object and the edit form shows the same values

#### Scenario: Edit a policy that has no legacy visibility value
- **WHEN** a moderator edits a community whose policy cannot be represented by a legacy visibility value and changes its title
- **THEN** the form loads the independent policy fields and the title change is saved without submitting a legacy visibility value

#### Scenario: Private access cannot allow open joining
- **WHEN** a moderator selects private access while the join policy is open
- **THEN** the client changes the join policy to approval before submission and does not send the invalid combination

### Requirement: Community access decisions use policy fields
The Vue client SHALL use the independent policy fields for browsing, labels and access decisions. It SHALL NOT use the legacy visibility value as the source of truth.

#### Scenario: Public community requires approval to join
- **WHEN** a logged-in nonmember opens a public community whose join policy is approval
- **THEN** the community content is available and the client does not label the community private

#### Scenario: Private community without an accepted follow
- **WHEN** a nonmember opens a private community without an accepted follow
- **THEN** the content is unavailable and the private community guidance is shown

#### Scenario: Community has limited discovery
- **WHEN** a community hides itself from directories or from aggregate feeds
- **THEN** the client shows those settings and direct access still follows the access policy

### Requirement: Join control follows the join policy
The Vue client SHALL reflect open, approval and closed joining in the community follow control.

#### Scenario: Closed community
- **WHEN** a nonmember opens a community whose join policy is closed
- **THEN** the join control is disabled and labeled as closed to self-service joining

#### Scenario: Approval community
- **WHEN** a nonmember asks to join a community whose join policy is approval
- **THEN** the control shows the pending state returned by the backend

#### Scenario: Accepted member leaves a closed community
- **WHEN** an accepted member opens a community whose join policy is closed
- **THEN** the leave action remains available

### Requirement: Policy controls use accurate localized descriptions
The Vue client SHALL show localized names and descriptions for each access policy, join policy, login requirement, federation scope, directory visibility and feed hiding option.

#### Scenario: Public community with aggregate feed hiding
- **WHEN** a moderator views a public community that hides its posts from aggregate feeds
- **THEN** the description says that anyone can browse the community and its posts do not appear in the All or Local feeds

#### Scenario: Private community
- **WHEN** a moderator views a community with private access
- **THEN** the description says that browsing requires approved membership or moderator status

#### Scenario: Federated community requires login
- **WHEN** a moderator enables federation and required login together
- **THEN** the form warns that content is sent only to accepted followers and remote non-followers may be unable to browse it
