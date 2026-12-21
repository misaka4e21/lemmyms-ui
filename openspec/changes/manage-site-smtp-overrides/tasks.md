# Tasks

## 1. Service contract

- [ ] 1.1 Add the site SMTP update request type and `updateInstallationSiteEmail` service function for `PUT /api/v4/installation/sites/{id}/email`. Verify service tests cover path, partial bodies, `null` clears, deployment authorization, `credentials: "omit"`, and backend error parsing.

## 2. Site detail controls

- [ ] 2.1 Add site SMTP connection set and clear controls to `InstallationSitesPanel.vue`, with a password input, confirmed-state refresh, pending lock, and draft reset on site selection or removal. Verify panel tests cover set, clear to `null`, response refresh, failure retention, disabled pending controls, and absence of the connection value from rendered status text or storage.
- [ ] 2.2 Add sender edit and clear controls to `InstallationSitesPanel.vue`, prefilling the confirmed site sender and showing an inheritance hint when no site sender exists. Verify panel tests cover changed-sender submission, clear to `null`, sender-only requests, inheritance display, and reset when switching sites.
- [ ] 2.3 Update `docs/installation-admin-panel.md` to describe the site SMTP controls, inheritance behavior, and credential handling. Verify the documented controls and endpoint match the panel implementation and tests.

## 3. Integration checks

- [ ] 3.1 Run `pnpm test:vue` and verify the installation service and Sites panel tests pass.
- [ ] 3.2 Run `pnpm typecheck:vue` and `pnpm eslint --report-unused-disable-directives vue-app/src/services/installationAdmin.ts vue-app/src/services/installationAdmin.test.ts vue-app/src/components/installation/InstallationSitesPanel.vue vue-app/src/components/installation/InstallationSitesPanel.test.ts`, then verify there are no type or lint errors.
- [ ] 3.3 With the matching backend route deployed, exercise `/installation?tab=sites` by setting and clearing a disposable site's connection and sender. Verify the page sends only installation API requests, never displays or stores the connection string, and refreshes the detail and list.
