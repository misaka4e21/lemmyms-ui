<template>
  <section
    class="modlog-page page-shell page-shell--standard"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="t('moderation', { defaultValue: 'Moderation' })"
      :title="t('modlog')"
    />
    <FilterPanel>
      <LocalizedSelect
        :label="t('type', { defaultValue: 'Action type' })"
        :model-value="value('actionType', 'all')"
        :options="actionTypes"
        @update:model-value="setQuery('actionType', $event)"
      />
      <label class="id-filter"
        >{{ t("moderator", { defaultValue: "Moderator ID" }) }}
        <var-input
          :model-value="value('modId', '')"
          type="number"
          @change="setId('modId', $event)"
        />
      </label>
      <label class="id-filter"
        >{{ t("user", { defaultValue: "User ID" }) }}
        <var-input
          :model-value="value('userId', '')"
          type="number"
          @change="setId('userId', $event)"
        />
      </label>
      <label class="id-filter"
        >{{ t("community", { defaultValue: "Community ID" }) }}
        <var-input
          :model-value="value('communityId', '')"
          type="number"
          @change="setId('communityId', $event)"
        />
      </label>
      <label>
        <var-checkbox
          :model-value="value('showBulk', 'false') === 'true'"
          @update:model-value="setBoolean('showBulk', $event)"
        />
        {{ t("show_bulk_actions", { defaultValue: "Show bulk actions" }) }}
      </label>
    </FilterPanel>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <CursorPagination
      :previous="data?.prev_page"
      :next="data?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <SpacedVarCard v-if="!items.length && !error">
        <p>
          {{
            t("no_modlog", { defaultValue: "No moderation activity found." })
          }}
        </p>
      </SpacedVarCard>
      <SpacedVarCard v-for="item in items" :key="item.modlog.id" class="entry">
        <template #title>
          <RouterLink v-if="target(item)" :to="target(item)!">
            {{ actionName(item.modlog.kind) }}
          </RouterLink>
          <span v-else>{{ actionName(item.modlog.kind) }}</span>
        </template>
        <template #subtitle>
          <span v-if="item.moderator">{{ item.moderator.name }} · </span>
          <time :datetime="item.modlog.published_at">{{
            formatDateTime(item.modlog.published_at)
          }}</time>
        </template>
        <p v-if="item.modlog.reason">{{ item.modlog.reason }}</p>
        <p v-if="item.modlog.is_revert" class="reverted">
          {{
            t("reverted_action", { defaultValue: "This action was reversed" })
          }}
        </p>
        <div class="targets">
          <RouterLink
            v-if="item.target_person"
            :to="objectPath('person', item.target_person)"
          >
            {{ item.target_person.display_name || item.target_person.name }}
          </RouterLink>
          <RouterLink
            v-if="item.target_community"
            :to="objectPath('community', item.target_community)"
          >
            {{ item.target_community.title }}
          </RouterLink>
          <RouterLink
            v-if="item.target_post"
            :to="`/post/${item.target_post.id}`"
          >
            {{ item.target_post.name }}
          </RouterLink>
          <RouterLink
            v-if="item.target_comment"
            :to="`/comment/${item.target_comment.id}`"
          >
            {{
              item.target_comment.content ||
              t("comment", { defaultValue: "Comment" })
            }}
          </RouterLink>
        </div>
        <p v-if="item.modlog.expires_at" class="muted">
          {{ t("expires", { defaultValue: "Expires" }) }}:
          {{ formatDateTime(item.modlog.expires_at) }}
        </p>
        <RouterLink
          v-if="item.modlog.child_count > 0"
          :to="{
            path: '/modlog',
            query: { bulkActionParentId: item.modlog.id },
          }"
        >
          {{
            t("modlog_view_children", { defaultValue: "View related actions" })
          }}
          ({{ item.modlog.child_count }})
        </RouterLink>
      </SpacedVarCard>
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { objectPath } from "../services/objectPath";
import { computed, ref } from "vue";
import type { ModlogKindFilter, ModlogView } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import FilterPanel from "../components/layout/FilterPanel.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import LocalizedSelect from "../components/LocalizedSelect.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";

type AdminModlogKindFilter = ModlogKindFilter | "admin_ban_community";

type ModlogPage = {
  items: ModlogView[];
  prev_page?: string;
  next_page?: string;
};
const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<ModlogPage>();
const { t, formatDateTime } = useLocalization();
const error = ref("");
const items = computed(() => data.value?.items ?? []);
const filters: AdminModlogKindFilter[] = [
  "all",
  "admin_add",
  "admin_ban",
  "admin_allow_instance",
  "admin_block_instance",
  "admin_purge_comment",
  "admin_purge_community",
  "admin_purge_person",
  "admin_purge_post",
  "mod_add_to_community",
  "mod_ban_from_community",
  "admin_feature_post_site",
  "mod_feature_post_community",
  "mod_change_community_visibility",
  "mod_lock_post",
  "mod_remove_comment",
  "admin_remove_community",
  "admin_ban_community",
  "mod_remove_post",
  "mod_transfer_community",
  "mod_lock_comment",
  "mod_warn_comment",
  "mod_warn_post",
];
const actionTypes = filters.map(value => ({
  label: t(value, { defaultValue: value.replaceAll("_", " ") }),
  value,
}));
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function setQuery(key: string, next: string | number | Array<string | number>) {
  if (typeof next === "string" || typeof next === "number")
    void updateQuery({ [key]: String(next) });
}
function setBoolean(key: string, checked: boolean) {
  void updateQuery({
    [key]: checked ? "true" : "false",
  });
}
function setId(key: string, value: string | number | Event) {
  const raw =
    value instanceof Event
      ? (value.currentTarget as HTMLInputElement | null)?.value
      : value;
  if (typeof raw !== "string" && typeof raw !== "number") return;
  const id = Number(raw);
  void updateQuery({
    [key]: Number.isSafeInteger(id) && id > 0 ? String(id) : undefined,
  });
}
function actionName(value: string) {
  return t(value, { defaultValue: value.replaceAll("_", " ") });
}
function target(item: ModlogView) {
  if (item.target_post) return `/post/${item.target_post.id}`;
  if (item.target_comment) return `/comment/${item.target_comment.id}`;
  if (item.target_community)
    return objectPath("community", item.target_community);
  if (item.target_person) return objectPath("person", item.target_person);
  return undefined;
}
</script>

<style scoped>
.modlog-page {
  display: grid;
  gap: var(--space-5);
}
.muted {
  color: var(--text-secondary);
}
.filter-panel__content label {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.filter-panel__content .id-filter {
  display: grid;
  min-width: 8rem;
}
.reverted {
  color: var(--text-secondary);
  font-weight: var(--weight-emphasis);
}
.targets {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.entry {
  overflow-wrap: anywhere;
}
.error {
  color: var(--color-danger);
}
</style>
