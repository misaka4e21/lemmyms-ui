# Spec Delta

## Purpose

This capability covers existing user authentication, account management, personal settings, communication, and user-specific content across the Lemmy client.

## ADDED Requirements

### Requirement: Users can complete account and authentication flows
The client MUST preserve setup, login, registration, logout, password recovery and change, email verification, and OAuth login and callback flows supported by the backend.

#### Scenario: Sign in with the backend session cookie
- **WHEN** a user submits valid credentials or completes an OAuth callback
- **THEN** the client establishes or verifies the backend session without exposing an HttpOnly JWT to browser script

#### Scenario: Register with instance requirements
- **WHEN** a user opens registration on an instance that allows registration
- **THEN** the client presents configured legal consent, application, captcha, invite, and verification fields and reports backend validation results

#### Scenario: Configure a site during first-time setup
- **WHEN** an administrator configures site settings during initial setup
- **THEN** the form uses backend-provided values when available and submits only explicit creation defaults for settings without a backend-provided value

#### Scenario: Open a protected route while signed out
- **WHEN** a signed-out user opens a route that requires authentication
- **THEN** the client directs the user to sign in and retains the intended destination where supported

### Requirement: The current account state is shared across the client
The client MUST expose one typed, reactive current-account state to the application shell and route-level features. It MUST distinguish unresolved or loading account data from a confirmed anonymous session and from an account lookup failure.

#### Scenario: Read the current account from multiple client areas
- **WHEN** the application shell and a route-level feature need the current account
- **THEN** both read the same current-account state and concurrent lookups reuse the in-flight request

#### Scenario: Current-account lookup fails
- **WHEN** the backend cannot provide the current-account response
- **THEN** the client exposes an error or unavailable state instead of treating the account as confirmed anonymous

### Requirement: Users can manage profiles and preferences
The client MUST preserve profile viewing, account settings, password and email controls, avatar updates, theme selection, language selection, and existing personal display preferences.

#### Scenario: Save account preferences
- **WHEN** a user changes supported account or display settings and saves them
- **THEN** the client persists the settings and applies them to subsequent views

#### Scenario: Change interface language or theme
- **WHEN** a user selects an available language or theme
- **THEN** the client updates interface text or appearance and retains the selected preference

### Requirement: Users can manage personal activity and communication
The client MUST preserve notifications, unread counts, private messages, invites, saved, read, hidden, and liked content views, and personal account blocking controls supported by the existing UI.

#### Scenario: Review notifications
- **WHEN** an authenticated user opens notifications or marks notifications as read
- **THEN** the client displays the available notification categories and updates the unread state from backend responses

#### Scenario: Manage private messages
- **WHEN** a user opens, creates, reports, or deletes a private message
- **THEN** the client applies the available action and displays its resulting state

#### Scenario: View personal content collections
- **WHEN** a user opens a saved, read, hidden, or liked content collection
- **THEN** the client displays the corresponding backend results and available actions

### Requirement: Users can control content visibility and personal safety preferences
The client MUST preserve existing adult-content consent, NSFW visibility, block lists, and content hiding behavior.

#### Scenario: Confirm a site content warning
- **WHEN** a site requires adult-content consent and the user has not confirmed it
- **THEN** the client presents the consent flow before exposing the covered content

#### Scenario: Block or unblock an account or community
- **WHEN** a user changes a supported block preference
- **THEN** the client persists the change and updates affected content views

## REMOVED Requirements

### Requirement: Home displays eligible donation reminders
**Reason**: The Vue client no longer presents donation prompts or records donation reminder dismissal.
**Migration**: No replacement. Donation prompts are intentionally absent from the Vue client.
