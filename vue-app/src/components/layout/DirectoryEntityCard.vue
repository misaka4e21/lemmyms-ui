<template>
  <SpacedVarCard class="directory-entity-card">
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
  --card-padding: var(--space-4);
  --card-border-radius: var(--radius-sm);
  --card-content-padding: 0;
  --card-content-margin: var(--space-2) 0 0;
  --card-extra-padding: 0;
  --card-extra-margin: var(--space-3) 0 0;
}

.directory-entity-card__body {
  max-height: calc(1.5em * 3);
  overflow: hidden;
  color: var(--text-secondary);
  line-height: 1.5;
}
</style>
