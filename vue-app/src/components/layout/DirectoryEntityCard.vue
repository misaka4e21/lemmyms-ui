<template>
  <SpacedVarCard class="directory-entity-card" ripple>
    <template #title><slot name="title" /></template>
    <template #subtitle><slot name="subtitle" /></template>
    <div class="directory-entity-card__body">
      <slot />
    </div>
    <template #extra><slot name="actions" /></template>
  </SpacedVarCard>
</template>

<script setup lang="ts">
import SpacedVarCard from "../SpacedVarCard.vue";
</script>

<style scoped>
.directory-entity-card {
  height: 100%;
  --card-padding: var(--space-5);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: var(--space-2) 0 0;
  --card-extra-padding: 0;
  --card-extra-margin: var(--space-3) 0 0;
}

.directory-entity-card :deep(.var-card__title a) {
  color: var(--text-primary);
  font-weight: 700;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.directory-entity-card :deep(.var-card__title a:hover) {
  color: var(--color-primary);
}

.directory-entity-card :deep(.var-card__extra) {
  padding-top: var(--space-3);
  border-top: 1px solid color-mix(in srgb, var(--divider) 55%, transparent);
}

.directory-entity-card__body {
  max-height: calc(1.5em * 3);
  overflow: hidden;
  color: var(--text-secondary);
  line-height: 1.5;
}
</style>
