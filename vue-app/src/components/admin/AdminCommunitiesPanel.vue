<template>
  <SpacedVarCard id="admin-communities" class="settings-card">
    <template #title>{{ t("communities") }}</template>
    <div class="community-controls">
      <var-segmented-buttons
        :model-value="scope"
        :options="scopeOptions"
        :checkmark="false"
        size="small"
        @update:model-value="onScopeChange"
      />
      <form class="community-search" @submit.prevent="runSearch">
        <var-input
          v-model="search"
          class="community-search-input"
          :hint="false"
          :aria-label="
            t('search_communities', { defaultValue: 'Search communities' })
          "
          :placeholder="
            t('search_communities', { defaultValue: 'Search communities' })
          "
        />
        <var-button type="primary" native-type="submit" :disabled="loading">
          {{ t("search") }}
        </var-button>
      </form>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <p v-if="loading && !page" role="status">
      {{ t("loading_communities", { defaultValue: "Loading communities…" }) }}
    </p>
    <ul v-else-if="communities.length" class="admin-community-list">
      <li
        v-for="item in communities"
        :key="item.community.id"
        class="admin-community-item"
      >
        <div class="community-summary">
          <template v-if="scope === 'local'">
            <RouterLink
              :to="objectPath('community', item.community)"
              class="community-title"
              >{{ item.community.title || item.community.name }}</RouterLink
            >
            <span class="community-name">{{ item.community.name }}</span>
            <span
              v-for="label in stateLabels(item.community)"
              :key="label"
              class="status-badge"
              >{{ label }}</span
            >
            <RouterLink
              :to="`${objectPath('community', item.community)}/settings`"
              >{{ t("settings") }}</RouterLink
            >
          </template>
          <template v-else>
            <strong class="community-title">{{
              item.community.title || item.community.name
            }}</strong>
            <span class="community-name">{{ item.community.name }}</span>
            <span class="status-badge">{{ t("banned") }}</span>
          </template>
        </div>
        <template v-if="scope === 'banned'">
          <var-button
            v-if="unbanId !== item.community.id"
            type="default"
            size="small"
            :disabled="unbanBusy"
            @click="openUnban(item.community.id)"
            >{{ t("unban") }}</var-button
          >
          <form
            v-else
            class="unban-form"
            @submit.prevent="submitUnban(item.community.id)"
          >
            <var-input
              v-model="unbanReason"
              :hint="false"
              :aria-label="t('reason')"
              :placeholder="t('reason')"
            />
            <var-button
              type="primary"
              size="small"
              native-type="submit"
              :disabled="unbanBusy || !unbanReason.trim()"
              >{{ t("unban") }}</var-button
            >
            <var-button
              type="default"
              size="small"
              native-type="button"
              @click="cancelUnban"
              >{{ t("cancel") }}</var-button
            >
          </form>
        </template>
      </li>
    </ul>
    <p v-else>
      {{
        scope === "banned"
          ? t("no_banned_communities", {
              defaultValue: "No communities are banned on this site.",
            })
          : t("no_local_communities", {
              defaultValue: "No communities owned by this site.",
            })
      }}
    </p>
    <CursorPagination
      :previous="page?.prev_page"
      :next="page?.next_page"
      @change="changePage"
    />
  </SpacedVarCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { PagedResponse } from "lemmy-js-client";
import { RouterLink, useRoute, useRouter } from "vue-router";

import CursorPagination from "../CursorPagination.vue";
import SpacedVarCard from "../SpacedVarCard.vue";
import { useLocalization } from "../../composables/useLocalization";
import { objectPath } from "../../services/objectPath";
import { communityPolicy } from "../../services/communityPolicy";
import {
  listAdminCommunities,
  setCommunityBan,
  type AdminCommunity,
  type AdminCommunityScope,
  type AdminCommunityView,
} from "../../services/adminCommunities";

const { t } = useLocalization();
const route = useRoute();
const router = useRouter();
const initialScope: AdminCommunityScope =
  route.query.view === "banned" ? "banned" : "local";
