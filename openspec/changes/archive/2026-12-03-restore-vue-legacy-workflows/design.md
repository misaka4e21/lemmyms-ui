# Design

## Context

The Vue discussion uses a paginated comment list and its own post edit form. The shared Markdown editor provides writing and preview only. The legacy frontend has separate moderator edit requests, comment tree loading, draft storage, and composition helpers. Existing specifications describe broad parity; the delta specs add the missing acceptance details.

## Goals / Non-Goals

**Goals:** Preserve legacy behavior through the existing Vue service and component boundaries, including direct links and backend error states.

**Non-Goals:** Change backend authorization, redesign site-wide navigation, complete the migration's full acceptance run, or perform production cutover.

## Decisions

### Post editing

Select the owner or moderator operation from the authenticated user's relationship to the post. Reuse a common form for fields allowed by each operation, initializing values from the loaded post and preserving unchanged values. Compare request types and the legacy form before exposing fields; moderator and owner payloads need not be identical. A single ordinary edit request for both roles would rely on the wrong backend permission path.

### Discussion state

Represent comment view and sort in the route, retaining legacy query compatibility. Load a permalink's target and discussion context using the backend's parent and depth controls. Merge fetched reply branches by comment ID and retain existing expanded state. A flat paginated list alone cannot provide branch-specific loading or the legacy tree view. Confirm behavior for deleted or inaccessible parents and report request failures without discarding loaded comments.

### Markdown editor

Extend the shared editor with optional context keys, upload and emoji capabilities. Use the existing media service and site configuration to respect upload restrictions. Store drafts by composition type and object identity, using the legacy key format where compatible; clear only the submitted draft after successful submission. Keep preview and failure handling available if storage or upload fails. Per-view editors would duplicate behavior and make drafts inconsistent.

### Post creation assistance

Debounce URL and title lookups and ignore stale responses. Use the existing metadata and post listing operations, preserving form contents on failure. Build archive links as in the legacy form. This avoids submitting outdated suggestions after a user changes the input.

### Moderation and home

Load followers with the existing person-list operation and cursor pagination. Reuse search patterns for modlog filter selections and keep filters in the URL. Render action-specific targets and reversal state from the response, including missing targets after purge. Use the legacy eligibility and dismissal behavior for the donation reminder rather than inventing a new schedule.

## Risks / Trade-offs

- [Draft keys can collide across editors] → Include composition type and relevant object ID; check existing legacy keys and isolate concurrent contexts.
- [Comment pages and branch fetches can overlap] → Deduplicate by ID and test sorting, context, and pagination together.
- [Backend field permissions or response shapes differ] → Compare pinned client types and legacy requests, surface backend errors, and record live verification separately.
- [Uploads or metadata lookups fail or finish late] → Preserve input, expose errors, and discard stale lookup results.

## Migration Plan

Implement and verify each workflow in the existing Vue application, then run the affected component tests and type checks. No data migration is required. Roll back by redeploying the prior frontend artifact; locally stored drafts remain separate from server data. Full deployment and cutover checks remain in the migration change.
