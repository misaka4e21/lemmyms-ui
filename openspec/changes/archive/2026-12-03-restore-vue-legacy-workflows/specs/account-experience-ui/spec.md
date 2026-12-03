## ADDED Requirements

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
