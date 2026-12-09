<template>
  <label class="form-field">
    <span class="form-field__label">{{ label }}</span>
    <var-input
      v-model="model"
      :type="type"
      :autocomplete="autocomplete"
      :required="required"
      :maxlength="maxlength"
      :hint="false"
      :placeholder="placeholder"
      :aria-label="label"
      :aria-describedby="describedBy"
    />
    <small v-if="hint" :id="hintId" class="form-field__hint">{{ hint }}</small>
    <small v-if="error" :id="errorId" class="form-field__error" role="alert">
      {{ error }}
    </small>
  </label>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import type { InputType } from "@varlet/ui";

import { useLocalization } from "../composables/useLocalization";

const props = withDefaults(
  defineProps<{
    labelKey: string;
    hintKey?: string;
    type?: InputType;
    autocomplete?: string;
    required?: boolean;
    maxlength?: number;
    placeholder?: string;
    error?: string;
  }>(),
  { type: "text", autocomplete: "off", required: false },
);

const model = defineModel<string>({ default: "" });
const hintId = `hint-${useId()}`;
const errorId = `error-${useId()}`;
const { t } = useLocalization();
const label = computed(() => t(props.labelKey));
const hint = computed(() => (props.hintKey ? t(props.hintKey) : ""));
const describedBy = computed(() => {
  const ids = [
    props.hintKey ? hintId : undefined,
    props.error ? errorId : undefined,
  ];
  return ids.filter(Boolean).join(" ") || undefined;
});
</script>

<style scoped>
.form-field__error {
  color: var(--color-danger);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}
</style>
