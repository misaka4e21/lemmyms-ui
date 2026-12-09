# Proposal

## Why

The registration application detail endpoint returns HTTP 404 with the `not_found` error code when the selected site user has no submitted application. That is a normal state for users created before approval was enabled or created by an administrator. The profile page currently presents it as a failed request, so administrators see a misleading error on most local profiles.

## What Changes

- Treat the backend `not_found` error for a registration application as an empty state in the profile registration dialog.
- Keep network failures, authorization failures, and other backend errors in the existing error state.
- Show a localized "no registration application" message in every frontend locale instead of falling back to English.
- Cover the empty state and the unchanged error state in the existing profile test.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `moderation-administration-ui`: administrators inspecting a site user's registration application receive a distinct empty state when the user has no application.

## Impact

Affected code is `vue-app/src/views/Profile.vue`, its test `vue-app/src/views/Profile.test.ts`, and the `local-translations.json` overlay that feeds every generated catalog. The change adds no backend, API, route, permission, or dependency changes.
