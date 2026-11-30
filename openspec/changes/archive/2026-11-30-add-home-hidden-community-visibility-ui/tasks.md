# Tasks

## 1. Client type support

- [x] 1.1 Update or generate the `lemmy-js-client` types so `CommunityVisibility` includes `home_hidden_public` and `home_hidden_followers`; verify the frontend type check accepts both values without casts.

## 2. Visibility controls and descriptions

- [x] 2.1 Put visibility values and translation keys in one shared list and use it in the legacy dropdown and Vue creation and settings pages; verify all create and edit flows display and submit each selection.
- [x] 2.2 Add English, Simplified Chinese, and Traditional Chinese names and descriptions that explain local-only access, All-feed exclusion, and who can browse each mode; verify translation generation succeeds and each new key resolves.
- [x] 2.3 Show the private-community sidebar warning for `private` and `home_hidden_followers` in both legacy and Vue creation and editing forms, based on the selected value; verify it appears and clears as the selection changes.

## 3. Integration checks

- [x] 3.1 Run the frontend type check and production build; verify existing visibility options still render and submit unchanged.
