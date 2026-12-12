<template>
  <div
    class="social-layout"
    :class="[
      'social-layout--' + width,
      { 'social-layout--with-rail': hasRail },
    ]"
  >
    <div class="social-layout__main">
      <slot />
    </div>
    <div v-if="hasRail" class="social-layout__rail">
      <slot name="rail" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";

withDefaults(defineProps<{ width?: "feed" | "discussion" | "directory" }>(), {
  width: "feed",
});

const slots = useSlots();
const hasRail = computed(() => Boolean(slots.rail));
</script>

<style scoped>
.social-layout {
  display: grid;
  grid-template-areas: "main";
  grid-template-columns: minmax(0, var(--layout-feed));
  justify-content: center;
  gap: var(--shell-gap);
  width: 100%;
}

.social-layout--discussion {
  grid-template-columns: minmax(0, var(--layout-discussion));
}

.social-layout--directory {
  grid-template-columns: minmax(0, var(--layout-directory));
}

.social-layout--with-rail {
  grid-template-areas: "main rail";
  grid-template-columns:
    minmax(0, var(--layout-feed))
    var(--shell-rail-width);
  align-items: start;
}

.social-layout--discussion.social-layout--with-rail {
  grid-template-columns:
    minmax(0, var(--layout-discussion))
    var(--shell-rail-width);
}

.social-layout--directory.social-layout--with-rail {
  grid-template-columns:
    minmax(0, var(--layout-directory))
    var(--shell-rail-width);
}

.social-layout__main {
  grid-area: main;
  min-width: 0;
}

.social-layout__rail {
  grid-area: rail;
  min-width: 0;
}

@media (max-width: 74.999rem) {
  .social-layout--with-rail {
    grid-template-areas:
      "main"
      "rail";
    grid-template-columns: minmax(0, var(--layout-feed));
  }

  .social-layout--discussion.social-layout--with-rail {
    grid-template-columns: minmax(0, var(--layout-discussion));
  }

  .social-layout--directory.social-layout--with-rail {
    grid-template-columns: minmax(0, var(--layout-directory));
  }
}
</style>
