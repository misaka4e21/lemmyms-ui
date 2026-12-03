# account-experience-ui Specification

## Purpose

This capability covers existing user authentication, account management, personal settings, communication, and user-specific content across the Lemmy client.

## Requirements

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

### Requirement: Saved display preferences affect content
The frontend SHALL apply saved personal display preferences across relevant feeds, profiles, discussions, and media, including avatar, media, NSFW, animation, bot comment, score, vote, link target, and listing mode settings. The low-bandwidth account setting SHALL remain available and persist with legacy behavior; it SHALL NOT change media requests or rendering.

#### Scenario: Change a display preference
- **WHEN** a user saves a display preference and opens a relevant view
- **THEN** the view reflects the persisted preference, including after reload

#### Scenario: Listing mode defaults
- **WHEN** a user has a saved listing mode and has not made an explicit local selection
- **THEN** feeds use the saved mode

#### Scenario: Preserve low-bandwidth setting behavior
- **WHEN** a user saves a low-bandwidth mode
- **THEN** the setting is persisted and displayed in account settings without changing media requests or rendering

### Requirement: Site content warning requires consent
The frontend SHALL present the configured site content warning and require adult consent before displaying covered content, preserving the legacy consent behavior.

#### Scenario: Visitor has not consented
- **WHEN** a visitor opens a site with a content warning without prior consent
- **THEN** the warning and consent choice are displayed before covered content

#### Scenario: Visitor has consented
- **WHEN** a visitor accepts the warning and returns while the consent remains valid
- **THEN** the frontend honors the stored consent

### Requirement: Users configure content notifications
The frontend SHALL allow authenticated users to view and change supported notification settings for individual communities and posts.

#### Scenario: Update notification preference
- **WHEN** a user changes a community or post notification setting
- **THEN** the persisted setting is shown or the backend error is displayed

### Requirement: Markdown drafts survive interruption
Supported Markdown editors SHALL save and restore drafts separately for their associated composition context.

#### Scenario: Return to an unfinished draft
- **WHEN** a user leaves an unfinished editor and returns to the same context
- **THEN** the editor restores the draft without replacing drafts from other contexts

#### Scenario: Submit a draft
- **WHEN** a draft is submitted successfully
- **THEN** the submitted draft is cleared and other drafts remain available

### Requirement: Home displays eligible donation reminders
The frontend SHALL display the legacy donation reminder on the home page when the account is eligible and record dismissal through the backend.

#### Scenario: Dismiss a reminder
- **WHEN** an eligible user dismisses the reminder
- **THEN** the frontend records that it was shown and updates the displayed state, or reports the backend error
