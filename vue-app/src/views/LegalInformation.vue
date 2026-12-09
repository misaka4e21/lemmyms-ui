<template>
  <main
    class="legal-page page-stack page-shell page-shell--reading"
    aria-labelledby="page-title"
  >
    <PageHeader
      :eyebrow="
        t('legal_information_page', { defaultValue: 'Legal information' })
      "
      :title="
        t('legal_information_page', { defaultValue: 'Legal information' })
      "
    />
    <p v-if="route.meta.loadError" role="alert">{{ route.meta.loadError }}</p>
    <p v-else-if="navigationPending && !data" role="status">
      {{
        t("legal_information_loading", {
          defaultValue: "Loading legal information…",
        })
      }}
    </p>
    <MarkdownContent
      v-else-if="legalInformation.trim()"
      :source="legalInformation"
    />
    <p v-else class="empty-state">
      {{
        t("no_legal_information", {
          defaultValue: "No legal information has been provided.",
        })
      }}
    </p>
  </main>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { GetSiteResponse } from "lemmy-js-client";
import PageHeader from "../components/layout/PageHeader.vue";
import MarkdownContent from "../components/MarkdownContent.vue";
import { useLocalization } from "../composables/useLocalization";
import { useRouteData } from "../composables/useRouteData";
import { navigationPending } from "../router";

const { route, data } = useRouteData<GetSiteResponse>();
const { t } = useLocalization();
const legalInformation = computed(
  () => data.value?.site_view.local_site.legal_information ?? "",
);
</script>

<style scoped>
.legal-page {
  gap: var(--space-4);
}
.empty-state {
  color: var(--text-secondary);
}
</style>
