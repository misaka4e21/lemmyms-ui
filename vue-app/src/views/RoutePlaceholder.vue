<template>
  <section class="route-placeholder page-stack page-shell page-shell--standard" aria-labelledby="page-title">
    <PageHeader eyebrow="Lemmy" :title="title" />
    <p>This page is being migrated to the Vue application.</p>
    <dl
      v-if="Object.keys(route.params).length || Object.keys(route.query).length"
    >
      <template
        v-for="(value, key) in { ...route.params, ...route.query }"
        :key="key"
      >
        <dt>{{ key }}</dt>
        <dd>{{ Array.isArray(value) ? value.join(", ") : value }}</dd>
      </template>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import PageHeader from "../components/layout/PageHeader.vue";

const route = useRoute();
const title = computed(() => String(route.name ?? "Page").replaceAll("-", " "));
</script>

<style scoped>
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-2) var(--space-4);
}
dt {
  font-weight: var(--weight-emphasis);
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
