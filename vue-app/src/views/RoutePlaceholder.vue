<template>
  <section class="route-placeholder" aria-labelledby="page-title">
    <p class="eyebrow">Lemmy</p>
    <h1 id="page-title" tabindex="-1">{{ title }}</h1>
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

const route = useRoute();
const title = computed(() => String(route.name ?? "Page").replaceAll("-", " "));
</script>

<style scoped>
.route-placeholder {
  max-width: 52rem;
  margin: 2rem auto;
  padding: 2rem;
}
.eyebrow {
  color: var(--color-primary, #6200ee);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
h1 {
  font-size: clamp(2rem, 5vw, 3.5rem);
  text-transform: capitalize;
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.5rem 1rem;
}
dt {
  font-weight: 600;
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
