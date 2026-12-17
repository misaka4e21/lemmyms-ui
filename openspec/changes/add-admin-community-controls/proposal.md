# Proposal

## Why

Site administrators need one place to see every community owned by their site and to review site-local bans for communities from other sites. The backend now exposes `GET /api/v4/admin/communities` and `POST /api/v4/admin/communities/ban`, but the Vue client and admin page still depend on the public community directory, which hides directory-hidden, private, removed, and deleted communities and excludes banned ones.

## What Changes

- Add a Communities tab to `/admin` with Local and Banned scopes. Search and cursor pagination use the backend endpoints.
- List every community owned by the current site in the Local scope, including hidden, private, removed, deleted, and unfollowed communities. Show visibility and lifecycle labels and link local entries to their community or settings pages.
- Show communities banned on the current site in the Banned scope with a reason-backed unban action. Keep the ban review entry usable when the community page itself is unavailable.
- Add a site-administrator ban control to non-owned community pages so administrators can ban a visible remote or other-site community with a reason. Local communities do not offer this action.
- Refresh the moderation log filter and action label for `admin_ban_community`, and add localized strings for the new controls and errors.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `moderation-administration-ui`: add the administrator community listing, site-local ban and unban workflows, the community page ban entry, and moderation log coverage for community bans.

## Impact

The Vue frontend gains a new administrator community service, an admin Communities panel, and a ban control in the community action menu. Tests cover list scopes, search and pagination, permission and error states, ban and unban payloads, post-ban navigation, and modlog labels. Documentation for Vue admin workflows is updated.

The change depends on backend support already present in LemmyMultisite: the administrator community routes, `AdminCommunityView`, `AdminCommunityScope`, `community_ban`, and `ModlogKind::AdminBanCommunity`. The frontend will add local service types and a moderation log filter extension because the pinned `lemmy-js-client` bindings predate these additions.
