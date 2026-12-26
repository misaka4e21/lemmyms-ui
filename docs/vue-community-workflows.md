# Vue community and content workflows

The Vue pages retain the content routes from the route/action inventory in
`vue3-migration-inventory.md`. Feed and discovery behavior is covered by the
home, community, multi-community, instance, and search views. Post details and
comment permalinks use the discussion route, which loads the enclosing post and
scrolls the requested comment into view.

## Content interactions

| Workflow              | Vue behavior                                                                                                                                                                                                                   | Acceptance coverage                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Create a post         | Select a community, enter a title, URL and Markdown body, choose language/tags, set adult-content or scheduled-publication options, and optionally upload an image or video                                                    | `PostForm.test.ts` checks the submitted Lemmy request; `media.test.ts` checks upload success and API error handling |
| Cross-post            | Open the create form from a discussion; the source post title, URL, body, thumbnail, language, and adult-content state are copied for review                                                                                   | Route-loader test checks cross-post source loading                                                                  |
| View media            | Show post links, thumbnails, direct audio/video, and sandboxed embedded video, with an adult-content reveal control; retain saved volume and mute settings; image and video selection uses the Varlet uploader                 | `PostDiscussion.test.ts` checks media preferences; `media.test.ts` checks upload and media link handling            |
| Discuss               | Render nested comments in depth order, allow collapse/expand, sort via the URL, reply, edit or delete owned comments, and open a comment permalink                                                                             | `PostDiscussion.test.ts` checks nesting, permalink workflow, reply, edit and delete                                 |
| Interact              | Vote, save, hide, report, and cross-post posts; vote, save, report, reply to, edit, or delete comments                                                                                                                         | `PostDiscussion.test.ts` checks the available requests and report reasons                                           |
| Moderate from content | Show lock, remove/restore, feature, distinguish, author warning, and community-ban controls only when the backend marks the corresponding view `can_mod`; show site-wide featuring and author bans only to site administrators | `PostDiscussion.test.ts` checks permissioned actions and request payloads                                           |

All mutation actions display backend errors in an alert region and disable
their controls while a request is pending. Successful content actions reload
the current discussion from its route loader so the displayed state comes from
the backend. Delete actions retain a confirmation prompt.

## Restored moderation and feed actions

Community settings include role-gated moderator appointment, removal, leaving
the team, ownership transfer, and community tag management. Community pages
provide authenticated community reports and administrator purge confirmation
for communities owned by the current site. A site administrator viewing a
visible community not owned by the current site also sees a reason-backed Ban
community action. A successful ban opens the administrator Communities tab in
the Banned scope, where the community can be reviewed and unbanned. Owned
communities hide the ban action and keep the purge action. The moderation log
offers an `admin_ban_community` action filter and localized ban label.
Profile and discussion views expose the authorized user, post, and comment
purge actions, moderator post editing, user notes, and administrator membership
controls. Community and post pages include their notification controls.

Feeds expose individual and bulk mark-as-read, vote and save actions, hide and
report controls, person/community blocking, and applicable moderator controls
for locking, removing, featuring, and distinguishing items. Vote details are
available to administrators with pagination. Each action reports request
failures and refreshes or updates state only after a successful response.
`vue-parity-backend-verification.md` records the related legacy and client
operation comparison and the limits of live backend verification.

Paginated feeds and administration lists append pages when infinite scrolling
is enabled. Manual page controls disable while a request is pending. If loading
a later page fails, the current rows stay visible and an inline retry loads the
same page again. Returning from a detail view with browser back restores the
previously loaded feed pages and the prior scroll position for that history
entry.

## Verification

Run the focused content checks with:

```sh
pnpm exec vitest run --config vitest.config.ts vue-app/src/views/PostDiscussion.test.ts vue-app/src/views/PostForm.test.ts vue-app/src/services/media.test.ts vue-app/src/components/CommunityActions.test.ts vue-app/src/views/Community.test.ts vue-app/src/views/Modlog.test.ts
pnpm exec vue-tsc --noEmit -p vue-app/tsconfig.json
```

The broader route, feature and backend acceptance cases remain listed in
`vue3-migration-inventory.md`; deployment-only checks must be exercised through
the LemmyMultisite proxy before production cutover.
