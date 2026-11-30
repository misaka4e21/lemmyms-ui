# Proposal

## Why

The server adds two community visibility values that the frontend cannot currently select or describe. Moderators need to be able to choose between a public community that is hidden from local home feeds and a followers-only community with the same feed behavior.

## What Changes

- Add both new visibility values to the legacy and Vue community creation and editing selectors.
- Add names and descriptions for the new modes to the English and Chinese translation catalogs.
- Show the private sidebar warning for the followers-only hidden mode in both community forms.
- Keep frontend labels consistent with the server behavior: both modes are local only and excluded from the All feed; one is publicly browsable and the other requires an approved follow.

## Capabilities

### New Capabilities

- `community-visibility-ui`: Select and understand community visibility modes in the frontend.

### Modified Capabilities

None.

## Impact

This affects the legacy community visibility dropdown and form, the Vue community creation and settings pages, localized visibility labels and descriptions, and frontend API types from `lemmy-js-client`. The matching server enum and behavior are being developed in LemmyMultisite.
