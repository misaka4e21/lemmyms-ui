<template>
  <section class="settings-page" aria-labelledby="page-title">
    <header>
      <p class="eyebrow">
        <RouterLink v-if="multi" :to="objectPath('multi', multi)">{{
          multi?.title || multi?.name
        }}</RouterLink>
      </p>
      <h1 id="page-title" tabindex="-1">
        {{
          t("multi_community_settings", {
            defaultValue: "Multi-community settings",
          })
        }}
      </h1>
    </header>
    <div v-if="isOwner" class="settings-grid">
      <SpacedVarCard class="form-card"
        ><form class="form-content" @submit.prevent="save">
          <h2>{{ t("details", { defaultValue: "Details" }) }}</h2>
          <LocalizedTextField v-model="title" label-key="title" />
          <LocalizedTextField v-model="summary" label-key="summary" />
          <label class="field"
            ><span>{{ t("sidebar") }}</span
            ><var-input textarea v-model="sidebar" rows="8" />
          </label>
          <p v-if="message" :class="{ error: failed }" role="status">
            {{ message }}
          </p>
          <div class="actions">
            <LocalizedButton
              native-type="submit"
              :disabled="busy"
              label-key="save"
            /><var-button
              :type="multi?.deleted ? 'primary' : 'danger'"
              :disabled="busy"
              @click="toggleDeleted"
              >{{ multi?.deleted ? t("restore") : t("delete") }}</var-button
            >
          </div>
        </form></SpacedVarCard
      >
      <SpacedVarCard class="community-members">
        <template #title>{{ t("communities") }}</template>
        <ul>
          <li v-for="item in communities" :key="item.community.id">
            <RouterLink :to="objectPath('community', item.community)">{{
              item.community.title
            }}</RouterLink
            ><var-button
              v-if="isOwner"
              text
              type="default"
              :aria-label="`${t('remove')} ${item.community.title}`"
              @click="removeCommunity(item.community.id)"
              >{{ t("remove") }}</var-button
            >
          </li>
        </ul>
        <form
          v-if="isOwner"
          class="search-form"
          @submit.prevent="searchCommunities"
        >
          <var-input
            v-model="communityTerm"
            :aria-label="
              t('search_communities', { defaultValue: 'Search communities' })
            "
            :placeholder="
              t('search_communities', { defaultValue: 'Search communities' })
            "
          /><var-button native-type="submit" :disabled="searching">{{
            t("search")
          }}</var-button>
        </form>
        <ul v-if="searchResults.length" class="search-results">
          <li v-for="item in searchResults" :key="item.community.id">
            <RouterLink :to="objectPath('community', item.community)">{{
              item.community.title
            }}</RouterLink
            ><var-button
              type="primary"
              :disabled="busy"
              @click="addCommunity(item.community.id)"
              >{{ t("add") }}</var-button
            >
          </li>
        </ul>
      </SpacedVarCard>
    </div>
    <p v-else role="alert">
      {{
        t("no_permission", {
          defaultValue:
            "You do not have permission to edit this multi-community.",
        })
      }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref, watch } from "vue";
import type {
  CommunityView,
  GetMultiCommunityResponse,
  MyUserInfo,
} from "lemmy-js-client";
import { RouterLink } from "vue-router";
import LocalizedButton from "../components/LocalizedButton.vue";
import LocalizedTextField from "../components/LocalizedTextField.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { lemmyApi, requestError } from "../services/api";
import { confirmWithVarlet } from "../services/confirmation";

type SettingsData = {
  multiCommunity: GetMultiCommunityResponse;
  myUser?: MyUserInfo;
};
const { data } = useRouteData<SettingsData>();
const { t } = useLocalization();
const response = computed(() => data.value?.multiCommunity);
const multi = computed(() => response.value?.multi_community_view.multi);
const communities = ref<CommunityView[]>([]);
const isOwner = computed(
  () =>
    data.value?.myUser?.local_user_view.person.id ===
    response.value?.multi_community_view.owner.id,
);
const title = ref("");
const summary = ref("");
const sidebar = ref("");
const busy = ref(false);
const searching = ref(false);
const failed = ref(false);
const message = ref("");
const communityTerm = ref("");
const searchResults = ref<CommunityView[]>([]);
watch(
  response,
  value => {
    if (!value) return;
    title.value = value.multi_community_view.multi.title ?? "";
    summary.value = value.multi_community_view.multi.summary ?? "";
    sidebar.value = value.multi_community_view.multi.sidebar ?? "";
    communities.value = [...value.communities];
  },
  { immediate: true },
);

