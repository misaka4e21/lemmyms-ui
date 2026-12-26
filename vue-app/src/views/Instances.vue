<template>
  <DirectoryPage rail-label="Instance directory">
    <template #header>
      <PageHeader eyebrow="Lemmy" :title="t('instances')" />
    </template>

    <template #toolbar>
      <var-segmented-buttons
        :model-value="value('kind', 'all')"
        :options="statusOptions"
        :checkmark="false"
        size="small"
        @update:model-value="updateQuery({ kind: $event })"
      />
      <form
        class="directory-search"
        @submit.prevent="updateQuery({ domain_filter: domain || undefined })"
      >
        <var-input
          v-model="domain"
          inputmode="search"
          :hint="false"
          :aria-label="
            t('instance_domain', { defaultValue: 'Filter by domain' })
          "
          :placeholder="
            t('instance_domain', { defaultValue: 'Filter by domain' })
          "
        />
        <var-button native-type="submit" type="primary">{{
          t("search")
        }}</var-button>
      </form>
    </template>

    <CursorPagination
      :previous="data?.prev_page"
      :next="data?.next_page"
      :loading="navigationPending"
      :error="cursorError"
      @change="updateCursor"
      @retry="retryCursor"
    >
      <div v-if="items.length" class="instance-list">
        <article
          v-for="item in items"
          :key="item.instance.id"
          class="instance-row"
        >
          <div class="instance-row__main">
            <div class="instance-row__identity">
              <strong>{{ item.instance.domain }}</strong>
              <span>{{
                item.site?.name ||
                t("site_name_unavailable", {
                  defaultValue: "Site name unavailable",
                })
              }}</span>
            </div>
            <div class="instance-row__meta">
              <span v-if="item.instance.software || item.instance.version">
                {{ item.instance.software || "Lemmy" }}
                {{ item.instance.version }}
              </span>
              <time :datetime="item.instance.updated_at">{{
                formatDateTime(item.instance.updated_at)
              }}</time>
              <var-chip :type="statusType(item)" size="small">{{
                statusLabel(item)
              }}</var-chip>
            </div>
          </div>
          <a
            class="instance-link"
            :href="'https://' + item.instance.domain"
            target="_blank"
            rel="noopener noreferrer"
            >{{ t("visit", { defaultValue: "Visit" }) }}</a
          >
        </article>
      </div>
      <SpacedVarCard v-else
        ><p>
          {{
            t("no_instances", { defaultValue: "No linked instances found." })
          }}
        </p></SpacedVarCard
      >
    </CursorPagination>

    <template #rail>
      <SpacedVarCard>
        <template #title>{{
          t("federation", { defaultValue: "Federation" })
        }}</template>
        <p>
          {{
            t("instances_blurb", {
              defaultValue:
                "Instances are independent Lemmy servers connected through federation.",
            })
          }}
        </p>
        <RouterLink to="/site">{{
          t("site_information", { defaultValue: "Site information" })
        }}</RouterLink>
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
            <RouterLink to="/search">{{ t("search") }}</RouterLink>
          </li>
        </ul>
      </SpacedVarCard>
    </template>
  </DirectoryPage>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { FederatedInstanceView, PagedResponse } from "lemmy-js-client";
import { RouterLink } from "vue-router";
import CursorPagination from "../components/CursorPagination.vue";
import DirectoryPage from "../components/layout/DirectoryPage.vue";
import PageHeader from "../components/layout/PageHeader.vue";
import SpacedVarCard from "../components/SpacedVarCard.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";

const { route, data, updateQuery, updateCursor, cursorError, retryCursor } =
  useRouteData<PagedResponse<FederatedInstanceView>>();
const { t, formatDateTime } = useLocalization();
const items = computed(() => data.value?.items ?? []);
const domain = ref(value("domain_filter", ""));
const statusOptions = computed(() =>
  ["all", "linked", "allowed", "blocked"].map(value => ({
    label: t(value, { defaultValue: value }),
    value,
  })),
);
watch(
  () => route.query.domain_filter,
  next => {
    domain.value = typeof next === "string" ? next : "";
  },
);
function value(key: string, fallback: string) {
  const current = route.query[key];
  return typeof current === "string" ? current : fallback;
}
function statusLabel(item: FederatedInstanceView) {
  if (item.blocked) return t("blocked", { defaultValue: "Blocked" });
  if (item.allowed) return t("allowed", { defaultValue: "Allowed" });
  return t("linked", { defaultValue: "Linked" });
}
function statusType(
  item: FederatedInstanceView,
): "danger" | "success" | "primary" {
  if (item.blocked) return "danger";
  if (item.allowed) return "success";
  return "primary";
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
.instance-list {
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--surface-card);
}
.instance-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--divider);
}
.instance-row:last-child {
  border-bottom: 0;
}
.instance-row__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-width: 0;
}
.instance-row__identity {
  display: grid;
  min-width: 0;
  gap: 0.15rem;
}
.instance-row__identity strong {
  overflow-wrap: anywhere;
}
.instance-row__identity span,
.instance-row__meta time {
  color: var(--text-secondary);
  font-size: var(--font-size-body-2);
}
.instance-row__meta {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--space-2);
}
.instance-link {
  font-size: var(--font-size-body-2);
}
.rail-link-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding-inline-start: 1.25rem;
}
@media (max-width: 47.999rem) {
  .instance-row__main {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--space-2);
  }
}
</style>
