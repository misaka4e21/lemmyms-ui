# Proposal

## Why

Site administrators can list and inspect local accounts, but the Vue client has no way to review sign-in sessions, revoke a compromised account, reset a lost second factor, or block an abusive address range. The LemmyMultisite backend now exposes these controls, and the site administration page does not use them.

## What Changes

- Add login IP, registration IP, and same-IP filters to the site user list. Reset cursor pagination when any filter changes and show the active IP filter.
- Add a security card to the site user detail view with TOTP state, email verification, registration application state, registration IP, last login IP, retained IP history, and recent non-feed sessions.
- Add administrator actions that revoke every session for a target account and disable its TOTP. Require confirmation and show backend authorization or validation errors.
- Add a same-IP account list on the user detail view with cursor pagination and links to each matching account.
- Add a Security tab to site administration with screened IP rule management and a security action log.
- Let administrators filter screened IP rules by address or CIDR range, create block, allow, and administrator-allow rules, edit a rule, and delete a rule. Show match count and last match time.
- Let administrators read the security action log, filter by target account and action kind, and page through entries. Render actor, target, reason, IP, action, and time as text.
- Add site security settings for the per-account IP history limit and the administrator IP allowlist flag.
- Add the resend-verification-email rate limit to the existing rate limit form.
- Add local request and response types for the newer backend fields, because the pinned `lemmy-js-client` release only exposes part of the security API.
- Add English, Simplified Chinese, and Traditional Chinese translations plus focused Vue tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `moderation-administration-ui`: Add site administrator security reads, session revocation, TOTP reset, IP-based user filtering, screened IP rule management, security audit review, and the related site settings.

## Impact

- `vue-app/src/components/SiteUserManagement.vue`, `vue-app/src/views/AdminUserDetail.vue`, `vue-app/src/views/AdminSettings.vue`, `vue-app/src/components/admin/useAdminSettings.ts`, and `vue-app/src/components/admin/types.ts`.
- New Vue panels for screened IP rules and security logs, plus a shared security service for local types and API calls.
- `vue-app/src/components/admin/AdminRateLimitsPanel.vue` and the rate limit form for the verification email limit.
- `local-translations.json`, generated translation catalogs, and focused tests.
- `docs/vue-admin-workflows.md` and `docs/vue3-application.md` for the new administration surface.
- No backend, database, deployment, or legacy Inferno changes. The change uses the existing same-origin API and tenant-scoped endpoints.