async function save() {
  if (!multi.value || !isOwner.value) return;
  busy.value = true;
  failed.value = false;
  message.value = "";
  try {
    const result = await lemmyApi.editMultiCommunity({
      id: multi.value.id,
      title: title.value,
      summary: summary.value,
      sidebar: sidebar.value,
    });
    if (result.state !== "success") throw requestError(result);
    multi.value.title = result.data.multi_community_view.multi.title;
    multi.value.summary = result.data.multi_community_view.multi.summary;
    multi.value.sidebar = result.data.multi_community_view.multi.sidebar;
    message.value = t("saved", { defaultValue: "Changes saved." });
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("save_failed", { defaultValue: "Unable to save changes." });
  } finally {
    busy.value = false;
  }
}
async function toggleDeleted() {
  if (!multi.value || !isOwner.value) return;
  const deleted = !multi.value.deleted;
  if (
    deleted &&
    !(await confirmWithVarlet(
      t("delete_multi_community_confirm", {
        defaultValue: "Delete this multi-community?",
      }),
      t("confirm", { defaultValue: "Confirm" }),
      t("cancel", { defaultValue: "Cancel" }),
    ))
  )
    return;
  busy.value = true;
  try {
    const result = await lemmyApi.editMultiCommunity({
      id: multi.value.id,
      deleted,
    });
    if (result.state !== "success") throw requestError(result);
    multi.value.deleted = result.data.multi_community_view.multi.deleted;
    message.value = t(deleted ? "deleted" : "restored", {
      defaultValue: deleted ? "Deleted." : "Restored.",
    });
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to update this multi-community.",
          });
  } finally {
    busy.value = false;
  }
}
async function searchCommunities() {
  const term = communityTerm.value.trim();
  if (!term) return;
  searching.value = true;
  try {
    const result = await lemmyApi.listCommunities({
      type_: "all",
      search_term: term,
      limit: 10,
    });
    if (result.state !== "success") throw requestError(result);
    const current = new Set(communities.value.map(item => item.community.id));
    searchResults.value = result.data.items.filter(
      item => !current.has(item.community.id),
    );
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("search_failed", { defaultValue: "Unable to search communities." });
  } finally {
    searching.value = false;
  }
}
async function addCommunity(communityId: number) {
  if (!multi.value || !isOwner.value) return;
  busy.value = true;
  try {
    const result = await lemmyApi.createMultiCommunityEntry({
      id: multi.value.id,
      community_id: communityId,
    });
    if (result.state !== "success") throw requestError(result);
    communities.value = [...communities.value, result.data.community_view];
    searchResults.value = searchResults.value.filter(
      item => item.community.id !== communityId,
    );
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", { defaultValue: "Unable to add this community." });
  } finally {
    busy.value = false;
  }
}
async function removeCommunity(communityId: number) {
  if (!multi.value || !isOwner.value) return;
  busy.value = true;
  try {
    const result = await lemmyApi.deleteMultiCommunityEntry({
      id: multi.value.id,
      community_id: communityId,
    });
    if (result.state !== "success") throw requestError(result);
    communities.value = communities.value.filter(
      item => item.community.id !== communityId,
    );
  } catch (cause) {
    failed.value = true;
    message.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to remove this community.",
          });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.settings-page {
  display: grid;
  gap: 1.25rem;
  max-width: 78rem;
  margin: 0 auto;
}
.eyebrow {
  color: var(--color-on-surface-variant);
  margin: 0;
}
h1 {
  margin: 0.25rem 0 0;
}
.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(18rem, 0.9fr);
  gap: 1.25rem;
  align-items: start;
}
.form-card {
  --card-padding: clamp(1rem, 3vw, 2rem);
  --card-border-radius: 0.75rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.form-content {
  display: grid;
  gap: 1.25rem;
}
.field {
  display: grid;
  gap: 0.5rem;
  font-weight: 600;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.error {
  color: var(--color-danger, #b00020);
}
.community-members {
  --card-padding: 1rem;
  --card-content-padding: 0;
  --card-content-margin: 0;
}
.community-members ul {
  list-style: none;
  padding: 0;
}
.community-members li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.4rem 0;
}
.search-form,
.search-results {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.search-form var-input {
  flex: 1;
  min-width: 12rem;
}
@media (max-width: 55rem) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>
