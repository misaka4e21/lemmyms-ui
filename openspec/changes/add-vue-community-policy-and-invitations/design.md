# Design

## Context

See proposal.md for motivation. The Vue app is the production SPA built by the root Dockerfile. The pinned lemmy-js-client exposes the community type without the policy fields and has no community invitation methods. The app already has a same-origin fetch helper and a route loader pattern. The current community views read visibility in several places. The app shell loads unread counts directly, so there is no shared counter that the invitation page can refresh.

## Goals / Non-Goals

### Goals

- Keep the policy and invitation contracts in a small Vue service layer.
- Make community forms and views use the independent policy fields.
- Add the invitation workflow without changing the pinned client dependency.
- Keep the new behavior testable with local fixtures.

### Non-Goals

- Supporting older backends or the legacy Inferno frontend.
- Changing the backend API, schema or deployment.
- Adding a general-purpose client SDK patch.

## Decisions

### Local policy contract

Add vue-app/src/services/communityPolicy.ts with CommunityPolicy, CommunityAccessPolicy, CommunityJoinPolicy, CommunityMutationWithPolicy and communityPolicy(community). The helper reads the six fields from a community response and returns a typed policy. For a new community, use explicit defaults: public access, open joining, federation from the site setting, directories visible, no aggregate feed hiding and no login requirement. Existing communities are expected to return the fields, so there is no legacy visibility mapping layer.

I considered extending the pnpm patch for lemmy-js-client. I rejected it because this change needs a few fields and three endpoints, and a local service keeps the cast in one place while the dependency stays pinned. Replace the local types with client types when the package exposes the API.

### Community form flow

CommunityForm.vue and CommunitySettings.vue keep a reactive policy object. On load, communityPolicy fills it. On submit, the request contains policy and no visibility. The client call uses a cast to CreateCommunity with policy or EditCommunity with policy. Selecting private access while joining is open changes the join policy to approval, and the open option is not offered for private access. The federation toggle reflects the site federation setting when creating a community.

The forms show the private community warning when access is private. They show the federation and login warning when both are enabled. The warning text is shared with the community view.

### Community display and follow control

Community.vue uses communityPolicy(community).access_policy for canView and labels. Public and unlisted communities are visible to logged-in nonmembers, which fixes the public community with approval joining. Private communities still require an accepted follow or moderator status. The view shows access, join, login, federation, directory and feed hiding values, with descriptions from the shared policy module.

CommunityFollowButton.vue computes the policy from the community. When the join policy is closed and there is no follow state, the button is disabled and labeled as closed. Accepted members keep the leave action. Approval communities continue to show the pending state returned by the backend.

### Invitation service

Add vue-app/src/services/communityInvitations.ts with local types and three calls through apiFetch.

- inviteCommunityMember posts the community, person and direct-add flag.
- listCommunityInvitations reads the pending list.
- respondCommunityInvitation posts the invitation id and accept flag.

The service also exposes resolvePersonByUsername through lemmyApi.getPersonDetails. The invite form uses it to turn a username into a person id. Direct addition stays a request flag, and the backend decides whether the recipient preference allows it.

I considered adding methods to lemmy-js-client. I rejected it for the same reason as the policy fields.

### Invitation page and name resolution

Add vue-app/src/views/CommunityInvitations.vue and a loadCommunityInvitations route loader. The loader fetches the pending list and resolves each community and issuer with getCommunity and getPersonDetails in parallel. A failed issuer lookup becomes the localized remote moderator fallback. A failed community lookup becomes a short id fallback. The page requires authentication, shows loading, empty and error states, and calls the respond endpoint for accept or decline. After a successful response it reloads the list and refreshes the shared unread counts.

The route path is /community_invitations, matching the backend reference UI. The account navigation group gets a plain link. The top bar gets a compact invitation button with a Varlet badge. The top bar badge keeps the count visible outside the account menu, and the navigation link keeps the page discoverable on mobile.

### Shared unread state

Add vue-app/src/services/unread.ts with a reactive count object and refreshUnreadCounts and clearUnreadCounts. The service calls the existing getUnreadCounts method and reads notification_count and community_invitation_count through a local response type. App.vue uses the service for the notification menu and the invitation badge. On logout it clears the counts. On a failed refresh it keeps the previous values so a transient error does not hide pending work. On first load it refreshes after the current user is resolved.

I considered keeping the count in App.vue and emitting events from the invitation page. I rejected it because the badge and the page are in separate route components, and a shared service is simpler to test.

### Account settings

Extend the settings form type with community_invitation_preference. Load the value from the current user response with a local type extension, defaulting to invitation_only. Add a LocalizedSelect in the preferences tab with the three values. Saving uses the existing saveUserSettings method, and the extra field is included in the request. A backend error uses the existing settings error state.

### Translations

The lemmy-translations submodule does not contain the new policy and invitation keys. Add a local-translations.json overlay and merge it in generate_translations.js for each catalog and for the base language used to generate i18next types. Provide English, Simplified Chinese and Traditional Chinese. Other languages fall back to English through the existing i18next configuration. Leave the existing home-hidden keys in the submodule untouched to avoid unrelated churn.

I considered updating the translations submodule. I rejected it because it is a separate repository and would make this change depend on an external commit. The overlay follows the backend reference patch.

### Tests

Add focused tests for the policy helper, both community forms, the community view access decision, the follow button states, account settings preference persistence, the invitation service and page, the route loader, and the shell badge. Run pnpm test:vue, pnpm typecheck:vue and pnpm build:vue.

## Risks / Trade-offs

- Local policy and invitation types can drift from the backend. Keep them in the two service modules, cover the response shapes with tests, and replace them with client types when the package exposes the API.
- The invitation page resolves names with extra requests. Resolve them in parallel, tolerate per-item failures, and keep the fallback labels usable.
- The top bar badge can crowd small screens. Use a compact icon button and keep the account navigation link for the full label.
- The translation overlay covers three languages. Rely on the existing English fallback and let the translations submodule carry the keys later.
- The policy request cast is not checked by the client types. Centralize the cast in the policy module and test the exact request body in both forms.

## Migration Plan

Deploy the Vue build against the latest LemmyMultisite backend. The backend already returns the policy fields and invitation endpoints, so the frontend needs no data migration. Existing home-hidden communities load as policy combinations and can be edited with the new controls. Rolling back to an older frontend works for communities whose policy maps to a legacy visibility preset. Communities with new combinations need this frontend for edits.
