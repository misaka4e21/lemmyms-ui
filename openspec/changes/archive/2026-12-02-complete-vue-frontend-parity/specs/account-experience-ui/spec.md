# Spec Delta

## Purpose

Lets users control their account preferences, content visibility, and notification subscriptions.

## ADDED Requirements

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
