# Design

## Context

The Vue app already has shared session state, route loaders, API services, and Varlet controls. `AdminSettings.vue` covers site settings, rate limits, instance policy, emojis, and OAuth; its legacy counterpart also contains user, media, and tagline sections. Community and content pages contain subsets of the old moderation actions. Account settings save many preferences that feed and discussion components do not consume.

The active migration change defines broad parity requirements under three capability names also used here. These deltas add specific requirements to those same capabilities. Coordinate archival and merge both sets of requirements rather than overwriting either set.

## Goals / Non-Goals

- Preserve existing routes, backend authorization, and legacy behavior for the identified gaps.
- Keep the Vue presentation and existing session and API conventions.
- Do not change backend authorization rules or introduce a new backend API contract.
- Production cutover and removal of the legacy frontend remain in the migration change.

## Decisions

### Extend existing pages with focused components

Add administration sections to the current admin page and reusable action controls to community, feed, discussion, and profile contexts. This keeps role and data context near the existing views. A separate administration application would duplicate session and navigation logic.

### Use backend responses as the authority

Use the typed client operations already used by the legacy frontend, check role and target permissions before showing actions, and refresh affected data after successful mutations. Backend authorization remains decisive. Show request errors and preserve list state on failure. Confirm destructive operations and collect the same reason and options supported by the legacy UI. Disabling controls only on the client would not provide authorization.

### Centralize effective user preferences

Expose reactive effective preferences from the shared account state, with explicit defaults for anonymous users. Apply them at the shared feed, image, comment, vote, and link rendering boundaries. Define precedence for an explicit local listing selection and the saved account default, and reset account-specific state on logout or account change. Scattered per-page reads would make the same preference behave differently between routes.

Keep `low_bandwidth_mode` as an account setting that is saved and displayed, matching the legacy frontend. The legacy frontend does not use this value to change media requests or rendering, so this change does not add that behavior.

### Preserve consent and legal behavior

Load the site warning in the shell and require consent before covered content is displayed, using the legacy consent persistence and secure-cookie behavior. Render legal information from site data using the existing safe Markdown renderer. Reuse existing loading and error patterns rather than inferring missing configuration.

## Risks / Trade-offs

- [Backend methods or fields differ from the installed client] → Compare the installed types and legacy requests with the target backend; record incompatible operations and show errors rather than simulating success.
- [Stale roles or destructive operations affect the wrong target] → Use shared account state, target-specific permissions, confirmation, and refresh after successful mutations; test denied and failed requests.
- [Preferences leak across accounts or hide the wrong content] → Test anonymous, authenticated, switched-account, reload, and local override states.
- [Overlapping migration specs] → Merge the two changes' deltas when syncing or archiving and retain scenarios from both.

## Migration Plan

Ship changes in the existing Vue build without a data migration. Verify on the target backend before cutover. Roll back by redeploying the prior frontend image; persisted settings and moderation actions remain backend data.
