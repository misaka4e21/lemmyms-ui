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
</style>
