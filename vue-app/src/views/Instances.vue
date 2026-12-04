<template>
  <section class="page-stack" aria-labelledby="page-title">
    <header>
      <p class="eyebrow">Lemmy</p>
      <h1 id="page-title" tabindex="-1">{{ t("instances") }}</h1>
    </header>
    <form
      class="filters"
      @submit.prevent="updateQuery({ domain_filter: domain || undefined })"
    >
      <label
        >{{ t("instance_filter", { defaultValue: "Instance status" })
        }}<var-select
          :model-value="value('kind', 'all')"
          @update:model-value="updateQuery({ kind: $event })"
        >
          <template #selected>{{ t(value('kind', 'all')) }}</template>
          <var-option value="all" :label="t('all')">{{ t("all") }}</var-option>
          <var-option
            value="linked"
            :label="t('linked', { defaultValue: 'Linked' })"
          >
            {{ t("linked", { defaultValue: "Linked" }) }}
          </var-option>
          <var-option
            value="allowed"
            :label="t('allowed', { defaultValue: 'Allowed' })"
          >
            {{ t("allowed", { defaultValue: "Allowed" }) }}
          </var-option>
          <var-option
            value="blocked"
            :label="t('blocked', { defaultValue: 'Blocked' })"
          >
            {{ t("blocked", { defaultValue: "Blocked" }) }}
          </var-option>
        </var-select></label
      >
      <label
        >{{ t("search")
        }}<var-input
          v-model="domain"
          inputmode="search"
          :placeholder="
            t('instance_domain', { defaultValue: 'Filter by domain' })
          "
      /></label>
      <var-button native-type="submit" type="primary">{{
        t("search")
      }}</var-button>
    </form>
    <CursorPagination
      :previous="data?.prev_page"
      :next="data?.next_page"
      @change="updateCursor"
    >
    <div v-if="items.length" class="instance-grid">
      <SpacedVarCard v-for="item in items" :key="item.instance.id">
        <template #title>{{ item.instance.domain }}</template>
        <template #subtitle>{{
          formatDateTime(item.instance.updated_at)
        }}</template>
        <p>
          {{
            item.site?.name ||
            t("site_name_unavailable", {
              defaultValue: "Site name unavailable",
            })
          }}
        </p>
        <template #extra
          ><span v-if="item.blocked">{{ t("blocked") }}</span
          ><span v-else-if="item.allowed">{{ t("allowed") }}</span
          ><span v-else>{{
            t("linked", { defaultValue: "Linked" })
          }}</span></template
        >
      </SpacedVarCard>
    </div>
    <SpacedVarCard v-else
      ><p>
        {{ t("no_instances", { defaultValue: "No linked instances found." }) }}
      </p></SpacedVarCard
    >
    </CursorPagination>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { FederatedInstanceView, PagedResponse } from "lemmy-js-client";
import CursorPagination from "../components/CursorPagination.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";

const { route, data, updateQuery, updateCursor } =
  useRouteData<PagedResponse<FederatedInstanceView>>();
const { t, formatDateTime } = useLocalization();
const items = computed(() => data.value?.items ?? []);
const domain = ref(value("domain_filter", ""));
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
</script>

<style scoped>
.page-stack {
  display: grid;
  gap: 1.25rem;
  max-width: 86rem;
  margin: 0 auto;
}
.eyebrow {
  margin: 0;
  color: var(--color-on-surface-variant);
}
h1 {
  margin: 0.25rem 0 0;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.75rem;
  padding: 1rem;
  background: var(--color-surface-container, #fff);
  border-radius: 4px;
}
.filters label {
  display: grid;
  gap: 0.35rem;
}
select,
.instance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: 1rem;
}
</style>
