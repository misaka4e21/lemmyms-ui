<template>
  <section
    class="page-stack page-shell page-shell--wide"
    aria-labelledby="page-title"
  >
    <PageHeader :eyebrow="siteName" :title="t('communities')">
      <template #actions>
        <div class="header-actions">
          <RouterLink v-if="canCreateCommunity" to="/create_community">
            <var-button :disabled="randomBusy">{{
              t("create_community")
            }}</var-button>
          </RouterLink>
          <var-button
            :aria-label="
              t('visit_random_community', {
                defaultValue: 'Visit a random community',
              })
            "
            :disabled="randomBusy"
            @click="visitRandom"
            >{{
              t("visit_random_community", { defaultValue: "Random" })
            }}</var-button
          >
        </div>
      </template>
    </PageHeader>
    <form @submit.prevent="submitSearch">
      <FilterPanel>
        <label
          >{{ t("listing_type", { defaultValue: "List" }) }}
          <var-select
            :model-value="value('listingType', 'local')"
            @update:model-value="
              updateQuery({
                listingType: $event,
              })
            "
          >
            <template #selected>{{
              t(value("listingType", "local"))
            }}</template>
            <var-option
              value="local"
              :disabled="!data?.site.site_view.local_site.federation_enabled"
              :label="t('local')"
            >
              {{ t("local") }}
            </var-option>
            <var-option value="all" :label="t('all')">{{
              t("all")
            }}</var-option>
            <var-option value="subscribed" :label="t('subscribed')">{{
              t("subscribed")
            }}</var-option>
            <var-option
              v-if="
                data?.site.site_view.local_site.suggested_multi_community_id
              "
              value="suggested"
              :label="t('suggested')"
            >
              {{ t("suggested") }}
            </var-option>
            <var-option
              v-if="data?.myUser?.moderates.length"
              value="moderator_view"
              :label="t('moderator_view')"
            >
              {{ t("moderator_view") }}
            </var-option>
          </var-select>
        </label>
        <label
          >{{ t("sort")
          }}<var-select
            :model-value="value('sort', 'active_monthly')"
            @update:model-value="updateQuery({ sort: $event })"
          >
            <template #selected>{{
              t(value("sort", "active_monthly"))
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
        <label class="search-field"
          >{{ t("search")
          }}<var-input v-model="searchText" :placeholder="t('search')"
        /></label>
        <var-button native-type="submit" type="primary">{{
          t("search")
        }}</var-button>
      </FilterPanel>
    </form>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="updateCursor"
    >
      <div v-if="communities.length" class="community-grid">
        <SpacedVarCard
          v-for="item in communities"
          :key="item.community.id"
          class="community-card"
        >
          <template #title
            ><RouterLink :to="objectPath('community', item.community)">{{
              item.community.title
            }}</RouterLink></template
          >
          <template #subtitle
            >{{ item.community.name }} · {{ item.community.subscribers }}
            {{ t("subscribers", { defaultValue: "subscribers" }) }}</template
          >
          <MarkdownContent
            class="markdown community-description"
            :source="item.community.summary || item.community.sidebar || ''"
          />
          <template #extra>
            <div class="card-actions">
              <RouterLink :to="objectPath('community', item.community)">
                <var-button>
                  {{ t("view", { defaultValue: "View" }) }}
                </var-button>
              </RouterLink>
              <CommunityFollowButton :community="item" />
            </div>
          </template>
        </SpacedVarCard>
      </div>
      <SpacedVarCard v-else
        ><p>
          {{ t("no_communities", { defaultValue: "No communities found." }) }}
        </p></SpacedVarCard
      >
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref } from "vue";
import type {
  CommunityView,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi } from "../services/api";

type CommunitiesData = {
  communities: PagedResponse<CommunityView>;
  site: GetSiteResponse;
  myUser?: MyUserInfo;
};
const { route, router, data, updateQuery, updateCursor } =
  useRouteData<CommunitiesData>();
const { t } = useLocalization();
const communities = computed(() => data.value?.communities.items ?? []);
const page = computed(() => data.value?.communities);
const siteName = computed(
  () => data.value?.site.site_view.site.name ?? "Lemmy",
);
const canCreateCommunity = computed(() =>
  Boolean(
    data.value?.myUser &&
    !data.value.myUser.local_user_view.banned &&
    (!data.value.site.site_view.local_site.community_creation_admin_only ||
      data.value.myUser.local_user_view.local_user.admin),
  ),
);
const searchText = ref("");
const randomBusy = ref(false);
const sorts = [
  "active_monthly",
  "active_weekly",
  "active_daily",
  "hot",
  "new",
  "old",
  "name_asc",
  "name_desc",
  "comments",
  "posts",
  "subscribers",
  "subscribers_local",
];

function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function submitSearch() {
  const query = searchText.value.trim();
  if (query.length >= 3)
    void router.push({
      path: "/search",
      query: {
        q: query,
        type: "communities",
        listingType: value("listingType", "local"),
      },
    });
}
async function visitRandom() {
  randomBusy.value = true;
  try {
    const result = await lemmyApi.getRandomCommunity({
      type_: value("listingType", "local") as never,
    });
    if (result.state === "success")
      await router.push(
        objectPath("community", result.data.community_view.community),
      );
  } finally {
    randomBusy.value = false;
  }
}
</script>

<style scoped>
.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.filter-panel__content label {
  display: grid;
  gap: var(--space-2);
}
.filter-panel__content .search-field {
  flex: 1;
  min-width: min(100%, 15rem);
}
.community-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  grid-auto-rows: minmax(0, 1fr);
  align-items: stretch;
  gap: 1rem;
}
.community-grid :deep(.community-card) {
  height: 100%;
  box-sizing: border-box;
}
@media (min-width: 64rem) {
  .community-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 63.999rem) {
  .community-grid {
    grid-template-columns: 1fr;
  }
}
.community-description {
  display: -webkit-box;
  height: 4.5em;
  overflow: hidden;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
.community-description :deep(p:first-child) {
  margin-top: 0;
}
.community-description :deep(p:last-child) {
  margin-bottom: 0;
}
.card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
</style>
