# Tasks

## 1. Translation catalogs

- [x] 1.1 Add `no_registration_application` to every one of the 62 locale sections in `local-translations.json`, using the table in `design.md`. Verify with a Node script that the file parses, that every `lemmy-translations/frontend/*.json` stem has an overlay entry, and that every entry contains the new key.
- [x] 1.2 Run `pnpm translations:generate` and verify the command completes without missing-error warnings, every `src/shared/translations/<locale>.ts` module contains the new key, and `src/shared/translations/i18next.d.ts` lists it.

## 2. Registration empty state

- [x] 2.1 Add a `registrationEmpty` flag beside the existing loading, answer, and error state in `Profile.vue`, reset it when the profile changes and at the start of each detail request, and verify the dialog clears stale empty-state text when switching profiles.
- [x] 2.2 Classify a failed registration detail request by its backend error name in `viewRegistration()`. When the name is `not_found`, set the empty state and clear the error. For every other failure, keep the existing error state.
- [x] 2.3 Add the empty-state branch to the registration dialog with `role="status"` and the `no_registration_application` key, ordered after loading and before the answer and error branches. Verify the empty state and the existing error alert cannot render at the same time.

## 3. Profile tests

- [x] 3.1 Add a `Profile.test.ts` case that fails the detail request with an error named `not_found` and asserts the dialog shows the empty-state message with no alert.
- [x] 3.2 Keep the existing generic failure case and confirm it still asserts an alert. Run `pnpm exec vitest run --config vitest.config.ts vue-app/src/views/Profile.test.ts` and verify all profile tests pass.

## 4. Integration verification

- [x] 4.1 Run `pnpm typecheck:vue` and verify the Vue application type-checks with the new translation key and state.
- [x] 4.2 Run `pnpm exec vitest run --config vitest.config.ts` and verify the full Vue test suite passes.
