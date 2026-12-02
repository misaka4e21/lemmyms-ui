# Proposal

## Why

The Vue frontend has replaced many legacy screens, but several administration and community tools are missing and some saved preferences do not affect the interface. These gaps prevent users and moderators from completing workflows available in the Inferno frontend.

## What Changes

- Restore site user and administrator management, uploaded media management, and site tagline management.
- Restore community moderator membership, ownership transfer, tags, reports, and administrator purge actions.
- Restore missing content and user moderation actions, community and post notification settings, vote details, and read-state controls.
- Apply saved display and content preferences throughout Vue, including site-wide adult consent, and implement the legal information page.
- Verify the listed workflows against legacy behavior and the target backend, including permissions and failure states.

## Capabilities

### New Capabilities

- `moderation-administration-ui`: Site and community administration, moderation actions, and their authorization states.
- `account-experience-ui`: Account preferences, consent, notification settings, and personal activity controls.
- `community-content-ui`: Content interactions, vote details, read state, and community reports.
- `legal-information-ui`: Public access to the site's legal information.

### Modified Capabilities

None. The existing `community-visibility-ui` requirements are unchanged.

## Impact

- Adds controls and services under `vue-app/src`, using existing Lemmy client operations and backend authorization.
- Extends tests and parity documentation. Backend availability and deployed API compatibility must be verified during implementation.
- Complements the in-progress `migrate-to-vue3-vite-varlet` change; its unfinished backend verification and cutover tasks remain separate.
