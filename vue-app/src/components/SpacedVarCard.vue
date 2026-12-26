<template>
  <var-card v-bind="$attrs" :ripple="ripple">
    <template v-if="$slots.image" #image>
      <slot name="image" />
    </template>
    <template v-if="$slots.title" #title="{ slotClass }">
      <div :class="slotClass"><slot name="title" /></div>
    </template>
    <template v-if="$slots.subtitle" #subtitle="{ slotClass }">
      <div :class="slotClass"><slot name="subtitle" /></div>
    </template>
    <template v-if="$slots.default"><slot /></template>
    <template v-if="$slots.description" #description="{ slotClass }">
      <div :class="slotClass"><slot name="description" /></div>
    </template>
    <template v-if="$slots.extra" #extra>
      <slot name="extra" />
    </template>
    <template v-if="$slots['close-button']" #close-button>
      <slot name="close-button" />
    </template>
    <template v-if="$slots['floating-content']" #floating-content>
      <slot name="floating-content" />
    </template>
  </var-card>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false });

// Opt-in Material ripple. A plain content card stays static; a selectable card
// or row passes `ripple` so its press feedback matches PostCard.
withDefaults(
  defineProps<{
    ripple?: boolean;
  }>(),
  { ripple: false },
);
</script>
