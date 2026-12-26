<template>
  <section v-if="community" class="page-shell" aria-labelledby="page-title">
    <SocialLayout width="feed">
      <div class="community-main page-stack">
        <var-paper
          class="entity-header surface-panel"
          variant="standard"
          :elevation="1"
          :radius="4"
        >
          <div
            v-if="community.community.banner"
            class="entity-banner"
            :style="{
              backgroundImage: 'url(' + community.community.banner + ')',
            }"
          />
          <PageHeader
            :eyebrow="t('community', { defaultValue: 'Community' })"
            :title="community.community.title"
          >
            <template #meta>
              <p class="entity-name">{{ community.community.name }}</p>
            </template>
            <template #actions>
              <div class="header-actions">
                <CommunityFollowButton
                  v-if="!community.community_actions?.received_ban_at"
                  :community="community"
                />
                <var-button
                  v-if="canPost && canView"
                  native-type="button"
                  type="primary"
                  text
                  @click="
                    openPostComposer(router, {
                      communityId: community.community.id,
                    })
                  "
                  >{{ t("create_post") }}</var-button
                >
                <var-menu
                  ref="actionsMenu"
                  trigger="click"
                  placement="bottom-end"
                  :offset-y="8"
                >
                  <var-button native-type="button">{{
                    t("more", { defaultValue: "More" })
                  }}</var-button>
                  <template #menu>
                    <section
                      class="community-actions-menu"
                      :aria-label="
                        t('community', { defaultValue: 'Community' })
                      "
                    >
                      <div class="community-action-links">
                        <var-link
                          :to="{
                            path: '/modlog',
                            query: { communityId: community.community.id },
                          }"
                          @click="actionsMenu?.close()"
                          >{{ t("modlog") }}</var-link
                        >
                        <RouterLink
                          v-if="community.can_mod"
                          :to="`${route.path}/settings`"
                          @click="actionsMenu?.close()"
                          >{{ t("settings") }}</RouterLink
                        >
                        <a
                          v-if="rssUrl"
                          :href="rssUrl"
                          title="RSS"
                          rel="alternate"
                          @click="actionsMenu?.close()"
                          >RSS</a
                        >
                      </div>
                      <CommunityActions
                        :community="community"
                        :local-site-id="data?.site?.site_view.local_site.id"
                        @updated="updatedCommunity = $event"
                      />
                    </section>
                  </template>
                </var-menu>
              </div>
            </template>
          </PageHeader>
        </var-paper>
        <p v-if="community.community_actions?.received_ban_at" role="alert">
          {{ t("banned_from_community_blurb").replace(/<\/?\d+>/g, "") }}
        </p>
        <p
          v-if="canView && community.community.posting_restricted_to_mods"
          class="policy-warning"
          role="alert"
        >
          {{ t("community_locked_message").replace(/<\/?\d+>/g, "") }}
        </p>
        <p
          v-if="canView && !data?.myUser"
          class="community-guest-note"
          role="status"
        >
          {{
            t("community_not_logged_in_alert", {
              community: community.community.name,
              instance: communityHost,
              defaultValue:
                "You are not signed in. Sign in to follow, post, or join the discussion.",
            }).replace(/<\/?\d+>/g, "")
          }}
        </p>
        <form v-if="canView" @submit.prevent="searchCommunity">
          <FilterPanel>
            <var-input
              v-model="communitySearch"
              :hint="false"
              :aria-label="t('search')"
              :placeholder="t('search')"
            />
            <var-button
              native-type="submit"
              :disabled="!communitySearch.trim()"
              >{{ t("search") }}</var-button
            >
          </FilterPanel>
        </form>
        <SpacedVarCard v-if="!canView" class="private-community-message">
          <h2>{{ t("community_visibility_private") }}</h2>
          <p>{{ t("cant_view_private_community_message") }}</p>
        </SpacedVarCard>
        <template v-if="canView">
          <FilterPanel>
            <label
              >{{ t("type", { defaultValue: "Content" })
              }}<var-select
                :hint="false"
                :model-value="value('postOrCommentType', 'post')"
                @update:model-value="
                  updateQuery({
                    postOrCommentType: $event,
                  })
                "
              >
                <template #selected>{{
                  t(
                    value("postOrCommentType", "post") === "post"
                      ? "posts"
                      : "comments",
                  )
                }}</template>
                <var-option value="post" :label="t('posts')">{{
                  t("posts")
                }}</var-option>
                <var-option value="comment" :label="t('comments')">{{
                  t("comments")
                }}</var-option>
              </var-select></label
            >
            <label v-if="isPostFeed"
              >{{ t("view", { defaultValue: "View" })
              }}<var-select
                :model-value="mode"
                :hint="false"
                @update:model-value="setMode($event)"
              >
                <template #selected>{{ t(mode) }}</template>
                <var-option value="list" :label="t('list')">{{
                  t("list")
                }}</var-option>
                <var-option value="card" :label="t('card')">{{
                  t("card")
                }}</var-option>
                <var-option value="small_card" :label="t('small_card')">{{
                  t("small_card")
                }}</var-option>
              </var-select></label
            >
            <label
              >{{ t("sort")
              }}<var-select
                :hint="false"
                :model-value="value('sort', defaultSort)"
                @update:model-value="updateQuery({ sort: $event })"
              >
                <template #selected>{{
                  t(value("sort", defaultSort))
                }}</template>
                <var-option
                  v-for="sort in sorts"
                  :key="sort"
                  :value="sort"
                  :label="t(sort, { defaultValue: sort })"
                >
                  {{ t(sort, { defaultValue: sort }) }}
                </var-option>
              </var-select></label
            >
            <label v-if="isPostFeed && community.tags?.length">
              {{ t("tags") }}
              <var-select
                :hint="false"
                :model-value="value('tagId', '0')"
                @update:model-value="
                  updateQuery({
                    tagId: $event === '0' ? undefined : String($event),
                  })
                "
              >
                <template #selected>{{ selectedTagLabel }}</template>
                <var-option value="0" :label="t('all')">{{
                  t("all")
                }}</var-option>
                <var-option
                  v-for="tag in community.tags"
                  :key="tag.id"
                  :value="String(tag.id)"
                  :label="tag.display_name || tag.name"
                >
                  {{ tag.display_name || tag.name }}
                </var-option>
              </var-select>
            </label>
            <TimeRangeFilter
              :model-value="value('time', defaultTime)"
              @update:model-value="updateQuery({ time: $event })"
            />
            <label class="check-filter"
              ><var-checkbox
                :model-value="value('showHidden', 'false') === 'true'"
                @update:model-value="
                  updateQuery({
                    showHidden: $event ? 'true' : undefined,
                  })
                "
              />{{ t("show_hidden", { defaultValue: "Show hidden" }) }}</label
            >
            <label class="check-filter"
              ><var-checkbox
                :model-value="value('showRead', defaultShowRead) !== 'false'"
                @update:model-value="
                  updateQuery({
                    showRead: $event ? 'true' : 'false',
                  })
                "
              />{{ t("show_read", { defaultValue: "Show read" }) }}</label
            >
            <label class="check-filter"
              ><var-checkbox
                :model-value="
                  value('hidePostsWithMedia', defaultHideMedia) === 'true'
                "
                @update:model-value="
                  updateQuery({
                    hidePostsWithMedia: $event ? 'true' : 'false',
                  })
                "
              />{{
                t("hide_posts_with_media", {
                  defaultValue: "Hide posts with media",
                })
              }}</label
            >
          </FilterPanel>
          <CursorPagination
            :previous="page?.prev_page"
            :next="page?.next_page"
            :loading="navigationPending"
            :error="cursorError"
            @change="updateCursor"
            @retry="retryCursor"
          >
            <PostFeed
              v-if="isPostFeed"
              :posts="posts"
              :mode="mode"
              :empty-text="t('no_posts', { defaultValue: 'No posts found.' })"
            />
            <CommentFeed
              v-else
              :comments="comments"
              :empty-text="
                t('no_comments', { defaultValue: 'No comments found.' })
              "
            />
          </CursorPagination>
        </template>
      </div>
      <template #rail>
        <ContextRail :label="t('about', { defaultValue: 'About' })">
          <SpacedVarCard
            v-if="community.community.summary || community.community.sidebar"
          >
            <template #title>{{
              t("about", { defaultValue: "About" })
            }}</template>
            <p v-if="community.community.summary">
              {{ community.community.summary }}
            </p>
            <MarkdownContent
              v-if="community.community.sidebar"
              :source="community.community.sidebar"
            />
          </SpacedVarCard>
          <SpacedVarCard>
            <template #title>{{
              t("statistics", { defaultValue: "Statistics" })
            }}</template>
            <p class="rail-meta">
              <strong>{{ community.community.subscribers }}</strong>
              {{ t("subscribers", { defaultValue: "subscribers" }) }}
            </p>
            <p class="rail-meta">
              <strong>{{ community.community.posts }}</strong>
              {{ t("posts") }}
            </p>
          </SpacedVarCard>
          <SpacedVarCard>
            <template #title>{{
              t("community_policy", { defaultValue: "Community policy" })
            }}</template>
            <dl class="policy-summary">
              <div>
                <dt>{{ t("community_access_policy") }}</dt>
                <dd>
                  {{ t("community_visibility_" + policy.access_policy) }}
                </dd>
              </div>
              <div>
                <dt>{{ t("community_join_policy") }}</dt>
                <dd>{{ t("community_join_" + policy.join_policy) }}</dd>
              </div>
              <div>
                <dt>{{ t("community_require_login") }}</dt>
                <dd>{{ t(policy.require_login ? "yes" : "no") }}</dd>
              </div>
              <div>
                <dt>{{ t("community_allow_federation") }}</dt>
                <dd>{{ t(policy.federated ? "yes" : "no") }}</dd>
              </div>
            </dl>
            <p class="policy-description">
              {{ t("community_visibility_" + policy.access_policy + "_desc") }}
            </p>
            <p class="policy-description">
              {{ t("community_join_" + policy.join_policy + "_desc") }}
            </p>
            <p
              v-if="policy.hide_from_aggregate_feeds"
              class="policy-description"
            >
              {{ t("community_hidden_from_feeds_note") }}
            </p>
            <p
              v-if="policy.access_policy === 'private'"
              class="policy-warning"
              role="status"
            >
              {{ t("private_community_sidebar_warning") }}
            </p>
            <p
              v-for="warning in policyWarnings"
              :key="warning"
              class="policy-warning"
              role="alert"
            >
              {{ t(warning) }}
            </p>
          </SpacedVarCard>
          <SpacedVarCard v-if="data?.community.moderators?.length">
            <template #title>{{ t("moderators") }}</template>
            <ul class="rail-link-list">
              <li
                v-for="mod in data.community.moderators"
                :key="mod.moderator.id"
              >
                <RouterLink :to="objectPath('person', mod.moderator)">{{
                  mod.moderator.display_name || mod.moderator.name
                }}</RouterLink>
              </li>
            </ul>
          </SpacedVarCard>
        </ContextRail>
      </template>
    </SocialLayout>
  </section>
  <SpacedVarCard v-else
    ><h1>
      {{ t("community_not_found", { defaultValue: "Community not found" }) }}
    </h1></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type {
  CommentView,
  CommunityView,
  GetCommunityResponse,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
  PostSortType,
  PostView,
} from "lemmy-js-client";
import { RouterLink, useRouter } from "vue-router";
import { objectPath } from "../services/objectPath";
import { openPostComposer } from "../services/postComposer";
import { communityFeedUrl } from "../services/feeds";
import CursorPagination from "../components/CursorPagination.vue";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import CommunityActions from "../components/CommunityActions.vue";
import CommentFeed from "../components/CommentFeed.vue";
import ContextRail from "../components/layout/ContextRail.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SocialLayout from "../components/layout/SocialLayout.vue";
import PostFeed from "../components/PostFeed.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { usePostListingMode } from "../composables/usePostListingMode";
import MarkdownContent from "../components/MarkdownContent.vue";
import TimeRangeFilter from "../components/TimeRangeFilter.vue";
import {
  communityPolicy,
  communityPolicyWarnings,
} from "../services/communityPolicy";

