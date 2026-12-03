# Verification

## Local checks

- Vue tests: `vitest run --config vitest.config.ts` — 37 test files, 126 tests passed.
- Vue type check: `vue-tsc --noEmit -p vue-app/tsconfig.json` — passed.
- Production Vue build: `vite build --config vite.config.ts` — passed.
- Artifact checks: `write-vue-service-worker.mjs` and `verify-vue-artifact.mjs` — passed.

## Legacy behavior comparison

- Post editing follows the legacy form's owner/moderator split: owner edits use `editPost`; moderator metadata edits use `modEditPost`.
- Comment route state uses the legacy `Tree`/`Flat` query values and tree depth limit. Permalink context and branch requests merge by comment ID.
- Markdown editors now keep context-specific drafts, insert standard and site emoji, and upload pasted or selected media only when the site's upload setting allows it.
- Community follower loading uses the legacy `listPersons` operation with community ID and cursor. Modlog filters map to the legacy moderator, other-person, and community request fields.
- Donation eligibility follows the legacy one-year interval and dismissal uses `markDonationDialogShown`.

## Target backend checks

Authenticated owner and moderator edits, backend authorization errors, live reply pagination, media upload, follower pagination, and donation dismissal were not exercised against a target Lemmy backend. The workspace has no configured target backend URL or authenticated test credentials, and the Vue API client uses same-origin requests. These checks remain blocked until a target instance and suitable accounts are available.
