<template>
  <DirectoryPage rail-label="Search help">
    <template #header>
      <PageHeader
        :eyebrow="t('discover', { defaultValue: 'Discover' })"
        :title="t('search')"
      />
    </template>

    <template #toolbar>
      <div class="search-toolbar">
        <form class="search-form" @submit.prevent="submit">
          <var-input
            v-model="queryText"
            class="search-form__input"
            :hint="false"
            :aria-label="t('search')"
            :placeholder="t('search')"
            prepend-icon="magnify"
            clearable
          />
          <var-button native-type="submit" type="primary">{{
            t("search")
          }}</var-button>
          <var-button type="default" @click="filtersOpen = true">
            <var-icon name="menu" aria-hidden="true" />
            <span>{{ t("search_filters", { defaultValue: "Filters" }) }}</span>
            <var-badge v-if="activeFilterCount" :value="activeFilterCount" />
          </var-button>
        </form>
        <var-segmented-buttons
          class="search-types"
          :model-value="value('type', 'all')"
          :options="types"
          :checkmark="false"
          size="small"
          @update:model-value="updateValue('type', $event)"
        />
      </div>
    </template>

    <var-popup
      v-model:show="filtersOpen"
      position="bottom"
      class="search-filters-popup"
    >
      <section
        class="search-filters"
        :aria-label="t('filters', { defaultValue: 'Filters' })"
      >
        <header class="search-filters__header">
          <strong>{{
            t("search_filters", { defaultValue: "Filters" })
          }}</strong>
          <var-button type="default" text @click="filtersOpen = false">{{
            t("close", { defaultValue: "Close" })
          }}</var-button>
        </header>
        <LocalizedSelect
          :label="t('listing_type', { defaultValue: 'Scope' })"
          :model-value="value('listingType', 'all')"
          :options="listingTypes"
          @update:model-value="updateValue('listingType', $event)"
        />
        <div class="entity-filter">
          <label
            >{{ t("community", { defaultValue: "Community" })
            }}<var-input
              v-model="communityTerm"
              :hint="false"
              :placeholder="
                t('search_communities', { defaultValue: 'Search communities' })
              "
          /></label>
          <var-button
            type="default"
            :disabled="searchingCommunity || !communityTerm.trim()"
            @click="findCommunities"
            >{{ t("search") }}</var-button
          >
          <LocalizedSelect
            :label="t('community', { defaultValue: 'Community' })"
            :model-value="value('communityId', '')"
            :options="communityOptions"
            @update:model-value="updateValue('communityId', $event)"
          />
        </div>
        <div class="entity-filter">
          <label
            >{{ t("creator", { defaultValue: "Creator" })
            }}<var-input
              v-model="creatorTerm"
              :hint="false"
              :placeholder="
                t('search_users', { defaultValue: 'Search users' })
              "
          /></label>
          <var-button
            type="default"
            :disabled="searchingCreator || !creatorTerm.trim()"
            @click="findCreators"
            >{{ t("search") }}</var-button
          >
          <LocalizedSelect
            :label="t('creator', { defaultValue: 'Creator' })"
            :model-value="value('creatorId', '')"
            :options="creatorOptions"
            @update:model-value="updateValue('creatorId', $event)"
          />
        </div>
        <label class="check-filter">
          <var-checkbox
            :model-value="value('titleOnly', 'false') === 'true'"
            @update:model-value="setFlag('titleOnly', $event)"
          />
          {{ t("title_only", { defaultValue: "Search titles only" }) }}
        </label>
        <label class="check-filter">
          <var-checkbox
            :model-value="value('postUrlOnly', 'false') === 'true'"
            @update:model-value="setFlag('postUrlOnly', $event)"
          />
          {{ t("post_url_only", { defaultValue: "Match post URLs" }) }}
        </label>
      </section>
    </var-popup>

    <p v-if="!searchTerm" class="hint">
      {{
        t("search_prompt", {
          defaultValue: "Enter a term or a remote Lemmy URL to search.",
        })
      }}
    </p>
    <template v-else-if="response">
      <SpacedVarCard v-if="response.resolve" class="resolved-result">
        <template #title>{{
          t("resolved_object", { defaultValue: "Resolved object" })
        }}</template>
        <template #subtitle>{{ response.resolve.type_ }}</template>
        <RouterLink :to="resolvedPath">{{ resolvedTitle }}</RouterLink>
      </SpacedVarCard>

      <CursorPagination
        :previous="response.prev_page"
        :next="response.next_page"
        :loading="navigationPending"
        :error="cursorError"
        @change="updateCursor"
        @retry="retryCursor"
      >
        <section v-if="communities.length" class="result-section">
          <h2>
            {{ t("communities") }}
            <span class="result-count">{{ communities.length }}</span>
          </h2>
          <DirectoryGrid>
            <DirectoryEntityCard
              v-for="item in communities"
              :key="item.community.id"
            >
              <template #title>
                <RouterLink :to="objectPath('community', item.community)">{{
                  item.community.title
                }}</RouterLink>
              </template>
              <template #subtitle>
                {{ item.community.name }} ·
                {{ item.community.subscribers }}
                {{ t("subscribers", { defaultValue: "subscribers" }) }}
              </template>
              <div class="entity-summary">
                {{ item.community.summary || item.community.sidebar }}
              </div>
              <template #actions>
                <CommunityFollowButton :community="item" />
              </template>
            </DirectoryEntityCard>
          </DirectoryGrid>
        </section>

        <section v-if="multiCommunities.length" class="result-section">
          <h2>
            {{ t("multi_communities") }}
            <span class="result-count">{{ multiCommunities.length }}</span>
          </h2>
          <DirectoryGrid>
            <DirectoryEntityCard
              v-for="item in multiCommunities"
              :key="item.multi.id"
            >
              <template #title>
                <RouterLink :to="objectPath('multi', item.multi)">{{
                  item.multi.title || item.multi.name
                }}</RouterLink>
              </template>
              <template #subtitle>{{ item.multi.name }}</template>
              <div class="entity-summary">{{ item.multi.summary }}</div>
              <template #actions>
                <RouterLink :to="objectPath('multi', item.multi)">
                  <var-button type="default" text>{{
                    t("view", { defaultValue: "View" })
                  }}</var-button>
                </RouterLink>
              </template>
            </DirectoryEntityCard>
          </DirectoryGrid>
        </section>

        <section v-if="persons.length" class="result-section">
          <h2>
            {{ t("users") }}
            <span class="result-count">{{ persons.length }}</span>
          </h2>
          <DirectoryGrid>
            <DirectoryEntityCard v-for="item in persons" :key="item.person.id">
              <template #title>
                <RouterLink :to="objectPath('person', item.person)">{{
                  item.person.display_name || item.person.name
                }}</RouterLink>
              </template>
              <template #subtitle>{{ item.person.name }}</template>
              <div class="entity-summary">{{ item.person.bio }}</div>
              <template #actions>
                <RouterLink :to="objectPath('person', item.person)">
                  <var-button type="default" text>{{
                    t("view", { defaultValue: "View" })
                  }}</var-button>
                </RouterLink>
              </template>
            </DirectoryEntityCard>
          </DirectoryGrid>
        </section>

        <section v-if="posts.length" class="result-section">
          <h2>
            {{ t("posts") }}
            <span class="result-count">{{ posts.length }}</span>
          </h2>
          <PostFeed :posts="posts" />
        </section>
        <section v-if="comments.length" class="result-section">
          <h2>
            {{ t("comments") }}
            <span class="result-count">{{ comments.length }}</span>
          </h2>
          <CommentFeed
            :comments="comments"
            :empty-text="
              t('no_comments', { defaultValue: 'No comments found.' })
            "
          />
        </section>
        <SpacedVarCard v-if="!hasResults"
          ><p>
            {{ t("no_results", { defaultValue: "No results found." }) }}
          </p></SpacedVarCard
        >
      </CursorPagination>
    </template>

    <template #rail>
      <SpacedVarCard>
        <template #title>{{
          t("search_tips", { defaultValue: "Search tips" })
        }}</template>
        <p>
          {{
            t("search_prompt", {
              defaultValue: "Enter a term or a remote Lemmy URL to search.",
            })
          }}
        </p>
      </SpacedVarCard>
      <SpacedVarCard>
        <template #title>{{
          t("feeds", { defaultValue: "Explore" })
        }}</template>
        <ul class="rail-link-list">
          <li>
            <RouterLink to="/communities">{{ t("communities") }}</RouterLink>
          </li>
          <li>
            <RouterLink to="/multi_communities">{{
              t("multi_communities")
            }}</RouterLink>
          </li>
          <li>
            <RouterLink to="/instances">{{ t("instances") }}</RouterLink>
          </li>
        </ul>
      </SpacedVarCard>
    </template>
  </DirectoryPage>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type {
  CommunityView,
  GetCommunityResponse,
  GetPersonDetailsResponse,
  PersonView,
  SearchResponse,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CommentFeed from "../components/CommentFeed.vue";
import CommunityFollowButton from "../components/CommunityFollowButton.vue";
import CursorPagination from "../components/CursorPagination.vue";
import DirectoryEntityCard from "../components/layout/DirectoryEntityCard.vue";
import DirectoryGrid from "../components/layout/DirectoryGrid.vue";
import DirectoryPage from "../components/layout/DirectoryPage.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import PostFeed from "../components/PostFeed.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";
import { lemmyApi, requestError } from "../services/api";
import { objectPath } from "../services/objectPath";

type SearchData = {
  searchTerm: string;
  response?: SearchResponse;
  selectedCommunity?: GetCommunityResponse;
  selectedCreator?: GetPersonDetailsResponse;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<SearchData>();
const { t } = useLocalization();
const queryText = ref(value("q", ""));
const communityTerm = ref("");
const creatorTerm = ref("");
const communityMatches = ref<CommunityView[]>([]);
const creatorMatches = ref<PersonView[]>([]);
const searchingCommunity = ref(false);
const searchingCreator = ref(false);
const filtersOpen = ref(false);
const communityOptions = computed(() => {
  const selected = data.value?.selectedCommunity?.community_view;
  const matches = selected
    ? [selected, ...communityMatches.value]
    : communityMatches.value;
  return [
    { label: t("all", { defaultValue: "All communities" }), value: "" },
    ...matches
      .filter(
        (item, index, all) =>
          all.findIndex(other => other.community.id === item.community.id) ===
          index,
      )
      .map(item => ({
        label: item.community.title + " · " + item.community.name,
        value: String(item.community.id),
      })),
  ];
});
const creatorOptions = computed(() => {
  const selected = data.value?.selectedCreator?.person_view;
  const matches = selected
    ? [selected, ...creatorMatches.value]
    : creatorMatches.value;
  return [
    { label: t("all", { defaultValue: "All users" }), value: "" },
    ...matches
      .filter(
        (item, index, all) =>
          all.findIndex(other => other.person.id === item.person.id) === index,
      )
      .map(item => ({
        label:
          (item.person.display_name || item.person.name) +
          " · " +
          item.person.name,
        value: String(item.person.id),
      })),
  ];
});
const response = computed(() => data.value?.response);
const searchTerm = computed(() => data.value?.searchTerm ?? "");
const posts = computed(() => response.value?.posts ?? []);
const comments = computed(() => response.value?.comments ?? []);
const communities = computed(() => response.value?.communities ?? []);
const persons = computed(() => response.value?.persons ?? []);
const multiCommunities = computed(
  () => response.value?.multi_communities ?? [],
);
const hasResults = computed(() =>
  Boolean(
    posts.value.length ||
    comments.value.length ||
    communities.value.length ||
    persons.value.length ||
    multiCommunities.value.length ||
    response.value?.resolve,
  ),
);
const types = [
  "all",
  "posts",
  "comments",
  "communities",
  "users",
  "multi_communities",
].map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
const listingTypes = ["all", "local", "subscribed"].map(value => ({
  label: t(value, { defaultValue: value }),
  value,
}));
const activeFilterCount = computed(() => {
  let count = 0;
  if (value("listingType", "all") !== "all") count++;
  if (value("communityId", "")) count++;
  if (value("creatorId", "")) count++;
  if (value("titleOnly", "false") === "true") count++;
  if (value("postUrlOnly", "false") === "true") count++;
  return count;
});
const resolvedTitle = computed(() => {
  const resolved = response.value?.resolve;
  if (!resolved) return "";
  if (resolved.type_ === "post") return resolved.post.name;
  if (resolved.type_ === "comment") return resolved.comment.content;
  if (resolved.type_ === "person")
    return resolved.person.display_name || resolved.person.name;
  if (resolved.type_ === "community") return resolved.community.title;
  return resolved.multi.title || resolved.multi.name;
});
const resolvedPath = computed(() => {
  const resolved = response.value?.resolve;
  if (!resolved) return "/search";
  if (resolved.type_ === "post") return "/post/" + resolved.post.id;
  if (resolved.type_ === "comment")
    return "/post/" + resolved.post.id + "/" + resolved.comment.id;
  if (resolved.type_ === "person") return objectPath("person", resolved.person);
  if (resolved.type_ === "community")
    return objectPath("community", resolved.community);
  return objectPath("multi", resolved.multi);
});
watch(
  () => route.query.q,
  next => {
    queryText.value = typeof next === "string" ? next : "";
  },
);
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function updateValue(
  key: string,
  next: string | number | Array<string | number>,
) {
  if (typeof next === "string" || typeof next === "number")
    void updateQuery({ [key]: next === "" ? undefined : String(next) });
}
async function findCommunities() {
  searchingCommunity.value = true;
  try {
    const result = await lemmyApi.search({
      search_term: communityTerm.value.trim(),
      type_: "communities",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    communityMatches.value = result.data.communities;
  } catch {
    communityMatches.value = [];
  } finally {
    searchingCommunity.value = false;
  }
}
async function findCreators() {
  searchingCreator.value = true;
  try {
    const result = await lemmyApi.search({
      search_term: creatorTerm.value.trim(),
      type_: "users",
      listing_type: "all",
      limit: 20,
    });
    if (result.state !== "success") throw requestError(result);
    creatorMatches.value = result.data.persons;
  } catch {
    creatorMatches.value = [];
  } finally {
    searchingCreator.value = false;
  }
}
function setFlag(key: string, checked: boolean) {
  void updateQuery({
    [key]: checked ? "true" : undefined,
    ...(checked && key === "titleOnly" ? { postUrlOnly: undefined } : {}),
    ...(checked && key === "postUrlOnly" ? { titleOnly: undefined } : {}),
  });
}
function submit() {
  void updateQuery({ q: queryText.value.trim() || undefined });
}
</script>

<style scoped>
.search-toolbar {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
}
.search-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.search-form__input {
  flex: 1 1 20rem;
  min-width: 0;
}
.search-types {
  max-width: 100%;
}
.search-filters {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  padding-bottom: max(var(--space-4), env(safe-area-inset-bottom));
  background: var(--surface-panel);
}
.search-filters__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.entity-filter {
  display: grid;
  grid-template-columns: minmax(8rem, 1fr) auto;
  align-items: end;
  gap: var(--space-2);
}
.entity-filter label {
  display: grid;
  gap: var(--space-2);
}
.entity-filter :deep(.localized-select) {
  grid-column: 1 / -1;
}
.check-filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
}
.result-section {
  display: grid;
  gap: var(--space-3);
}
.result-section h2 {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--font-size-title);
  line-height: var(--line-height-title);
}
.result-count {
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
  font-weight: var(--weight-regular);
}
.entity-summary {
  overflow-wrap: anywhere;
}
.hint {
  color: var(--text-secondary);
}
.resolved-result {
  border-inline-start: 4px solid var(--color-primary);
}
.rail-link-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding-inline-start: 1.25rem;
}
@media (max-width: 47.999rem) {
  .search-form__input {
    flex-basis: 100%;
  }
}
</style>
