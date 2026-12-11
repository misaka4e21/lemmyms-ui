<template>
  <section
    class="page-stack page-shell page-shell--wide"
    aria-labelledby="page-title"
  >
    <PageHeader :eyebrow="siteName" :title="t('multi_communities')">
      <template #actions>
        <RouterLink v-if="canCreateMultiCommunity" to="/create_multi_community">
          <var-button>
            {{
              t("create_multi_community", {
                defaultValue: "Create multi-community",
              })
            }}
          </var-button>
        </RouterLink>
      </template>
    </PageHeader>
    <form @submit.prevent="submitSearch">
      <FilterPanel>
        <label
          >{{ t("listing_type", { defaultValue: "List" })
          }}<var-select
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
          </var-select></label
        >
        <label
          >{{ t("sort")
          }}<var-select
            :model-value="value('sort', 'subscribers')"
            @update:model-value="updateQuery({ sort: $event })"
          >
            <template #selected>{{ t(value("sort", "subscribers")) }}</template>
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
          }}<var-input v-model="searchText" :placeholder="t('search')" /></label
        ><var-button native-type="submit" type="primary">{{
          t("search")
        }}</var-button>
      </FilterPanel>
    </form>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="updateCursor"
    >
      <div v-if="items.length" class="community-grid">
        <SpacedVarCard
          v-for="item in items"
          :key="item.multi.id"
          class="community-card"
        >
          <template #title>
            <RouterLink :to="objectPath('multi', item.multi)">{{
              item.multi.title || item.multi.name
            }}</RouterLink>
          </template>
          <template #subtitle
            >{{ item.multi.communities }} {{ t("communities") }} ·
            {{ item.multi.subscribers }}
            {{ t("subscribers", { defaultValue: "subscribers" }) }}</template
          >
          <MarkdownContent
            class="markdown community-description"
            :source="item.multi.summary || ''"
          />
          <template #extra>
            <div class="card-actions">
              <span
                >{{ t("created_by", { defaultValue: "Created by" }) }}
                {{ item.owner.display_name || item.owner.name }}</span
              >
              <MultiCommunityFollowButton :multi-community="item" />
            </div>
          </template>
        </SpacedVarCard>
      </div>
      <SpacedVarCard v-else>
        <p>
          {{
            t("no_multi_communities", {
              defaultValue: "No multi-communities found.",
            })
          }}
        </p>
      </SpacedVarCard>
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref } from "vue";
import type {
  GetSiteResponse,
  MyUserInfo,
  MultiCommunitySortType,
  MultiCommunityView,
  PagedResponse,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import MultiCommunityFollowButton from "../components/MultiCommunityFollowButton.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";

type PageData = {
  multiCommunities: PagedResponse<MultiCommunityView>;
  myUser?: MyUserInfo;
  site: GetSiteResponse;
};
const { route, router, data, updateQuery, updateCursor } =
  useRouteData<PageData>();
const { t } = useLocalization();
const page = computed(() => data.value?.multiCommunities);
const items = computed(() => page.value?.items ?? []);
const myUser = computed(() => data.value?.myUser);
const canCreateMultiCommunity = computed(() =>
  Boolean(myUser.value && !myUser.value.local_user_view.banned),
);
const siteName = computed(
  () => data.value?.site.site_view.site.name ?? "Lemmy",
);
const searchText = ref("");
const sorts: MultiCommunitySortType[] = [
  "subscribers",
  "subscribers_local",
  "communities",
  "new",
  "old",
  "name_asc",
  "name_desc",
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
        type: "multi_communities",
        listingType: value("listingType", "local"),
      },
    });
}
</script>

<style scoped>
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
