# Tasks

## 1. Post editing and composition

- [x] 1.1 Restore owner and moderator post editing with fields supported by each request; test role selection, unchanged fields, success, and authorization errors.
- [x] 1.2 Add URL metadata, related-post suggestions, and archive links to post composition; test suggestions, stale responses, and lookup failures.

## 2. Comments and discussion

- [x] 2.1 Add tree and flat views with legacy-compatible route state; test direct links, switching views, and sorting.
- [x] 2.2 Load permalink context and additional reply branches; test missing parents, overlapping results, pagination, and failed requests.
- [x] 2.3 Add comment language selection for creation and editing; test retained edit values and submitted requests.

## 3. Markdown composition

- [x] 3.1 Add context-specific draft persistence and recovery to supported editors; test isolation, successful submission cleanup, and unavailable storage.
- [x] 3.2 Add standard and custom emoji insertion plus inline file and paste uploads; test cursor insertion, disabled uploads, progress or errors, and text preservation.
- [x] 3.3 Integrate editor capabilities into legacy-supported post, comment, private-message, and other applicable forms; verify context keys and upload permissions for each.

## 4. Community and moderation

- [x] 4.1 Add the community follower list with cursor pagination and permission handling; test page changes, empty results, and errors.
- [x] 4.2 Add moderator, user, and community modlog filters with URL state; test selection, direct URLs, and pagination.
- [x] 4.3 Render modlog targets and reversal details for supported action kinds; test representative actions and missing or purged targets.

## 5. Home reminder

- [x] 5.1 Restore donation reminder eligibility and backend dismissal; test eligible and ineligible accounts, successful dismissal, and errors.

## 6. Integration verification

- [x] 6.1 Run affected Vue tests, type checking, and production build; record results and resolve regressions.
- [x] 6.2 Compare the changed workflows with the legacy UI and record target-backend checks, including authenticated owner and moderator actions; explicitly record any checks blocked by missing credentials or backend availability.
