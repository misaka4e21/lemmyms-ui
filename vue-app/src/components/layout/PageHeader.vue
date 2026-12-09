<template>
  <header
    class="page-header"
    :class="{ 'page-header--primary': tone === 'primary' }"
  >
    <div class="page-header__identity">
      <p
        v-if="eyebrow || $slots.eyebrow"
        class="page-header__eyebrow type-overline"
      >
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </p>
      <h1 id="page-title" class="page-header__title type-display" tabindex="-1">
        <slot name="title">{{ title }}</slot>
      </h1>
      <p v-if="intro || $slots.intro" class="page-header__intro type-body-2">
        <slot name="intro">{{ intro }}</slot>
      </p>
      <div v-if="$slots.meta" class="page-header__meta">
        <slot name="meta" />
      </div>
    </div>
    <div v-if="$slots.actions" class="page-header__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string;
    title?: string;
    intro?: string;
    tone?: "default" | "primary";
  }>(),
  { tone: "default" },
);
</script>