type CommunityPageData = {
  community: GetCommunityResponse;
  site?: GetSiteResponse;
  myUser?: MyUserInfo;
  posts?: PagedResponse<PostView>;
  comments?: PagedResponse<CommentView>;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<CommunityPageData>();
const router = useRouter();
const actionsMenu = ref<{ close: () => void }>();
const communitySearch = ref("");
const { t } = useLocalization();
const { mode, setMode } = usePostListingMode();
const updatedCommunity = ref<CommunityView>();
watch(
  () => data.value?.community.community_view,
  () => {
    updatedCommunity.value = undefined;
  },
);
const community = computed<CommunityView | undefined>(
  () => updatedCommunity.value ?? data.value?.community.community_view,
);
const policy = computed(() => communityPolicy(community.value?.community));
const policyWarnings = computed(() => communityPolicyWarnings(policy.value));
const canView = computed(() => {
  const view = community.value;
  if (!view) return false;
  return (
    policy.value.access_policy !== "private" ||
    view.community_actions?.follow_state === "accepted" ||
    view.can_mod === true
  );
});
const canPost = computed(() => {
  const view = community.value;
  const user = data.value?.myUser;
  return Boolean(
    view &&
    user &&
    !user.local_user_view.banned &&
    !view.community_actions?.received_ban_at &&
    !view.community.deleted &&
    !view.community.removed &&
    (!view.community.posting_restricted_to_mods ||
      view.can_mod ||
      user.local_user_view.local_user.admin),
  );
});
function searchCommunity() {
  const q = communitySearch.value.trim();
  if (q && community.value)
    void router.push({
      path: "/search",
      query: { q, communityId: community.value.community.id },
    });
}
const posts = computed(() => data.value?.posts?.items ?? []);
const comments = computed(() => data.value?.comments?.items ?? []);
const page = computed(() => data.value?.posts ?? data.value?.comments);
const isPostFeed = computed(() => route.query.postOrCommentType !== "comment");
const selectedTagLabel = computed(() => {
  const tag = community.value?.tags?.find(
    item => String(item.id) === route.query.tagId,
  );
  return tag ? tag.display_name || tag.name : t("all");
});
const localUser = computed(
  () => data.value?.myUser?.local_user_view.local_user,
);
const defaultSort = computed(
  () =>
    localUser.value?.default_post_sort_type ??
    data.value?.site?.site_view.local_site.default_post_sort_type ??
    "new",
);
const defaultTime = computed(
  () => `${localUser.value?.default_post_time_range_seconds ?? 0}seconds`,
);
const defaultShowRead = computed(() =>
  (localUser.value?.show_read_posts ?? true) ? "true" : "false",
);
const defaultHideMedia = computed(() =>
  (localUser.value?.hide_posts_with_media ?? false) ? "true" : "false",
);
const rssUrl = computed(() => {
  const view = community.value;
  if (!view || !canView.value || !isPostFeed.value) return undefined;
  return communityFeedUrl(view.community, value("sort", defaultSort.value));
});
const communityHost = computed(() => {
  const apId = community.value?.community.ap_id;
  if (!apId) return "";
  try {
    return new URL(apId).host;
  } catch {
    return "";
  }
});
const sorts: PostSortType[] = [
  "active",
  "hot",
  "new",
  "old",
  "top",
  "most_comments",
  "new_comments",
  "controversial",
  "scaled",
];
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
</script>

<style scoped>
.entity-header {
  padding: var(--space-5);
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--color-primary) 9%, var(--surface-panel)),
    var(--surface-panel) 75%
  );
}
.entity-banner {
  height: clamp(120px, 20vw, 200px);
  margin: calc(var(--space-5) * -1) calc(var(--space-5) * -1) var(--space-5);
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  background-position: center;
  background-size: cover;
}
.entity-name {
  margin: 0;
  color: var(--text-secondary);
}
.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  max-width: 100%;
}
.community-actions-menu {
  width: min(22rem, calc(100vw - 2rem));
  max-height: min(70vh, 36rem);
  overflow-y: auto;
  padding: var(--space-4);
}
.community-action-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
.community-actions-menu :deep(.community-actions) {
  align-items: stretch;
  flex-direction: column;
}
.community-moderators {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.community-moderators h2 {
  flex-basis: 100%;
  margin-bottom: 0;
}
.community-description {
  --card-padding: var(--space-4);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.community-description :deep(p:first-child) {
  margin-top: 0;
}
.community-stats {
  display: flex;
  gap: var(--space-3);
}
.community-stats :deep(.var-card) {
  min-width: 8rem;
  --card-padding: var(--space-3);
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.community-stats :deep(.var-card__content) {
  display: grid;
  gap: var(--space-1);
}
.policy-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--space-2) var(--space-4);
  margin: 0;
}
.policy-summary div {
  display: grid;
  gap: var(--space-1);
}
.policy-summary dt {
  color: var(--text-secondary);
  font-size: var(--font-size-overline);
  line-height: var(--line-height-overline);
  text-transform: uppercase;
}
.policy-summary dd {
  margin: 0;
}
.policy-description,
.policy-warning {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  line-height: var(--line-height-body-2);
}
.policy-warning {
  color: var(--color-danger);
}
.community-guest-note {
  margin: 0;
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
}
.private-community-message {
  --card-padding: var(--space-4);
}
.filter-panel__content label {
  display: grid;
  gap: var(--space-2);
}
.filter-panel__content .check-filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
}
.community-main {
  min-width: 0;
}
.rail-meta {
  margin: var(--space-1) 0 0;
  color: var(--text-secondary);
}
.rail-link-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding-inline-start: 1.25rem;
}
</style>
