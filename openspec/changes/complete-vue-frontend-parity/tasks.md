# Tasks

## 1. Shared account preferences and consent

- [x] 1.1 Derive reactive effective preferences from shared account and site state, with anonymous defaults and account-switch cleanup; test loading, logout, and account changes.
- [x] 1.2 Apply avatar, media, NSFW, animation, and link-target preferences to shared rendering components; preserve the low-bandwidth setting's legacy persistence-only behavior; test representative feeds, discussion, and reload behavior.
- [x] 1.3 Apply score, vote, bot comment, and listing-mode preferences, including explicit local override precedence; test persisted defaults and overrides.
- [x] 1.4 Restore site-wide content warning consent using the legacy persistence semantics; test acceptance, return visits, and covered-content visibility.

## 2. Site administration

- [x] 2.1 Add paginated, searchable and filterable site user management and administrator membership actions; test administrator, denied, success, and failure states.
- [x] 2.2 Add uploaded media listing and deletion with confirmation and pagination; test refresh, cancellation, and backend failure.
- [x] 2.3 Add tagline listing, creation, editing and deletion; test pagination, validation, and refresh after mutation.

## 3. Community administration

- [x] 3.1 Add moderator appointment, removal, leaving the team, and ownership transfer; test role-dependent controls and updated membership.
- [x] 3.2 Add community tag creation, editing, and deletion; test saved state and backend errors.
- [x] 3.3 Add community reporting and community purge with appropriate confirmation and authorization; test success and denied actions.

## 4. Content and account actions

- [x] 4.1 Add authorized user, post, and comment purge, user notes, administrator membership, and moderator post editing to applicable contexts; test permissions, reasons, cancellation, and failures.
- [x] 4.2 Restore community and post notification settings; test current values, changes, and error handling.
- [x] 4.3 Restore vote details with pagination and permissions; test post and comment cases and backend errors.
- [x] 4.4 Restore individual and bulk mark-as-read actions and fetched-post preference behavior; test updated feed state and request failures.
- [x] 4.5 Restore remaining legacy feed item actions in applicable views; test representative user and moderator actions without leaving the feed.

## 5. Legal information

- [x] 5.1 Replace the legal route placeholder with site legal information rendered as safe Markdown; test direct navigation, empty content, loading, and failures.

## 6. Integration verification

- [x] 6.1 Compare the implemented controls and requests against the listed legacy workflows and target backend; record supported operations and any incompatibilities with reproducible results.
- [x] 6.2 Run relevant Vue tests, type checking, and production build; verify no regressions in existing administration and settings workflows.
- [x] 6.3 Document the restored workflows and backend verification results, and reconcile overlapping delta requirements with the migration change before either is archived.
