<template>
  <aside class="context-rail" :aria-label="label">
    <details class="context-rail__details" open>
      <summary class="context-rail__summary">{{ label }}</summary>
      <div class="context-rail__content">
        <slot />
      </div>
    </details>
  </aside>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), {
  label: "Context",
});
</script>

<style scoped>
.context-rail {
  position: sticky;
  top: calc(var(--shell-topbar-height) + var(--space-4));
  max-height: calc(100vh - var(--shell-topbar-height) - var(--space-5));
  overflow: auto;
}

.context-rail__details {
  display: grid;
  gap: var(--space-3);
}

.context-rail__summary {
  display: none;
}

.context-rail__content {
  display: grid;
  gap: var(--space-3);
}

.context-rail__content :deep(.var-card) {
  --card-padding: var(--space-5);
  --card-border-radius: var(--radius-md);
  border: 1px solid color-mix(in srgb, var(--divider) 60%, transparent);
  box-shadow: 0 4px 20px rgb(0 0 0 / 3%);
}

.context-rail__content :deep(.var-card__title) {
  font-weight: 700;
  letter-spacing: -0.02em;
}

.context-rail__content :deep(p) {
  color: var(--text-secondary);
  line-height: var(--line-reading);
  overflow-wrap: anywhere;
}

@media (max-width: 74.999rem) {
  .context-rail {
    position: static;
    max-height: none;
    overflow: visible;
  }

  .context-rail__summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    padding-inline: var(--space-3);
    border: 1px solid var(--divider);
    border-radius: var(--radius-sm);
    background: var(--surface-panel);
    color: var(--text-primary);
    cursor: pointer;
    font-weight: var(--weight-medium);
    list-style: none;
  }

  .context-rail__summary::-webkit-details-marker {
    display: none;
  }

  .context-rail__summary::after {
    content: "+";
    color: var(--text-secondary);
    font-size: var(--font-size-title);
  }

  .context-rail__details[open] .context-rail__summary::after {
    content: "-";
  }
}

@media (min-width: 75rem) {
  .context-rail__details:not([open]) .context-rail__content {
    display: grid;
  }
}
</style>
