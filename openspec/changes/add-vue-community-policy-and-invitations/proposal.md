# Proposal

## Why

LemmyMultisite commit d400b2098 now stores community access, login, federation, directory, feed and joining behavior as six independent policy fields, and adds member invitations. The Vue client still reads the legacy `visibility` field. For policy combinations that cannot be expressed as a legacy value, the backend returns the conservative value `private`, so the Vue client hides content that should be visible and rejects community edits.

## What Changes

- Replace the single visibility control in Vue community creation and settings with independent policy controls.
- Load and display policy values from the new response fields, and stop using legacy `visibility` for access decisions and labels.
- Send the complete policy object when creating or editing a community.
- Disable self-service joining when the community's join policy is closed.
- Add the account-level community invitation preference.
- Add a community invite form for moderators and administrators.
- Add a pending invitations page, navigation entry, unread badge and accept or decline actions.
- Add translations and focused Vue tests.

## Capabilities

### New Capabilities

- `community-membership-ui`: Invitation preferences, moderator invitations, pending invitation review, and invitation-specific unread state in the Vue client.

### Modified Capabilities

- `community-visibility-ui`: Replaces home-hidden mode selection with independent community policy controls and policy-based display and access behavior.

## Impact

- `vue-app/src/views/CommunityForm.vue`, `CommunitySettings.vue`, `Community.vue`, `AccountSettings.vue` and `App.vue`.
- New Vue invitation view, invite form, policy helper and API wrappers.
- Vue router, navigation, unread state, translations and tests.
- The pinned `lemmy-js-client` version does not expose the new community policy fields or community invitation types, so the Vue app will define local response and request types and call the new endpoints through its existing fetch wrapper.
- The change is limited to the Vue client. Backend, database, deployment and legacy Inferno code stay unchanged.
