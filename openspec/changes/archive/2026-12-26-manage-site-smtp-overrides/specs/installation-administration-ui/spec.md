# Spec Delta

## ADDED Requirements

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
