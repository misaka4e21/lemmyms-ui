<template>
  <var-paper class="directory-toolbar" variant="standard" :elevation="0">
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
  border: 1px solid color-mix(in srgb, var(--divider) 65%, transparent);
  border-radius: var(--radius-md);
  box-shadow: 0 6px 24px rgb(0 0 0 / 4%);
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