const scope = ref<AdminCommunityScope>(initialScope);
const search = ref("");
const page = ref<PagedResponse<AdminCommunityView>>();
const loading = ref(false);
const error = ref("");
const notice = ref("");
const unbanId = ref<number>();
const unbanReason = ref("");
const unbanBusy = ref(false);
let requestSequence = 0;

const communities = computed(() => page.value?.items ?? []);
const scopeOptions = computed(() => [
  { label: t("local", { defaultValue: "Local" }), value: "local" },
  { label: t("banned", { defaultValue: "Banned" }), value: "banned" },
]);

function stateLabels(community: AdminCommunity) {
  const policy = communityPolicy(community);
  const labels: string[] = [];
  if (community.deleted)
    labels.push(t("community_state_deleted", { defaultValue: "Deleted" }));
  if (community.removed)
    labels.push(t("community_state_removed", { defaultValue: "Removed" }));
  if (policy.access_policy === "private")
    labels.push(t("community_visibility_private"));
  else if (policy.access_policy === "unlisted")
    labels.push(t("community_visibility_unlisted"));
  if (!policy.directory_visible)
    labels.push(
      t("community_state_directory_hidden", {
        defaultValue: "Hidden from directory",
      }),
    );
  if (policy.require_login)
    labels.push(
      t("community_state_login_required", {
        defaultValue: "Login required",
      }),
    );
  return labels;
}

async function loadCommunities(cursor?: string) {
  const sequence = ++requestSequence;
  loading.value = true;
  error.value = "";
  try {
    const result = await listAdminCommunities({
      view: scope.value,
      search_term: search.value.trim() || undefined,
      page_cursor: cursor,
      limit: 20,
    });
    if (sequence !== requestSequence) return;
    page.value = result;
  } catch (cause) {
    if (sequence !== requestSequence) return;
    page.value = undefined;
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to load communities.",
          });
  } finally {
    if (sequence === requestSequence) loading.value = false;
  }
}

function resetUnban() {
  unbanId.value = undefined;
  unbanReason.value = "";
}

function runSearch() {
  resetUnban();
  page.value = undefined;
  notice.value = "";
  void loadCommunities();
}

function changePage(nextCursor?: string) {
  resetUnban();
  notice.value = "";
  void loadCommunities(nextCursor);
}

function onScopeChange(value: string | number | Array<string | number>) {
  if (typeof value !== "string") return;
  const next: AdminCommunityScope = value === "banned" ? "banned" : "local";
  if (next === scope.value) return;
  scope.value = next;
  resetUnban();
  page.value = undefined;
  error.value = "";
  notice.value = "";
  void router.replace({
    path: route.path,
    query: { ...route.query, tab: "communities", view: next },
  });
  void loadCommunities();
}

function openUnban(communityId: number) {
  unbanId.value = communityId;
  unbanReason.value = "";
}

function cancelUnban() {
  if (unbanBusy.value) return;
  resetUnban();
}

async function submitUnban(communityId: number) {
  const reason = unbanReason.value.trim();
  if (!reason || unbanBusy.value) return;
  unbanBusy.value = true;
  error.value = "";
  notice.value = "";
  try {
    await setCommunityBan({
      community_id: communityId,
      banned: false,
      reason,
    });
    page.value = page.value
      ? {
          ...page.value,
          items: page.value.items.filter(
            item => item.community.id !== communityId,
          ),
        }
      : page.value;
    resetUnban();
    notice.value = t("community_unbanned", {
      defaultValue: "Community unbanned on this site.",
    });
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : t("action_failed", {
            defaultValue: "Unable to unban the community.",
          });
  } finally {
    unbanBusy.value = false;
  }
}

onMounted(() => void loadCommunities());
onBeforeUnmount(() => {
  requestSequence += 1;
});
</script>

<style scoped>
.community-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.community-search {
  display: flex;
  flex: 1 1 16rem;
  align-items: center;
  gap: var(--space-2);
}
.community-search :deep(.var-input) {
  flex: 1;
}
.admin-community-list {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.admin-community-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--color-outline, #79747e);
}
.community-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.community-name {
  color: var(--color-on-surface-variant, #625b71);
}
.unban-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.unban-form :deep(.var-input) {
  min-width: 12rem;
}
</style>
