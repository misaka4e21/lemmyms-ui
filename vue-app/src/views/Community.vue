<template>
  <section v-if="community" class="page-stack" aria-labelledby="page-title">
    <header class="entity-header">
      <div>
        <p class="eyebrow">
          {{ t("community", { defaultValue: "Community" }) }}
        </p>
        <h1 id="page-title" tabindex="-1">{{ community.community.title }}</h1>
        <p>{{ community.community.name }}</p>
      </div>
      <div class="header-actions">
        <CommunityFollowButton :community="community" />
        <CommunityActions :community="community" />
        <RouterLink v-if="community.can_mod" :to="`${route.path}/settings`">{{
          t("settings")
        }}</RouterLink>
      </div>
    </header>
    <SpacedVarCard
      v-if="community.community.summary || community.community.sidebar"
      class="community-description"
    >
      <p v-if="community.community.summary">
        {{ community.community.summary }}
      </p>
      <MarkdownContent
        v-if="community.community.sidebar"
        :source="community.community.sidebar"
      />
    </SpacedVarCard>
    <div class="community-stats">
      <SpacedVarCard
        ><strong>{{ community.community.subscribers }}</strong
        ><span>{{
          t("subscribers", { defaultValue: "subscribers" })
        }}</span></SpacedVarCard
      >
      <SpacedVarCard
        ><strong>{{ community.community.posts }}</strong
        ><span>{{ t("posts") }}</span></SpacedVarCard
      >
    </div>
    <div class="filters">
      <label
        >{{ t("type", { defaultValue: "Content" })
        }}<var-select
          :model-value="value('postOrCommentType', 'post')"
          @update:model-value="
            updateQuery({
              postOrCommentType: $event,
            })
          "
        >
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
        }}<var-select :model-value="mode" @update:model-value="setMode($event)">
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
          :model-value="value('sort', 'new')"
          @update:model-value="updateQuery({ sort: $event })"
        >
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
      <label
        >{{ t("time_range", { defaultValue: "Time range" })
        }}<var-select
          :model-value="value('time', '0days')"
          @update:model-value="updateQuery({ time: $event })"
        >
          <var-option
            v-for="time in times"
            :key="time"
            :value="time"
            :label="t(time, { defaultValue: time })"
          >
            {{ t(time, { defaultValue: time }) }}
          </var-option>
        </var-select></label
      >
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
          :model-value="value('showRead', 'true') !== 'false'"
          @update:model-value="
            updateQuery({
              showRead: $event ? 'true' : 'false',
            })
          "
        />{{ t("show_read", { defaultValue: "Show read" }) }}</label
      >
      <label class="check-filter"
        ><var-checkbox
          :model-value="value('hidePostsWithMedia', 'false') === 'true'"
          @update:model-value="
            updateQuery({
              hidePostsWithMedia: $event ? 'true' : 'false',
            })
          "
        />{{
          t("hide_posts_with_media", { defaultValue: "Hide posts with media" })
        }}</label
      >
    </div>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="updateCursor"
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
        :empty-text="t('no_comments', { defaultValue: 'No comments found.' })"
      />
    </CursorPagination>
  </section>
  <SpacedVarCard v-else
    ><h1>
      {{ t("community_not_found", { defaultValue: "Community not found" }) }}
    </h1></SpacedVarCard
  >
</template>

<script setup lang="ts">
import { computed } from "vue";
import type {
  CommentView,
  CommunityView,
  GetCommunityResponse,
  PagedResponse,
  PostSortType,
  PostView,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import CommunityActions from "../components/CommunityActions.vue";
import CommentFeed from "../components/CommentFeed.vue";
import PostFeed from "../components/PostFeed.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { usePostListingMode } from "../composables/usePostListingMode";
import MarkdownContent from "../components/MarkdownContent.vue";

type CommunityPageData = {
  community: GetCommunityResponse;
  posts?: PagedResponse<PostView>;
  comments?: PagedResponse<CommentView>;
};
const { route, data, updateQuery, updateCursor } =
  useRouteData<CommunityPageData>();
const { t } = useLocalization();
const { mode, setMode } = usePostListingMode();
const community = computed<CommunityView | undefined>(
  () => data.value?.community.community_view,
);
const posts = computed(() => data.value?.posts?.items ?? []);
const comments = computed(() => data.value?.comments?.items ?? []);
const page = computed(() => data.value?.posts ?? data.value?.comments);
const isPostFeed = computed(() => route.query.postOrCommentType !== "comment");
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
const times = [
  "0days",
  "1hours",
  "6hours",
  "12hours",
  "1days",
  "1weeks",
  "1months",
  "3months",
  "6months",
  "1years",
];

function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
</script>

<style scoped>
.page-stack {
  display: grid;
  gap: 1.25rem;
  max-width: 86rem;
  margin: 0 auto;
}
.entity-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
h1 {
  margin: 0.25rem 0;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.community-description {
  --card-padding: 1rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.community-description :deep(p:first-child) {
  margin-top: 0;
}
.community-stats {
  display: flex;
  gap: 0.75rem;
}
.community-stats :deep(.var-card) {
  min-width: 8rem;
  --card-padding: 0.75rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.community-stats :deep(.var-card__content) {
  display: grid;
  gap: 0.25rem;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 1rem;
  padding: 1rem;
  background: var(--color-surface-container, #fff);
  border-radius: 4px;
}
.filters label {
  display: grid;
  gap: 0.35rem;
}
.filters .check-filter {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
}
</style>
