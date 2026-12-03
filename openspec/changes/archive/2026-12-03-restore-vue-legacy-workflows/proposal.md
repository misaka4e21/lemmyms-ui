# Proposal

## Why

The Vue frontend has routes for the legacy workflows, but several controls and behaviors are missing or incomplete. Users cannot rely on it for the same editing, discussion, and moderation tasks as the Inferno frontend.

## What Changes

- Restore moderator post editing and the legacy fields available when editing a post.
- Restore comment view modes, loading replies for a selected comment, comment language selection, and contextual comment permalinks.
- Restore Markdown drafts, emoji selection, and inline media upload, including paste, in supported editors.
- Add link metadata, related-post suggestions, and archive links to post composition.
- Restore community follower lists, modlog filters and action details, and the home donation reminder.
- Verify the affected workflows against the legacy UI and record backend-dependent acceptance results.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `community-content-ui`: Specify the missing post, comment, and composition workflows.
- `account-experience-ui`: Specify draft recovery and the donation reminder.
- `moderation-administration-ui`: Specify follower lists and detailed, filterable moderation logs.

## Impact

The work affects Vue post and comment views, shared Markdown editing, community settings, modlog, and the home feed. It uses existing Lemmy API operations and browser storage; backend behavior and production cutover remain outside this change. The in-progress `migrate-to-vue3-vite-varlet` change retains ownership of full parity verification and deployment.
