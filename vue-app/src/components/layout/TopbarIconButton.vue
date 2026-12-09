<template>
  <var-button
    ref="button"
    class="topbar-icon-button"
    type="default"
    text
    round
    v-bind="$attrs"
    :aria-label="label"
    :title="title ?? label"
    @click="$emit('click', $event)"
  >
    <slot />
  </var-button>
</template>

<script setup lang="ts">
import { ref } from "vue";

defineOptions({ inheritAttrs: false });

withDefaults(defineProps<{ label: string; title?: string }>(), {
  title: undefined,
});

defineEmits<{ click: [event: Event] }>();

const button = ref<{ $el?: HTMLButtonElement }>();

defineExpose({
  focus: () => button.value?.$el?.focus(),
});
</script>
