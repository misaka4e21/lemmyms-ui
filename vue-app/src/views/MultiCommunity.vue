<template>
  <section
    v-if="multiCommunity"
    class="page-stack"
    aria-labelledby="page-title"
  >
    <header class="entity-header">
      <div>
        <p class="eyebrow">{{ t("multi_communities") }}</p>
        <h1 id="page-title" tabindex="-1">
          {{
            multiCommunity.multi_community_view.multi.title ||
            multiCommunity.multi_community_view.multi.name
          }}
        </h1>
        <p>{{ multiCommunity.multi_community_view.multi.summary }}</p>
        <p v-if="multiCommunity.multi_community_view.multi.deleted">
          {{ t("deleted") }}
        </p>
      </div>
      <div class="header-actions">
        <MultiCommunityFollowButton
          :multi-community="multiCommunity.multi_community_view"
        /><RouterLink v-if="isOwner" :to="`${route.path}/settings`">{{
          t("settings")
        }}</RouterLink>
      </div>
    </header>
    <SpacedVarCard>
      <p>
        {{ t("creator") }}:
        <var-link
          :to="objectPath('person', multiCommunity.multi_community_view.owner)"
          >{{
            multiCommunity.multi_community_view.owner.display_name ||
            multiCommunity.multi_community_view.owner.name
          }}</var-link
        >
      </p>
      <var-space wrap size="mini">
        <var-chip size="small">
          {{
            t("number_of_communities", {
              count: multiCommunity.multi_community_view.multi.communities,
              formattedCount:
                multiCommunity.multi_community_view.multi.communities,
            })
          }}
        </var-chip>
        <var-chip size="small">
          {{
            t("number_of_subscribers", {
              count: multiCommunity.multi_community_view.multi.subscribers,
              formattedCount:
                multiCommunity.multi_community_view.multi.subscribers,
            })
          }}
        </var-chip>
        <var-chip size="small">
          {{
            t("number_of_local_subscribers", {
              count:
                multiCommunity.multi_community_view.multi.subscribers_local,
              formattedCount:
                multiCommunity.multi_community_view.multi.subscribers_local,
            })
          }}
        </var-chip>
      </var-space>
    </SpacedVarCard>
    <SpacedVarCard
      ><h2>{{ t("communities") }}</h2>
      <ul>
        <li
          v-for="community in multiCommunity.communities"
          :key="community.community.id"
        >
          <RouterLink :to="objectPath('community', community.community)">{{
            community.community.title
          }}</RouterLink>
        </li>
      </ul></SpacedVarCard
    >
    <div class="filters">
      <label
        >{{ t("view", { defaultValue: "View" })
        }}<var-select :model-value="mode" @update:model-value="setMode($event)">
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
      ><label
        >{{ t("sort")
        }}<var-select
          :model-value="value('sort', defaultSort)"
          @update:model-value="updateQuery({ sort: $event })"
        >
          <template #selected>{{ t(value("sort", defaultSort)) }}</template>
          <var-option
            v-for="sort in sorts"
            :key="sort"
            :value="sort"
            :label="t(sort, { defaultValue: sort })"
          >
            {{ t(sort, { defaultValue: sort }) }}
          </var-option>
        </var-select></label
      ><TimeRangeFilter
        :model-value="value('time', defaultTime)"
        @update:model-value="updateQuery({ time: $event })"
      /><label class="check"
        ><var-checkbox
          :model-value="value('showHidden', 'false') === 'true'"
          @update:model-value="
            updateQuery({
              showHidden: $event ? 'true' : undefined,
            })
          "
        />{{ t("show_hidden", { defaultValue: "Show hidden" }) }}</label
      >
    </div>
    <CursorPagination
      :previous="data?.posts.prev_page"
      :next="data?.posts.next_page"
      @change="updateCursor"
    >
      <PostFeed
        :posts="posts"
        :mode="mode"
        :empty-text="t('no_posts', { defaultValue: 'No posts found.' })"
      />
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed } from "vue";
import type {
  GetMultiCommunityResponse,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
  PostView,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import MultiCommunityFollowButton from "../components/MultiCommunityFollowButton.vue";
import PostFeed from "../components/PostFeed.vue";
import TimeRangeFilter from "../components/TimeRangeFilter.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { usePostListingMode } from "../composables/usePostListingMode";

type PageData = {
  multiCommunity: GetMultiCommunityResponse;
  posts: PagedResponse<PostView>;
  myUser?: MyUserInfo;
  site?: GetSiteResponse;
};
const { route, data, updateQuery, updateCursor } = useRouteData<PageData>();
const { t } = useLocalization();
const { mode, setMode } = usePostListingMode();
const multiCommunity = computed(() => data.value?.multiCommunity);
const posts = computed(() => data.value?.posts.items ?? []);
const defaultSort = computed(
  () =>
    data.value?.myUser?.local_user_view.local_user.default_post_sort_type ??
    data.value?.site?.site_view.local_site.default_post_sort_type ??
    "new",
);
const defaultTime = computed(
  () =>
    `${data.value?.myUser?.local_user_view.local_user.default_post_time_range_seconds ?? 0}seconds`,
);
const isOwner = computed(
  () =>
    data.value?.myUser?.local_user_view.person.id ===
    multiCommunity.value?.multi_community_view.owner.id,
);
const sorts = [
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
  gap: 1rem;
  align-items: center;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: end;
  padding: 1rem;
  background: var(--color-surface-container, #fff);
  border-radius: 4px;
}
.filters label {
  display: grid;
  gap: 0.35rem;
}
.filters .check {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
}
</style>
