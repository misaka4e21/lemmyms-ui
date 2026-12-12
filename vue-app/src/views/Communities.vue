<template>
  <DirectoryPage rail-label="Community directory">
    <template #header>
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
        :model-value="value('sort', 'active_monthly')"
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
      @change="updateCursor"
    >
      <DirectoryGrid v-if="communities.length">
        <DirectoryEntityCard
          v-for="item in communities"
          :key="item.community.id"
        >
          <template #title>
            <span class="entity-title">
              <img
                v-if="item.community.icon"
                class="entity-icon"
                :src="item.community.icon"
                alt=""
              />
              <RouterLink :to="objectPath('community', item.community)">{{
                item.community.title
              }}</RouterLink>
            </span>
          </template>
          <template #subtitle>
            {{ item.community.name }} · {{ item.community.subscribers }}
            {{ t("subscribers", { defaultValue: "subscribers" }) }}
          </template>
          <MarkdownContent
            class="markdown entity-summary"
            :source="item.community.summary || item.community.sidebar || ''"
          />
          <template #actions>
            <div class="card-actions">
              <RouterLink :to="objectPath('community', item.community)">
                <var-button type="default" text>{{
                  t("view", { defaultValue: "View" })
                }}</var-button>
              </RouterLink>
              <CommunityFollowButton :community="item" />
            </div>
          </template>
        </DirectoryEntityCard>
      </DirectoryGrid>
      <SpacedVarCard v-else
        ><p>
          {{ t("no_communities", { defaultValue: "No communities found." }) }}
        </p></SpacedVarCard
      >
    </CursorPagination>

    <template #rail>
      <SpacedVarCard v-if="canCreateCommunity">
        <template #title>{{ t("create_community") }}</template>
        <p>
          {{
            t("create_community_prompt", {
              defaultValue: "Start a new community for a topic you care about.",
            })
          }}
        </p>
        <RouterLink to="/create_community">
          <var-button type="primary">{{ t("create_community") }}</var-button>
        </RouterLink>
      </SpacedVarCard>
      <SpacedVarCard v-if="myUser?.follows?.length">
        <template #title>{{ t("subscribed") }}</template>
        <ul class="rail-link-list">
          <li
            v-for="item in myUser.follows.slice(0, 6)"
            :key="item.community.id"
          >
            <RouterLink :to="objectPath('community', item.community)">{{
              item.community.title || item.community.name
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
  CommunityView,
  GetSiteResponse,
  MyUserInfo,
  PagedResponse,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import DirectoryEntityCard from "../components/layout/DirectoryEntityCard.vue";
import DirectoryGrid from "../components/layout/DirectoryGrid.vue";
import DirectoryPage from "../components/layout/DirectoryPage.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi } from "../services/api";
import { objectPath } from "../services/objectPath";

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
const myUser = computed(() => data.value?.myUser);
const site = computed(() => data.value?.site.site_view.site);
const localSite = computed(() => data.value?.site.site_view.local_site);
const siteName = computed(() => site.value?.name ?? "Lemmy");
const canCreateCommunity = computed(() =>
  Boolean(
    myUser.value &&
    !myUser.value.local_user_view.banned &&
    (!localSite.value?.community_creation_admin_only ||
      myUser.value.local_user_view.local_user.admin),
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
const sortOptions = computed(() =>
  sorts.map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  })),
);
const listingOptions = computed(() => {
  const values = ["local", "all", "subscribed"];
  if (localSite.value?.suggested_multi_community_id) values.push("suggested");
  if (myUser.value?.moderates.length) values.push("moderator_view");
  return values.map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  }));
});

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
  gap: var(--space-3);
}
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
.entity-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.entity-icon {
  width: 2.75rem;
  height: 2.75rem;
  flex: 0 0 2.75rem;
  border-radius: var(--radius-sm);
  object-fit: cover;
}
.entity-summary {
  overflow-wrap: anywhere;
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
