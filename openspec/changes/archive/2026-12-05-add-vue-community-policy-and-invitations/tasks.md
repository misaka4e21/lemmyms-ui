# Tasks

## 1. Policy foundation

- [x] 1.1 Add vue-app/src/services/communityPolicy.ts with the local policy types, create defaults, communityPolicy(community) and validation for private access with open joining. Verify a new communityPolicy.test.ts covers the defaults, valid combinations and private with open rejection.
- [x] 1.2 Add the policy request cast type and a shared policy warning helper for federation with required login. Verify the helper test covers the warning condition.

## 2. Community policy forms

- [x] 2.1 Replace the visibility select in CommunityForm.vue with access, join and policy toggle controls, initialize defaults from the site federation setting, and submit the complete policy object. Verify CommunityForm.test.ts asserts the create request body and the absence of visibility in that request.
- [x] 2.2 Apply the same policy controls to CommunitySettings.vue, initialize them from the loaded community, and save policy instead of visibility. Verify CommunitySettings.test.ts covers a community whose legacy visibility is private because the policy has no legacy preset.
- [x] 2.3 Enforce the private and open rule in both forms and show the private community warning from access policy. Verify tests cover selecting private while joining is open and the warning state.
- [x] 2.4 Show the federation and required login warning in both forms. Verify tests cover the warning when both settings are on and its absence when either is off.

## 3. Community display and joining

- [x] 3.1 Update Community.vue canView and labels to use the policy fields. Verify Community.test.ts covers a public community that requires approval and a private community without an accepted follow.
- [x] 3.2 Render the policy summary for access, join, login, federation, directory and feed hiding in the community view. Verify the view test covers a public community with aggregate feed hiding and a private community.
- [x] 3.3 Update CommunityFollowButton.vue so closed joining is disabled for nonmembers, approval shows pending, and accepted members can leave. Verify the component tests cover the three states.

## 4. Invitation services and unread state

- [x] 4.1 Add vue-app/src/services/communityInvitations.ts with local invitation types, inviteCommunityMember, listCommunityInvitations, respondCommunityInvitation and resolvePersonByUsername. Verify service tests cover request bodies, success responses and API errors.
- [x] 4.2 Add vue-app/src/services/unread.ts with reactive notification and community invitation counts, refresh and clear functions. Verify tests cover count mapping, keeping previous values on failure and clearing on logout.
- [x] 4.3 Update App.vue to use the shared unread state and show an invitation badge for authenticated users. Verify the shell test covers a positive count, a zero count and a signed-out state.

## 5. Invitation UI

- [x] 5.1 Add CommunityInvitations.vue and loadCommunityInvitations in routeLoaders.ts. Verify the loader test covers pending invitations, an empty list, a failed issuer lookup and a failed community lookup.
- [x] 5.2 Add accept and decline actions to CommunityInvitations.vue, reload the list after a response and refresh the unread count. Verify the page test covers success, failure and the retained row on failure.
- [x] 5.3 Add CommunityInviteForm.vue and place it in CommunitySettings.vue for moderators and administrators of a local community. Verify tests cover username resolution, direct addition, remote invitation and backend rejection.
- [x] 5.4 Add the /community_invitations route with authentication and an account navigation link. Verify the router test and shell navigation test cover the route and link.
- [x] 5.5 Document the new route, policy service and invitation service in docs/vue3-application.md. Verify the documented route and service paths match the source.

## 6. Account invitation preference

- [x] 6.1 Add the community invitation preference select to AccountSettings.vue, load the current value with invitation_only as the default, and include it in the save request. Verify AccountSettings.test.ts covers the default, persisted value and save body.

## 7. Translations

- [x] 7.1 Add local-translations.json and merge it in generate_translations.js for every catalog and for the base language used to generate i18next types. Verify pnpm translations:generate produces the new keys in the generated catalogs.
- [x] 7.2 Add English, Simplified Chinese and Traditional Chinese strings for policy controls, warnings, invitation preferences, invite form, invitation page and badge. Verify the generated catalogs and the i18next type file include the keys.

## 8. Integration checks

- [x] 8.1 Audit Vue sources for remaining access decisions or form submissions based on community.visibility. Verify the search results contain no such use apart from display-only uses recorded during the audit.
- [x] 8.2 Run pnpm test:vue and verify the full Vue suite passes.
- [x] 8.3 Run pnpm typecheck:vue and verify the Vue type check passes.
- [x] 8.4 Run pnpm build:vue and verify the production SPA build completes.
