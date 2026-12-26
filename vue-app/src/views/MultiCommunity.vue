<template>
  <section
    v-if="multiCommunity"
    class="page-shell"
    aria-labelledby="page-title"
  >
    <SocialLayout width="feed">
      <div class="multi-main page-stack">
        <var-paper
          class="entity-header surface-panel"
          variant="standard"
          :elevation="1"
          :radius="4"
        >
          <PageHeader
            :eyebrow="t('multi_communities')"
            :title="
              multiCommunity.multi_community_view.multi.title ||
              multiCommunity.multi_community_view.multi.name
            "
            :intro="
              multiCommunity.multi_community_view.multi.summary || undefined
            "
          >
            <template #meta>
              <p v-if="multiCommunity.multi_community_view.multi.deleted">
                {{ t("deleted") }}
              </p>
            </template>
            <template #actions>
              <div class="header-actions">
                <MultiCommunityFollowButton
                  :multi-community="multiCommunity.multi_community_view"
                /><RouterLink v-if="isOwner" :to="`${route.path}/settings`">{{
                  t("settings")
                }}</RouterLink>
                <a
                  v-if="rssUrl"
                  class="rss-link"
                  :href="rssUrl"
                  title="RSS"
                  rel="alternate"
                  >RSS</a
                >
              </div>
            </template>
          </PageHeader>
        </var-paper>
        <FilterPanel>
          <label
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
          ><label
            >{{ t("sort")
            }}<var-select
              :hint="false"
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
        </FilterPanel>
        <CursorPagination
          :previous="data?.posts.prev_page"
          :next="data?.posts.next_page"
          :loading="navigationPending"
          :error="cursorError"
          @change="updateCursor"
          @retry="retryCursor"
        >
          <PostFeed
            :posts="posts"
            :mode="mode"
            :empty-text="t('no_posts', { defaultValue: 'No posts found.' })"
          />
        </CursorPagination>
      </div>
      <template #rail>
        <ContextRail :label="t('about', { defaultValue: 'About' })">
          <SpacedVarCard>
            <p>
              {{ t("creator") }}:
              <var-link
                :to="
                  objectPath(
                    'person',
                    multiCommunity.multi_community_view.owner,
                  )
                "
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
                    count:
                      multiCommunity.multi_community_view.multi.communities,
                    formattedCount:
                      multiCommunity.multi_community_view.multi.communities,
                  })
                }}
              </var-chip>
              <var-chip size="small">
                {{
                  t("number_of_subscribers", {
                    count:
                      multiCommunity.multi_community_view.multi.subscribers,
                    formattedCount:
                      multiCommunity.multi_community_view.multi.subscribers,
                  })
                }}
              </var-chip>
              <var-chip size="small">
                {{
                  t("number_of_local_subscribers", {
                    count:
                      multiCommunity.multi_community_view.multi
                        .subscribers_local,
                    formattedCount:
                      multiCommunity.multi_community_view.multi
                        .subscribers_local,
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
                <RouterLink
                  :to="objectPath('community', community.community)"
                  >{{ community.community.title }}</RouterLink
                >
              </li>
            </ul></SpacedVarCard
          >
        </ContextRail>
      </template>
    </SocialLayout>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { multiCommunityFeedUrl } from "../services/feeds";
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
import ContextRail from "../components/layout/ContextRail.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SocialLayout from "../components/layout/SocialLayout.vue";
import MultiCommunityFollowButton from "../components/MultiCommunityFollowButton.vue";
import PostFeed from "../components/PostFeed.vue";
import TimeRangeFilter from "../components/TimeRangeFilter.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { usePostListingMode } from "../composables/usePostListingMode";

type PageData = {
  multiCommunity: GetMultiCommunityResponse;
  posts: PagedResponse<PostView>;
  myUser?: MyUserInfo;
  site?: GetSiteResponse;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<PageData>();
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
const rssUrl = computed(() => {
  const multi = multiCommunity.value?.multi_community_view.multi;
  return multi
    ? multiCommunityFeedUrl(multi, value("sort", defaultSort.value))
    : undefined;
});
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
.entity-header {
  padding: var(--space-5);
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--color-primary) 9%, var(--surface-panel)),
    var(--surface-panel) 75%
  );
}
.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: center;
}
.rss-link {
  display: inline-flex;
  min-height: 2.25rem;
  align-items: center;
  padding-inline: var(--space-3);
  border: 1px solid var(--divider);
  border-radius: var(--radius-pill);
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  font-weight: var(--weight-emphasis);
  text-decoration: none;
}
.rss-link:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}
.filter-panel__content label {
  display: grid;
  gap: var(--space-2);
}
.filter-panel__content .check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
}
.multi-main {
  min-width: 0;
}
.context-rail ul {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding-inline-start: 1.25rem;
}
</style>
