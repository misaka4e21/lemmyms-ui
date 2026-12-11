<template>
  <section
    class="page-stack page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('discover', { defaultValue: 'Discover' })"
      :title="t('search')"
    />

    <form @submit.prevent="submit">
      <FilterPanel class="search-toolbar">
        <label class="query-field">
          {{ t("search") }}
          <var-input v-model="queryText" :placeholder="t('search')" />
        </label>
        <LocalizedSelect
          :label="t('type', { defaultValue: 'Type' })"
          :model-value="value('type', 'all')"
          :options="types"
          @update:model-value="updateValue('type', $event)"
        />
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
        <var-button native-type="submit" type="primary">{{
          t("search")
        }}</var-button>
      </FilterPanel>
    </form>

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
        @change="updateCursor"
      >
        <section v-if="communities.length" class="result-section">
          <h2>{{ t("communities") }}</h2>
          <SpacedVarCard v-for="item in communities" :key="item.community.id">
            <template #title
              ><RouterLink :to="objectPath('community', item.community)">{{
                item.community.title
              }}</RouterLink></template
            >
            <template #subtitle
              >{{ item.community.name }} · {{ item.community.subscribers }}
              {{ t("subscribers", { defaultValue: "subscribers" }) }}</template
            >
            <p>{{ item.community.summary || item.community.sidebar }}</p>
            <template #extra
              ><CommunityFollowButton :community="item"
            /></template>
          </SpacedVarCard>
        </section>

        <section v-if="multiCommunities.length" class="result-section">
          <h2>{{ t("multi_communities") }}</h2>
          <SpacedVarCard v-for="item in multiCommunities" :key="item.multi.id">
            <template #title
              ><RouterLink :to="objectPath('multi', item.multi)">{{
                item.multi.title || item.multi.name
              }}</RouterLink></template
            >
            <template #subtitle>{{ item.multi.name }}</template>
            <p>{{ item.multi.summary }}</p>
          </SpacedVarCard>
        </section>

        <section v-if="persons.length" class="result-section">
          <h2>{{ t("users") }}</h2>
          <SpacedVarCard v-for="item in persons" :key="item.person.id">
            <template #title
              ><RouterLink :to="objectPath('person', item.person)">{{
                item.person.display_name || item.person.name
              }}</RouterLink></template
            >
            <template #subtitle
              >{{ item.person.name }} · {{ item.person.ap_id }}</template
            >
            <p>{{ item.person.bio }}</p>
          </SpacedVarCard>
        </section>

        <section v-if="posts.length" class="result-section">
          <h2>{{ t("posts") }}</h2>
          <PostFeed :posts="posts" />
        </section>
        <section v-if="comments.length" class="result-section">
          <h2>{{ t("comments") }}</h2>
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
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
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
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import PostFeed from "../components/PostFeed.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";

type SearchData = {
  searchTerm: string;
  response?: SearchResponse;
  selectedCommunity?: GetCommunityResponse;
  selectedCreator?: GetPersonDetailsResponse;
};
const { route, data, updateQuery, updateCursor } = useRouteData<SearchData>();
const { t } = useLocalization();
const queryText = ref(value("q", ""));
const communityTerm = ref("");
const creatorTerm = ref("");
const communityMatches = ref<CommunityView[]>([]);
const creatorMatches = ref<PersonView[]>([]);
const searchingCommunity = ref(false);
const searchingCreator = ref(false);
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
        label: `${item.community.title} · ${item.community.name}`,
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
        label: `${item.person.display_name || item.person.name} · ${item.person.name}`,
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
  if (resolved.type_ === "post") return `/post/${resolved.post.id}`;
  if (resolved.type_ === "comment")
    return `/post/${resolved.post.id}/${resolved.comment.id}`;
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
.query-field {
  display: grid;
  gap: var(--space-2);
  flex: 1 1 20rem;
}
.entity-filter {
  display: grid;
  grid-template-columns: minmax(8rem, 1fr) auto;
  align-items: end;
  gap: var(--space-2);
  min-width: min(100%, 19rem);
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
  min-height: 3rem;
}
.result-section {
  display: grid;
  gap: var(--space-3);
}
.result-section h2 {
  margin: 0;
  font-size: var(--font-size-title);
  line-height: var(--line-height-title);
}
.hint {
  color: var(--text-secondary);
}
.resolved-result {
  border-inline-start: 4px solid var(--color-primary);
}
.search-toolbar :deep(.filter-panel__content) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--space-3);
  align-items: end;
}
.search-toolbar :deep(.filter-panel__content > .var-button) {
  justify-self: start;
}
</style>
