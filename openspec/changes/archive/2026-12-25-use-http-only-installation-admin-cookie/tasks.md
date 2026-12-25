# Tasks

## 1. API and session services

- [x] 1.1 Remove the login JWT type and Authorization header from `vue-app/src/services/installationAdmin.ts`, use same-origin credentials, and verify `vue-app/src/services/installationAdmin.test.ts`.
- [x] 1.2 Remove token storage and hydration from `vue-app/src/services/installationAdminSession.ts`, restore through `/me`, and verify `vue-app/src/services/installationAdminSession.test.ts`.

## 2. Route and view integration

- [x] 2.1 Update router, shell, view, and component tests to use cookie-backed `/me` responses without `sessionStorage` tokens. Verify focused Vitest files and `pnpm typecheck:vue`.
- [x] 2.2 Update `docs/installation-admin-panel.md` to describe the HttpOnly cookie, reload validation, cross-tab session, and no JavaScript token storage.
