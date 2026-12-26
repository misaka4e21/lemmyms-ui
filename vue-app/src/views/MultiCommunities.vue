<template>
  <DirectoryPage rail-label="Multi-community directory">
    <template #header>
      <PageHeader :eyebrow="siteName" :title="t('multi_communities')">
        <template #actions>
          <RouterLink
            v-if="canCreateMultiCommunity"
            to="/create_multi_community"
          >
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
    </template>

    <template #toolbar>
      <var-segmented-buttons
        :model-value="value('listingType', 'local')"
        :options="listingOptions"
        :checkmark="false"
        size="small"
        @update:model-value="updateQuery({ listingType: String($event) })"
      />
      <LocalizedSelect
        hide-label
        :label="t('sort')"
        :model-value="value('sort', 'subscribers')"
        :options="sortOptions"
        @update:model-value="updateQuery({ sort: String($event) })"
      />
      <form class="directory-search" @submit.prevent="submitSearch">
        <var-input
          v-model="searchText"
          :hint="false"
          :aria-label="t('search')"
          :placeholder="t('search')"
        />
        <var-button native-type="submit" type="primary">{{
          t("search")
        }}</var-button>
      </form>
    </template>

    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <DirectoryGrid v-if="items.length">
        <DirectoryEntityCard v-for="item in items" :key="item.multi.id">
          <template #title>
            <RouterLink :to="objectPath('multi', item.multi)">{{
              item.multi.title || item.multi.name
            }}</RouterLink>
          </template>
          <template #subtitle>
            {{ item.multi.communities }} {{ t("communities") }} ·
            {{ item.multi.subscribers }}
            {{ t("subscribers", { defaultValue: "subscribers" }) }}
          </template>
          <MarkdownContent
            class="markdown entity-summary"
            :source="item.multi.summary || ''"
          />
          <template #actions>
            <div class="card-actions">
              <span class="entity-owner">
                {{ t("created_by", { defaultValue: "Created by" }) }}
                {{ item.owner.display_name || item.owner.name }}
              </span>
              <MultiCommunityFollowButton :multi-community="item" />
            </div>
          </template>
        </DirectoryEntityCard>
      </DirectoryGrid>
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

    <template #rail>
      <SpacedVarCard v-if="canCreateMultiCommunity">
        <template #title>{{
          t("create_multi_community", {
            defaultValue: "Create multi-community",
          })
        }}</template>
        <p>
          {{
            t("create_multi_community_prompt", {
              defaultValue: "Collect communities into a single feed.",
            })
          }}
        </p>
        <RouterLink to="/create_multi_community">
          <var-button type="primary">{{
            t("create_multi_community", {
              defaultValue: "Create multi-community",
            })
          }}</var-button>
        </RouterLink>
      </SpacedVarCard>
      <SpacedVarCard v-if="myUser?.multi_community_follows?.length">
        <template #title>{{ t("multi_communities") }}</template>
        <ul class="rail-link-list">
          <li
            v-for="item in myUser.multi_community_follows.slice(0, 6)"
            :key="item.multi.id"
          >
            <RouterLink :to="objectPath('multi', item.multi)">{{
              item.multi.title || item.multi.name
            }}</RouterLink>
          </li>
        </ul>
      </SpacedVarCard>
      <SpacedVarCard v-if="site">
        <template #title>{{ site.name }}</template>
        <p v-if="site.summary">{{ site.summary }}</p>
        <RouterLink to="/site">{{
          t("site_information", { defaultValue: "Site information" })
        }}</RouterLink>
      </SpacedVarCard>
    </template>
  </DirectoryPage>
</template>

<script setup lang="ts">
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
import DirectoryEntityCard from "../components/layout/DirectoryEntityCard.vue";
import DirectoryGrid from "../components/layout/DirectoryGrid.vue";
import DirectoryPage from "../components/layout/DirectoryPage.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import MultiCommunityFollowButton from "../components/MultiCommunityFollowButton.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { objectPath } from "../services/objectPath";

type PageData = {
  multiCommunities: PagedResponse<MultiCommunityView>;
  myUser?: MyUserInfo;
  site: GetSiteResponse;
};
const {
  route,
  router,
  data,
  updateQuery,
  updateCursor,
  cursorError,
  retryCursor,
} = useRouteData<PageData>();
const { t } = useLocalization();
const page = computed(() => data.value?.multiCommunities);
const items = computed(() => page.value?.items ?? []);
const myUser = computed(() => data.value?.myUser);
const site = computed(() => data.value?.site.site_view.site);
const canCreateMultiCommunity = computed(() =>
  Boolean(myUser.value && !myUser.value.local_user_view.banned),
);
const siteName = computed(() => site.value?.name ?? "Lemmy");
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
const sortOptions = computed(() =>
  sorts.map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  })),
);
const listingOptions = computed(() =>
  ["local", "all", "subscribed"].map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  })),
);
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
.directory-search {
  display: flex;
  flex: 1 1 18rem;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.directory-search :deep(.var-input) {
  flex: 1;
  min-width: 0;
}
.entity-summary {
  overflow-wrap: anywhere;
}
.entity-owner {
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
}
.card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  justify-content: space-between;
}
.rail-link-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
