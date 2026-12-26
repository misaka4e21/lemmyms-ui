# Proposal

## Why

The deployment Sites section shows whether a site has its own SMTP connection and sender, but offers no way to change or clear those values. Installation email settings cannot replace a site override, so operators currently have to call the installation API directly.

## What Changes

- Add a typed service operation for `PUT /api/v4/installation/sites/{id}/email` with absent, string, and `null` request values.
- Add site SMTP controls to the site detail card. Administrators can set a new connection, clear the site connection, change the site sender, or clear the site sender to inherit installation settings.
- Keep connection strings out of responses, status text, and browser storage. Reset drafts when the selected site changes.
- Submit only changed fields, disable mutating controls while pending, refresh the selected site and list from the response, and keep confirmed values after a failure.
- Update the `installation-administration-ui` specification, operator panel documentation, service tests, and panel tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `installation-administration-ui`: Adds controls for setting and clearing site-level SMTP overrides from the Sites section.

## Impact

Affected code is in the deployment administration service, the Sites panel, related tests, and operator documentation. The deployment session boundary and site administrator settings UI remain unchanged.
