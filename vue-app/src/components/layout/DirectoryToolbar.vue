<template>
  <var-paper
    class="directory-toolbar"
    variant="standard"
    :elevation="1"
    :radius="4"
  >
    <div class="directory-toolbar__content">
      <slot />
    </div>
  </var-paper>
</template>

<style scoped>
.directory-toolbar {
  position: sticky;
  top: var(--shell-topbar-height);
  z-index: var(--z-feed-toolbar, 20);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-panel);
}

.directory-toolbar__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

@media (max-width: 47.999rem) {
  .directory-toolbar {
    margin-inline: calc(var(--shell-padding) * -1);
    border-radius: 0;
  }
}
</style>
