# Design

## Context

The legacy frontend uses a shared `CommunityVisibilityDropdown`. The Vue creation and settings pages each build their own visibility options. Both implementations use localized translation keys, and the legacy community sidebar displays a description for the current mode. English and Chinese catalogs live under `lemmy-translations/frontend`. The server change adds `home_hidden_public` and `home_hidden_followers`, and the frontend dependency currently declares an older `lemmy-js-client` version.

See proposal.md for the motivation and specs/community-visibility-ui/spec.md for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Keep the new enum values typed end to end in the frontend.
- Keep visibility options consistent across legacy and Vue create and edit flows.
- Describe local availability and All-feed behavior in English, Simplified Chinese, and Traditional Chinese.

**Non-Goals:**
- Change server-side visibility or federation behavior.
- Change the existing Public, Unlisted, Private, or local-only options.
- Add translations to every community-maintained locale in this change.

## Decisions

### Update both visibility option lists

Add the two enum values to `CommunityVisibilityDropdown` and to the option lists in the Vue creation and settings pages. The Vue pages currently own separate arrays, so update both in the same change and keep their order and labels consistent with the legacy selector.

### Use the client type that includes the server enum values

The UI sends visibility values through the existing create and edit requests. Use a `lemmy-js-client` version whose `CommunityVisibility` type contains both values. If no compatible published version is available when implementation begins, update the generated client type through the repository's established source instead of casting the values at the dropdown boundary. This keeps request typing useful and avoids hiding mismatches from TypeScript.

### Reuse the existing private warning for approved-follow access

The legacy form currently shows its private-community sidebar warning only for saved `private` communities. Base the warning on the currently selected visibility and include `home_hidden_followers`. Add the same warning to the Vue creation and settings forms. Keep the public home-hidden mode out of that warning.

### Add translations to the maintained Chinese catalogs

Add localized names and descriptions in English, Simplified Chinese, and Traditional Chinese. Other locales can continue to use the existing translation fallback until their catalogs are updated.

## Risks / Trade-offs

- [The frontend may be released before the server accepts the new enum values] -> Deploy the server support and compatible client types before exposing the options, or coordinate their release.
- [The selected client package may not yet contain the new enum values] -> Confirm package availability during implementation and use the repository's generated client source if a release is not available.
- [Translation fallback can show English for users of other locales] -> Keep all new text in the English catalog and limit localized additions to the requested Chinese catalogs.

## Migration Plan

No data migration is needed. Release the frontend options with server support for both values. If rolling back the frontend, communities already configured with either value remain stored on the server and can still be edited by a compatible client.
