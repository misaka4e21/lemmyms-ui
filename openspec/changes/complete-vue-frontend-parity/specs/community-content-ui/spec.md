# Spec Delta

## Purpose

Provides content interactions and community reporting available in the legacy frontend.

## ADDED Requirements

### Requirement: Users report communities
The frontend SHALL allow an authenticated user to submit a community report with a reason and see the result.

#### Scenario: Report a community
- **WHEN** a user submits a community report
- **THEN** the frontend displays success or the backend error

### Requirement: Users inspect votes and manage read state
The frontend SHALL expose legacy vote details where authorized and support individual and bulk post read-state actions.

#### Scenario: Inspect votes
- **WHEN** an authorized user opens vote details for a post or comment
- **THEN** the frontend displays the available voters and pagination or an error

#### Scenario: Mark posts read
- **WHEN** an authenticated user marks a post or a supported collection of posts as read
- **THEN** the frontend persists and reflects the resulting read state

### Requirement: Feed actions remain accessible
The frontend SHALL provide the content actions available in legacy feed contexts to users with the corresponding permissions.

#### Scenario: Act on a feed item
- **WHEN** a user invokes an available action on a feed item
- **THEN** the action updates the item or displays a backend error
