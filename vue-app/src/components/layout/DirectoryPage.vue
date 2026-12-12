<template>
  <section class="page-shell" :aria-labelledby="titleId">
    <SocialLayout width="directory">
      <div class="directory-page page-stack">
        <slot name="header" />
        <DirectoryToolbar v-if="$slots.toolbar">
          <slot name="toolbar" />
        </DirectoryToolbar>
        <slot />
      </div>
      <template v-if="$slots.rail" #rail>
        <ContextRail :label="railLabel">
          <slot name="rail" />
        </ContextRail>
      </template>
    </SocialLayout>
  </section>
</template>

<script setup lang="ts">
import ContextRail from "./ContextRail.vue";
import DirectoryToolbar from "./DirectoryToolbar.vue";
import SocialLayout from "./SocialLayout.vue";

withDefaults(defineProps<{ titleId?: string; railLabel?: string }>(), {
  titleId: "page-title",
  railLabel: "Context",
});
</script>

<style scoped>
.directory-page {
  gap: var(--space-4);
}
.directory-page :deep(> .page-header) {
  align-items: end;
  position: relative;
  overflow: hidden;
  padding: clamp(1.5rem, 4vw, 2.5rem);
  border: 1px solid color-mix(in srgb, var(--color-primary) 15%, var(--divider));
  border-radius: var(--radius-md);
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--color-primary) 12%, var(--surface-card)),
    var(--surface-card) 75%
  );
}
.directory-page :deep(.page-header__eyebrow) {
  color: var(--color-primary);
  font-weight: 700;
}
.directory-page :deep(.page-header__title) {
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.15;
}
</style>
