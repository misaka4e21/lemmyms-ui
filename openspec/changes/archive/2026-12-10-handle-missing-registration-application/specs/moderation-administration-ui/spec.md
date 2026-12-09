# Spec Delta

## ADDED Requirements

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
