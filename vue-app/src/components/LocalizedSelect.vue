<template>
  <label
    class="localized-select"
    :class="{
      'localized-select-compact': hideLabel,
      'localized-select-inline': inline,
    }"
  >
    <var-select
      :model-value="modelValue"
      :multiple="multiple"
      :placeholder="label"
      :aria-label="label"
      :disabled="disabled"
      @update:model-value="$emit('update:modelValue', $event)"
    >
      <template #selected>{{ selectedLabel }}</template>
      <var-option
        v-for="option in options"
        :key="String(option.value)"
        :label="option.label"
        :value="option.value"
        :disabled="option.disabled"
      />
    </var-select>
  </label>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  label: string;
  modelValue: string | number | Array<string | number>;
  options: Array<{ label: string; value: string | number; disabled?: boolean }>;
  multiple?: boolean;
  disabled?: boolean;
  hideLabel?: boolean;
  inline?: boolean;
}>();
const selectedLabel = computed(() => {
  const values = Array.isArray(props.modelValue)
    ? props.modelValue
    : [props.modelValue];
  return values
    .map(
      value =>
        props.options.find(option => option.value === value)?.label ??
        String(value),
    )
    .join(", ");
});
defineEmits<{
  "update:modelValue": [value: string | number | Array<string | number>];
}>();
</script>

<style scoped>
.localized-select {
  display: grid;
  gap: 0.35rem;
  font-size: 0.875rem;
}
.localized-select > span {
  color: var(--color-on-surface-variant);
}
.localized-select-compact :deep(.var-select) {
  min-width: 0;
}
.localized-select :deep(.var-select) {
  min-width: 10rem;
}
.localized-select-inline {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.localized-select-inline :deep(.var-select) {
  min-width: 5rem;
}
</style>
