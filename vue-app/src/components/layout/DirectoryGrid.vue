<template>
  <div class="directory-grid">
    <slot />
  </div>
</template>

<style scoped>
.directory-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  align-items: stretch;
}

@media (max-width: 63.999rem) {
  .directory-grid {
    grid-template-columns: 1fr;
  }
}
</style>
