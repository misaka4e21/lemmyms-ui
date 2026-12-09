<template>
  <label
    class="localized-select form-field"
    :class="{
      'localized-select-compact': hideLabel,
      'localized-select-inline': inline,
    }"
  >
    <span v-if="!hideLabel" class="form-field__label">{{ label }}</span>
    <var-select
      :model-value="modelValue"
      :multiple="multiple"
      :placeholder="multiple ? placeholder : undefined"
      :hint="false"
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
  placeholder?: string;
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
  min-width: 0;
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
  gap: var(--space-2);
}
.localized-select-inline :deep(.var-select) {
  min-width: 5rem;
}
</style>
